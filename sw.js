// Offline-capable Service Worker for Private Family Archive PWA
const CACHE_NAME = 'family-archive-shell-v2';
const VAULT_CACHE = 'family-archive-vault-v1';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-64.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== VAULT_CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

async function networkFirst(event, req, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  const cacheKey = req.url;
  const cached = await cache.match(cacheKey);
  try {
    let resp;
    if (cached && typeof AbortController === 'function') {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        resp = await fetch(cacheKey, { cache: 'no-cache', signal: ctrl.signal });
      } finally {
        clearTimeout(timer);
      }
    } else {
      resp = await fetch(cacheKey, { cache: 'no-cache' });
    }
    if (resp && resp.ok) {
      event.waitUntil(cache.put(cacheKey, resp.clone()).catch(() => {}));
      return resp;
    }
    if (cached) return cached;
    return resp;
  } catch (err) {
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('.json')) {
    event.respondWith(networkFirst(event, req, VAULT_CACHE, 12000));
    return;
  }
  if (url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) {
    event.respondWith(networkFirst(event, req, CACHE_NAME, 6000));
    return;
  }
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
