// rov_kinematics.py and pid.py from the vehicle's base station, ported line for line.
// x forward, y right, z down. Millimetres and kgf, as in config.py.
export const LENGTH = 195.311, WIDTH = 262.629, ANGLES = [45, -45, 135, -135], MAX = 2.35;
const S45 = Math.sin(Math.PI / 4);
export const LIMIT = {
  axial: 4 * S45 * MAX, yaw: 2 * S45 * (LENGTH + WIDTH) * MAX, heave: 4 * MAX,
  roll: 4 * (WIDTH / 2) * MAX, pitch: 4 * (LENGTH / 2) * MAX,
};
export const POS = [[1, -1], [1, 1], [-1, -1], [-1, 1], [1, -1], [1, 1], [-1, -1], [-1, 1]].map(([a, b]) => [a * LENGTH / 2, b * WIDTH / 2]);

// cubic fit of the T200 thrust curve at 14 V
export function forceToPwm(t) {
  if (Math.abs(t) < 1e-2) return 1500;
  const c = t < 0 ? [4.58585333, 35.21660561, 169.73509491, 1464.33710736] : [2.22716503, -22.41358258, 135.44774899, 1535.90291842];
  return Math.round(((c[0] * t + c[1]) * t + c[2]) * t + c[3]);
}

// eigenvalues and vectors of a symmetric 3x3, by Jacobi rotations
function eig3(A) {
  const a = A.map(r => r.slice()), V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 24; sweep++) {
    let off = Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]); if (off < 1e-13) break;
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < 3; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - s * y; V[k][q] = s * x + c * y; }
    }
  }
  return [[a[0][0], a[1][1], a[2][2]], V];
}
// Moore-Penrose pseudo-inverse of a 3x4, B+ = Bt (B Bt)+
export function pinv(B) {
  const C = B;
  const G = [0, 1, 2].map(i => [0, 1, 2].map(j => C[i].reduce((s, x, k) => s + x * C[j][k], 0)));
  const [e, V] = eig3(G), top = Math.max(...e), out = [];
  for (let k = 0; k < 4; k++) { out.push([0, 1, 2].map(j => { let s = 0; for (let m = 0; m < 3; m++) if (e[m] > top * 1e-11) for (let i = 0; i < 3; i++) s += C[i][k] * V[i][m] * V[j][m] / e[m]; return s; })); }
  return out;
}

const cache = new Map();
export function matrices(working) {
  const key = working.map(Number).join(''); if (cache.has(key)) return cache.get(key);
  const L = [[], [], []], V = [[], [], []];
  for (let i = 0; i < 4; i++) {
    const [x, y] = POS[i], a = ANGLES[i] * Math.PI / 180, on = +working[i];
    L[0].push(Math.cos(a) * on); L[1].push(Math.sin(a) * on); L[2].push((x * Math.sin(a) - y * Math.cos(a)) * on);
    const [vx, vy] = POS[i + 4], v = +working[i + 4]; V[0].push(-vx * v); V[1].push(vy * v); V[2].push(v);
  }
  const m = { L, V, Lp: pinv(L), Vp: pinv(V) }; cache.set(key, m); return m;
}
const mul = (M, v) => M.map(r => r.reduce((s, x, i) => s + x * v[i], 0));

// joystick axes in [-1, 1] to eight thruster forces
export function allocate({ surge = 0, sway = 0, heave = 0, roll = 0, pitch = 0, yaw = 0 }, working = [1, 1, 1, 1, 1, 1, 1, 1]) {
  const th = Math.atan2(Math.abs(sway), Math.abs(surge)), m = matrices(working);
  const lat = mul(m.Lp, [surge * LIMIT.axial * Math.cos(th), sway * LIMIT.axial * Math.sin(th), yaw * LIMIT.yaw]);
  const ver = mul(m.Vp, [pitch * LIMIT.pitch, roll * LIMIT.roll, heave * LIMIT.heave]);
  for (const f of [lat, ver]) { const k = Math.max(...f.map(Math.abs)); if (k > MAX) f.forEach((_, i) => f[i] /= k / MAX); }
  return [...lat, ...ver];
}
// what those forces really do to the vehicle: [Fx, Fy, Tz, Ty, Tx, Fz]
export function wrench(f, working = [1, 1, 1, 1, 1, 1, 1, 1]) { const m = matrices(working); return [...mul(m.L, f.slice(0, 4)), ...mul(m.V, f.slice(4))]; }

export class PID {
  constructor(kp, ki, kd, max, min, angle = false) { Object.assign(this, { kp, ki, kd, max, min, angle, i: 0, prev: 0 }); }
  compute(measured, setpoint, dt) {
    let e = setpoint - measured; if (this.angle) e = ((e + 180) % 360 + 360) % 360 - 180;
    const lim = Math.abs(this.max) * .5; this.i = Math.max(Math.min(this.i + e * dt, lim), -lim);
    const d = (e - this.prev) / dt; this.prev = e;
    return Math.max(Math.min(this.kp * e + this.ki * this.i + this.kd * d, this.max), this.min);
  }
}
