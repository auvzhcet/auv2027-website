// Going down is going back in time: the water gets darker, the gauge follows, and a click opens the thing itself.
const SEA = [[0, 6, 112, 127], [.24, 8, 92, 150], [.5, 10, 58, 138], [.76, 6, 27, 82], [1, 0, 0, 0]]; // the same stops as .deep in site.css
const at = (p) => { p = Math.max(0, Math.min(1, p)); const i = Math.max(1, SEA.findIndex(s => s[0] >= p)), a = SEA[i - 1], b = SEA[i], t = (p - a[0]) / (b[0] - a[0]); return `rgb(${[1, 2, 3].map(k => Math.round(a[k] + (b[k] - a[k]) * t))})`; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export default function archive(main, { calm }) {
  const deep = main.querySelector('.deep'), top = document.querySelector('.top'), gauge = main.querySelector('.gauge'), mark = gauge.querySelector('.now'), links = [...gauge.querySelectorAll('a')], years = [...main.querySelectorAll('.yy')], chips = [...main.querySelectorAll('.chips button')], floor = main.querySelector('.floor');
  let raf = 0;
  const draw = () => { raf = 0; const r = deep.getBoundingClientRect(), hd = top.offsetHeight; top.style.setProperty('--sea', at((hd - r.top) / r.height)); const mid = innerHeight * .4, on = Math.max(0, years.findLastIndex(y => !y.hidden && y.getBoundingClientRect().top < mid)); gauge.classList.toggle('on', years[0].parentElement.getBoundingClientRect().top < innerHeight * .28 && r.bottom > innerHeight * .75);
    links.forEach((l, i) => l.classList.toggle('at', i === on)); const a = links[on], y = years[on].getBoundingClientRect(), t = Math.max(0, Math.min(1, (mid - y.top) / Math.max(1, y.height))), n = links.slice(on + 1).find(l => !l.hidden); mark.style.transform = `translateY(${(a.offsetTop + a.offsetHeight / 2 + (n ? (n.offsetTop - a.offsetTop) * t : 0)).toFixed(1)}px)`; };
  const kick = () => { raf ||= requestAnimationFrame(draw); }; addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); const ro = new ResizeObserver(kick); ro.observe(deep); draw();
  chips.forEach(c => c.addEventListener('click', () => { const k = c.dataset.k; chips.forEach(x => x.setAttribute('aria-pressed', x === c)); years.forEach((y, i) => { const l = [...y.querySelectorAll('[data-k]')]; l.forEach(e => { e.hidden = k !== 'all' && e.dataset.k !== k; }); y.querySelectorAll('.wall,.rows').forEach(b => { b.hidden = ![...b.children].some(e => !e.hidden); }); y.hidden = links[i].hidden = !l.some(e => !e.hidden); }); main.querySelector('.years').classList.toggle('some', k !== 'all'); kick(); dispatchEvent(new Event('scroll')); }));
  /* player */
  const d = document.querySelector('.play'), m = d.querySelector('.pl-m'), [dt, h, x, ol, o] = ['.mut', 'h2', '.x', 'ol', '.o'].map(s => d.querySelector(s)), PRE = /claude/.test(location.hostname);
  const film = (v, i) => { const [id, n] = v[i]; m.className = 'pl-m mov'; m.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&rel=0&playsinline=1" title="${esc(n)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; ol.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); o.innerHTML = `Starts without sound. <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Watch on YouTube</a>`; };
  const click = (e) => {
    const a = e.target.closest('[data-show]'); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return; const s = JSON.parse(a.dataset.show); if (PRE && s.v) return; e.preventDefault();
    dt.textContent = s.d || ''; h.textContent = s.t; x.textContent = s.x || ''; ol.innerHTML = ''; o.innerHTML = s.l ? `<a href="${esc(s.l)}" target="_blank" rel="noopener">${s.s ? `See it on ${esc(s.s)}` : 'Open it'}</a>` : '';
    if (s.v) { if (s.v.length > 1) { ol.innerHTML = s.v.map((v, i) => `<li><button type="button" data-i="${i}">${esc(v[1])}<i>${v[2] || ''}</i></button></li>`).join(''); ol.onclick = (ev) => { const b = ev.target.closest('[data-i]'); if (b) film(s.v, +b.dataset.i); }; } film(s.v, 0); }
    else if (s.f) { m.className = 'pl-m mov'; m.innerHTML = `<video src="${esc(s.f)}" muted loop playsinline controls ${calm ? '' : 'autoplay'}></video>`; }
    else { m.className = 'pl-m still'; m.innerHTML = `<img src="${esc(s.i)}" alt="${esc(s.a || s.t)}" width="${s.w}" height="${s.h}">`; }
    d.showModal();
  };
  main.addEventListener('click', click); const shut = () => { m.innerHTML = ''; }, out = (e) => { if (e.target === d) d.close(); }; d.addEventListener('close', shut); d.addEventListener('click', out);
  /* a lamp for the sea floor */
  const lamp = (e) => { floor.style.setProperty('--x', `${e.clientX}px`); floor.style.setProperty('--y', `${e.clientY}px`); }; if (matchMedia('(hover:hover)').matches) { floor.classList.add('lamp'); floor.addEventListener('pointermove', lamp, { passive: true }); }
  return { stop() { cancelAnimationFrame(raf); removeEventListener('scroll', kick); removeEventListener('resize', kick); ro.disconnect(); if (d.open) d.close(); d.removeEventListener('close', shut); d.removeEventListener('click', out); m.innerHTML = ''; } };
}
