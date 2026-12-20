const CACHE = 'everhold-v26';
const ASSETS = [
  './',
  './index.html',
  './assets/css/styles.css?v=099',
  './assets/js/app.js?v=099',
  './assets/js/core.js?v=099',
  './assets/js/locales.js?v=099',
  './assets/js/languages.js?v=099',
  './assets/js/vault.js?v=099',
  './assets/js/planner.js?v=099',
  './assets/img/icon.svg?v=099',
  './assets/img/icon.svg',
  './assets/img/logo-mark.svg?v=099',
  './manifest.webmanifest?v=099',
  './docs/overview.html',
  './docs/roadmap.html',
  './docs/continuum-protocol.html',
  './assets/css/documentation.css?v=1',
  './assets/js/documentation.js?v=1'
];

const scope = new URL(self.registration.scope);
const entry = new URL('index.html', scope);
const shellUrls = new Set(ASSETS.map(path => new URL(path, scope).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Fetch a coherent release, not HTTP-cache copies of a previous build.
    await cache.addAll(ASSETS.map(path => new Request(new URL(path, scope), {cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith('everhold-') && key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== scope.origin) return;
  // Workspace hashes and query strings must not defeat offline entry navigation.
  if (event.request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === entry.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      // Serve the HTML paired with this worker's cached modules. The browser
      // independently checks for a new worker on navigation and app startup.
      const cached = await cache.match(entry.href);
      try {
        const fresh=await fetch(event.request,{cache:'no-store'});
        if(fresh.ok&&(await fresh.clone().text()).includes('<meta name="everhold-release" content="0.9.9">'))return fresh;
      } catch {}
      return cached || fetch(event.request);
    })());
    return;
  }
  url.hash = '';
  if (!shellUrls.has(url.href)) return;
  event.respondWith(caches.open(CACHE).then(cache=>cache.match(url.href)).then(cached=>cached || fetch(event.request)));
});
