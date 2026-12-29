// Navigation, the top bar and search. Each page's own behaviour is in the file named after it.
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const top = $('.top'), menu = $('#menu'), mBtn = $('.m-btn'), dlg = $('.find-d');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
// Inside a Claude preview the address can only carry a plain #name. On the club's own domain every page has its own address.
const HASH = /claude/.test(location.hostname);
const MODS = { index: 'home', vehicles: 'vehicles', challenge: 'challenge', events: 'events', brand: 'brand', archive: 'archive', register: 'form', apply: 'form', join: 'form', desk: 'desk' };
const cache = new Map(); let live = null, turn = 0, here = $('main').dataset.page;

const parse = (href) => { const [p, a = ''] = href.split('#'); return [p.replace(/^\.?\//, '').replace(/\.html$/, '') || (a && !p ? here : 'index'), a]; };
const addr = (p, a) => HASH ? `#${p === 'index' ? '' : p}${a ? `--${a}` : ''}` : `${p === 'index' ? './' : p}${a ? `#${a}` : ''}`;
const read = () => { if (!HASH) { const p = location.pathname.split('/').pop().replace(/\.html$/, ''); return [p || 'index', decodeURIComponent(location.hash.slice(1))]; } const [p, a = ''] = location.hash.slice(1).split('--'); return [p || 'index', a]; };
const all = HASH ? fetch('pages.json').then(r => r.ok ? r.json() : {}).catch(() => ({})) : null; // the preview carries every page in one file
const html = async (p) => { const a = all && (await all)[p]; if (a) return a; const r = await fetch(`${p}.html`); if (!r.ok) throw r.status; return r.text(); };
const fetchPage = (p) => { if (!cache.has(p)) cache.set(p, html(p).then(t => new DOMParser().parseFromString(t, 'text/html').querySelector('main')).catch(e => { cache.delete(p); throw e; })); return cache.get(p); };

function tone() {
  const y = top.offsetHeight / 2; let now = 'k';
  for (const s of $$('[data-tone]')) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) { now = s.dataset.tone; if (now === 'film' && (s.dataset.solid && r.bottom < innerHeight || [...s.querySelectorAll('h1,h2,p,.btns')].some(e => e.offsetHeight && e.getBoundingClientRect().top < top.offsetHeight + 10))) now = s.dataset.solid || 'b'; break; } } // clear over a picture, solid once words slide under it
  if (top.dataset.now !== now) top.dataset.now = now;
}
let tick = 0; const onScroll = () => { tick ||= requestAnimationFrame(() => { tick = 0; tone(); }); };
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);

function toAnchor(a, smooth) { if (live?.anchor?.(a)) return; const el = a && document.getElementById(a); if (el) el.scrollIntoView({ behavior: smooth && !calm.matches ? 'smooth' : 'auto', block: 'start' }); }
async function mount(a) {
  const main = $('main'), id = ++turn, m = MODS[main.dataset.page]; here = main.dataset.page; document.body.className = main.dataset.body; document.title = main.dataset.title;
  for (const l of $$('.top nav a, .menu a')) l.getAttribute('href') === main.dataset.nav ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current');
  tone(); live = null; if (innerWidth < 821) $('.side', main)?.removeAttribute('open');
  if (m) { try { const mod = await import(`./${m}.js`); if (id !== turn) return; live = mod.default(main, { calm: calm.matches, setAnchor: (x) => history.replaceState(history.state, '', addr(here, x)) }) || null; } catch (e) { console.error(e); } }
  tone(); if (a) toAnchor(a);
}
async function go(p, a, { push = true, y = 0 } = {}) {
  closeMenu(); if (p === here) { if (push) history.pushState({ y: 0 }, '', addr(p, a)); a ? toAnchor(a, true) : scrollTo({ top: y, behavior: push && !calm.matches ? 'smooth' : 'auto' }); return; }
  let next; try { next = document.importNode(await fetchPage(p), true); } catch { if (HASH) { next = document.importNode(await fetchPage('404'), true); } else { location.href = p; return; } }
  if (push) { history.replaceState({ y: scrollY }, ''); history.pushState({ y: 0 }, '', addr(p, a)); }
  const swap = () => { live?.stop?.(); live = null; $('main').replaceWith(next); here = p; scrollTo({ top: y, behavior: 'instant' }); const ready = mount(a); next.tabIndex = -1; next.focus({ preventScroll: true }); return p === 'index' ? undefined : Promise.race([ready, new Promise(r => setTimeout(r, 250))]); };
  if (document.startViewTransition && !calm.matches) document.startViewTransition(swap); else swap();
}
document.addEventListener('click', (e) => {
  const s = e.target.closest('[data-search]'); if (s) { openSearch(); return; }
  const l = e.target.closest('a[href]'); if (!l || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || l.target || l.hasAttribute('download')) return;
  const h = l.getAttribute('href'); if (/^[a-z]+:/i.test(h) || h.startsWith('assets/')) return;
  e.preventDefault(); const [p, a] = parse(h); if (dlg.open) dlg.close(); go(p, a);
});
for (const ev of ['pointerenter', 'touchstart']) document.addEventListener(ev, (e) => { const l = e.target.closest?.('a[href]'), h = l?.getAttribute('href'); if (h && !/^[a-z]+:|^#|^assets\//i.test(h)) fetchPage(parse(h)[0]).catch(() => {}); }, { capture: true, passive: true });
history.scrollRestoration = 'manual';
addEventListener('popstate', (e) => { const [p, a] = read(); go(p, a, { push: false, y: e.state?.y || 0 }); });
addEventListener('pagehide', () => history.replaceState({ y: scrollY }, ''));

/* menu */
function closeMenu() { if (menu.hidden) return; menu.hidden = true; mBtn.setAttribute('aria-expanded', 'false'); mBtn.textContent = 'Menu'; document.body.style.overflow = ''; tone(); }
mBtn.addEventListener('click', () => { if (!menu.hidden) return closeMenu(); menu.hidden = false; mBtn.setAttribute('aria-expanded', 'true'); mBtn.textContent = 'Close'; document.body.style.overflow = 'hidden'; top.dataset.now = 'k'; });
matchMedia('(min-width:821px)').addEventListener('change', closeMenu);

/* search */
let index = null, on = 0; const q = $('#q'), hits = $('.hits'), order = ['Pages', 'Vehicles', 'People', 'Events', 'Archive', 'Handbook'];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), norm = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
async function openSearch() { closeMenu(); if (!dlg.open) dlg.showModal(); q.select(); if (!index) { try { index = (await (await fetch('search.json')).json()).map(r => ({ ...r, n: norm(r.t), all: norm(`${r.t} ${r.d || ''} ${r.x || ''}`) })); } catch { hits.innerHTML = '<p>Search could not load. Check your connection and try again.</p>'; return; } } find(); }
const mark = (s, w) => { let o = esc(s); for (const x of w) if (x.length > 1) o = o.replace(new RegExp(`(${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '\u0001$1\u0002'); return o.replace(/\u0001/g, '<mark>').replace(/\u0002/g, '</mark>'); };
function find() {
  if (!index) return; const s = norm(q.value.trim()), w = s.split(/\s+/).filter(Boolean); on = 0;
  const res = !s ? index.filter(r => r.g === 'Pages').slice(0, 8).map(r => ({ r, k: 1 })) : index.map(r => { if (!w.every(x => r.all.includes(x))) return null; let k = r.n === s ? 100 : r.n.startsWith(s) ? 60 : r.n.includes(s) ? 40 : w.every(x => r.n.includes(x)) ? 30 : w.some(x => new RegExp(`\\b${x.replace(/\W/g, '')}`).test(r.n)) ? 12 : 1; return { r, k }; }).filter(Boolean);
  if (!res.length) { hits.innerHTML = `<p>Nothing matches “${esc(q.value)}”. Try a shorter word, or a person’s first name.</p>`; return; }
  const groups = order.map(g => { const l = res.filter(x => x.r.g === g).sort((a, b) => b.k - a.k); return [g, l.slice(0, 6), Math.max(0, ...l.map(x => x.k))]; }).filter(g => g[1].length).sort((a, b) => b[2] - a[2]);
  hits.innerHTML = groups.map(([g, l]) => `<h3>${s ? g : 'Start with'}</h3>${l.map(({ r, k }) => { let d = r.d || ''; if (s && k < 12 && r.x) { const i = norm(r.x).indexOf(w[0]); if (i >= 0) d = `${i > 30 ? '…' : ''}${r.x.slice(Math.max(0, i - 30), i + 110)}`; } return `<a role="option" href="${r.u}"><b>${mark(r.t, w)}</b><span>${mark(d, w)}</span></a>`; }).join('')}`).join(''); hits.scrollTop = 0; paint();
}
const paint = () => $$('a', hits).forEach((a, i) => { a.classList.toggle('on', i === on); a.setAttribute('aria-selected', i === on); });
q.addEventListener('input', find); hits.addEventListener('pointermove', (e) => { const i = $$('a', hits).indexOf(e.target.closest('a')); if (i >= 0 && i !== on) { on = i; paint(); } });
dlg.addEventListener('keydown', (e) => { const l = $$('a', hits); if (e.key === 'Escape') { e.preventDefault(); dlg.close(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); on = (on + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length; paint(); l[on]?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter' && e.target === q) { e.preventDefault(); l[on]?.click(); if (dlg.open) dlg.close(); } });
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
addEventListener('keydown', (e) => { if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) { e.preventDefault(); openSearch(); } });

/* start */
{ const [p, a] = read(); if (HASH && p !== here) go(p, a, { push: false }); else { const y = history.state?.y; mount(a).then(() => { if (y && !a) scrollTo({ top: y, behavior: 'instant' }); }); } }
