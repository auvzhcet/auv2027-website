// Entries are kept one file each in the club's private Vercel Blob store. Nothing here can be reached without the key.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const read = (n) => JSON.parse(fs.readFileSync(path.join(root, 'content', `${n}.json`), 'utf8'));
export const KINDS = ['team', 'member', 'notify'];
const LOCAL = !process.env.BLOB_READ_WRITE_TOKEN && process.env.ENTRIES_DIR; // for trying the forms on your own computer
const blob = () => import('@vercel/blob');
export const ready = () => !!(process.env.BLOB_READ_WRITE_TOKEN || LOCAL);
export async function put(name, data) { const body = JSON.stringify(data); if (LOCAL) { const f = path.join(LOCAL, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body); return; } await (await blob()).put(name, body, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' }); }
export async function names(prefix) { if (LOCAL) { const l = fs.existsSync(LOCAL) ? fs.readdirSync(LOCAL, { recursive: true }) : []; return l.map(f => f.split(path.sep).join('/')).filter(f => f.startsWith(prefix) && f.endsWith('.json')); } const { list } = await blob(), out = []; let cursor; do { const r = await list({ prefix, cursor, limit: 1000 }); out.push(...r.blobs.map(b => b.pathname)); cursor = r.hasMore ? r.cursor : null; } while (cursor); return out; }
export async function get(name) { if (LOCAL) return JSON.parse(fs.readFileSync(path.join(LOCAL, name), 'utf8')); const r = await (await blob()).get(name, { access: 'private', useCache: false }); return r && r.stream ? new Response(r.stream).json() : null; }
export async function remove(name) { if (LOCAL) { fs.rmSync(path.join(LOCAL, name), { force: true }); return; } await (await blob()).del(name); }
export const hash = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
// Same time whether the key is nearly right or all wrong. The key itself is only ever in the ORGANISER_KEY setting on Vercel.
export function allowed(req) { const want = process.env.ORGANISER_KEY || '', got = String(req.headers.authorization || '').replace(/^Bearer /, ''); if (want.length < 12) return null; return crypto.timingSafeEqual(Buffer.from(hash(want)), Buffer.from(hash(got))); }
export const code = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = crypto.randomBytes(5); return [...b].map(x => A[x % A.length]).join(''); };
export const ip = (req) => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'none';
export function send(res, status, data) { res.statusCode = status; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(data)); }
export async function body(req, max = 40000) { if (req.body !== undefined) { const b = typeof req.body === 'string' ? JSON.parse(req.body) : Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString('utf8')) : req.body; if (JSON.stringify(b).length > max) throw new Error('big'); return b; } let s = ''; for await (const c of req) { s += c; if (s.length > max) throw new Error('big'); } return JSON.parse(s || '{}'); }
