const CACHE_NAME = 'flipseer-v2';
const OFFLINE_URL = '/offline';
const PRECACHE = ['/', '/predict', OFFLINE_URL, '/manifest.json'];
const MAX_PAGES = 30;

// Install: cache the basics. One failing URL must not break the install.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(PRECACHE.map((u) => cache.add(u).catch(() => null)))
    )
  );
  self.skipWaiting();
});

// Activate: remove old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

async function trimCache(cache) {
  const keys = await cache.keys();
  const pages = keys.filter((r) => !new URL(r.url).pathname.startsWith('/_next/') && !new URL(r.url).pathname.startsWith('/icons/'));
  if (pages.length > MAX_PAGES) {
    await Promise.all(pages.slice(0, pages.length - MAX_PAGES).map((r) => cache.delete(r)));
  }
}

// Fetch: network first. Pages fall back to cache, then the offline page.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  const isNav = req.mode === 'navigate';
  const isStatic = url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/');
  if (!isNav && !isStatic) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone).then(() => trimCache(cache)));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (isNav) {
          const offline = await caches.match(OFFLINE_URL);
          if (offline) return offline;
        }
        return Response.error();
      })
  );
});

// Push notifications
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? JSON.parse(event.data.text()) : {};
  } catch (_) {
    data = { title: 'Flipseer', body: event.data ? event.data.text() : '' };
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'Flipseer', {
      body: data.body || '',
      icon: data.icon || '/icons/icon-192x192.png',
      badge: data.badge || '/icons/icon-96x96.png',
      tag: data.tag || 'flipseer',
      requireInteraction: false,
      data: { url: data.url || '/predict' },
    })
  );
});

// Tapping a notification focuses an open tab, or opens the page
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/predict', self.location.origin).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c && c.url.startsWith(self.location.origin)) {
          if ('navigate' in c) c.navigate(target);
          return c.focus();
        }
      }
      return clients.openWindow(target);
    })
  );
});
