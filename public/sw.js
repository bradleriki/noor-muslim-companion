/* Noor service worker — offline support.
   - App shell (HTML, JS, CSS, icons): precached at install from asset-manifest.json
   - Page loads: network first, fall back to the cached shell when offline
   - Hashed /static/ files: cache first (their names change on every build)
   - Google Fonts: cache first
   - Quran.com / Aladhan API: network first, fall back to the last response
   Open Food Facts is not cached, so a scan always shows current data. */

const VERSION = 'noor-v1.4';
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;
const FONTS = 'noor-fonts';
const API = 'noor-api';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    const core = ['/', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/favicon.svg'];
    let assets = [];
    try {
      const m = await (await fetch('/asset-manifest.json', { cache: 'no-store' })).json();
      // Only the entry files; lazy chunks (e.g. the barcode library) are cached on first use.
      assets = (m.entrypoints || []).map(p => '/' + p.replace(/^\//, ''));
    } catch {}
    await cache.addAll([...core, ...assets].map(u => new Request(u, { cache: 'reload' })));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = [SHELL, RUNTIME, FONTS, API];
    for (const key of await caches.keys()) if (!keep.includes(key)) await caches.delete(key);
    await self.clients.claim();
  })());
});

async function networkFirst(req, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(req) || (fallbackUrl && await caches.match(fallbackUrl, { ignoreSearch: true }));
    if (hit) return hit;
    throw e;
  }
}

async function cacheFirst(req, cacheName) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') (await caches.open(cacheName)).put(req, res.clone());
  return res;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, SHELL, '/'));
  } else if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/api/')) return; // live community data, never cached
    if (url.pathname.startsWith('/static/')) event.respondWith(cacheFirst(req, RUNTIME));
    else event.respondWith(networkFirst(req, RUNTIME));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(cacheFirst(req, FONTS));
  } else if (url.hostname === 'api.quran.com' || url.hostname === 'api.aladhan.com') {
    event.respondWith(networkFirst(req, API));
  }
  // Everything else (Open Food Facts, product images) goes straight to the network.
});
