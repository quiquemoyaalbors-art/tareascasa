// Guarda la app para que abra sin conexión. Siempre pregunta antes al servidor
// si hay una versión nueva (cache: 'no-cache'), así los cambios llegan al momento.
const CACHE = 'casa-v12';
const FILES = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('casa-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Primero la red (para tener siempre la última versión), pero si tarda más de 2,5 s
  // se abre con la copia guardada para que la app no se quede en blanco.
  const net = fetch(e.request, {cache: 'no-cache'}).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  });
  const saved = () => caches.match(e.request, {ignoreSearch: true});
  const slow = new Promise(res => setTimeout(res, 2500)).then(saved);
  e.respondWith(Promise.race([net.catch(saved), slow.then(r => r || net)]));
});
