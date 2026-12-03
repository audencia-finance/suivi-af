/* Le Desk — service worker : rend l'application installable et garde une copie de l'interface
   pour l'ouvrir même avec un réseau faible. Les données (Supabase) ne sont jamais mises en cache. */
const CACHE = 'le-desk-v1';

self.addEventListener('install', (ev) => { self.skipWaiting(); });
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys()
    .then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()));
});

// Réseau d'abord (pour toujours avoir la dernière version), copie locale si le réseau ne répond pas
self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  ev.respondWith(
    fetch(req).then((rep) => {
      if (rep.ok && rep.type === 'basic') { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
      return rep;
    }).catch(() => caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match('./') : Response.error())))
  );
});
