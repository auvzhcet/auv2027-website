// Screens for the projector: the film, the short-break card and a countdown.
export default function brand(main) {
  let full = null, timer = 0, hide = 0; const mins = main.querySelector('#mins'), out = main.querySelector('.cd output'), two = (n) => String(n).padStart(2, '0'), text = (s) => `${Math.floor(s / 60)}:${two(s % 60)}`;
  const len = () => Math.min(180, Math.max(1, Math.round(+mins.value) || 10)); mins.addEventListener('input', () => { out.textContent = text(len() * 60); });
  main.querySelectorAll('.scr video').forEach(v => { const b = v.closest('button'); b.addEventListener('pointerenter', () => v.play().catch(() => { })); b.addEventListener('pointerleave', () => v.pause()); });
  function close() { if (!full) return; full.remove(); full = null; clearInterval(timer); clearTimeout(hide); document.body.style.overflow = ''; if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); }
  function open(kind) {
    full = document.createElement('div'); full.className = 'full-scr'; full.tabIndex = -1; const src = { standby: 'standby', wait: 'wait', apart: 'apart-loop' }[kind];
    full.innerHTML = `${src ? `<video src="assets/film/${src}.mp4" autoplay muted loop playsinline></video>` : `<span class="n">${text(len() * 60)}</span><img class="lm" src="assets/brand/mark-white.png" alt="">`}<button>Close</button>`;
    document.body.append(full); document.body.style.overflow = 'hidden'; full.focus(); full.querySelector('button').addEventListener('click', close); full.addEventListener('pointermove', () => { full?.classList.add('mv'); clearTimeout(hide); hide = setTimeout(() => full?.classList.remove('mv'), 1800); });
    full.requestFullscreen?.().catch(() => { });
    if (!src) { const end = Date.now() + len() * 60e3, n = full.querySelector('.n'); timer = setInterval(() => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); n.textContent = text(s); if (!s) clearInterval(timer); }, 200); }
  }
  const click = (e) => { const b = e.target.closest('[data-screen]'); if (b) open(b.dataset.screen); }, key = (e) => { if (e.key === 'Escape') close(); }, fs = () => { if (!document.fullscreenElement && full) close(); };
  main.addEventListener('click', click); addEventListener('keydown', key); document.addEventListener('fullscreenchange', fs);
  return { stop() { close(); removeEventListener('keydown', key); document.removeEventListener('fullscreenchange', fs); } };
}
