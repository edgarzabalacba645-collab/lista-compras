// Guarda la app y lo ya visto para que ande aunque haya poca señal.
const APP = 'pk-app-v1', DATA = 'pk-data-v1', IMG = 'pk-img-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => ![APP, DATA, IMG].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname === 'assets.tcgdex.net' || u.hostname === 'cdn.jsdelivr.net' || u.hostname.endsWith('gstatic.com') || u.hostname === 'tessdata.projectnaptha.com') {
    // imágenes, lector de texto y fuentes: primero lo guardado
    e.respondWith(caches.open(IMG).then(async c => {
      const hit = await c.match(r);
      if (hit) return hit;
      const res = await fetch(r);
      if (res.ok || res.type === 'opaque') c.put(r, res.clone());
      return res;
    }));
  } else if (u.hostname === 'api.tcgdex.net' || u.hostname === 'fonts.googleapis.com') {
    // datos: primero internet, si no hay, lo guardado
    e.respondWith(fetch(r).then(res => { if (res.ok) caches.open(DATA).then(c => c.put(r, res.clone())); return res; })
      .catch(() => caches.match(r).then(h => h || Promise.reject('offline'))));
  } else if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => { if (res.ok) caches.open(APP).then(c => c.put(r, res.clone())); return res; })
      .catch(() => caches.match(r).then(h => h || caches.match('index.html'))));
  }
});
