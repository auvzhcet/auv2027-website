export default function events(main) {
  const chips = [...main.querySelectorAll('.chips button')], years = [...main.querySelectorAll('[data-y]')];
  chips.forEach(c => c.addEventListener('click', () => { chips.forEach(x => x.setAttribute('aria-pressed', x === c)); for (const y of years) { const l = [...y.querySelectorAll('.ev')], on = l.filter(e => c.dataset.k === 'all' || e.dataset.kind === c.dataset.k); l.forEach(e => { e.hidden = !on.includes(e); e.classList.toggle('first', e === on[0]); }); y.hidden = !on.length; } dispatchEvent(new Event('scroll')); }));
}
