// The organisers' side. GET /api/desk?kind=team lists entries, DELETE /api/desk?name=... removes one. Both need the key.
import { names, get, remove, allowed, ready, send, KINDS, hash, ip } from '../lib/store.js';
const tries = new Map();
export default async function handler(req, res) {
  try {
    const ok = allowed(req); if (ok === null) return send(res, 503, { error: 'No key has been set yet. Add ORGANISER_KEY, at least 12 characters, in the project’s settings on Vercel, then deploy again.' });
    const k = hash(ip(req)), now = Date.now(), l = (tries.get(k) || []).filter(t => now - t < 900000); if (l.length > 9) return send(res, 429, { error: 'Too many wrong keys. Try again in 15 minutes.' });
    if (!ok) { l.push(now); tries.set(k, l); if (tries.size > 2000) tries.clear(); return send(res, 401, { error: 'That key isn’t right.' }); }
    if (!ready()) return send(res, 503, { error: 'The store for entries isn’t connected.' });
    const q = new URL(req.url, 'http://x').searchParams;
    if (req.method === 'DELETE') { const n = q.get('name') || ''; if (!/^(team|member|notify)\/[\w.-]+\/[\w-]+\.json$/.test(n)) return send(res, 400, { error: 'No such entry.' }); await remove(n); return send(res, 200, { ok: true }); }
    if (req.method !== 'GET') return send(res, 405, { error: 'Not possible.' });
    const kind = q.get('kind'); if (!KINDS.includes(kind)) return send(res, 400, { error: 'No such list.' });
    const all = await names(`${kind}/`), out = []; for (let i = 0; i < all.length; i += 20) out.push(...await Promise.all(all.slice(i, i + 20).map(async n => { try { const { token, ...e } = await get(n); return { ...e, _name: n, _season: n.split('/')[1] }; } catch { return { _name: n, _season: n.split('/')[1], at: '', error: 'Could not be read' }; } })));
    return send(res, 200, { ok: true, entries: out.sort((a, b) => String(b.at).localeCompare(String(a.at))) });
  } catch (e) { console.error('desk failed:', e?.message); return send(res, 500, { error: 'The list could not be loaded. Try again.' }); }
}
