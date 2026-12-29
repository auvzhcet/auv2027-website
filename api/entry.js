// POST /api/entry: one registration, application or "tell me when it opens".
import { read, put, names, get, ready, hash, code, ip, send, body, KINDS } from '../lib/store.js';
import { check } from '../js/check.js';
const forms = read('forms'), site = read('site');
const recent = new Map(); // a light brake on one address sending again and again, per running copy of this function
const often = (k) => { const now = Date.now(), l = (recent.get(k) || []).filter(t => now - t < 600000); l.push(now); recent.set(k, l); if (recent.size > 2000) recent.clear(); return l.length > 8; };
export const isOpen = (kind, s = site) => kind === 'notify' || (kind === 'team' ? s.challenge.open : s.applications.open) === true;

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') { res.setHeader('allow', 'POST'); return send(res, 405, { error: 'Send this from the form.' }); }
    const from = req.headers.origin; if (from && new URL(from).host !== (req.headers['x-forwarded-host'] || req.headers.host)) return send(res, 403, { error: 'Send this from the form.' });
    let d; try { d = await body(req); } catch (e) { return send(res, e.message === 'big' ? 413 : 400, { error: 'That didn’t arrive in one piece. Try again.' }); }
    const kind = d?.kind; if (!KINDS.includes(kind)) return send(res, 400, { error: 'Send this from the form.' });
    if (d.website) return send(res, 200, { ok: true, ref: code() }); // a box people can't see; only robots fill it
    if (!isOpen(kind)) return send(res, 403, { error: kind === 'team' ? 'Registration isn’t open yet. Your draft stays on this device.' : 'Applications are closed right now. Your draft stays on this device.' });
    const { out, bad } = check(forms[kind], d.data); if (Object.keys(bad).length) return send(res, 422, { error: 'Some answers need another look.', bad });
    if (often(hash(ip(req)))) return send(res, 429, { error: 'That’s a lot in ten minutes. Wait a little and try again.' });
    if (!ready()) return send(res, 503, { error: `The form can’t save anything right now. Email ${site.email} instead.` });
    const season = kind === 'team' ? site.challenge.edition : kind === 'member' ? String(new Date().getFullYear()) : 'list', at = new Date().toISOString();
    if (kind === 'notify') { await put(`notify/list/${hash(`${out.about} ${out.email.toLowerCase()}`).slice(0, 24)}.json`, { ref: '', at, ...out }); return send(res, 200, { ok: true }); }
    // the same team, or the same person, sending again updates the entry they already have
    const who = hash(kind === 'team' ? `${out.team} ${out.college}`.toLowerCase().replace(/\W+/g, ' ') : out.email.toLowerCase()).slice(0, 16), dir = `${kind}/${season}/`;
    const had = (await names(dir)).find(n => n.startsWith(dir + who)), ref = had ? had.slice((dir + who).length + 1, -5) : code();
    const token = hash(String(d.token || code() + code()).slice(0, 80)); // the device that sent an entry can send it again to correct it
    if (had && (await get(had).catch(() => null))?.token !== token) return send(res, 409, { error: kind === 'team' ? `A team with this name from this college is already registered. To change it, email ${site.email}.` : `An application with this email is already in. To change it, email ${site.email}.` });
    await put(`${dir}${who}-${ref}.json`, { ref, at, token, ...out }); return send(res, 200, { ok: true, ref, again: !!had });
  } catch (e) { console.error('entry failed:', e?.message); return send(res, 500, { error: `Something broke on our side and nothing was saved. Try again, or email ${site.email}.` }); }
}
