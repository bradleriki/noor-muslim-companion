/* =============================================================
   Noor Worker: serves the app (static assets), the community
   ingredient API backed by Cloudflare D1, and the community feed
   (worker/social.js, D1 + R2 for photos).

   GET  /api/community/:code?device=…      entries for a barcode
   POST /api/community/:code               { device, text, name }  submit a list
   POST /api/community/:code/vote          { device, entryId, kind: confirm|report }

   No accounts and no personal data: a phone is identified only by a
   random id it generates itself; IP addresses are hashed per day and
   used solely for rate limiting.
   ============================================================= */
import { validGtin, upcEToUpcA } from '../src/barcode.js';
import { handleSocial } from './social.js';

const MAX_TEXT = 3000;
const MAX_NAME = 120;
const WRITES_PER_DAY = 40;      // per IP address
const HIDE_AFTER_REPORTS = 3;   // hidden once reports >= 3 and reports >= confirms

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});

// Same product, different forms (UPC-A 0123…, EAN-13 00123…) share one key.
export function canonCode(raw) {
  const code = String(raw || '').replace(/\D/g, '');
  if (!(validGtin(code) || (code.length === 8 && upcEToUpcA(code)))) return null;
  if (code.length === 8) return code;
  return code.replace(/^0+/, '') || null;
}

export function normText(text) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, ' ').trim();
}

const cleanText = (s, max) => String(s || '')
  .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
  .replace(/[ \t]+/g, ' ')
  .trim()
  .slice(0, max);

const validDevice = d => typeof d === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(d);

async function sha256(s) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function rateLimited(env, request) {
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const key = (await sha256(`noor:${day}:${ip}`)).slice(0, 32);
  const row = await env.DB.prepare(
    `INSERT INTO rate (key, day, n) VALUES (?1, ?2, 1)
     ON CONFLICT(key) DO UPDATE SET n = n + 1 RETURNING n`
  ).bind(key, day).first();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM rate WHERE day < ?1').bind(day).run();
  return row.n > WRITES_PER_DAY;
}

async function listEntries(env, code, device) {
  const { results } = await env.DB.prepare(
    `SELECT id, text, name, confirms, reports, updated_at FROM entries
     WHERE code = ?1 AND NOT (reports >= ?2 AND reports >= confirms) AND confirms > 0
     ORDER BY confirms DESC, reports ASC, updated_at DESC LIMIT 10`
  ).bind(code, HIDE_AFTER_REPORTS).all();
  let confirmed = null;
  const reported = [];
  if (validDevice(device)) {
    const { results: votes } = await env.DB.prepare('SELECT entry_id, kind FROM votes WHERE code = ?1 AND device = ?2')
      .bind(code, device).all();
    for (const v of votes) {
      if (v.kind === 'confirm') confirmed = v.entry_id;
      else reported.push(v.entry_id);
    }
  }
  return {
    code,
    entries: results.map(r => ({
      id: r.id, text: r.text, name: r.name, confirms: r.confirms, reports: r.reports, updatedAt: r.updated_at
    })),
    confirmed,
    reported
  };
}

// A phone confirms at most one entry per product (confirming another moves it),
// and can report any entry. Confirming and reporting the same entry are exclusive.
async function castVote(env, code, device, entryId, kind) {
  const now = Date.now();
  const { results: mine } = await env.DB.prepare('SELECT entry_id, kind FROM votes WHERE code = ?1 AND device = ?2')
    .bind(code, device).all();
  if (mine.some(v => v.entry_id === entryId && v.kind === kind)) return;
  const col = k => (k === 'confirm' ? 'confirms' : 'reports');
  const remove = mine.filter(v => v.entry_id === entryId || (kind === 'confirm' && v.kind === 'confirm'));
  const stmts = [];
  for (const v of remove) {
    stmts.push(env.DB.prepare('DELETE FROM votes WHERE entry_id = ?1 AND device = ?2').bind(v.entry_id, device));
    stmts.push(env.DB.prepare(`UPDATE entries SET ${col(v.kind)} = MAX(0, ${col(v.kind)} - 1) WHERE id = ?1`).bind(v.entry_id));
  }
  stmts.push(env.DB.prepare('INSERT INTO votes (entry_id, device, code, kind, created_at) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(entryId, device, code, kind, now));
  stmts.push(kind === 'confirm'
    ? env.DB.prepare('UPDATE entries SET confirms = confirms + 1, updated_at = ?2 WHERE id = ?1').bind(entryId, now)
    : env.DB.prepare('UPDATE entries SET reports = reports + 1 WHERE id = ?1').bind(entryId));
  await env.DB.batch(stmts);
}

async function handleApi(request, env, url, ctx) {
  if (!url.pathname.startsWith('/api/community/')) {
    const social = await handleSocial(request, env, url, ctx);
    return social || json({ error: 'Not found' }, 404);
  }
  const m = url.pathname.match(/^\/api\/community\/(\d{6,14})(\/vote)?\/?$/);
  if (!m) return json({ error: 'Not found' }, 404);
  const code = canonCode(m[1]);
  if (!code) return json({ error: 'Invalid barcode' }, 400);

  if (request.method === 'GET' && !m[2]) {
    return json(await listEntries(env, code, url.searchParams.get('device')));
  }
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
  if (!body || !validDevice(body.device)) return json({ error: 'Missing device id' }, 400);
  if (await rateLimited(env, request)) return json({ error: 'Too many submissions today. Try again tomorrow.' }, 429);

  if (m[2]) {
    const entryId = Number(body.entryId);
    const kind = body.kind;
    if (!Number.isInteger(entryId) || !['confirm', 'report'].includes(kind)) return json({ error: 'Bad vote' }, 400);
    const exists = await env.DB.prepare('SELECT id FROM entries WHERE id = ?1 AND code = ?2').bind(entryId, code).first();
    if (!exists) return json({ error: 'Entry not found' }, 404);
    await castVote(env, code, body.device, entryId, kind);
    return json(await listEntries(env, code, body.device));
  }

  const text = cleanText(body.text, MAX_TEXT);
  const name = cleanText(body.name, MAX_NAME);
  const norm = normText(text);
  if (norm.replace(/[^\p{L}]/gu, '').length < 3) return json({ error: 'Ingredient list is too short' }, 400);
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO entries (code, text, norm, name, confirms, reports, created_at, updated_at)
     VALUES (?1, ?2, ?3, ?4, 0, 0, ?5, ?5)
     ON CONFLICT(code, norm) DO UPDATE SET name = CASE WHEN entries.name = '' THEN excluded.name ELSE entries.name END`
  ).bind(code, text, norm, name, now).run();
  const entry = await env.DB.prepare('SELECT id FROM entries WHERE code = ?1 AND norm = ?2').bind(code, norm).first();
  await castVote(env, code, body.device, entry.id, 'confirm');
  return json(await listEntries(env, code, body.device));
}

// The Android/iOS app loads its pages from https://localhost (Capacitor), so allow it.
const APP_ORIGINS = ['https://localhost', 'capacitor://localhost', 'http://localhost'];

function withCors(response, request) {
  const origin = request.headers.get('Origin');
  if (!origin || !APP_ORIGINS.includes(origin)) return response;
  const r = new Response(response.body, response);
  r.headers.set('Access-Control-Allow-Origin', origin);
  r.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  r.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  r.headers.set('Access-Control-Max-Age', '86400');
  r.headers.append('Vary', 'Origin');
  return r;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      if (request.method === 'OPTIONS') return withCors(new Response(null, { status: 204 }), request);
      try {
        return withCors(await handleApi(request, env, url, ctx), request);
      } catch (e) {
        console.error('api error', e && e.stack);
        return withCors(json({ error: 'Server error' }, 500), request);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
