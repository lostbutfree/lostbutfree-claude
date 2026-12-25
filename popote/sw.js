/* Lost in Sauce sans réseau. Ne contrôle que son dossier.
   À CHANGER à chaque modification : VERSION. */
var VERSION = '0.10';
var PREFIXE = 'popote|' + new URL(self.registration.scope).pathname + '|';
var CACHE = PREFIXE + VERSION;
var FICHIERS = ['./', 'popote.css', 'ingredients.js', 'recettes.js', 'precisions.js', 'bases.js', 'portions.js', 'dessins.js', 'popote.js', 'icone.svg', 'site.webmanifest', 'icone-192.png', 'icone-512.png',
  // partagés avec le site
  '../theme.js', '../ambiance.css', '../ambiance.js', '../images/logo-entete.webp', '../themes.css', '../boutons.css', '../images/lost_but_free-360.webp',
  '../images/pied/lost-but-free.webp', '../images/pied/lost-in-frames.webp', '../images/pied/lost-in-waves.webp',
  '../polices/cinzel-latin-63551c.woff2', '../polices/fraunces-latin-0e9bf5.woff2', '../polices/ibm-plex-mono-latin-cf8d2b.woff2'];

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
