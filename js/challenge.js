// The AMU ROVc course, drawn to the distances in the edition 4.0 rulebook, and the score calculator.
// u runs forward from the start, v to the right. Metres and seconds.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot, R = .3, ACC = 2.6, DRAG = 1.45, TOUCH = -8;
const TASKS = {
  gate: { u: [-2.2, 17.6], v: [-5, 5], rule: 'Get through the gate, 15 metres out, within 30 seconds. After that the real task is to stay under water for two minutes without coming up.', gates: [{ u: 15, v: -3, w: 1 }], path: [[7, -1], [13, -3], [16.6, -3]] },
  zigzag: { u: [-2.2, 16.6], v: [-4.8, 4.8], dark: true, rule: 'At night. Each team is given a colour, and yours is white. Pass the four white gates within five minutes, without touching any, and show each gate’s colour on your screen.',
    gates: [5, 8, 11, 14].flatMap((u, i) => [-1.5, 1.5].map((v, j) => ({ u, v, w: 1.5, white: (i + j) % 2 === 1 }))), path: [[3.6, 1.5], [6, 1.5], [7, -1.5], [9, -1.5], [10, 1.5], [12, 1.5], [13, -1.5], [15.6, -1.5]] },
  pickup: { u: [-2.2, 20.4], v: [-8, 8], rule: 'Five QR codes say left or right. Follow the majority to a station 15 metres away, read the code there, lift the weight and take it to the drop zone it names.', path: null },
  race: { u: [-2.2, 22.4], v: [-7.6, 7.6], rule: 'Twenty metres, side by side, for the fun of it. It doesn’t count towards the result.', path: [[20.6, 0]] },
};
const QR = [[2.4, -1.7], [2.4, 0], [2.4, 1.7], [3.7, -.85], [3.7, .85]], ST = [[18.7, -5], [18.7, 5]], Q2 = [[17.1, -5], [17.1, 5]], DROP = [[0, -6], [0, 6]];

function course(sec, { calm }) {
  const cv = sec.querySelector('canvas'), g = cv.getContext('2d'), msg = sec.querySelector('.water-msg'), rule = sec.querySelector('.rule'), start = sec.querySelector('[data-start]'), hud = Object.fromEntries([...sec.querySelectorAll('[data-h]')].map(e => [e.dataset.h, e])), tabs = [...sec.querySelectorAll('[data-task]')];
  let T, name, W = 0, H = 0, k = 1, wide = true, ox = 0, oy = 0, raf = 0, last = 0, seen = false, dead = false, mode = 'demo', s, keys = new Set(), hold = null;
  const xy = (u, v) => wide ? [ox + u * k, oy + v * k] : [ox + v * k, oy - u * k], uv = (x, y) => wide ? [(x - ox) / k, (y - oy) / k] : [(oy - y) / k, (x - ox) / k];
  const rnd = (n) => Math.floor(Math.random() * n);
  function reset() {
    s = { u: 0, v: 0, du: 0, dv: 0, th: 0, t: 0, run: false, touch: 0, cool: 0, pts: 0, wp: 0, done: false, next: 0, rope: Array.from({ length: 34 }, () => [-1.4, 0]), bub: [], passed: new Set(), read: new Set(), say: '' };
    if (name === 'pickup') { const n = 3 + rnd(3), side = rnd(2), l = QR.map((_, i) => i < n ? side : 1 - side).sort(() => Math.random() - .5); Object.assign(s, { codes: l, side, drop: rnd(2), read2: false, has: false, at: false, dropped: false }); }
    if (name === 'race') s.riv = [{ v: -5, u: 0, p: 1.32 + Math.random() * .2 }, { v: 5, u: 0, p: 1.2 + Math.random() * .3 }];
  }
  function choose(n) { name = n; T = TASKS[n]; tabs.forEach(b => b.setAttribute('aria-selected', b.dataset.task === n)); rule.textContent = T.rule; mode = 'demo'; start.textContent = 'Drive'; msg.textContent = ''; reset(); fit(); paintHud(); }
  function drive() { mode = 'you'; reset(); msg.textContent = ''; start.textContent = 'Start again'; paintHud(); cv.focus({ preventScroll: true }); kick(); }
  function finish(text) { s.done = true; s.run = false; if (mode === 'you') { msg.textContent = text; start.textContent = 'Drive again'; } }
  const goal = () => { // where the demo is heading
    if (T.path) return T.path[s.wp]; if (s.dropped) return null; if (!s.read2 && s.read.size < 5) { const i = [0, 1, 2, 4, 3].find(i => !s.read.has(i)); return QR[i]; } if (!s.read2) return Q2[s.side]; if (!s.has) return ST[s.side]; return DROP[s.drop];
  };
  function step(dt) {
    let au = 0, av = 0; const px = [0, 0];
    if (mode === 'you' && !s.done) {
      if (keys.has('ArrowLeft') || keys.has('a')) px[0]--; if (keys.has('ArrowRight') || keys.has('d')) px[0]++; if (keys.has('ArrowUp') || keys.has('w')) px[1]--; if (keys.has('ArrowDown') || keys.has('s')) px[1]++;
      if (px[0] || px[1]) { const l = hyp(...px), a = wide ? px[0] / l : -px[1] / l, b = wide ? px[1] / l : px[0] / l; au = a; av = b; }
      else if (hold) { const [tu, tv] = uv(...hold), du = tu - s.u, dv = tv - s.v, l = hyp(du, dv); if (l > .12) { const f = clamp(l / 1.1, 0, 1); au = du / l * f; av = dv / l * f; } }
      if ((au || av) && !s.run) s.run = true;
    } else if (mode === 'demo' && !s.done) { const w = goal(); s.run = true; if (w) { const du = w[0] - s.u, dv = w[1] - s.v, l = hyp(du, dv); if (l < .32) { s.wp++; if (T.path && s.wp >= T.path.length) { s.done = true; s.next = s.t + 1.6; } } else { const f = clamp(l / .9, .3, 1) * .72; au = du / l * f - s.du * .25; av = dv / l * f - s.dv * .25; } } else { s.done = true; s.next = s.t + 1.6; } }
    s.du += (au * ACC - s.du * DRAG) * dt; s.dv += (av * ACC - s.dv * DRAG) * dt; const pu = s.u, pv = s.v; s.u += s.du * dt; s.v += s.dv * dt;
    const lim = (a, lo, hi, d) => { if (s[a] < lo) { s[a] = lo; s[d] *= -.3; } else if (s[a] > hi) { s[a] = hi; s[d] *= -.3; } }; lim('u', T.u[0] + .5, T.u[1] - .4, 'du'); lim('v', T.v[0] + .4, T.v[1] - .4, 'dv');
    if (s.run || mode === 'demo') s.t += dt; s.cool -= dt;
    const sp = hyp(s.du, s.dv); if (sp > .25) { const w = Math.atan2(s.dv, s.du) * (Math.abs(Math.atan2(s.dv, s.du)) > 1.7 ? 0 : .55); s.th += (w - s.th) * Math.min(1, dt * 2.6); } else s.th += -s.th * Math.min(1, dt * 1.2);
    if (sp > .3 && !calm && Math.random() < dt * 26) s.bub.push([s.u - s.du * .16, s.v - s.dv * .16 + (Math.random() - .5) * .24, 0, .02 + Math.random() * .05]); s.bub = s.bub.filter(b => (b[2] += dt) < 1.5);
    // gates: two posts each
    for (const [i, q] of (T.gates || []).entries()) {
      for (const e of [-1, 1]) { const gu = q.u, gv = q.v + e * q.w / 2, du = s.u - gu, dv = s.v - gv, d = hyp(du, dv), m = R + .05; if (d < m) { const nu = du / (d || 1), nv = dv / (d || 1), vn = s.du * nu + s.dv * nv; s.u = gu + nu * m; s.v = gv + nv * m; if (vn < 0) { s.du -= 1.5 * vn * nu; s.dv -= 1.5 * vn * nv; } if (s.cool < 0 && mode === 'you' && !s.done) { s.touch++; s.cool = .7; s.flash = 1; } } }
      if ((pu < q.u && s.u >= q.u) && Math.abs(s.v - q.v) < q.w / 2 && !s.done) pass(i, q);
    }
    if (name === 'pickup' && !s.done) {
      QR.forEach((q, i) => { if (hyp(s.u - q[0], s.v - q[1]) < .5) s.read.add(i); });
      if (!s.read2 && hyp(s.u - Q2[s.side][0], s.v - Q2[s.side][1]) < .55) { s.read2 = true; } if (s.read2 && !s.has && hyp(s.u - ST[s.side][0], s.v - ST[s.side][1]) < .5) s.has = true;
      if (s.has && hyp(s.u - DROP[s.drop][0], s.v - DROP[s.drop][1]) < .62 && !s.dropped) { s.dropped = true; s.pts = s.read.size * 10 + 20 + 20 + 10 + 50; finish(`Delivered in ${s.t.toFixed(1)} seconds. ${s.pts} of 150.`); }
      else if (!s.dropped) s.pts = s.read.size * 10 + (s.read2 ? 20 : 0) + (s.has ? 20 : 0);
    }
    if (name === 'race' && s.run) { for (const r of s.riv) r.u = Math.min(20.4, r.u + r.p * Math.min(1, s.t / 1.2) * dt * (mode === 'demo' ? .78 : 1)); if (s.u >= 20 && !s.done && mode === 'you') { const place = 1 + s.riv.filter(r => r.u >= 20).length; finish(`${s.t.toFixed(1)} seconds. ${['First', 'Second', 'Third'][place - 1]} place.`); } }
    rope(); if (s.flash) s.flash = Math.max(0, s.flash - dt * 2.4);
    if (mode === 'demo' && s.done && s.t > s.next) reset(); else if (mode === 'demo' && s.done) s.t += dt;
  }
  function pass(i, q) {
    if (name === 'gate') { s.passed.add(i); const late = Math.max(0, Math.ceil(s.t - 30)); s.pts = Math.max(0, 50 - late + TOUCH * s.touch); finish(`Through in ${s.t.toFixed(1)} seconds. ${s.pts} of 50 for the gate. Two minutes under water would add 50.`); }
    else if (q.white) { if (s.passed.has(i)) return; s.passed.add(i); s.pts = s.passed.size * 10; if (s.passed.size === 4) { const late = Math.max(0, Math.ceil((s.t - 300) / 60)); s.pts = Math.max(0, 100 - 15 * late + TOUCH * s.touch) + 40; finish(`All four in ${s.t.toFixed(1)} seconds. ${s.pts} of 140.`); } }
    else if (mode === 'you') { s.wrong = 1.4; }
  }
  function rope() { const r = s.rope, L = Math.max(.12, hyp(s.u + 1.4, s.v) * 1.06 / (r.length - 1)); r[0] = [s.u - Math.cos(s.th) * R * .8, s.v - Math.sin(s.th) * R * .8]; for (let it = 0; it < 6; it++) { r[r.length - 1] = [-1.7, 0]; for (let i = 0; i < r.length - 1; i++) { const a = r[i], b = r[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = hyp(dx, dy) || 1e-6; if (d <= L) continue; const f = (d - L) / d * .5; if (i) { a[0] += dx * f; a[1] += dy * f; } b[0] -= dx * f * (i ? 1 : 2); b[1] -= dy * f * (i ? 1 : 2); } } }

  /* drawing */
  const line = (a, b) => { g.beginPath(); g.moveTo(...xy(...a)); g.lineTo(...xy(...b)); g.stroke(); }, label = (t, u, v, dx = 0, dy = 0, al = 'center') => { const [x, y] = xy(u, v); g.textAlign = al; g.fillText(t, x + dx, y + dy); };
  function sq(u, v, r, fill) { const [x, y] = xy(u, v), a = r * k; g.fillStyle = fill; g.fillRect(x - a, y - a, 2 * a, 2 * a); return [x, y, a]; }
  function qr(u, v, done, txt) { const [x, y, a] = sq(u, v, .42, done ? '#fff' : 'rgba(255,255,255,.92)'), n = 7, c = a * 1.7 / n; if (done) { g.fillStyle = '#1358d6'; g.textAlign = 'center'; g.font = `600 ${Math.max(11, a * .95)}px Inter,sans-serif`; g.fillText(txt, x, y + a * .34); return; } g.fillStyle = '#000'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const cor = (i < 3 && j < 3) || (i > 3 && j < 3) || (i < 3 && j > 3); if (cor ? ((i % 4) !== 1 || (j % 4) !== 1) : ((i * 5 + j * 3 + ((u * 7 + v * 11) | 0)) % 3 === 0)) g.fillRect(x - a * .85 + i * c, y - a * .85 + j * c, c + .4, c + .4); } }
  function rovAt(u, v, th, col, dim) {
    const [x, y] = xy(u, v), a = Math.max(R * k * 1.12, 11); g.save(); g.translate(x, y); g.rotate(wide ? th : th - Math.PI / 2); if (dim) g.globalAlpha = .75;
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.save(); g.rotate(Math.atan2(j, i)); g.fillStyle = '#000'; g.fillRect(a * .15, -a * .27, a * 1.12, a * .54); g.fillStyle = col; g.fillRect(a * .1, -a * .27, a * .92, a * .54); g.fillStyle = '#000'; g.beginPath(); g.arc(a * .66, 0, a * .19, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = col; g.fillRect(-a * .5, -a * .32, a, a * .64); g.fillStyle = '#1358d6'; g.fillRect(a * .5, -a * .22, a * .16, a * .44); g.fillStyle = '#000'; g.fillRect(-a * .24, -a * .15, a * .48, a * .3); g.restore();
  }
  function draw() {
    const d = cv.width / W; g.setTransform(d, 0, 0, d, 0, 0); const dark = T.dark; g.fillStyle = dark ? '#03141f' : '#0d6a84'; g.fillRect(0, 0, W, H); const fs = clamp(W / 70, 14, 16), font = `500 ${fs}px Inter,sans-serif`; g.font = font; g.lineCap = 'butt';
    const [u0, v0] = uv(0, wide ? 0 : H), [u1, v1] = uv(W, wide ? H : 0), lo = Math.ceil(Math.min(u0, u1)), hi = Math.max(u0, u1), vl = Math.min(v0, v1), vh = Math.max(v0, v1);
    g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; for (let u = lo; u <= hi; u++) line([u, vl], [u, vh]); for (let v = Math.ceil(vl); v <= vh; v++) line([lo - 1, v], [hi, v]);
    if (dark) { const [x, y] = xy(s.u, s.v), a = wide ? s.th : s.th - Math.PI / 2, r = 5.2 * k, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(150,222,236,.8)'); gr.addColorStop(1, 'rgba(60,150,175,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a - .62, a + .62); g.fill(); const g2 = g.createRadialGradient(x, y, 0, x, y, 1.5 * k); g2.addColorStop(0, 'rgba(120,205,222,.45)'); g2.addColorStop(1, 'rgba(40,96,220,0)'); g.fillStyle = g2; g.beginPath(); g.arc(x, y, 1.5 * k, 0, 7); g.fill(); }
    // distances
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.fillStyle = '#d6edf2'; const edge = vl + (wide ? fs * 1.9 / k : .5); if (!wide) g.textAlign = 'left';
    for (const u of { gate: [5, 10, 15], zigzag: [5, 8, 11, 14], pickup: [5, 10, 15, 20], race: [5, 10, 15] }[name]) { if (u > hi) continue; const [x, y] = xy(u, wide ? vh : vl); g.beginPath(); if (wide) { g.moveTo(x, y); g.lineTo(x, y - 9); } else { g.moveTo(x, y); g.lineTo(x + 9, y); } g.stroke(); wide ? label(`${u} m`, u, vh, 0, -16) : label(`${u} m`, u, vl, 14, fs * .35, 'left'); }
    // start
    { const [x, y] = xy(0, 0), a = .75 * k; g.fillStyle = '#fff'; g.fillRect(x - a, y - a, 2 * a, 2 * a); g.font = font; label('Start', 0, 0, 0, -a - 9); }
    if (name === 'race') { g.setLineDash([10, 10]); g.strokeStyle = 'rgba(255,255,255,.4)'; for (const v of [-2.5, 2.5]) line([1.2, v], [20, v]); g.setLineDash([]); g.strokeStyle = '#fff'; g.lineWidth = 4; line([20, vl], [20, vh]); g.lineWidth = 1; g.fillStyle = '#fff'; wide ? label('Finish, 20 m', 20, vh, -12, -16, 'right') : label('Finish, 20 m', 20, vl, 14, fs + 8, 'left'); for (const r of s.riv) { const [x, y] = xy(0, r.v), a = .75 * k; g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x - a, y - a, 2 * a, 2 * a); rovAt(r.u, r.v, 0, '#93cbd8', 1); } }
    if (name === 'pickup') {
      DROP.forEach((p, i) => { const [x, y] = xy(...p), a = .75 * k; g.strokeStyle = '#fff'; g.lineWidth = s.read2 && s.drop === i ? 3 : 1.2; if (s.read2 && s.drop === i) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x - a, y - a, 2 * a, 2 * a); } g.strokeRect(x - a, y - a, 2 * a, 2 * a); g.fillStyle = '#fff'; g.font = font; wide ? label('Drop zone', p[0], p[1], 0, (i ? -1 : 1) * (a + (i ? 10 : fs + 6))) : label('Drop', p[0], p[1], 0, -a - 9); if (s.dropped && s.drop === i) weight(p[0], p[1]); });
      QR.forEach((q, i) => qr(...q, s.read.has(i), wide ? (s.codes[i] ? '↓' : '↑') : (s.codes[i] ? 'R' : 'L')));
      ST.forEach((p, i) => { qr(...Q2[i], s.read2 && s.side === i, wide ? (s.drop ? '↓' : '↑') : (s.drop ? 'R' : 'L')); if (!(s.has && s.side === i)) weight(...p); }); g.font = font;
    }
    for (const [i, q] of (T.gates || []).entries()) {
      const near = !dark ? 1 : clamp(1.35 - hyp(s.u - q.u, s.v - q.v) / 5.2, .34, 1), on = s.passed.has(i), white = !dark || q.white; g.globalAlpha = near; g.strokeStyle = white ? '#fff' : '#000'; g.lineWidth = Math.max(2.5, .07 * k); g.globalAlpha = near * (dark ? .8 : .45); line([q.u, q.v - q.w / 2], [q.u, q.v + q.w / 2]); g.globalAlpha = near; for (const e of [-1, 1]) { const [x, y] = xy(q.u, q.v + e * q.w / 2); g.fillStyle = white ? '#fff' : '#000'; g.beginPath(); g.arc(x, y, Math.max(5, .13 * k), 0, 7); g.fill(); }
      if (on && dark) { g.fillStyle = '#fff'; g.font = font; wide ? label('White', q.u, q.v, 12, 5, 'left') : label('White', q.u, q.v, 0, -12); } g.globalAlpha = 1;
      if (name === 'gate') { g.fillStyle = '#fff'; wide ? label('Gate, 1 m wide', q.u, q.v - q.w / 2, 0, -18) : label('Gate, 1 m wide', q.u, q.v, 0, -18); }
    }
    // tether, bubbles, vehicle
    g.strokeStyle = dark ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.beginPath(); s.rope.forEach((p, i) => { const [x, y] = xy(...p); if (!i) g.moveTo(x, y); else { const [a, b] = xy(...s.rope[i - 1]); g.quadraticCurveTo(a, b, (x + a) / 2, (y + b) / 2); } }); g.stroke();
    for (const b of s.bub) { const [x, y] = xy(b[0], b[1]); g.strokeStyle = `rgba(255,255,255,${.55 * (1 - b[2] / 1.5)})`; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, Math.max(1.5, (b[3] + b[2] * .05) * k), 0, 7); g.stroke(); }
    rovAt(s.u, s.v, s.th, '#fff'); if (s.has && !s.dropped) weight(s.u + .5, s.v, .8);
    if (s.flash) { const [x, y] = xy(s.u, s.v); g.strokeStyle = `rgba(255,255,255,${s.flash})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, (R + (1 - s.flash) * 1.1) * k, 0, 7); g.stroke(); }
    if (hold && mode === 'you' && !s.done) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(hold[0], hold[1], 15, 0, 7); g.stroke(); }
    if (s.wrong > 0) { g.fillStyle = '#fff'; g.font = `500 ${fs + 2}px Inter,sans-serif`; label('Black gate. Yours is white', s.u, s.v, 0, -34); }
  }
  function weight(u, v, m = 1) { const [x, y] = xy(u, v), a = Math.max(6, .22 * k) * m; g.fillStyle = '#000'; g.fillRect(x - a, y - a * .7, 2 * a, 1.9 * a); g.strokeStyle = '#000'; g.lineWidth = Math.max(2, a * .22); g.beginPath(); g.ellipse(x, y - a * .7, a * .75, a * .85, 0, Math.PI, 0); g.stroke(); }
  let shown = ''; function paintHud() { const t = mode === 'you' ? s.t : 0, key = `${t.toFixed(1)}|${s.touch}|${mode === 'you' ? s.pts : 0}|${name}`; if (key === shown) return; shown = key; hud.time.textContent = `${t.toFixed(1)} s`; hud.touch.textContent = mode === 'you' ? s.touch : 0; hud.pts.textContent = name === 'race' ? 'None' : mode === 'you' ? s.pts : 0; }
  function fit() { W = cv.clientWidth; H = cv.clientHeight; if (!W) return; const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * d); cv.height = Math.round(H * d); wide = W > H; const lu = T.u[1] - T.u[0], lv = T.v[1] - T.v[0]; k = wide ? Math.min(W / lu, H / lv) : Math.min(W / lv, H / lu); const mu = (T.u[0] + T.u[1]) / 2; if (wide) { ox = W / 2 - mu * k; oy = H / 2; } else { ox = W / 2; oy = H / 2 + mu * k; } kick(); draw(); }
  function frame(now) { raf = 0; if (dead) return; let dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (s.wrong > 0) s.wrong -= dt; const n = Math.ceil(dt / .012); for (let i = 0; i < n; i++) step(dt / n); draw(); paintHud(); if (seen && !(calm && mode === 'demo')) kick(); }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'];
  cv.addEventListener('keydown', (e) => { if (!ARROWS.includes(e.key) || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (mode !== 'you') drive(); keys.add(e.key); }); const up = (e) => keys.delete(e.key); addEventListener('keyup', up); cv.addEventListener('blur', () => keys.clear());
  const pt = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); if (mode !== 'you') drive(); cv.focus({ preventScroll: true }); if (s.done) return; cv.setPointerCapture(e.pointerId); hold = pt(e); }); cv.addEventListener('pointermove', (e) => { if (hold) hold = pt(e); }); for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { hold = null; });
  tabs.forEach(b => b.addEventListener('click', () => choose(b.dataset.task))); start.addEventListener('click', () => { drive(); const r = cv.getBoundingClientRect(), hd = 72; if (r.top < hd || r.bottom > innerHeight) scrollTo({ top: r.top + scrollY - hd - Math.max(12, (innerHeight - hd - r.height) / 2), behavior: calm ? 'auto' : 'smooth' }); }); // bring the whole pool into view
  const ro = new ResizeObserver(fit), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); }); choose('gate'); ro.observe(cv); io.observe(cv); document.fonts?.ready.then(() => !dead && draw());
  const next = () => { const a = goal(); return a ? xy(...a) : null; };
  sec.course = { get state() { return { ...s, mode, name, wide }; }, xy, next }; // read by the tests
  return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('keyup', up); };
}

function calc(sec) {
  const KEY = 'amurovc-4-score', sets = [...sec.querySelectorAll('fieldset')], total = sec.querySelector('.total output'), put = (o, v) => { o.textContent = v; };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, save = () => { const d = {}; sec.querySelectorAll('input,select').forEach(e => { d[e.id] = e.type === 'checkbox' ? e.checked : e.value; }); sec.querySelectorAll('.step output').forEach(e => { d[e.id] = +e.textContent; }); try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { } };
  function sum(keep = true) {
    let all = 0;
    for (const f of sets) { let n = 0; f.querySelectorAll('.ci').forEach((c) => { const box = c.querySelector('input[type=checkbox]'), range = c.querySelector('input[type=range]'), sel = c.querySelector('select'), cnt = c.querySelector('.step output'), i = c.querySelector('i'); if (box) n += box.checked ? +box.dataset.p : 0; if (range) { n += +range.value; put(i, `${range.value} of ${range.max}`); } if (sel) { n += +sel.value; put(i, sel.value); } if (cnt) { const need = cnt.dataset.of !== undefined && !f.querySelectorAll('.ci')[+cnt.dataset.of].querySelector('input').checked; c.classList.toggle('off', need); c.querySelectorAll('button').forEach(b => { b.disabled = need; }); if (!need) n += +cnt.textContent * +cnt.dataset.p; } }); n = Math.max(0, n); put(f.querySelector('legend output'), n); all += n; }
    put(total, all); if (keep) save();
  }
  const d = load(); for (const k in d) { const e = sec.querySelector(`#${CSS.escape(k)}`); if (!e) continue; if (e.type === 'checkbox') e.checked = d[k] === true; else if (e.tagName === 'OUTPUT') e.textContent = clamp(+d[k] || 0, 0, +e.dataset.n); else e.value = d[k]; }
  sec.addEventListener('input', () => sum()); sec.addEventListener('click', (e) => { const b = e.target.closest('.step button'); if (b) { const o = b.parentElement.querySelector('output'); o.textContent = clamp(+o.textContent + +b.dataset.s, 0, +o.dataset.n); sum(); } if (e.target.closest('[data-reset]')) { sec.querySelectorAll('input').forEach(i => { i.type === 'checkbox' ? i.checked = false : i.value = 0; }); sec.querySelectorAll('select').forEach(s => { s.value = '0'; }); sec.querySelectorAll('.step output').forEach(o => put(o, 0)); sum(); } }); sum(false);
}

export default function challenge(main, opt) {
  import('./form.js').then(m => m.notify(main));
  const stop = course(main.querySelector('.course'), opt); calc(main.querySelector('.calc'));
  main.querySelectorAll('.reel').forEach(r => r.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); r.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * r.clientWidth * .6, behavior: opt.calm ? 'auto' : 'smooth' }); } }));
  return { stop };
}
