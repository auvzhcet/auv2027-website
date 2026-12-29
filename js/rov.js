// The V8, the club's eight-thruster vehicle, modelled from its CAD render and photos.
// Model frame in millimetres: x forward, y left, z up. Origin at the middle of the hull.
import * as THREE from './vendor/three.module.min.js';

const U = Math.SQRT1_2;
export const AXIS = new THREE.Vector3(.62, .3, .72).normalize();
const DUCT = [95, 115];            // vertical thrusters
const ARM = 124;                   // from a vertical duct out to the end of its arm
const HALF = 62;                   // half the width of an arm
const TOP = 92, BOT = -92;         // the two plates

function merge(list) {
  let n = 0; list = list.map(g => g.index ? g.toNonIndexed() : g); list.forEach(g => n += g.attributes.position.count);
  const p = new Float32Array(n * 3), m = new Float32Array(n * 3); let o = 0;
  list.forEach(g => { p.set(g.attributes.position.array, o); m.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); return g;
}
const at = (g, x, y, z) => g.translate(x, y, z);
const corner = (i) => [i & 1 ? 1 : -1, i & 2 ? 1 : -1];
// frame at the end of an arm: s outwards along the diagonal, v across it, z up
function armFrame(sx, sy) {
  const ex = sx * (DUCT[0] + ARM * U), ey = sy * (DUCT[1] + ARM * U);
  const u = new THREE.Vector3(sx * U, sy * U, 0), k = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3().crossVectors(k, u);
  return new THREE.Matrix4().makeBasis(u, v, k).setPosition(ex, ey, 0);
}

function plateShape(detail) {
  const s = new THREE.Shape(), a = DUCT[0] + ARM * U, b = DUCT[1] + ARM * U, h = HALF * U;
  const q = [];
  // one quadrant, from the front notch round to the side notch
  const quad = (sx, sy, rev) => {
    const pts = [['L', 118, 26], ['Q', 124, 54, 156, b - h - (a + h - 156)], ['L', a + h, b - h], ['L', a - h, b + h], ['L', a - h - (b + h - 176), 176], ['Q', 52, 146, 26, 146]];
    return pts.map(p => p.slice(1).reduce((r, v, i) => { r.push(i % 2 ? v * sy : v * sx); return r; }, [p[0]]));
  };
  const f = quad(1, 1), r2 = (list) => { // reverse a path
    const pt = []; let cur = null; const segs = [];
    list.forEach(c => { const e = c.slice(-2); segs.push([c[0], cur, c.length > 3 ? c.slice(1, 3) : null, e]); cur = e; });
    const out = [['L', ...cur]]; for (let i = segs.length - 1; i > 0; i--) { const [t, st, ct] = segs[i]; out.push(t === 'Q' ? ['Q', ...ct, ...st] : ['L', ...st]); } return out;
  };
  const all = [...f, ...r2(quad(-1, 1)), ...quad(-1, -1), ...r2(quad(1, -1))];
  all.forEach((c, i) => { if (!i) s.moveTo(c[1], c[2]); else if (c[0] === 'L') s.lineTo(c[1], c[2]); else s.quadraticCurveTo(c[1], c[2], c[3], c[4]); });
  s.closePath();
  for (let i = 0; i < 4; i++) { const [x, y] = corner(i), h = new THREE.Path(); h.absarc(x * DUCT[0], y * DUCT[1], 48, 0, Math.PI * 2, true); s.holes.push(h); }
  if (detail) {
    const poly = (p) => { const h = new THREE.Path(); p.forEach((c, i) => i ? h.lineTo(c[0], c[1]) : h.moveTo(c[0], c[1])); h.closePath(); s.holes.push(h); };
    poly([[-20, -46], [-24, -42], [-24, 42], [-20, 46], [20, 46], [24, 42], [24, -42], [20, -46]]);
    for (const m of [1, -1]) poly([[-19, 70 * m], [-9, 62 * m], [9, 62 * m], [19, 70 * m], [13, 90 * m], [-13, 90 * m]].slice()[m > 0 ? 'reverse' : 'slice']());
  }
  return s;
}

function prop(r0, r1, blades) {
  const P = [], N = 9, C = 5;
  for (let b = 0; b < blades; b++) {
    const base = b * 2 * Math.PI / blades, pt = (i, j) => {
      const t = i / N, r = r0 + (r1 - r0) * t, ch = (0.62 - 0.22 * t) * (t > .86 ? Math.sqrt(1 - ((t - .86) / .145) ** 2) : 1), c = (j / C - .5) * ch * 1.7, tw = (0.95 - 0.55 * t);
      return [r * Math.cos(base + c), r * Math.sin(base + c), -c * r * Math.tan(tw) * .55];
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < C; j++) { const a = pt(i, j), b2 = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1); P.push(...a, ...b2, ...c, ...a, ...c, ...d); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg).rotateX(Math.PI / 2); // axis along z

export function buildROV({ lite = false } = {}) {
  const S = lite ? 28 : 48, root = new THREE.Group();
  const M = (o) => new THREE.MeshStandardMaterial(o);
  const mat = {
    white: M({ color: 0xdfe2ea, roughness: .42, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .74 }),
    black: M({ color: 0x0b0c0f, roughness: .33, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.15 }),
    blue: M({ color: 0x0a1fff, roughness: .3, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1.25, emissive: 0x0308b4, emissiveIntensity: .35 }),
    deep: M({ color: 0x0410d8, roughness: .5, metalness: 0 }),
    steel: M({ color: 0xc9ccd1, roughness: .25, metalness: 1 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xbfd0de, roughness: .06, metalness: .1, transparent: true, opacity: .26, side: THREE.DoubleSide, depthWrite: false }),
    pcb: M({ color: 0x15803d, roughness: .6 }),
    red: M({ color: 0xe1061c, roughness: .4, emissive: 0x40000a }),
    lamp: M({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .55, roughness: .3 }),
    blade: M({ color: 0x0a2bff, roughness: .25, side: THREE.DoubleSide }),
  };
  const bag = {}; const add = (k, g) => (bag[k] ||= []).push(g);
  const ext = (shape, depth, bevel = 1.4, curveSegments = S) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments });

  // plates
  add('white', at(ext(plateShape(true), 6, 1.2, 28), 0, 0, TOP - 6));
  add('white', at(ext(plateShape(false), 5, .8, 20), 0, 0, BOT - 2));
  // the two blue bars set into the top plate
  for (const x of [-47, 47]) { const s = new THREE.Shape(); [[-7, -44], [0, -52], [7, -44], [7, 44], [0, 52], [-7, 44]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); add('deep', at(ext(s, 4, 1), x, 0, TOP - 1)); }

  const bolts = []; // [x,y,z, dir, size]
  const bolt = (m, x, y, z, dir, r = 5.2) => { const p = new THREE.Vector3(x, y, z).applyMatrix4(m), d = new THREE.Vector3(...dir).transformDirection(m); bolts.push([p, d, r]); };

  for (let i = 0; i < 4; i++) {
    const [sx, sy] = corner(i), m = armFrame(sx, sy), X = sx * DUCT[0], Y = sy * DUCT[1];
    // vertical duct: collar, tube, foot
    add('black', at(lathe([[48, -3], [48, 4], [50, 5], [57, 5], [58, 3.5], [58, 0]], S), X, Y, TOP));
    add('black', at(lathe([[47.5, TOP], [47.5, 20], [47.5, BOT]], S).scale(1, 1, 1), X, Y, 0));
    add('white', at(lathe([[49.5, 46], [49.5, -46]], S), X, Y, 0));
    add('black', at(lathe([[51.5, TOP - 6], [51.5, 44], [49.5, 43]], S), X, Y, 0));
    add('black', at(lathe([[49.5, -44], [51.5, -45], [51.5, -74], [60, -80], [60, BOT + 4]], S), X, Y, 0));
    // end of the arm: black cap folding over into the blue panel
    const prof = (pts) => { const s = new THREE.Shape(); pts.forEach((p, j) => j ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); const g = ext(s, HALF * 2, .9, 1); g.rotateX(Math.PI / 2); g.translate(0, HALF, 0); return g; }; // (s,z) profile swept across the arm
    add('black', prof([[-46, TOP + 1], [-46, TOP + 6], [2, TOP + 6], [30, TOP - 32], [30, TOP - 38], [25, TOP - 38], [-1, TOP + 1]]).applyMatrix4(m));
    add('black', prof([[-34, BOT - 3], [-1, BOT - 3], [25, BOT + 32], [30, BOT + 32], [30, BOT + 26], [2, BOT - 7], [-34, BOT - 7]]).applyMatrix4(m));
    const pan = new THREE.Shape(); const w = HALF + 3, hh = 60, c = 9; [[-w + c, -hh], [w - c, -hh], [w, -hh + c], [w, hh - c], [w - c, hh], [-w + c, hh], [-w, hh - c], [-w, -hh + c]].forEach((p, j) => j ? pan.lineTo(...p) : pan.moveTo(...p)); pan.closePath();
    const g = ext(pan, 7, 3, 1); g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); add('blue', g.translate(26, 0, 0).applyMatrix4(m));
    for (const k of [-1, 1]) { // slim blue cheeks that hold the panel
      const s = new THREE.Shape(); [[-6, TOP - 8], [8, TOP - 8], [28, TOP - 36], [28, BOT + 34], [8, BOT + 6], [-6, BOT + 6], [16, BOT + 40], [16, TOP - 40]].forEach((p, j) => j ? s.lineTo(...p) : s.moveTo(...p)); s.closePath();
      const q = ext(s, 4, .6, 1); q.rotateX(Math.PI / 2); add('blue', q.translate(0, k * (HALF - 3) + 2, 0).applyMatrix4(m));
      bolt(m, -22, k * 46, TOP + 6, [0, 0, 1]); bolt(m, 17, k * 40, TOP - 12, [.8, 0, .6]);
      bolt(m, 36, k * 47, 40, [1, 0, 0]); bolt(m, 36, k * 47, -42, [1, 0, 0]);
    }
    [[0, 0], [9, 8], [-9, 8], [9, -8], [-9, -8]].forEach(p => bolt(m, 36, p[0], p[1], [1, 0, 0], 2.6));
  }

  // pressure hull along x
  const alongX = (g) => g.rotateY(Math.PI / 2);
  add('glass', alongX(lathe([[69, -140], [69, 140]], S)));
  for (const k of [-1, 1]) {
    const f = alongX(lathe([[60, 0], [88, 0], [92, 3], [92, 15], [89, 18], [66, 18], [63, 15], [60, 15]], S)); if (k < 0) f.rotateZ(Math.PI); add('blue', at(f, k * 138, 0, 0));
    add('blue', at(alongX(lathe([[71, -12], [71, 12]], S)), k * 126, 0, 0));
    for (let i = 0; i < 6; i++) { const a = (i + .5) * Math.PI / 3; bolts.push([new THREE.Vector3(k * 157, Math.cos(a) * 78, Math.sin(a) * 78), new THREE.Vector3(k, 0, 0), 6.2]); }
  }
  const box = (x, y, z, w, d, h) => at(new THREE.BoxGeometry(w, d, h), x, y, z);
  add('black', box(-6, 0, -14, 210, 88, 34)); add('pcb', box(-10, 0, 8, 120, 62, 4)); add('black', box(-24, 6, 14, 30, 30, 8)); add('steel', box(24, -10, 13, 22, 18, 8));
  // front: acrylic disc and the depth camera
  add('black', at(alongX(new THREE.CylinderGeometry(61, 61, 2, S).rotateX(Math.PI / 2)), 118, 0, 0));
  { const s = new THREE.Shape(); s.absarc(-34, 0, 12.5, Math.PI / 2, Math.PI * 1.5); s.absarc(34, 0, 12.5, -Math.PI / 2, Math.PI / 2); s.closePath(); const g = ext(s, 20, 1.5, 12); g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); add('steel', at(g, 120, 0, 10)); 
    const s2 = new THREE.Shape(); s2.absarc(-34, 0, 9.5, Math.PI / 2, Math.PI * 1.5); s2.absarc(34, 0, 9.5, -Math.PI / 2, Math.PI / 2); s2.closePath(); const g2 = ext(s2, 1.5, .3, 12); g2.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); add('black', at(g2, 141.5, 0, 10)); }
  add('blue', box(126, 0, -12, 16, 92, 5)); add('red', at(new THREE.SphereGeometry(2.6, 12, 8), 144, 8, 10));
  // back: penetrators, and the red plug the tether comes out of
  const cyl = (x, y, z, r, l) => at(alongX(new THREE.CylinderGeometry(r, r, l, 16).rotateX(Math.PI / 2)), x, y, z);
  add('black', at(alongX(new THREE.CylinderGeometry(61, 61, 3, S).rotateX(Math.PI / 2)), -146, 0, 0));
  const pen = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2, r = i % 2 ? 40 : 22, y = Math.cos(a) * r, z = Math.sin(a) * r; pen.push([y, z]); add('steel', cyl(-150, y, z, 6.5, 8)); add('black', cyl(-160, y, z, 4.6, 20)); }
  add('red', cyl(-160, 4, -46, 9.5, 14)); add('black', cyl(-150, 4, -46, 11, 8)); add('black', cyl(-174, 4, -46, 7, 16));
  // thruster cables, from the end cap round to each arm
  for (let i = 0; i < 8; i++) {
    const [y, z] = pen[i], sy = y >= 0 ? 1 : -1, back = i % 2;
    const c = new THREE.CatmullRomCurve3([[-168, y, z], [-206, y * 1.5, z - 18], [-196, sy * (62 + i * 4), -40 - i * 3], [-150, sy * 104, -52 + i * 5], [back ? -140 : -60, sy * 172, -30]].map(p => new THREE.Vector3(...p)));
    add('black', new THREE.TubeGeometry(c, lite ? 14 : 26, 2.6, 6));
  }
  // two lights under the nose
  for (const k of [-1, 1]) { add('black', box(146, k * 118, -76, 16, 34, 30)); add('lamp', box(155, k * 118, -76, 3, 28, 24)); }

  for (const k in bag) { const mesh = new THREE.Mesh(merge(bag[k]), mat[k]); mesh.castShadow = k !== 'glass'; mesh.receiveShadow = !lite && (k === 'white' || k === 'blue' || k === 'black'); if (k === 'glass') mesh.renderOrder = 2; root.add(mesh); }

  // bolts
  const bg = merge([new THREE.CylinderGeometry(.78, .78, .8, 12).translate(0, .62, 0), new THREE.CylinderGeometry(1.35, 1.35, .22, 18).translate(0, .11, 0)]);
  const bm = new THREE.InstancedMesh(bg, mat.steel, bolts.length), Q = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0), mm = new THREE.Matrix4();
  bolts.forEach(([p, d, r], i) => { Q.setFromUnitVectors(yAxis, d); mm.compose(p, Q, new THREE.Vector3(r, r, r)); bm.setMatrixAt(i, mm); }); root.add(bm);

  // eight T200-style thrusters. Order follows config.py: T1 front-left, T2 front-right, T3 rear-left, T4 rear-right, T5 to T8 the same, vertical.
  const nozzle = merge([lathe([[44, 24], [47, 26], [50, 20], [50, -22], [48, -25], [45, -25], [43.5, 0], [44, 24]], S), lathe([[0, 27], [8, 24], [13, 12], [14, 2]], 20), lathe([[14, -4], [13.5, -24], [9, -34], [0, -38]], 20),
    ...[0, 1, 2].map(i => new THREE.BoxGeometry(33, 3, 10).translate(30, 0, -18).rotateZ(i * 2.0944 + .4))]);
  const bladeG = prop(12, 42.5, 3), hub = new THREE.CylinderGeometry(14, 14, 7, 20).rotateX(Math.PI / 2), discG = new THREE.CircleGeometry(42, 40);
  const thr = [];
  const place = (pos, dir, hasNozzle) => {
    const g = new THREE.Group(); g.position.copy(pos); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    if (hasNozzle) { const n = new THREE.Mesh(nozzle, mat.black); n.castShadow = true; g.add(n); } else { const n = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 12), mat.black); n.scale.z = 1.8; g.add(n); }
    const r = new THREE.Group(); r.add(new THREE.Mesh(bladeG, mat.blade), new THREE.Mesh(hub, mat.black)); g.add(r);
    const disc = new THREE.Mesh(discG, new THREE.MeshBasicMaterial({ color: 0x2b62ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); g.add(disc); disc.renderOrder = 1;
    root.add(g); thr.push({ g, r, disc, speed: 0, angle: Math.random() * 6 });
  };
  const lat = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ang = [45, -45, 135, -135]; // y left in this frame, so front-left is (+,+)
  lat.forEach(([sx, sy], i) => { const m = armFrame(sx, sy), p = new THREE.Vector3(-24, 0, 0).applyMatrix4(m), a = ang[i] * Math.PI / 180; place(p, new THREE.Vector3(Math.cos(a), -Math.sin(a), 0), true); });
  lat.forEach(([sx, sy]) => place(new THREE.Vector3(sx * DUCT[0], sy * DUCT[1], 8), new THREE.Vector3(0, 0, -1), false));

  const axis = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 860, 10), new THREE.MeshBasicMaterial({ color: 0xf0142d, depthTest: false, transparent: true })); axis.visible = false; axis.renderOrder = 5; axis.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), AXIS); root.add(axis);
  root.userData = {
    axis,
    thr, mat, plug: new THREE.Vector3(-184, 4, -46),
    // forces: eight numbers in kgf, the output of the allocator
    spin(forces, dt) { for (let i = 0; i < 8; i++) { const t = thr[i], want = Math.sign(forces[i]) * Math.sqrt(Math.abs(forces[i]) / 2.35) * 46; t.speed += (want - t.speed) * Math.min(1, dt * 7); t.angle += t.speed * dt * (i % 2 ? 1 : -1); t.r.rotation.z = t.angle; const s = Math.min(1, Math.abs(t.speed) / 40); t.disc.material.opacity = s * s * .34; } }
  };
  return root;
}

// A photographer's table, baked once into an environment map: a dim room, one big soft box over the left shoulder,
// a strip on the right for the edges, and a cool fill from below. The falloff across the plates comes from here.
export function studio(renderer) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer); s.background = new THREE.Color(.34, .35, .38);
  const panel = (w, h, x, y, z, r, g = r, b = r) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(6, 4.4, -4.5, 5.5, 4.6, 6.4); panel(1.2, 9, 7.5, 1, 3, 5.6); panel(9, 1.3, 1, -7, 3.4, 1.5, 1.6, 2.1); panel(12, 12, 0, 0, -8, .12, .12, .2); panel(3, 3, -8, -3, -1, .9); panel(2.2, 2.2, 1.5, 2.5, 8.5, 2.2);
  const t = pm.fromScene(s, .02).texture; pm.dispose(); return t;
}
