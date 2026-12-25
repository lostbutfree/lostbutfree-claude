/* Lost in Sauce sans réseau. Ne s'occupe que de son dossier.
   À CHANGER à chaque modification : VERSION. */
var VERSION = '0.5';
var PREFIXE = 'popote|' + new URL(self.registration.scope).pathname + '|';
var CACHE = PREFIXE + VERSION;
var FICHIERS = ['./', 'popote.css', 'nuit.js', 'ingredients.js', 'recettes.js', 'bases.js', 'portions.js', 'dessins.js', 'popote.js', 'icone.svg',
  'polices/sansita-800i.woff2', 'polices/sansita-700.woff2', 'polices/atkinson-next.woff2'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FICHIERS.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (l) {
    return Promise.all(l.filter(function (n) { return n.indexOf(PREFIXE) === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
// Réseau d'abord (3 secondes au plus), sinon la copie du téléphone.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (copie) {
      var reseau = fetch(e.request, { cache: 'no-cache' }).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; });
      if (!copie) return reseau;
      return Promise.race([reseau, new Promise(function (_, non) { setTimeout(non, 3000); })]).catch(function () { return copie; });
    });
  }));
});
