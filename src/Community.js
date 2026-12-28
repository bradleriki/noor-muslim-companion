import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Heart, MessageCircle, Share2, MoreHorizontal, Plus, X, ArrowLeft, ImagePlus, Flag, Ban, Trash2,
  ShieldCheck, LogOut, UserRound, Send, Check, Pencil
} from 'lucide-react';
import { API_ORIGIN } from './native';

/* =============================================================
   COMMUNITY (Ummah)
   A public feed: posts with text and a photo, likes, comments, follows,
   topic filters, reporting and blocking. Accounts are username + password;
   the sign-in token is kept on the phone. Backend: worker/social.js.
   ============================================================= */

export const TOPICS = [
  { id: 'reminder', label: 'Reminder' },
  { id: 'quran', label: 'Quran' },
  { id: 'dua', label: 'Dua' },
  { id: 'hadith', label: 'Hadith' },
  { id: 'question', label: 'Question' },
  { id: 'halal', label: 'Halal food' },
  { id: 'ramadan', label: 'Ramadan' },
  { id: 'general', label: 'General' }
];
const topicLabel = id => (TOPICS.find(t => t.id === id) || { label: id }).label;
const REASONS = [
  ['spam', 'Spam or advertising'],
  ['offensive', 'Hateful or offensive'],
  ['harassment', 'Bullying or harassment'],
  ['inappropriate', 'Inappropriate image or content'],
  ['misinformation', 'False religious information'],
  ['other', 'Something else']
];
const TOKEN_KEY = 'noor:authToken';
const ME_KEY = 'noor:me';

/* ---------------- API ---------------- */
function getToken() { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } }
async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`${API_ORIGIN}/api${path}`, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw new Error('No connection. Check your internet and try again.');
  }
  let data = {};
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const e = new Error(data.error || `Something went wrong (${res.status})`);
    e.status = res.status;
    throw e;
  }
  return data;
}

function useMe() {
  const [me, setMeState] = useState(() => { try { return JSON.parse(localStorage.getItem(ME_KEY)); } catch { return null; } });
  const setMe = useCallback((m, token) => {
    try {
      if (m) localStorage.setItem(ME_KEY, JSON.stringify(m)); else localStorage.removeItem(ME_KEY);
      if (token) localStorage.setItem(TOKEN_KEY, token);
      if (!m) localStorage.removeItem(TOKEN_KEY);
    } catch {}
    setMeState(m);
  }, []);
  useEffect(() => {
    if (!getToken()) return;
    api('/me').then(d => setMe(d.me)).catch(e => { if (e.status === 401) setMe(null); });
  }, [setMe]);
  return [me, setMe];
}

/* ---------------- helpers ---------------- */
export function timeAgo(ms, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
const AVATAR_COLORS = ['#0d3d2e', '#1c5f47', '#8a6d33', '#6e3420', '#2a6f8a', '#5b4a8a', '#2a9d94', '#a0522d'];
function Avatar({ user, size = 40 }) {
  const name = (user && (user.displayName || user.username)) || '?';
  let h = 0;
  for (const ch of (user && user.username) || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span className="cm-avatar" style={{ width: size, height: size, fontSize: size * 0.42, background: AVATAR_COLORS[h % AVATAR_COLORS.length] }} aria-hidden="true">
      {[...name][0].toUpperCase()}
    </span>
  );
}

// Shrink photos on the phone before upload: max 1600px, JPEG.
async function prepareImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = url; });
    let scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    for (let attempt = 0; attempt < 4; attempt++) {
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
      if (blob && blob.size <= 1.8 * 1024 * 1024) return blob;
      scale *= 0.7;
    }
    throw new Error('That photo is too large.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Sheet({ title, onClose, children }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sheet-head">
          <div className="sheet-title">{title}</div>
          <button className="tool-icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------------- Main view ---------------- */
export default function CommunityView() {
  const [me, setMe] = useMe();
  const [stack, setStack] = useState([{ screen: 'feed' }]);
  const [sheet, setSheet] = useState(null);       // { type: 'auth'|'compose'|'report'|'guidelines', ... }
  const [toast, setToast] = useState(null);
  const top = stack[stack.length - 1];
  const push = s => { setStack(st => [...st, s]); window.scrollTo(0, 0); };
  const pop = () => setStack(st => (st.length > 1 ? st.slice(0, -1) : st));
  const say = msg => { setToast(msg); setTimeout(() => setToast(t => (t === msg ? null : t)), 2600); };
  const needAuth = then => { if (me) then(); else setSheet({ type: 'auth', then }); };

  const ctx = {
    me, setMe, push, pop, say, needAuth,
    openSheet: setSheet,
    openPost: id => push({ screen: 'post', id }),
    openProfile: username => push({ screen: 'profile', username })
  };

  return (
    <div className="community">
      {top.screen === 'feed' && <Feed ctx={ctx} />}
      {top.screen === 'post' && <PostDetail key={top.id} id={top.id} ctx={ctx} />}
      {top.screen === 'profile' && <Profile key={top.username} username={top.username} ctx={ctx} />}
      {top.screen === 'admin' && <AdminView ctx={ctx} />}

      {sheet && sheet.type === 'auth' && (
        <AuthSheet onClose={() => setSheet(null)} onGuidelines={() => setSheet({ ...sheet, type: 'guidelines', back: sheet })}
          onDone={(m, token) => { setMe(m, token); const then = sheet.then; setSheet(null); say(`Assalamu alaikum, ${m.displayName}`); if (then) then(); }} />
      )}
      {sheet && sheet.type === 'guidelines' && <GuidelinesSheet onClose={() => setSheet(sheet.back || null)} />}
      {sheet && sheet.type === 'compose' && (
        <ComposeSheet onClose={() => setSheet(null)} onPosted={(p, held) => {
          setSheet(null);
          say(held ? 'Thanks! Photos from new accounts appear once a moderator approves them.' : 'Posted');
          if (p && sheet.onPosted) sheet.onPosted(p);
        }} />
      )}
      {sheet && sheet.type === 'report' && (
        <ReportSheet target={sheet.target} onClose={() => setSheet(null)} onDone={() => { setSheet(null); say('Thank you. A moderator will review it.'); }} />
      )}
      {toast && <div className="cm-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------------- Feed ---------------- */
function Feed({ ctx }) {
  const { me } = ctx;
  const [filter, setFilter] = useState('all');
  const [posts, setPosts] = useState(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const query = useCallback(before => {
    const p = new URLSearchParams();
    if (filter === 'following') p.set('following', '1');
    else if (filter !== 'all') p.set('topic', filter);
    if (before) p.set('before', before);
    return `/feed?${p}`;
  }, [filter]);

  const reload = useCallback(() => {
    setError(null);
    api(query()).then(d => { setPosts(d.posts); setMore(d.more); }).catch(e => setError(e.message));
  }, [query]);
  const meId = me ? me.id : null;
  useEffect(() => { setPosts(null); reload(); }, [reload, meId]);

  const loadMore = () => {
    if (!posts || !posts.length) return;
    setLoadingMore(true);
    api(query(posts[posts.length - 1].id))
      .then(d => { setPosts(ps => [...ps, ...d.posts]); setMore(d.more); })
      .catch(e => ctx.say(e.message))
      .finally(() => setLoadingMore(false));
  };
  const update = p => setPosts(ps => ps && ps.map(x => (x.id === p.id ? p : x)));
  const remove = id => setPosts(ps => ps && ps.filter(x => x.id !== id));

  return (
    <div>
      <div className="cm-head">
        <div>
          <div className="cm-title">Ummah</div>
          <div className="cm-sub">Share reminders and benefit with Muslims everywhere</div>
        </div>
        <div className="cm-head-actions">
          {me && me.isAdmin && (
            <button className="tool-icon-btn" onClick={() => ctx.push({ screen: 'admin' })} aria-label="Moderation"><ShieldCheck size={18} /></button>
          )}
          {me
            ? <button className="cm-me" onClick={() => ctx.openProfile(me.username)} aria-label="Your profile"><Avatar user={me} size={36} /></button>
            : <button className="btn-secondary cm-signin" onClick={() => ctx.needAuth()}>Sign in</button>}
        </div>
      </div>

      <div className="tool-chips">
        {[{ id: 'all', label: 'All' }, ...(me ? [{ id: 'following', label: 'Following' }] : []), ...TOPICS].map(t => (
          <button key={t.id} className={filter === t.id ? 'active' : ''} onClick={() => setFilter(t.id)}>{t.label}</button>
        ))}
      </div>

      {error && <div className="error">{error} <button className="scan-link" onClick={reload}>Retry</button></div>}
      {!posts && !error && <div className="cm-empty">Loading…</div>}
      {posts && posts.length === 0 && (
        <div className="cm-empty">
          {filter === 'following' ? 'Posts from people you follow will appear here.' : 'No posts here yet. Be the first to share something beneficial.'}
        </div>
      )}
      {posts && posts.map(p => <PostCard key={p.id} post={p} ctx={ctx} onChange={update} onRemoved={remove} />)}
      {more && (
        <button className="btn-secondary cm-more" onClick={loadMore} disabled={loadingMore}>{loadingMore ? 'Loading…' : 'Load more'}</button>
      )}

      <button className="cm-fab" aria-label="New post"
        onClick={() => ctx.needAuth(() => ctx.openSheet({ type: 'compose', onPosted: p => setPosts(ps => [p, ...(ps || [])]) }))}>
        <Plus size={26} />
      </button>
    </div>
  );
}

/* ---------------- Post card ---------------- */
function PostCard({ post, ctx, onChange, onRemoved, full }) {
  const [menu, setMenu] = useState(false);
  const like = () => ctx.needAuth(() => {
    const on = !post.liked;
    onChange({ ...post, liked: on, likes: post.likes + (on ? 1 : -1) });
    api(`/posts/${post.id}/like`, { method: 'POST', body: { on } })
      .then(d => onChange(d.post))
      .catch(e => { onChange(post); ctx.say(e.message); });
  });
  const share = async () => {
    const text = `${post.text}\n\n— ${post.author.displayName} on Noor`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); ctx.say('Copied'); }
    } catch {}
  };
  const del = () => {
    setMenu(false);
    if (!window.confirm('Delete this post?')) return;
    api(`/posts/${post.id}`, { method: 'DELETE' }).then(() => { ctx.say('Deleted'); onRemoved(post.id); }).catch(e => ctx.say(e.message));
  };
  const block = () => {
    setMenu(false);
    if (!window.confirm(`Block @${post.author.username}? You won’t see each other’s posts or comments.`)) return;
    api(`/users/${post.author.username}/block`, { method: 'POST', body: { on: true } })
      .then(() => { ctx.say(`Blocked @${post.author.username}`); onRemoved(post.id); })
      .catch(e => ctx.say(e.message));
  };

  return (
    <article className="cm-post">
      <div className="cm-post-head">
        <button className="cm-author" onClick={() => ctx.openProfile(post.author.username)}>
          <Avatar user={post.author} />
          <span>
            <span className="cm-name">{post.author.displayName}</span>
            <span className="cm-meta">@{post.author.username} · {timeAgo(post.createdAt)}</span>
          </span>
        </button>
        <span className="cm-topic">{topicLabel(post.topic)}</span>
        <button className="tool-icon-btn" onClick={() => setMenu(true)} aria-label="More options"><MoreHorizontal size={18} /></button>
      </div>
      {post.text && (
        <div className={`cm-text ${full ? '' : 'clamp'}`} dir="auto" onClick={full ? undefined : () => ctx.openPost(post.id)}>{post.text}</div>
      )}
      {post.image && (
        <button className="cm-image" onClick={full ? undefined : () => ctx.openPost(post.id)} aria-label="Open post">
          <img src={post.image} alt="" loading="lazy" />
        </button>
      )}
      <div className="cm-actions">
        <button onClick={() => (full ? document.getElementById('cm-reply')?.focus() : ctx.openPost(post.id))} aria-label={`${post.comments} comments`}>
          <MessageCircle size={18} /> {post.comments}
        </button>
        <button className={post.liked ? 'liked' : ''} onClick={like} aria-pressed={post.liked} aria-label={`${post.liked ? 'Unlike' : 'Like'}, ${post.likes} likes`}>
          <Heart size={18} fill={post.liked ? 'currentColor' : 'none'} /> {post.likes}
        </button>
        <button onClick={share} aria-label="Share"><Share2 size={18} /></button>
      </div>

      {menu && (
        <Sheet title="Post options" onClose={() => setMenu(false)}>
          <div className="cm-menu">
            {(post.mine || (ctx.me && ctx.me.isAdmin)) && <button onClick={del}><Trash2 size={18} /> Delete post</button>}
            {!post.mine && (
              <>
                <button onClick={() => { setMenu(false); ctx.needAuth(() => ctx.openSheet({ type: 'report', target: { kind: 'post', id: post.id, label: 'this post' } })); }}>
                  <Flag size={18} /> Report post
                </button>
                <button onClick={() => ctx.needAuth(block)}><Ban size={18} /> Block @{post.author.username}</button>
              </>
            )}
            <button onClick={() => { setMenu(false); ctx.openProfile(post.author.username); }}><UserRound size={18} /> View profile</button>
          </div>
        </Sheet>
      )}
    </article>
  );
}

/* ---------------- Post with comments ---------------- */
function PostDetail({ id, ctx }) {
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [error, setError] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const meId = ctx.me ? ctx.me.id : null;
  useEffect(() => {
    api(`/posts/${id}`).then(d => { setPost(d.post); setComments(d.comments); }).catch(e => setError(e.message));
  }, [id, meId]);

  const send = () => ctx.needAuth(() => {
    if (!text.trim()) return;
    setSending(true);
    api(`/posts/${id}/comments`, { method: 'POST', body: { text } })
      .then(d => { setPost(d.post); setComments(d.comments); setText(''); })
      .catch(e => ctx.say(e.message))
      .finally(() => setSending(false));
  });
  const removeComment = c => {
    if (!window.confirm('Delete this comment?')) return;
    api(`/comments/${c.id}`, { method: 'DELETE' })
      .then(d => { setComments(d.comments); setPost(p => ({ ...p, comments: Math.max(0, p.comments - 1) })); })
      .catch(e => ctx.say(e.message));
  };

  return (
    <div>
      <div className="cm-bar">
        <button className="tool-back" onClick={ctx.pop} aria-label="Back"><ArrowLeft size={18} /></button>
        <div className="cm-bar-title">Post</div>
      </div>
      {error && <div className="error">{error}</div>}
      {!post && !error && <div className="cm-empty">Loading…</div>}
      {post && <PostCard post={post} ctx={ctx} full onChange={setPost} onRemoved={() => ctx.pop()} />}
      {post && (
        <div className="cm-comments">
          <div className="section-label">Comments</div>
          {comments.length === 0 && <div className="cm-empty small">No comments yet.</div>}
          {comments.map(c => (
            <div key={c.id} className="cm-comment">
              <button className="cm-comment-av" onClick={() => ctx.openProfile(c.author.username)} aria-label={`@${c.author.username}`}><Avatar user={c.author} size={32} /></button>
              <div className="cm-comment-body">
                <div className="cm-comment-head">
                  <span className="cm-name">{c.author.displayName}</span>
                  <span className="cm-meta">{timeAgo(c.createdAt)}</span>
                </div>
                <div className="cm-comment-text" dir="auto">{c.text}</div>
              </div>
              {(c.mine || post.mine || (ctx.me && ctx.me.isAdmin))
                ? <button className="tool-icon-btn" onClick={() => removeComment(c)} aria-label="Delete comment"><Trash2 size={15} /></button>
                : <button className="tool-icon-btn" onClick={() => ctx.needAuth(() => ctx.openSheet({ type: 'report', target: { kind: 'comment', id: c.id, label: 'this comment' } }))} aria-label="Report comment"><Flag size={15} /></button>}
            </div>
          ))}
          <div className="cm-reply">
            <textarea id="cm-reply" rows={1} maxLength={500} placeholder={ctx.me ? 'Write a comment…' : 'Sign in to comment'} value={text}
              onChange={e => setText(e.target.value)} onFocus={() => { if (!ctx.me) ctx.needAuth(); }} dir="auto" />
            <button className="cm-send" onClick={send} disabled={sending || !text.trim()} aria-label="Send comment"><Send size={18} /></button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Profile ---------------- */
function Profile({ username, ctx }) {
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState(null);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);

  const load = useCallback(() => {
    api(`/users/${username}`).then(d => setProfile(d.profile)).catch(e => setError(e.message));
    api(`/feed?user=${encodeURIComponent(username)}`).then(d => setPosts(d.posts)).catch(() => setPosts([]));
  }, [username]);
  const meId = ctx.me ? ctx.me.id : null;
  useEffect(() => { load(); }, [load, meId]);

  const rel = (what, on) => ctx.needAuth(() => {
    api(`/users/${username}/${what}`, { method: 'POST', body: { on } })
      .then(d => { setProfile(d.profile); if (what === 'block') { ctx.say(on ? `Blocked @${username}` : `Unblocked @${username}`); load(); } })
      .catch(e => ctx.say(e.message));
  });
  const signOut = () => {
    api('/auth/logout', { method: 'POST' }).catch(() => {});
    ctx.setMe(null);
    ctx.say('Signed out');
    ctx.pop();
  };
  const deleteAccount = () => {
    const pw = window.prompt('This permanently deletes your account, posts, photos and comments. Enter your password to confirm.');
    if (!pw) return;
    api('/me', { method: 'DELETE', body: { password: pw } })
      .then(() => { ctx.setMe(null); ctx.say('Your account has been deleted'); ctx.pop(); })
      .catch(e => ctx.say(e.message));
  };

  return (
    <div>
      <div className="cm-bar">
        <button className="tool-back" onClick={ctx.pop} aria-label="Back"><ArrowLeft size={18} /></button>
        <div className="cm-bar-title">@{username}</div>
        {profile && !profile.isMe && (
          <button className="tool-icon-btn" onClick={() => setMenu(true)} aria-label="More options"><MoreHorizontal size={18} /></button>
        )}
      </div>
      {error && <div className="error">{error}</div>}
      {profile && (
        <div className="cm-profile">
          <Avatar user={profile} size={72} />
          <div className="cm-profile-name">{profile.displayName}</div>
          <div className="cm-meta">@{profile.username} · joined {new Date(profile.joined).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</div>
          {profile.bio && <div className="cm-bio" dir="auto">{profile.bio}</div>}
          <div className="cm-stats">
            <span><strong>{profile.posts}</strong> posts</span>
            <span><strong>{profile.followers}</strong> followers</span>
            <span><strong>{profile.following}</strong> following</span>
          </div>
          {profile.isMe ? (
            <div className="cm-profile-actions">
              <button className="btn-secondary" onClick={() => setEditing(true)}><Pencil size={14} /> Edit profile</button>
              <button className="btn-secondary" onClick={signOut}><LogOut size={14} /> Sign out</button>
            </div>
          ) : profile.blockedByMe ? (
            <button className="btn-secondary" onClick={() => rel('block', false)}>Unblock</button>
          ) : profile.unavailable ? null : (
            <button className={profile.followedByMe ? 'btn-secondary' : 'btn-primary'} onClick={() => rel('follow', !profile.followedByMe)}>
              {profile.followedByMe ? <><Check size={14} /> Following</> : 'Follow'}
            </button>
          )}
        </div>
      )}
      {profile && !profile.blockedByMe && !profile.unavailable && posts && posts.map(p => (
        <PostCard key={p.id} post={p} ctx={ctx}
          onChange={np => setPosts(ps => ps && ps.map(x => (x.id === np.id ? np : x)))}
          onRemoved={id => setPosts(ps => ps && ps.filter(x => x.id !== id))} />
      ))}
      {profile && posts && posts.length === 0 && !profile.blockedByMe && <div className="cm-empty small">No posts yet.</div>}
      {profile && profile.isMe && (
        <div className="cm-danger">
          <button className="scan-link" onClick={() => ctx.openSheet({ type: 'guidelines' })}>Community guidelines</button>
          <button className="scan-link danger" onClick={deleteAccount}>Delete my account</button>
        </div>
      )}

      {menu && (
        <Sheet title={`@${username}`} onClose={() => setMenu(false)}>
          <div className="cm-menu">
            <button onClick={() => { setMenu(false); rel('block', !profile.blockedByMe); }}><Ban size={18} /> {profile.blockedByMe ? 'Unblock' : 'Block'} @{username}</button>
            <button onClick={() => { setMenu(false); ctx.needAuth(() => ctx.openSheet({ type: 'report', target: { kind: 'user', id: null, username, label: `@${username}` } })); }}>
              <Flag size={18} /> Report @{username}
            </button>
          </div>
        </Sheet>
      )}
      {editing && profile && (
        <EditProfileSheet me={ctx.me} onClose={() => setEditing(false)}
          onSaved={m => { ctx.setMe(m); setEditing(false); load(); ctx.say('Profile updated'); }} />
      )}
    </div>
  );
}

function EditProfileSheet({ me, onClose, onSaved }) {
  const [displayName, setDisplayName] = useState(me.displayName);
  const [bio, setBio] = useState(me.bio || '');
  const [error, setError] = useState(null);
  const save = () => api('/me', { method: 'PATCH', body: { displayName, bio } }).then(d => onSaved(d.me)).catch(e => setError(e.message));
  return (
    <Sheet title="Edit profile" onClose={onClose}>
      <div className="cm-form">
        <label>Name<input value={displayName} maxLength={40} onChange={e => setDisplayName(e.target.value)} /></label>
        <label>About you<textarea value={bio} maxLength={160} rows={3} onChange={e => setBio(e.target.value)} dir="auto" /></label>
        {error && <div className="error">{error}</div>}
        <button className="btn-primary" onClick={save}>Save</button>
      </div>
    </Sheet>
  );
}

/* ---------------- Sign in / sign up ---------------- */
function AuthSheet({ onClose, onDone, onGuidelines }) {
  const [mode, setMode] = useState('signup');
  const [f, setF] = useState({ username: '', password: '', displayName: '', agree: false, age13: false });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const submit = e => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    api(`/auth/${mode === 'signup' ? 'signup' : 'login'}`, { method: 'POST', body: f })
      .then(d => onDone(d.me, d.token))
      .catch(err => setError(err.message))
      .finally(() => setBusy(false));
  };
  return (
    <Sheet title={mode === 'signup' ? 'Join the Ummah' : 'Sign in'} onClose={onClose}>
      <div className="tool-chips small">
        <button className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Create account</button>
        <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Sign in</button>
      </div>
      <form className="cm-form" onSubmit={submit}>
        <label>Username<input autoCapitalize="none" autoComplete="username" value={f.username} maxLength={20} onChange={e => set('username', e.target.value.replace(/\s/g, ''))} placeholder="e.g. abdullah_99" /></label>
        {mode === 'signup' && <label>Name shown on posts<input value={f.displayName} maxLength={40} onChange={e => set('displayName', e.target.value)} placeholder="Optional" /></label>}
        <label>Password<input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={f.password} onChange={e => set('password', e.target.value)} placeholder={mode === 'signup' ? 'At least 8 characters' : ''} /></label>
        {mode === 'signup' && (
          <>
            <label className="ing-share"><input type="checkbox" checked={f.age13} onChange={e => set('age13', e.target.checked)} /><span>I am 13 or older</span></label>
            <label className="ing-share">
              <input type="checkbox" checked={f.agree} onChange={e => set('agree', e.target.checked)} />
              <span>I’ll follow the <button type="button" className="scan-link" onClick={onGuidelines}>community guidelines</button></span>
            </label>
            <p className="cm-note">Choose a password you’ll remember: it can’t be reset by email. Your username, name and posts are public. By joining you agree to the <a href={`${API_ORIGIN}/terms`} target="_blank" rel="noreferrer">terms of use</a> and <a href={`${API_ORIGIN}/privacy`} target="_blank" rel="noreferrer">privacy policy</a>.</p>
          </>
        )}
        {error && <div className="error">{error}</div>}
        <button className="btn-primary" type="submit" disabled={busy || !f.username || !f.password || (mode === 'signup' && (!f.agree || !f.age13))}>
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
      </form>
    </Sheet>
  );
}

export function GuidelinesSheet({ onClose }) {
  return (
    <Sheet title="Community guidelines" onClose={onClose}>
      <div className="cm-guidelines">
        <p>Noor’s community is a place to share what benefits: reminders, Quran, duas, questions and halal finds. Speak to others as you’d want to be spoken to.</p>
        <ul>
          <li><strong>Be kind and respectful.</strong> No insults, hate, bullying or harassment, including towards other Muslims, sects or faiths.</li>
          <li><strong>Keep it modest.</strong> No sexual, violent or shocking images or language.</li>
          <li><strong>Share knowledge responsibly.</strong> Quote the Quran and hadith accurately with their source, and don’t present opinions as rulings.</li>
          <li><strong>No spam or selling.</strong> No adverts, scams, links to dodgy sites or repeated posts.</li>
          <li><strong>Protect privacy.</strong> Don’t post other people’s personal details or photos without their permission.</li>
          <li><strong>Stay safe.</strong> Never share your address, phone number or passwords. You must be 13 or older to join.</li>
        </ul>
        <p>Report anything that breaks these rules with the ⋯ menu. Posts reported by several people are hidden until a moderator reviews them. Breaking the rules can get posts removed and accounts suspended.</p>
        <p>You can delete your posts at any time, and delete your whole account from your profile.</p>
      </div>
    </Sheet>
  );
}

/* ---------------- Compose ---------------- */
function ComposeSheet({ onClose, onPosted }) {
  const [topic, setTopic] = useState('reminder');
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState(null);          // { blob, url }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const fileRef = useRef(null);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const pick = async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const blob = await prepareImage(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      setError(err.message || 'Could not use that photo.');
    }
  };
  const post = () => {
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.set('text', text);
    form.set('topic', topic);
    if (photo) form.set('image', photo.blob, 'photo.jpg');
    api('/posts', { method: 'POST', form })
      .then(d => onPosted(d.post, !!d.held))
      .catch(e => setError(e.message))
      .finally(() => setBusy(false));
  };

  return (
    <Sheet title="New post" onClose={onClose}>
      <div className="tool-chips small">
        {TOPICS.map(t => <button key={t.id} className={topic === t.id ? 'active' : ''} onClick={() => setTopic(t.id)}>{t.label}</button>)}
      </div>
      <textarea className="cm-compose" rows={5} maxLength={1000} dir="auto" autoFocus value={text} onChange={e => setText(e.target.value)}
        placeholder="Share a reminder, a verse, a dua or a question…" />
      <div className="cm-count">{text.length}/1000</div>
      {photo && (
        <div className="cm-photo-preview">
          <img src={photo.url} alt="" />
          <button className="tool-icon-btn" onClick={() => setPhoto(null)} aria-label="Remove photo"><X size={16} /></button>
        </div>
      )}
      {error && <div className="error">{error}</div>}
      <div className="cm-compose-actions">
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
        <button className="btn-secondary" onClick={() => fileRef.current && fileRef.current.click()}><ImagePlus size={16} /> {photo ? 'Change photo' : 'Add photo'}</button>
        <button className="btn-primary" onClick={post} disabled={busy || (!text.trim() && !photo)}>{busy ? 'Posting…' : 'Post'}</button>
      </div>
    </Sheet>
  );
}

/* ---------------- Report ---------------- */
function ReportSheet({ target, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const send = async reason => {
    setBusy(true);
    try {
      await api('/report', { method: 'POST', body: { kind: target.kind, id: target.id, username: target.username, reason } });
      onDone();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };
  return (
    <Sheet title={`Report ${target.label}`} onClose={onClose}>
      <p className="cm-note">Why are you reporting it? Your report is anonymous.</p>
      <div className="cm-menu">
        {REASONS.map(([id, label]) => <button key={id} onClick={() => send(id)} disabled={busy}>{label}</button>)}
      </div>
      {error && <div className="error">{error}</div>}
    </Sheet>
  );
}

/* ---------------- Moderation (admins) ---------------- */
// A photo held because its account is new shows up in the queue as a 'new-photo' report.
const isNewPhoto = it => it.reasons.length === 1 && it.reasons[0] === 'new-photo';
const reportCount = it => it.count - (it.reasons.includes('new-photo') ? 1 : 0);

function AdminView({ ctx }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(() => { api('/admin/reports').then(d => setItems(d.reports)).catch(e => setError(e.message)); }, []);
  useEffect(() => { load(); }, [load]);
  const act = (item, action) => {
    if ((action === 'ban' || action === 'remove') && !window.confirm(action === 'ban' ? `Suspend @${item.target.author.username}? They’ll be signed out and their posts hidden.` : 'Remove this permanently?')) return;
    api('/admin/action', { method: 'POST', body: { kind: item.kind, id: item.id, action } })
      .then(() => { ctx.say('Done'); load(); })
      .catch(e => ctx.say(e.message));
  };
  return (
    <div>
      <div className="cm-bar">
        <button className="tool-back" onClick={ctx.pop} aria-label="Back"><ArrowLeft size={18} /></button>
        <div className="cm-bar-title">Moderation</div>
      </div>
      <p className="cm-note">Reports waiting for review. Posts and comments reported by 3 or more people are already hidden until you decide, and so are photos from accounts less than a week old.</p>
      {error && <div className="error">{error}</div>}
      {items && items.length === 0 && <div className="cm-empty">Nothing to review. Alhamdulillah.</div>}
      {items && items.map(it => (
        <div key={`${it.kind}${it.id}`} className="cm-report">
          <div className="cm-report-head">
            <span className="cm-topic">{it.kind}</span>
            <span>{isNewPhoto(it) ? 'Photo from a new account, waiting for approval' : `${reportCount(it)} report${reportCount(it) > 1 ? 's' : ''}: ${it.reasons.filter(r => r !== 'new-photo').join(', ')}`}</span>
            {it.target.hidden === 1 && <span className="cm-held">hidden</span>}
          </div>
          <div className="cm-report-author">
            {it.target.author.displayName} · @{it.target.author.username}{it.target.author.banned ? ' (suspended)' : ''}
          </div>
          {it.target.text && <div className="cm-text" dir="auto">{it.target.text}</div>}
          {it.target.image && <img className="cm-report-img" src={it.target.image} alt="Reported" />}
          <div className="cm-report-actions">
            <button className="btn-secondary" onClick={() => act(it, 'dismiss')}>{isNewPhoto(it) ? 'Approve' : 'Keep'}</button>
            {it.kind !== 'user' && <button className="btn-secondary danger" onClick={() => act(it, 'remove')}>Remove</button>}
            {it.target.author.banned
              ? <button className="btn-secondary" onClick={() => act(it, 'unban')}>Unsuspend</button>
              : <button className="btn-secondary danger" onClick={() => act(it, 'ban')}>Suspend author</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
