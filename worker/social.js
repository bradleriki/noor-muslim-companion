/* =============================================================
   Noor community feed API (Cloudflare D1 + R2).

   Accounts:  POST /api/auth/signup  { username, password, displayName, agree, age13 }
              POST /api/auth/login   { username, password }
              POST /api/auth/logout
              GET|PATCH|DELETE /api/me
   Feed:      GET  /api/feed?topic=&following=1&user=&before=
              POST /api/posts            multipart: text, topic, image?
              GET|DELETE /api/posts/:id
              POST /api/posts/:id/like   { on }
              POST /api/posts/:id/comments { text }
              DELETE /api/comments/:id
   People:    GET  /api/users/:username
              POST /api/users/:username/follow { on }
              POST /api/users/:username/block  { on }
   Safety:    POST /api/report { kind: post|comment|user, id, reason }
              GET  /api/admin/reports, POST /api/admin/action { kind, id, action }
   Photos:    GET  /api/img/:key

   Passwords are stored as salted PBKDF2 hashes; sign-in tokens only as SHA-256
   hashes. IP addresses are never stored, only hashed into rate-limit counters.
   ============================================================= */

import { queueAlert } from './alerts.js';

export const TOPICS = ['reminder', 'quran', 'dua', 'hadith', 'question', 'halal', 'ramadan', 'general'];
export const REPORT_REASONS = ['spam', 'offensive', 'harassment', 'misinformation', 'inappropriate', 'other'];
const HOLD_AFTER_REPORTS = 3;            // distinct reporters before a post or comment is held for review
const NEW_ACCOUNT_DAYS = 7;              // photos from accounts younger than this wait for a moderator
export const NEW_PHOTO_REASON = 'new-photo';
export const holdsPhoto = (user, now = Date.now()) =>
  !user.is_admin && now - Number(user.created_at || 0) < NEW_ACCOUNT_DAYS * 24 * 3600 * 1000;
const SESSION_DAYS = 90;
const MAX_POST = 1000;
const MAX_COMMENT = 500;
const MAX_BIO = 160;
const MAX_IMAGE = 2 * 1024 * 1024;
const PAGE = 20;
const PBKDF2_ITERATIONS = 100000;

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
});
const fail = (status, error) => json({ error }, status);

/* ---------------- helpers ---------------- */
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const randomHex = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function sha256(s) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}
async function hashPassword(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16)));
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS }, key, 256));
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export const cleanText = (s, max) => String(s || '')
  .replace(/\r\n?/g, '\n')
  .replace(/[\u0000-\u0009\u000b-\u001f\u007f‪-‮⁦-⁩]/g, '')
  .replace(/[ \t]+/g, ' ')
  .replace(/\n{3,}/g, '\n\n')
  .trim()
  .slice(0, max);
export const validUsername = u => typeof u === 'string' && /^[A-Za-z0-9_.]{3,20}$/.test(u) && !/^\.|\.$|\.\./.test(u);

// A short list of slurs and obscenities that are never allowed; reports and moderators handle the rest.
const BLOCKED_WORDS = ['fuck', 'fucking', 'cunt', 'nigger', 'nigga', 'faggot', 'retard', 'whore', 'slut', 'kafir dog', 'motherfucker', 'bitch'];
export function hasBlockedWords(text) {
  const t = ` ${String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return BLOCKED_WORDS.some(w => t.includes(` ${w} `));
}

async function limited(env, name, who, max, perHour = false) {
  const now = new Date().toISOString();
  const window = perHour ? now.slice(0, 13) : now.slice(0, 10);
  const key = (await sha256(`noor:${name}:${window}:${who}`)).slice(0, 32);
  const row = await env.DB.prepare(
    `INSERT INTO limits (key, window, n) VALUES (?1, ?2, 1)
     ON CONFLICT(key) DO UPDATE SET n = n + 1 RETURNING n`
  ).bind(key, window).first();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM limits WHERE window < ?1').bind(now.slice(0, 10)).run();
  return row.n > max;
}
const ipOf = request => request.headers.get('CF-Connecting-IP') || 'local';

async function readJson(request) {
  try { return (await request.json()) || {}; } catch { return {}; }
}

const meOf = u => ({ id: u.id, username: u.username, displayName: u.display_name, bio: u.bio, isAdmin: !!u.is_admin });

async function currentUser(env, request) {
  const auth = request.headers.get('Authorization') || '';
  const m = auth.match(/^Bearer ([a-f0-9]{64})$/);
  if (!m) return null;
  const row = await env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?1 AND s.expires_at > ?2`
  ).bind(await sha256(m[1]), Date.now()).first();
  if (!row || row.banned) return null;
  return row;
}

async function newSession(env, userId) {
  const token = randomHex(32);
  const now = Date.now();
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)')
    .bind(await sha256(token), userId, now, now + SESSION_DAYS * 864e5).run();
  return token;
}

function imageUrl(origin, key) {
  return key ? `${origin}/api/img/${key}` : null;
}

function sniffImage(bytes) {
  const b = new Uint8Array(bytes.slice(0, 12));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return ['png', 'image/png'];
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return ['webp', 'image/webp'];
  return null;
}

/* ---------------- posts ---------------- */
const POST_COLS = `p.id, p.topic, p.text, p.image_key, p.likes, p.comments, p.created_at, p.user_id,
  u.username, u.display_name`;

function shapePost(r, origin, me, likedSet) {
  return {
    id: r.id,
    topic: r.topic,
    text: r.text,
    image: imageUrl(origin, r.image_key),
    likes: r.likes,
    comments: r.comments,
    createdAt: r.created_at,
    liked: likedSet ? likedSet.has(r.id) : false,
    mine: !!me && me.id === r.user_id,
    author: { username: r.username, displayName: r.display_name }
  };
}

// Content from people you've blocked, or who have blocked you, is left out.
const BLOCK_FILTER = `AND p.user_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = ?1)
  AND p.user_id NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id = ?1)`;

async function likedSetFor(env, me, ids) {
  if (!me || !ids.length) return new Set();
  const { results } = await env.DB.prepare(
    `SELECT post_id FROM likes WHERE user_id = ?1 AND post_id IN (${ids.map(() => '?').join(',')})`
  ).bind(me.id, ...ids).all();
  return new Set(results.map(r => r.post_id));
}

async function feed(env, url, me) {
  const topic = url.searchParams.get('topic');
  const following = url.searchParams.get('following') === '1';
  const username = url.searchParams.get('user');
  const before = Number(url.searchParams.get('before')) || 0;
  const where = ['p.hidden = 0', 'u.banned = 0'];
  const args = [me ? me.id : 0];
  if (topic && TOPICS.includes(topic)) { args.push(topic); where.push(`p.topic = ?${args.length}`); }
  if (before > 0) { args.push(before); where.push(`p.id < ?${args.length}`); }
  if (username) { args.push(username); where.push(`u.username = ?${args.length}`); }
  if (following) {
    if (!me) return { posts: [], more: false };
    where.push('p.user_id IN (SELECT followee_id FROM follows WHERE follower_id = ?1)');
  }
  const { results } = await env.DB.prepare(
    `SELECT ${POST_COLS} FROM posts p JOIN users u ON u.id = p.user_id
     WHERE ${where.join(' AND ')} ${BLOCK_FILTER}
     ORDER BY p.id DESC LIMIT ${PAGE + 1}`
  ).bind(...args).all();
  const page = results.slice(0, PAGE);
  const liked = await likedSetFor(env, me, page.map(r => r.id));
  return { posts: page.map(r => shapePost(r, url.origin, me, liked)), more: results.length > PAGE };
}

async function getPost(env, id, me, origin, includeHidden = false) {
  const r = await env.DB.prepare(
    `SELECT ${POST_COLS}, p.hidden FROM posts p JOIN users u ON u.id = p.user_id
     WHERE p.id = ?2 AND u.banned = 0 ${includeHidden ? '' : 'AND p.hidden = 0'} ${BLOCK_FILTER}`
  ).bind(me ? me.id : 0, id).first();
  if (!r) return null;
  const liked = await likedSetFor(env, me, [r.id]);
  return shapePost(r, origin, me, liked);
}

async function commentsFor(env, postId, me) {
  const { results } = await env.DB.prepare(
    `SELECT c.id, c.text, c.created_at, c.user_id, u.username, u.display_name
     FROM comments c JOIN users u ON u.id = c.user_id
     WHERE c.post_id = ?2 AND c.hidden = 0 AND u.banned = 0
       AND c.user_id NOT IN (SELECT blocked_id FROM blocks WHERE blocker_id = ?1)
       AND c.user_id NOT IN (SELECT blocker_id FROM blocks WHERE blocked_id = ?1)
     ORDER BY c.id ASC LIMIT 300`
  ).bind(me ? me.id : 0, postId).all();
  return results.map(c => ({
    id: c.id, text: c.text, createdAt: c.created_at, mine: !!me && me.id === c.user_id,
    author: { username: c.username, displayName: c.display_name }
  }));
}

async function createPost(env, request, me, origin, ctx) {
  let form;
  try { form = await request.formData(); } catch { return fail(400, 'Bad form'); }
  const text = cleanText(form.get('text'), MAX_POST);
  const topic = TOPICS.includes(form.get('topic')) ? form.get('topic') : 'general';
  const image = form.get('image');
  const hasImage = image && typeof image === 'object' && image.size > 0;
  if (!text && !hasImage) return fail(400, 'Write something or add a photo.');
  if (hasBlockedWords(text)) return fail(400, 'Please keep it respectful: that wording isn’t allowed in Noor.');
  if (await limited(env, 'post', me.id, 20)) return fail(429, 'You’ve posted a lot today. Try again tomorrow.');
  let key = null;
  if (hasImage) {
    if (image.size > MAX_IMAGE) return fail(400, 'That photo is too large (2 MB max).');
    const bytes = await image.arrayBuffer();
    const kind = sniffImage(bytes);
    if (!kind) return fail(400, 'Photos must be JPEG, PNG or WebP.');
    key = `p/${me.id}/${Date.now().toString(36)}${randomHex(6)}.${kind[0]}`;
    await env.IMAGES.put(key, bytes, { httpMetadata: { contentType: kind[1] } });
  }
  // A photo from a new account waits in the moderation queue until it's approved.
  const held = !!key && holdsPhoto(me);
  const row = await env.DB.prepare(
    'INSERT INTO posts (user_id, topic, text, image_key, hidden, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) RETURNING id'
  ).bind(me.id, topic, text, key, held ? 1 : 0, Date.now()).first();
  if (held) {
    await env.DB.prepare(
      'INSERT OR IGNORE INTO reports (kind, target_id, reporter_id, reason, created_at) VALUES (?1, ?2, 0, ?3, ?4)'
    ).bind('post', row.id, NEW_PHOTO_REASON, Date.now()).run();
    queueAlert(env, ctx, 'Noor: a photo is waiting for approval',
      `@${me.username} (a new account) posted a photo. It stays hidden until a moderator approves it.\n\n${text ? `Text: ${text.slice(0, 300)}\n\n` : ''}Open Ummah, then Moderation, to review it.`);
    return json({ post: null, held: true });
  }
  return json({ post: await getPost(env, row.id, me, origin) });
}

async function deletePostFully(env, postId) {
  const p = await env.DB.prepare('SELECT image_key FROM posts WHERE id = ?1').bind(postId).first();
  if (p && p.image_key) { try { await env.IMAGES.delete(p.image_key); } catch {} }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM posts WHERE id = ?1').bind(postId),
    env.DB.prepare('DELETE FROM comments WHERE post_id = ?1').bind(postId),
    env.DB.prepare('DELETE FROM likes WHERE post_id = ?1').bind(postId),
    env.DB.prepare("UPDATE reports SET resolved = 1 WHERE kind = 'post' AND target_id = ?1").bind(postId)
  ]);
}

/* ---------------- people ---------------- */
async function profile(env, username, me) {
  const u = await env.DB.prepare('SELECT * FROM users WHERE username = ?1 AND banned = 0').bind(username).first();
  if (!u) return null;
  const [posts, followers, following, rel] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n FROM posts WHERE user_id = ?1 AND hidden = 0').bind(u.id),
    env.DB.prepare('SELECT COUNT(*) AS n FROM follows WHERE followee_id = ?1').bind(u.id),
    env.DB.prepare('SELECT COUNT(*) AS n FROM follows WHERE follower_id = ?1').bind(u.id),
    env.DB.prepare(
      `SELECT
         EXISTS(SELECT 1 FROM follows WHERE follower_id = ?1 AND followee_id = ?2) AS following,
         EXISTS(SELECT 1 FROM blocks WHERE blocker_id = ?1 AND blocked_id = ?2) AS blocked,
         EXISTS(SELECT 1 FROM blocks WHERE blocker_id = ?2 AND blocked_id = ?1) AS blocksMe`
    ).bind(me ? me.id : 0, u.id)
  ]);
  const r = rel.results[0];
  return {
    username: u.username,
    displayName: u.display_name,
    bio: u.bio,
    joined: u.created_at,
    posts: posts.results[0].n,
    followers: followers.results[0].n,
    following: following.results[0].n,
    isMe: !!me && me.id === u.id,
    followedByMe: !!r.following,
    blockedByMe: !!r.blocked,
    unavailable: !!r.blocksMe
  };
}

async function deleteAccount(env, userId) {
  const { results } = await env.DB.prepare('SELECT id FROM posts WHERE user_id = ?1').bind(userId).all();
  for (const p of results) await deletePostFully(env, p.id);
  // Comment and like counts on other people's posts are kept in step.
  await env.DB.batch([
    env.DB.prepare(`UPDATE posts SET comments = MAX(0, comments - (SELECT COUNT(*) FROM comments c WHERE c.post_id = posts.id AND c.user_id = ?1))
                    WHERE id IN (SELECT post_id FROM comments WHERE user_id = ?1)`).bind(userId),
    env.DB.prepare(`UPDATE posts SET likes = MAX(0, likes - 1) WHERE id IN (SELECT post_id FROM likes WHERE user_id = ?1)`).bind(userId),
    env.DB.prepare('DELETE FROM comments WHERE user_id = ?1').bind(userId),
    env.DB.prepare('DELETE FROM likes WHERE user_id = ?1').bind(userId),
    env.DB.prepare('DELETE FROM follows WHERE follower_id = ?1 OR followee_id = ?1').bind(userId),
    env.DB.prepare('DELETE FROM blocks WHERE blocker_id = ?1 OR blocked_id = ?1').bind(userId),
    env.DB.prepare('DELETE FROM reports WHERE reporter_id = ?1').bind(userId),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ?1').bind(userId),
    env.DB.prepare('DELETE FROM users WHERE id = ?1').bind(userId)
  ]);
}

/* ---------------- moderation ---------------- */
async function report(env, me, body, ctx) {
  const kind = body.kind;
  let id = Number(body.id);
  if (kind === 'user' && !Number.isInteger(id) && validUsername(body.username)) {
    const u = await env.DB.prepare('SELECT id FROM users WHERE username = ?1').bind(body.username).first();
    if (!u) return fail(404, 'User not found');
    id = u.id;
  }
  if (kind === 'user' && id === me.id) return fail(400, 'That’s you');
  const reason = REPORT_REASONS.includes(body.reason) ? body.reason : 'other';
  if (!['post', 'comment', 'user'].includes(kind) || !Number.isInteger(id)) return fail(400, 'Bad report');
  if (await limited(env, 'report', me.id, 50)) return fail(429, 'Too many reports today.');
  const ins = await env.DB.prepare(
    'INSERT OR IGNORE INTO reports (kind, target_id, reporter_id, reason, created_at) VALUES (?1, ?2, ?3, ?4, ?5)'
  ).bind(kind, id, me.id, reason, Date.now()).run();
  let heldNow = false;
  if (ins.meta.changes && kind !== 'user') {
    const table = kind === 'post' ? 'posts' : 'comments';
    const after = await env.DB.prepare(
      `UPDATE ${table} SET reports = reports + 1,
         hidden = CASE WHEN hidden = 0 AND reports + 1 >= ?2 THEN 1 ELSE hidden END
       WHERE id = ?1 RETURNING reports, hidden`
    ).bind(id, HOLD_AFTER_REPORTS).first();
    heldNow = !!after && after.hidden === 1 && after.reports === HOLD_AFTER_REPORTS;
  }
  if (ins.meta.changes) {
    queueAlert(env, ctx,
      heldNow ? `Noor: a ${kind} was hidden after ${HOLD_AFTER_REPORTS} reports` : `Noor: a ${kind} was reported`,
      `@${me.username} reported a ${kind} as "${reason}".${heldNow ? ` It's now hidden until a moderator decides.` : ''}\n\nOpen Ummah, then Moderation, to review it.`);
  }
  return json({ ok: true });
}

async function adminReports(env, origin) {
  const { results } = await env.DB.prepare(
    `SELECT kind, target_id, COUNT(*) AS n, GROUP_CONCAT(reason) AS reasons, MAX(created_at) AS last
     FROM reports WHERE resolved = 0 GROUP BY kind, target_id ORDER BY last DESC LIMIT 100`
  ).all();
  const items = [];
  for (const r of results) {
    let target = null;
    if (r.kind === 'post') {
      const p = await env.DB.prepare(
        `SELECT p.id, p.text, p.topic, p.image_key, p.hidden, p.created_at, u.username, u.display_name, u.id AS uid, u.banned
         FROM posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?1`).bind(r.target_id).first();
      if (p) target = { id: p.id, text: p.text, topic: p.topic, image: imageUrl(origin, p.image_key), hidden: p.hidden, createdAt: p.created_at, author: { username: p.username, displayName: p.display_name, banned: !!p.banned } };
    } else if (r.kind === 'comment') {
      const c = await env.DB.prepare(
        `SELECT c.id, c.text, c.hidden, c.created_at, c.post_id, u.username, u.display_name, u.banned
         FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?1`).bind(r.target_id).first();
      if (c) target = { id: c.id, text: c.text, hidden: c.hidden, postId: c.post_id, createdAt: c.created_at, author: { username: c.username, displayName: c.display_name, banned: !!c.banned } };
    } else {
      const u = await env.DB.prepare('SELECT id, username, display_name, bio, banned FROM users WHERE id = ?1').bind(r.target_id).first();
      if (u) target = { id: u.id, text: u.bio, author: { username: u.username, displayName: u.display_name, banned: !!u.banned } };
    }
    if (!target) {
      await env.DB.prepare('UPDATE reports SET resolved = 1 WHERE kind = ?1 AND target_id = ?2').bind(r.kind, r.target_id).run();
      continue;
    }
    items.push({ kind: r.kind, id: r.target_id, count: r.n, reasons: [...new Set(String(r.reasons).split(','))], target });
  }
  return json({ reports: items });
}

async function adminAction(env, body) {
  const { kind, action } = body;
  const id = Number(body.id);
  if (!['post', 'comment', 'user'].includes(kind) || !Number.isInteger(id)) return fail(400, 'Bad request');
  const resolve = env.DB.prepare('UPDATE reports SET resolved = 1 WHERE kind = ?1 AND target_id = ?2').bind(kind, id);
  const authorOf = async () => {
    if (kind === 'user') return id;
    const row = await env.DB.prepare(`SELECT user_id FROM ${kind === 'post' ? 'posts' : 'comments'} WHERE id = ?1`).bind(id).first();
    return row && row.user_id;
  };
  if (action === 'dismiss') {
    const stmts = [resolve];
    if (kind !== 'user') stmts.push(env.DB.prepare(`UPDATE ${kind === 'post' ? 'posts' : 'comments'} SET hidden = 0, reports = 0 WHERE id = ?1 AND hidden = 1`).bind(id));
    await env.DB.batch(stmts);
  } else if (action === 'remove' && kind === 'post') {
    await deletePostFully(env, id);
  } else if (action === 'remove' && kind === 'comment') {
    const c = await env.DB.prepare('SELECT post_id FROM comments WHERE id = ?1').bind(id).first();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM comments WHERE id = ?1').bind(id),
      ...(c ? [env.DB.prepare('UPDATE posts SET comments = MAX(0, comments - 1) WHERE id = ?1').bind(c.post_id)] : []),
      resolve
    ]);
  } else if (action === 'ban') {
    const uid = await authorOf();
    if (!uid) return fail(404, 'Not found');
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET banned = 1 WHERE id = ?1 AND is_admin = 0').bind(uid),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?1').bind(uid),
      env.DB.prepare("UPDATE reports SET resolved = 1 WHERE (kind = 'user' AND target_id = ?1) OR (kind = 'post' AND target_id IN (SELECT id FROM posts WHERE user_id = ?1)) OR (kind = 'comment' AND target_id IN (SELECT id FROM comments WHERE user_id = ?1))").bind(uid),
      resolve
    ]);
  } else if (action === 'unban') {
    const uid = await authorOf();
    if (!uid) return fail(404, 'Not found');
    await env.DB.prepare('UPDATE users SET banned = 0 WHERE id = ?1').bind(uid).run();
  } else {
    return fail(400, 'Unknown action');
  }
  return json({ ok: true });
}

/* ---------------- router ---------------- */
export async function handleSocial(request, env, url, ctx) {
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method;
  const origin = url.origin;

  // Photos are public and cached for a long time (keys are unique).
  let m = path.match(/^\/api\/img\/(p\/\d+\/[a-z0-9]+\.(?:jpg|png|webp))$/);
  if (m && method === 'GET') {
    const obj = await env.IMAGES.get(m[1]);
    if (!obj) return new Response('Not found', { status: 404 });
    return new Response(obj.body, {
      headers: {
        'Content-Type': (obj.httpMetadata && obj.httpMetadata.contentType) || 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  }

  if (path === '/api/auth/signup' && method === 'POST') {
    const b = await readJson(request);
    const username = String(b.username || '').trim();
    const displayName = cleanText(b.displayName, 40) || username;
    const password = String(b.password || '');
    if (!validUsername(username)) return fail(400, 'Usernames are 3–20 letters, numbers, dots or underscores.');
    if (password.length < 8 || password.length > 200) return fail(400, 'Use a password of at least 8 characters.');
    if (!b.agree) return fail(400, 'Please accept the community guidelines.');
    if (!b.age13) return fail(400, 'You need to be 13 or older to join the community.');
    if (hasBlockedWords(`${username} ${displayName}`)) return fail(400, 'Please choose a respectful name.');
    if (await limited(env, 'signup', ipOf(request), 5)) return fail(429, 'Too many new accounts from this network today.');
    const exists = await env.DB.prepare('SELECT 1 FROM users WHERE username = ?1').bind(username).first();
    if (exists) return fail(409, 'That username is taken.');
    const salt = randomHex(16);
    const row = await env.DB.prepare(
      'INSERT INTO users (username, display_name, pass_hash, pass_salt, created_at) VALUES (?1, ?2, ?3, ?4, ?5) RETURNING *'
    ).bind(username, displayName, await hashPassword(password, salt), salt, Date.now()).first();
    return json({ token: await newSession(env, row.id), me: meOf(row) });
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const b = await readJson(request);
    if (await limited(env, 'login', ipOf(request), 30, true)) return fail(429, 'Too many sign-in attempts. Try again in an hour.');
    const u = await env.DB.prepare('SELECT * FROM users WHERE username = ?1').bind(String(b.username || '').trim()).first();
    const ok = u && safeEqual(await hashPassword(String(b.password || ''), u.pass_salt), u.pass_hash);
    if (!ok) return fail(401, 'Wrong username or password.');
    if (u.banned) return fail(403, 'This account has been suspended for breaking the community guidelines.');
    return json({ token: await newSession(env, u.id), me: meOf(u) });
  }

  const me = await currentUser(env, request);
  const needMe = () => (me ? null : fail(401, 'Please sign in.'));

  if (path === '/api/auth/logout' && method === 'POST') {
    const auth = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
    if (auth) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?1').bind(await sha256(auth)).run();
    return json({ ok: true });
  }

  if (path === '/api/me') {
    if (needMe()) return needMe();
    if (method === 'GET') return json({ me: meOf(me) });
    if (method === 'PATCH') {
      const b = await readJson(request);
      const displayName = cleanText(b.displayName, 40) || me.display_name;
      const bio = cleanText(b.bio, MAX_BIO);
      if (hasBlockedWords(`${displayName} ${bio}`)) return fail(400, 'Please keep it respectful.');
      const row = await env.DB.prepare('UPDATE users SET display_name = ?2, bio = ?3 WHERE id = ?1 RETURNING *')
        .bind(me.id, displayName, bio).first();
      return json({ me: meOf(row) });
    }
    if (method === 'DELETE') {
      const b = await readJson(request);
      if (!safeEqual(await hashPassword(String(b.password || ''), me.pass_salt), me.pass_hash)) return fail(401, 'Wrong password.');
      await deleteAccount(env, me.id);
      return json({ ok: true });
    }
  }

  if (path === '/api/feed' && method === 'GET') return json(await feed(env, url, me));

  if (path === '/api/posts' && method === 'POST') {
    if (needMe()) return needMe();
    return createPost(env, request, me, origin, ctx);
  }

  m = path.match(/^\/api\/posts\/(\d+)$/);
  if (m) {
    const id = Number(m[1]);
    if (method === 'GET') {
      const post = await getPost(env, id, me, origin);
      if (!post) return fail(404, 'This post isn’t available.');
      return json({ post, comments: await commentsFor(env, id, me) });
    }
    if (method === 'DELETE') {
      if (needMe()) return needMe();
      const p = await env.DB.prepare('SELECT user_id FROM posts WHERE id = ?1').bind(id).first();
      if (!p) return fail(404, 'Not found');
      if (p.user_id !== me.id && !me.is_admin) return fail(403, 'Not your post');
      await deletePostFully(env, id);
      return json({ ok: true });
    }
  }

  m = path.match(/^\/api\/posts\/(\d+)\/(like|comments)$/);
  if (m && method === 'POST') {
    if (needMe()) return needMe();
    const id = Number(m[1]);
    const post = await getPost(env, id, me, origin);
    if (!post) return fail(404, 'This post isn’t available.');
    const b = await readJson(request);
    if (m[2] === 'like') {
      if (await limited(env, 'like', me.id, 1000)) return fail(429, 'Slow down a little.');
      const res = b.on
        ? await env.DB.prepare('INSERT OR IGNORE INTO likes (post_id, user_id) VALUES (?1, ?2)').bind(id, me.id).run()
        : await env.DB.prepare('DELETE FROM likes WHERE post_id = ?1 AND user_id = ?2').bind(id, me.id).run();
      if (res.meta.changes) await env.DB.prepare(`UPDATE posts SET likes = MAX(0, likes ${b.on ? '+' : '-'} 1) WHERE id = ?1`).bind(id).run();
      return json({ post: await getPost(env, id, me, origin) });
    }
    const text = cleanText(b.text, MAX_COMMENT);
    if (!text) return fail(400, 'Write a comment first.');
    if (hasBlockedWords(text)) return fail(400, 'Please keep it respectful: that wording isn’t allowed in Noor.');
    if (await limited(env, 'comment', me.id, 120)) return fail(429, 'You’ve commented a lot today. Try again tomorrow.');
    await env.DB.batch([
      env.DB.prepare('INSERT INTO comments (post_id, user_id, text, created_at) VALUES (?1, ?2, ?3, ?4)').bind(id, me.id, text, Date.now()),
      env.DB.prepare('UPDATE posts SET comments = comments + 1 WHERE id = ?1').bind(id)
    ]);
    return json({ post: await getPost(env, id, me, origin), comments: await commentsFor(env, id, me) });
  }

  m = path.match(/^\/api\/comments\/(\d+)$/);
  if (m && method === 'DELETE') {
    if (needMe()) return needMe();
    const c = await env.DB.prepare('SELECT user_id, post_id FROM comments WHERE id = ?1').bind(Number(m[1])).first();
    if (!c) return fail(404, 'Not found');
    const p = await env.DB.prepare('SELECT user_id FROM posts WHERE id = ?1').bind(c.post_id).first();
    if (c.user_id !== me.id && !me.is_admin && !(p && p.user_id === me.id)) return fail(403, 'Not allowed');
    await env.DB.batch([
      env.DB.prepare('DELETE FROM comments WHERE id = ?1').bind(Number(m[1])),
      env.DB.prepare('UPDATE posts SET comments = MAX(0, comments - 1) WHERE id = ?1').bind(c.post_id)
    ]);
    return json({ comments: await commentsFor(env, c.post_id, me) });
  }

  m = path.match(/^\/api\/users\/([A-Za-z0-9_.]{3,20})(?:\/(follow|block))?$/);
  if (m) {
    if (method === 'GET' && !m[2]) {
      const p = await profile(env, m[1], me);
      return p ? json({ profile: p }) : fail(404, 'User not found');
    }
    if (method === 'POST' && m[2]) {
      if (needMe()) return needMe();
      const u = await env.DB.prepare('SELECT id FROM users WHERE username = ?1 AND banned = 0').bind(m[1]).first();
      if (!u) return fail(404, 'User not found');
      if (u.id === me.id) return fail(400, 'That’s you');
      if (await limited(env, 'social', me.id, 500)) return fail(429, 'Slow down a little.');
      const b = await readJson(request);
      if (m[2] === 'follow') {
        await (b.on
          ? env.DB.prepare('INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?1, ?2, ?3)').bind(me.id, u.id, Date.now())
          : env.DB.prepare('DELETE FROM follows WHERE follower_id = ?1 AND followee_id = ?2').bind(me.id, u.id)).run();
      } else if (b.on) {
        // Blocking also removes any follow between you.
        await env.DB.batch([
          env.DB.prepare('INSERT OR IGNORE INTO blocks (blocker_id, blocked_id) VALUES (?1, ?2)').bind(me.id, u.id),
          env.DB.prepare('DELETE FROM follows WHERE (follower_id = ?1 AND followee_id = ?2) OR (follower_id = ?2 AND followee_id = ?1)').bind(me.id, u.id)
        ]);
      } else {
        await env.DB.prepare('DELETE FROM blocks WHERE blocker_id = ?1 AND blocked_id = ?2').bind(me.id, u.id).run();
      }
      return json({ profile: await profile(env, m[1], me) });
    }
  }

  if (path === '/api/report' && method === 'POST') {
    if (needMe()) return needMe();
    return report(env, me, await readJson(request), ctx);
  }

  if (path.startsWith('/api/admin/')) {
    if (!me || !me.is_admin) return fail(403, 'Admins only');
    if (path === '/api/admin/reports' && method === 'GET') return adminReports(env, origin);
    if (path === '/api/admin/action' && method === 'POST') return adminAction(env, await readJson(request));
  }

  return null;
}
