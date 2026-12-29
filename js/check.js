// Checks one form entry against content/forms.json. The page and the server run this same file.
const clean = (v) => String(v ?? '').normalize('NFC').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\ufeff]/g, '').trim();
export function field(f, raw) {
  if (f.type === 'tick') return raw === true || raw === 'on' ? [true] : [false, f.req ? 'Tick this to go on.' : ''];
  if (f.type === 'people') {
    const l = (Array.isArray(raw) ? raw : []).slice(0, 20).map(p => ({ name: clean(p?.name).slice(0, 80), course: clean(p?.course).slice(0, 80) })).filter(p => p.name || p.course);
    if (l.length > f.max) return [l, `At most ${f.max} members.`];
    if (!l.length) return [l, f.req ? 'Add at least the captain.' : ''];
    const i = l.findIndex(p => !p.name || !p.course); if (i >= 0) return [l, `Member ${i + 1} needs a name, and a course and year.`];
    const n = l.map(p => p.name.toLowerCase()), d = n.findIndex((x, j) => n.indexOf(x) !== j); return d >= 0 ? [l, `${l[d].name} is there twice.`] : [l];
  }
  const v = clean(raw); if (!v) return ['', f.req ? (f.type === 'chips' || f.type === 'pick' ? 'Choose one.' : 'This one is needed.') : ''];
  if (f.max && v.length > f.max) return [v, `${v.length - f.max} characters too long.`];
  if (f.type === 'email') return /^[^\s@<>"',;]+@[^\s@<>"',;.]+(\.[^\s@<>"',;.]+)+$/.test(v) ? [v] : [v, 'This doesn’t look like an email address.'];
  if (f.type === 'tel') { const d = v.replace(/\D/g, ''); return /^[+\d][\d\s()-]*$/.test(v) && d.length >= 10 && d.length <= 15 ? [v] : [v, 'A phone number has 10 to 15 digits.']; }
  if (f.type === 'url') { let u; try { u = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`); } catch { return [v, 'This doesn’t look like a link.']; } return /^https?:$/.test(u.protocol) && /\.[a-z]{2,}$/i.test(u.hostname) ? [u.href] : [v, 'This doesn’t look like a link.']; }
  if (f.type === 'number') { const n = Number(v.replace(',', '.')); if (!Number.isFinite(n)) return [v, 'Numbers only.']; return n < f.min || n > f.maxn ? [n, `Between ${f.min} and ${f.maxn}.`] : [n]; }
  if (f.type === 'chips' || f.type === 'pick') return f.o.includes(v) ? [v] : [v, 'Choose one.'];
  return [v];
}
export function check(form, data) { const out = {}, bad = {}; for (const s of form.steps) for (const f of s.f) { const [v, e] = field(f, data?.[f.id]); if (v !== '' && v !== undefined) out[f.id] = v; if (e) bad[f.id] = e; } return { out, bad }; }
