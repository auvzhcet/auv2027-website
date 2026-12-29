import { clips } from './clips.js';
// Choosing a vehicle. The 3D model below loads only when it is about to be seen.
export default function vehicles(main, { calm, setAnchor }) {
  const show = main.querySelector('.show'), tabs = [...show.querySelectorAll('[role=tab]')], ids = tabs.map(t => t.dataset.v), pics = [...show.querySelectorAll('.show-img img')]; let at = -1, steer = null, gone = false;
  const pick = (i, tell) => { i = (i + ids.length) % ids.length; if (i === at) return; at = i; tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; }); pics.forEach((p, j) => p.classList.toggle('on', j === i)); show.querySelectorAll('.sv').forEach(e => e.classList.toggle('on', e.dataset.v === ids[i])); main.querySelectorAll('[data-for]').forEach(e => { e.hidden = e.dataset.for !== ids[i]; }); if (tell) setAnchor(ids[i]); };
  pick(ids.length - 1);
  tabs.forEach((t, i) => t.addEventListener('click', () => pick(i, true)));
  const key = (e) => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || /INPUT|SELECT/.test(document.activeElement.tagName) || document.querySelector('dialog[open]')) return; if (show.getBoundingClientRect().bottom < innerHeight * .5) return; pick(at + (e.key === 'ArrowRight' ? 1 : -1), true); if (tabs.includes(document.activeElement)) tabs[at].focus(); };
  addEventListener('keydown', key);
  let x0 = null; const area = show; area.addEventListener('touchstart', (e) => { x0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true }); area.addEventListener('touchend', (e) => { if (!x0) return; const dx = e.changedTouches[0].clientX - x0[0], dy = e.changedTouches[0].clientY - x0[1]; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.6 * Math.abs(dy)) pick(at - Math.sign(dx), true); }, { passive: true });
  const sec = main.querySelector('.steer'), io = new IntersectionObserver(async ([e]) => { if (!e.isIntersecting) return; io.disconnect(); try { const m = await import('./steer.js'); if (!gone) steer = m.default(sec, { calm }); } catch (err) { console.warn(err); sec.querySelector('.steer-stage').classList.add('off'); } }, { rootMargin: '600px 0px' }); io.observe(sec);
  const dry = clips(main, calm); return { anchor(a) { const own = main.querySelector(`#${CSS.escape(a)}[data-for]`); if (own) pick(ids.indexOf(own.dataset.for)); const i = ids.indexOf(a); if (i < 0) return false; pick(i); scrollTo({ top: 0, behavior: 'instant' }); return true; }, stop() { gone = true; io.disconnect(); removeEventListener('keydown', key); steer?.stop(); dry(); } };
}
