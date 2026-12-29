// The opening. One shot of SEA 6.0 was rendered nine times over, once per lamp. The page adds the nine pictures together, so the light can move with the visitor's hand.
// Scrolling then hands over to a film of the same vehicle coming apart. Where the film rests, a 4K picture takes its place.
import { lamps } from './water.js';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const AT = { l0: -1, l1: -.52, l2: 0, l3: .52, l4: 1 }, GAIN = { l0: 1.5, l1: 1.9, l2: 1.35, l3: 1.9, l4: 1.5 };
const FPS = 25, N = 100, HOLD = [[.0, 0], [.13, 0], [.50, 66], [.62, 66], [.90, 99], [1, 99]];   // scroll position, film frame
const ON = { plates: [34, 74, 'l'], vertical: [48, 74, 'l'], hull: [54, 74, 'l'], corners: [22, 74, 'r'], horizontal: [50, 74, 'r'], eyes: [58, 74, 'r'], esc: [90, 999, 'l'], autopilot: [92, 999, 'l'], computer: [91, 999, 'r'], battery: [94, 999, 'r'] };   // first frame, last frame, margin
export default function open(sec, { calm }) {
  if (!sec) return { stop() { } };
  const stage = sec.querySelector('.op-s'), box = sec.querySelector('.op-f'), cv = sec.querySelector('.op-l'), still = box.querySelector('.op-0'), rests = [...box.querySelectorAll('[data-rest]')], caps = [...sec.querySelectorAll('.cap')], tags = [...sec.querySelectorAll('[data-l]')], hint = sec.querySelector('.op-hint'), shade = sec.querySelector('.op-shade');
  if (calm) { sec.classList.add('still'); for (const r of rests) r.src = r.dataset.src; box.append(still, caps[0], caps[1], rests[0], caps[2], rests[1], caps[3]); return { stop() { } }; }
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), lines = {}; svg.setAttribute('class', 'op-v'); svg.setAttribute('aria-hidden', 'true');
  for (const g of tags) { const e = document.createElementNS(NS, 'g'), l = document.createElementNS(NS, 'polyline'), d = document.createElementNS(NS, 'circle'); d.setAttribute('r', 3); e.append(l, d); e.style.opacity = 0; svg.append(e); lines[g.dataset.l] = e; } sec.querySelector('.op-n').before(svg);
  let drawn = 0, W = 0, H = 0, D = 1, tall = false, raf = 0, dead = false, cur = 0, ready = false, url = null, P = null, seen = true, q = 1, last = 0, aim = .62, ang = -1.25, ay = .4, hy = .4, touched = 0, p = 0; const vid = document.createElement('video');
  Object.assign(vid, { muted: true, playsInline: true, preload: 'auto', disableRemotePlayback: true }); vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true'); vid.tabIndex = -1;
  const plain = () => { L = null; sec.classList.add('plain'); film(); kick(); }; let L = lamps(cv, { onfirst: () => { sec.classList.add('lit'); film(); kick(); }, onfail: plain }); if (!L) { sec.classList.add('plain'); film(); }
  function film() { fetch('assets/film/apart.json').then(r => r.json()).then(j => { P = j; }).catch(() => { });
    fetch(innerWidth < 821 ? 'assets/film/apart-s.mp4' : 'assets/film/apart.mp4').then(r => r.blob()).then(b => { if (dead) return; url = URL.createObjectURL(b); vid.src = url; still.after(vid); vid.addEventListener('loadeddata', async () => { try { await vid.play(); vid.pause(); } catch { } vid.currentTime = .5 / FPS; vid.addEventListener('seeked', () => { ready = true; box.classList.add('on'); for (const r of rests) r.src = innerWidth * devicePixelRatio > 1700 ? r.dataset.src : r.dataset.src.replace('.webp', '-s.webp'); kick(); }, { once: true }); }, { once: true }); }).catch(() => { }); }
  // Smoothness and sharpness: when frames come late, try fewer pixels. If that doesn't help, the browser itself is holding frames back, so every pixel returns.
  let sum = 0, cnt = 0, was = 0, done = false; function pace(dt) { if (done) return; if (cnt < 0) { cnt++; return; } sum += dt; if (++cnt < 50) return; const avg = sum / cnt; sum = cnt = 0; if (was) { if (avg > was * .94) { q = Math.min(1, q / .82); done = true; size(); return; } was = 0; } if (avg > 18.4 && q > .45) { was = avg; q *= .82; size(); cnt = -6; } }
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; tall = W / H < .95; D = Math.min(devicePixelRatio, 2) * q; D *= Math.min(1, Math.sqrt(5.6e6 / (W * H * D * D))); /* past this many pixels the eye gains nothing */ cv.width = Math.round(W * D); cv.height = Math.round(H * D); kick(); };
  // where the 16:9 picture sits on the screen
  function place(f) {
    const a = f / (N - 1), hd = document.querySelector('.top').offsetHeight; if (tall) { const w = W * mix(mix(1.72, 1.62, ss(.1, .6, a)), 1.34, ss(.72, 1, a)), h = w * 9 / 16; return [(W - w) / 2 - w * mix(-.012, 0, a), H * mix(.35, .40, ss(0, .4, a)) - h * mix(.44, .5, ss(0, .4, a)), w, h]; }
    const w = Math.max(W, H * 1.62), h = w * 9 / 16, room = h - H; return [(W - w) / 2, mix(hd * .28 - Math.max(0, room) * .42, room > 0 ? -room * .5 : (H - h) / 2, ss(.02, .45, a)), w, h];
  }
  function label(f, [x, y, w, h]) {
    const side = { l: [], r: [] }, hd = document.querySelector('.top').offsetHeight; if (!P) return;
    for (const g of tags) { const k = g.dataset.l, [a, b, s] = ON[k], v = Math.min(ss(a, a + 5, cur), 1 - ss(b - 5, b, cur)); g.style.opacity = v; g.style.visibility = v < .02 ? 'hidden' : 'visible'; const ln = lines[k]; ln.style.opacity = tall ? 0 : v * .8; if (!tall && v > .001) side[s].push({ g, ln, X: x + P[k][f][0] * w, Y: y + P[k][f][1] * h }); }
    if (tall) return; const M = parseFloat(getComputedStyle(sec.querySelector('.op-c')).paddingLeft), edge = Math.max(M, (W - 1500) / 2);
    for (const s of ['l', 'r']) { const l = side[s].sort((a, b) => a.Y - b.Y); l.forEach((e, i) => { e.H = e.g.offsetHeight; e.T = i ? Math.max(e.Y, l[i - 1].T + (l[i - 1].H + e.H) / 2 + 18) : Math.max(hd + 40, e.Y); }); const low = H - (s === 'l' ? 40 : 40), over = l.length ? l.at(-1).T + l.at(-1).H / 2 - low : 0; if (over > 0) for (let i = l.length - 1, m = low; i >= 0; i--) { l[i].T = Math.min(l[i].T, m - l[i].H / 2); m = l[i].T - l[i].H / 2 - 18; }
      for (const e of l) { const tw = e.g.offsetWidth, tx = s === 'l' ? edge : W - edge - tw, x0 = s === 'l' ? tx + tw + 16 : tx - 16, bend = s === 'l' ? Math.min(x0 + 44, e.X) : Math.max(x0 - 44, e.X); e.g.style.transform = `translate3d(${tx.toFixed(1)}px,${e.T.toFixed(1)}px,0) translateY(-50%)`; e.ln.firstChild.setAttribute('points', `${x0.toFixed(1)},${e.T.toFixed(1)} ${bend.toFixed(1)},${e.T.toFixed(1)} ${e.X.toFixed(1)},${e.Y.toFixed(1)}`); e.ln.lastChild.setAttribute('cx', e.X.toFixed(1)); e.ln.lastChild.setAttribute('cy', e.Y.toFixed(1)); } }
  }
  const CAP = [[-1, 0, .035, .075], [.15, .19, .30, .35], [.49, .53, .62, .66], [.86, .91, 2, 3]];
  function draw(now) {
    raf = 0; if (dead || !W) return; p = clamp(-sec.getBoundingClientRect().top / Math.max(1, sec.offsetHeight - H)); let i = 0; while (i < HOLD.length - 2 && p > HOLD[i + 1][0]) i++; const [a, fa] = HOLD[i], [b, fb] = HOLD[i + 1], want = mix(fa, fb, clamp((p - a) / (b - a)));
    cur += (want - cur) * .26; if (Math.abs(want - cur) < .12) cur = want; const f = clamp(Math.round(cur), 0, N - 1), t = (f + .5) / FPS; if (ready && !vid.seeking && Math.abs(vid.currentTime - t) > .4 / FPS) vid.currentTime = t;
    const F = place(cur); box.style.width = `${F[2].toFixed(1)}px`; box.style.transform = `translate3d(${F[0].toFixed(1)}px,${F[1].toFixed(1)}px,0)`;
    // hand-over: the water goes dark, the film takes the vehicle
    const over = ready || !L ? ss(.045, .125, p) : 0; if (L) { cv.style.opacity = 1 - over; cv.style.visibility = over > .995 ? 'hidden' : 'visible'; }
    for (const r of rests) { const d = Math.abs(cur - +r.dataset.f); r.style.opacity = r.complete && r.naturalWidth && d < .6 ? 1 : 0; }
    caps.forEach((c, k) => { const [x0, x1, x2, x3] = CAP[k], v = ss(x0, x1, p) * (1 - ss(x2, x3, p)); c.style.opacity = v; c.style.visibility = v < .02 ? 'hidden' : 'visible'; c.style.transform = `translateY(${((p < x1 ? 1 - ss(x0, x1, p) : -ss(x2, x3, p)) * 18).toFixed(1)}px)`; }); if (hint) hint.style.opacity = 1 - ss(.005, .03, p);
    shade.style.opacity = 1 - ss(.03, .08, p); label(f, F);
    if (L && over < .995 && seen) {
      const age = L.born ? (now - L.born) / 1000 : -1, idle = clamp((now - touched - 3500) / 2500), auto = .30 + .62 * Math.sin(now / 5200); const goal = age < 2.9 && !touched ? mix(-1.3, .72, ss(.1, 2.9, age)) : mix(aim, auto, touched ? idle : clamp((age - 3.4) / 2));
      ang += (goal - ang) * (age < 2.9 ? .09 : .055); ay += (hy - ay) * .06; const w = {}, up = ss(0, 1.5, age); for (const n in AT) w[n] = Math.exp(-(((ang - AT[n]) / .43) ** 2)) * GAIN[n] * up; w.top = mix(.46, .08, ay) * ss(1.1, 3.2, age); w.front = mix(.12, .34, ay) * ss(1.4, 3.4, age); w.own = ss(1.7, 1.78, age) * (age < 1.95 && age > 1.84 ? .25 : 1); const out = 1 - ss(.02, .1, p); if (last && now - last < 400 && age > 3) pace(now - last); last = now;
      if (now - drawn < 11) { kick(); return; } drawn = now; L.draw(w, [F[0] * D, F[1] * D, F[2] * D, F[3] * D], now / 1000 % 1000, 1);
      kick(); return;
    } last = 0;
    if (cur !== want || (ready && Math.abs(vid.currentTime - t) > .4 / FPS)) kick();
  }
  function kick() { raf ||= requestAnimationFrame(draw); }
  const move = (e) => { aim = clamp((e.clientX / W) * 2.3 - 1.15, -1.1, 1.1); hy = clamp(e.clientY / H); touched = performance.now(); sec.classList.add('held'); }; stage.addEventListener('pointermove', move, { passive: true }); stage.addEventListener('pointerdown', move, { passive: true });
  const ro = new ResizeObserver(() => { size(); cancelAnimationFrame(raf); draw(performance.now()); }), io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); }); io.observe(sec); ro.observe(stage); addEventListener('scroll', kick, { passive: true }); for (const r of rests) r.addEventListener('load', kick);
  return { anchor(a) { if (a !== 'apart') return false; scrollTo({ top: sec.offsetTop + .15 * (sec.offsetHeight - H), behavior: 'smooth' }); return true; }, stop() { dead = true; cancelAnimationFrame(raf); removeEventListener('scroll', kick); ro.disconnect(); io.disconnect(); L?.stop(); vid.removeAttribute('src'); vid.load(); if (url) URL.revokeObjectURL(url); } };
}
