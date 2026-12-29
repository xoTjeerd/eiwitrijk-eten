// Laat de app ook zonder internet openen. Online krijg je altijd de nieuwste versie.
const CACHE = 'eiwitrijk-eten-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    // bestanden in assets/ krijgen bij elke wijziging een nieuwe naam en mogen dus uit de cache
    const vast = u.pathname.includes('/assets/') && await c.match(e.request);
    if (vast) return vast;
    try {
      const r = await fetch(e.request, u.pathname.includes('/assets/') ? {} : { cache: 'no-cache' });
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (fout) {
      const oud = await c.match(e.request) ?? (e.request.mode === 'navigate' ? await c.match(self.registration.scope) : undefined);
      if (oud) return oud;
      throw fout;
    }
  })());
});
