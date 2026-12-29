// Footage plays only while it is on screen.
export function clips(root, calm) {
  const L = [...root.querySelectorAll('video[data-src]')]; if (calm) return () => { }; const io = new IntersectionObserver(es => { for (const e of es) { const v = e.target; if (e.isIntersecting) { if (!v.src) { v.src = innerWidth < 821 && v.dataset.small ? v.dataset.small : v.dataset.src; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); } v.play().catch(() => { }); } else v.pause(); } }, { rootMargin: '200px 0px' }); L.forEach(v => io.observe(v));
  return () => { io.disconnect(); L.forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); }); };
}
