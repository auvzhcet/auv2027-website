// SEA 6.0 in 3D. A held direction goes through the same thrust allocation the base station uses (allocation.js).
import * as THREE from './vendor/three.module.min.js';
import { buildROV, studio } from './rov.js';
import { allocate } from './allocation.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, NAMES = ['surge', 'sway', 'heave', 'roll', 'pitch', 'yaw'];

export default function steer(sec, { calm }) {
  const box = sec.querySelector('.steer-stage'), canvas = box.querySelector('canvas'), keys = [...sec.querySelectorAll('.steer-keys button')], bars = [...sec.querySelectorAll('.thr button')];
  const small = innerWidth < 821, r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setClearColor(0, 0); r.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(); scene.environment = studio(r); scene.environmentIntensity = .3; const cam = new THREE.PerspectiveCamera(26, 1, 100, 8000); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92;
  const lamp = (c, k, x, y, z) => { const l = new THREE.DirectionalLight(c, k); l.position.set(x, y, z); scene.add(l); }; lamp(0xffffff, 2.2, -900, 500, 620); lamp(0xdfe8ff, 1.6, 300, 900, 120); lamp(0xffffff, .5, 900, -300, -60);
  const rov = buildROV({ lite: small }), M = rov.userData.mat; M.white.color.set(0x9b9ea4); M.white.metalness = .8; M.white.roughness = .42; M.white.envMapIntensity = 2.1; M.black.color.set(0x07080a); M.black.envMapIntensity = 1.2; M.blue.color.set(0x0650c6); M.blue.emissive.set(0x001c54); M.blue.emissiveIntensity = .55; M.blue.roughness = .36; M.blue.envMapIntensity = .8; M.deep.color.set(0x0650c6); M.blade.color.set(0x1f62e8); M.pcb.color.set(0x23262b); M.red.color.set(0x3a3d42); M.red.emissive.set(0); M.lamp.emissiveIntensity = .9;
  const hold = new THREE.Group(); hold.add(rov); scene.add(hold);
  // one arrow per thruster: its length is the push, and it points the way the vehicle is pushed
  const shaft = new THREE.CylinderGeometry(4.2, 4.2, 1, 14).translate(0, .5, 0), tip = new THREE.ConeGeometry(14, 34, 22).translate(0, 17, 0), mat = new THREE.MeshBasicMaterial({ color: 0x6ea0ff, toneMapped: false }), up = new THREE.Vector3(0, 1, 0);
  const arrows = rov.userData.thr.map((t) => { const g = new THREE.Group(), a = new THREE.Mesh(shaft, mat), b = new THREE.Mesh(tip, mat); g.add(a, b); g.position.copy(t.g.position); g.userData = { a, b, d: new THREE.Vector3(0, 0, 1).applyQuaternion(t.g.quaternion), v: 0 }; rov.add(g); return g; });
  const works = new Array(8).fill(1), cmd = {}, held = new Map(); let forces = new Array(8).fill(0), az = -.62, el = .5, taz = az, tel = el, raf = 0, last = 0, seen = false, dead = false, W = 0, H = 0;
  const P = new THREE.Vector3(), Pv = new THREE.Vector3(), A = { roll: 0, pitch: 0, yaw: 0 }, Av = { roll: 0, pitch: 0, yaw: 0 };
  const size = () => { W = box.clientWidth; H = box.clientHeight; r.setSize(W, H, false); cam.aspect = W / H; cam.userData.d = Math.max(322, 345 / cam.aspect) / Math.tan(13 * Math.PI / 180); cam.updateProjectionMatrix(); kick(); };
  function solve() { NAMES.forEach(n => cmd[n] = 0); for (const [n, d] of held.values()) cmd[n] = clamp(cmd[n] + d, -1, 1); forces = allocate(cmd, works); bars.forEach((b, i) => { const f = works[i] ? forces[i] : 0; b.querySelector('i').style.transform = `scaleY(${(f / 2.35).toFixed(3)})`; b.querySelector('output').textContent = (Math.abs(f) < .05 ? 0 : f).toFixed(1).replace('-', '−'); }); }
  function frame(now) {
    raf = 0; if (dead) return; const dt = Math.min(.04, (now - last) / 1000 || .016); last = now;
    // a light spring keeps the vehicle on stage while showing the way it moves; turning keeps going while the key is held
    const go = new THREE.Vector3(cmd.surge || 0, -(cmd.sway || 0), -(cmd.heave || 0)).multiplyScalar(92); if (go.x || go.y || go.z) go.applyEuler(new THREE.Euler(0, 0, A.yaw));
    for (const k of ['x', 'y', 'z']) { Pv[k] += ((go[k] - P[k]) * 26 - Pv[k] * 8.4) * dt; P[k] += Pv[k] * dt; }
    for (const k of ['roll', 'pitch', 'yaw']) { const c = cmd[k] || 0; if (k === 'yaw') { Av.yaw += (-c * 1.25 - Av.yaw) * Math.min(1, dt * 5); A.yaw += Av.yaw * dt; } else { Av[k] += ((c * .62 - A[k]) * 22 - Av[k] * 7.6) * dt; A[k] += Av[k] * dt; } }
    hold.position.copy(P); rov.rotation.set(A.roll, A.pitch, A.yaw, 'ZYX'); rov.userData.spin(forces.map((f, i) => works[i] ? f : 0), calm ? 0 : dt);
    let moving = Math.abs(Pv.x) + Math.abs(Pv.y) + Math.abs(Pv.z) > .2 || Math.abs(Av.roll) + Math.abs(Av.pitch) + Math.abs(Av.yaw) > .002;
    arrows.forEach((g, i) => { const u = g.userData, w = works[i] ? forces[i] / 2.35 : 0; u.v += (w - u.v) * Math.min(1, dt * 12); const l = Math.abs(u.v) * 190; g.visible = l > 5; if (g.visible) { g.quaternion.setFromUnitVectors(up, u.d.clone().multiplyScalar(Math.sign(u.v))); u.a.scale.y = l; u.b.position.y = l; const s = Math.min(1, l / 40); u.b.scale.setScalar(s); } if (Math.abs(w - u.v) > .004) moving = true; });
    if (rov.userData.thr.some(t => Math.abs(t.speed) > .05)) moving = true;
    az += (taz - az) * Math.min(1, dt * 9); el += (tel - el) * Math.min(1, dt * 9); if (Math.abs(taz - az) + Math.abs(tel - el) > .0008) moving = true;
    const d = cam.userData.d; cam.position.set(Math.cos(az) * Math.cos(el) * d, Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0); r.render(scene, cam);
    if (seen && (moving || held.size)) kick();
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  const press = (id, b) => { held.set(id, [b.dataset.a, +b.dataset.d]); b.classList.add('on'); solve(); kick(); }, lift = (id) => { if (!held.has(id)) return; held.delete(id); keys.forEach(b => { if (![...held.values()].some(([a, d]) => a === b.dataset.a && d === +b.dataset.d)) b.classList.remove('on'); }); solve(); kick(); };
  keys.forEach(b => { b.addEventListener('pointerdown', (e) => { b.setPointerCapture?.(e.pointerId); press('p' + e.pointerId, b); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, (e) => lift('p' + e.pointerId)); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press('b' + b.dataset.k, b); } }); b.addEventListener('keyup', () => lift('b' + b.dataset.k)); b.addEventListener('blur', () => lift('b' + b.dataset.k)); });
  const kd = (e) => { if (e.repeat || !seen || e.metaKey || e.ctrlKey || e.altKey || /INPUT|SELECT/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return; const b = keys.find(k => k.dataset.k === e.key.toLowerCase()); if (b) press('k' + b.dataset.k, b); }, ku = (e) => lift('k' + e.key.toLowerCase()), off = () => { [...held.keys()].forEach(lift); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', off);
  bars.forEach((b, i) => b.addEventListener('click', () => { works[i] = works[i] ? 0 : 1; b.setAttribute('aria-pressed', !works[i]); solve(); kick(); }));
  let drag = null; box.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY, taz, tel]; box.setPointerCapture(e.pointerId); box.classList.add('drag'); }); box.addEventListener('pointermove', (e) => { if (!drag) return; taz = drag[2] - (e.clientX - drag[0]) * .008; tel = clamp(drag[3] + (e.clientY - drag[1]) * .006, -.5, 1.4); kick(); }); for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, () => { drag = null; box.classList.remove('drag'); });
  const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) off(); kick(); }); ro.observe(box); io.observe(sec); solve(); size();
  return { stop() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', off); r.dispose(); r.forceContextLoss?.(); } };
}
