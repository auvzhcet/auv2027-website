// The registration and application forms, and "tell me when it opens".
import { check, field } from './check.js';
const $ = (s, e) => e.querySelector(s), $$ = (s, e) => [...e.querySelectorAll(s)], esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const PREVIEW = /claude/.test(location.hostname), OFF = 'The form could not reach the server. Check your connection and try again. Nothing was lost.';
const keep = { get(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, drop(k) { try { localStorage.removeItem(k); } catch { } } };
async function post(d) { if (PREVIEW) return [0, { error: 'This is a private preview, so nothing is sent. The form works on the club’s site.' }]; try { const r = await fetch('api/entry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }); return [r.status, await r.json().catch(() => ({ error: OFF }))]; } catch { return [0, { error: OFF }]; } }
const wait = (b, on) => { b.toggleAttribute('data-busy', on); b.setAttribute('aria-disabled', on); };

export function notify(main) {
  for (const f of $$('.nt', main)) f.addEventListener('submit', async (e) => {
    e.preventDefault(); const i = f.elements.email, er = $('.er', f), b = $('button', f); if (b.hasAttribute('data-busy')) return;
    const [v, bad] = field({ type: 'email', req: true, max: 120 }, i.value); er.textContent = bad || ''; i.setAttribute('aria-invalid', !!bad); if (bad) { i.focus(); return; }
    wait(b, true); const [s, r] = await post({ kind: 'notify', website: f.elements.website.value, data: { email: v, about: f.dataset.about } }); wait(b, false);
    if (s === 200) f.innerHTML = `<p class="yes" role="status">Done. The club will write to ${esc(v)} once, when it opens.</p>`; else er.textContent = r.error || OFF;
  });
}

async function form(el, main) {
  const kind = el.dataset.kind, open = el.dataset.open === 'true', KEY = `auv-${kind}`, F = (await (await fetch('content/forms.json')).json())[kind], last = F.steps.length;
  const steps = $$('.sp', el), dots = $$('.st button', el), back = $('[data-back]', el), next = $('[data-next]', el), sendB = $('[data-send]', el), fe = $('.fe', el), all = F.steps.flatMap(s => s.f);
  let D = keep.get(KEY), at = 0; D.token ||= [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(36)).join('');
  const box = (id) => $(`[data-f="${id}"]`, el), pp = $('.pp', el);
  /* members */
  const row = (p = {}, i = 0) => { const d = document.createElement('div'); d.className = 'pm'; d.innerHTML = `<b></b><label>Name<input data-p="name" autocomplete="off" maxlength="80"></label><label>Course and year<input data-p="course" autocomplete="off" maxlength="80" placeholder="B.Tech Mechanical, 3rd"></label><button type="button" data-rm aria-label="Remove this member">Remove</button>`; $('[data-p=name]', d).value = p.name || ''; $('[data-p=course]', d).value = p.course || ''; return d; };
  const count = () => { const l = $$('.pm', pp); l.forEach((r, i) => { $('b', r).textContent = i ? `Member ${i + 1}` : 'Captain'; $('[data-rm]', r).hidden = l.length === 1; }); $('[data-add]', pp).hidden = l.length >= +pp.dataset.max; };
  if (pp) { const pl = $('.pl', pp); (D.people?.length ? D.people : [{}]).forEach(p => pl.append(row(p))); count();
    pp.addEventListener('click', (e) => { if (e.target.closest('[data-add]')) { const r = row(); pl.append(r); count(); $('input', r).focus(); save(); } const m = e.target.closest('[data-rm]'); if (m) { const r = m.closest('.pm'), n = r.nextElementSibling || r.previousElementSibling; r.remove(); count(); $('input', n)?.focus(); save(); } }); }
  /* values in, values out */
  const val = (f) => f.type === 'people' ? $$('.pm', pp).map(r => ({ name: $('[data-p=name]', r).value, course: $('[data-p=course]', r).value })) : f.type === 'chips' ? $(`input[name="${f.id}"]:checked`, el)?.value || '' : f.type === 'tick' ? $(`input[name="${f.id}"]`, el).checked : $(`[name="${f.id}"]`, el).value;
  for (const f of all) { const v = D[f.id]; if (v === undefined || f.type === 'people') continue; if (f.type === 'chips') { const r = $$(`input[name="${f.id}"]`, el).find(r => r.value === v); if (r) r.checked = true; } else if (f.type === 'tick') $(`input[name="${f.id}"]`, el).checked = v === true; else $(`[name="${f.id}"]`, el).value = v; }
  const gather = () => { for (const f of all) D[f.id] = val(f); return D; };
  let tm = 0; const save = () => { clearTimeout(tm); tm = setTimeout(() => { gather(); keep.set(KEY, D); points(); }, 200); };
  const show = (id, msg) => { const b = box(id); if (!b) return; $('.er', b).textContent = msg || ''; b.classList.toggle('bad', !!msg); $$('input,textarea', b).forEach(i => i.setAttribute('aria-invalid', !!msg)); };
  const test = (f) => { const [, e] = field(f, val(f)); show(f.id, e); return !e; };
  el.addEventListener('input', (e) => { save(); const b = e.target.closest('.bad'); if (b) test(all.find(f => f.id === b.dataset.f)); });
  el.addEventListener('focusout', (e) => { const b = e.target.closest('[data-f]'), f = b && all.find(f => f.id === b.dataset.f); if (f && f.type !== 'people' && f.type !== 'tick' && String(val(f)).trim() && !b.contains(e.relatedTarget)) test(f); });
  /* the points a vehicle would get at inspection */
  const note = $('.note', main); function points() { if (!note) return; const n = (k) => field({ type: 'number', min: 1, maxn: 1e4 }, D[k])[0], l = n('length'), w = n('width'), h = n('height'), kg = n('weight'), o = $('output', note), t = $('.mut', note); const okS = [l, w, h].every(x => typeof x === 'number'), okW = typeof kg === 'number'; if (!okS && !okW) { o.textContent = '0'; t.textContent = 'Give the size and weight of your vehicle to see what the edition 4.0 rules would score it.'; return; }
    const L = Math.max(l, w), W = Math.min(l, w), S = !okS ? 0 : L < 75 && W < 65 && h < 60 ? 20 : L < 100 && W < 75 && h < 69.9 ? 10 : 0, G = !okW ? 0 : kg <= 20 ? 20 : kg <= 28 ? 10 : 0; o.textContent = S + G;
    t.textContent = okW && kg > 35 ? 'Over 35 kg, a vehicle can’t take part.' : [okS ? `${S} for size.` : 'Add the size.', okW ? `${G} for weight.` : 'Add the weight.', okS && S < 20 ? 'Under 75 × 65 × 60 cm gets the full 20.' : '', okW && G < 20 ? 'Under 20 kg gets the full 20.' : ''].filter(Boolean).join(' '); }
  /* steps */
  const nice = (f, v) => f.type === 'people' ? (v || []).filter(p => p.name || p.course).map((p, i) => `${esc(p.name || 'No name')}${p.course ? `, ${esc(p.course)}` : ''}${i ? '' : ' (captain)'}`).join('<br>') : f.type === 'tick' ? (v ? 'Yes' : 'Not ticked') : v === '' || v === undefined ? '' : `${esc(v)}${f.unit ? ` ${f.unit}` : ''}`;
  function go(i, focus = true) {
    at = i; steps.forEach((s, j) => { s.hidden = j !== i; }); dots.forEach((d, j) => { j === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current'); });
    back.hidden = i === 0; next.hidden = i === last; sendB.hidden = i !== last; fe.textContent = '';
    if (i === last) { gather(); const { bad } = check(F, D); $('.rv', el).innerHTML = F.steps.map((s, k) => s.f.map(f => { const v = nice(f, D[f.id]); return `<div${bad[f.id] ? ' class="bad"' : ''}><dt>${f.l}</dt><dd>${v || '<span class="mut">Left empty</span>'}${bad[f.id] ? ` <button type="button" data-go="${k}">Fix it</button>` : ''}</dd></div>`; }).join('')).join(''); const n = Object.keys(bad).length; if (n && open) fe.textContent = n === 1 ? 'One answer still needs you.' : `${n} answers still need you.`; }
    if (focus) { const y = el.getBoundingClientRect().top; if (y < 0 || y > innerHeight * .6) scrollTo({ top: scrollY + y - 110, behavior: 'instant' }); $('h2', steps[i]).focus({ preventScroll: true }); }
  }
  el.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g) go(+g.dataset.go); });
  next.addEventListener('click', () => { const bad = F.steps[at].f.filter(f => !test(f)); if (bad.length && open) { const b = box(bad[0].id); $('input,textarea', b)?.focus(); return; } go(at + 1); });
  back.addEventListener('click', () => go(at - 1));
  let sure = 0; $('[data-clear]', el).addEventListener('click', (e) => { const b = e.currentTarget; if (!sure) { sure = setTimeout(() => { sure = 0; b.textContent = 'Clear them'; }, 4000); b.textContent = 'Press again to clear everything'; return; } clearTimeout(sure); sure = 0; clearTimeout(tm); keep.drop(KEY); el.reset(); D = { token: D.token }; if (pp) { $('.pl', pp).replaceChildren(row()); count(); } all.forEach(f => show(f.id, '')); b.textContent = 'Clear them'; points(); go(0); });
  el.addEventListener('submit', async (e) => {
    e.preventDefault(); if (at !== last) { next.click(); return; } if (!open || sendB.hasAttribute('data-busy')) return; gather(); const { bad } = check(F, D);
    if (Object.keys(bad).length) { const k = F.steps.findIndex(s => s.f.some(f => bad[f.id])); go(k); F.steps[k].f.forEach(test); $('.bad input, .bad textarea', steps[k])?.focus(); return; }
    wait(sendB, true); fe.textContent = ''; const { token, ...data } = D, [s, r] = await post({ kind, token, website: el.elements.website.value, data }); wait(sendB, false);
    if (s === 200) { clearTimeout(tm); keep.drop(KEY); el.hidden = true; if (note) note.hidden = true; const ok = $('.ok', main); $('.ref b', ok).textContent = r.ref; ok.hidden = false; ok.focus({ preventScroll: true }); ok.scrollIntoView({ block: 'center' }); return; }
    fe.textContent = r.error || OFF; if (r.bad) { const k = F.steps.findIndex(s => s.f.some(f => r.bad[f.id])); if (k >= 0) { go(k); Object.entries(r.bad).forEach(([id, m]) => show(id, m)); } }
  });
  points(); go(0, false);
}
export default function (main) { notify(main); const el = $('form.form', main); if (el) form(el, main).catch(e => { console.error(e); $('.fe', el).textContent = 'The form could not load. Reload the page to try again.'; }); }
