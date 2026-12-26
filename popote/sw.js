/* Lost in Sauce sans réseau. Ne contrôle que son dossier.
   À CHANGER à chaque modification : VERSION. */
var VERSION = '1.0.12';
var PREFIXE = 'popote|' + new URL(self.registration.scope).pathname + '|';
var CACHE = PREFIXE + VERSION;
var FICHIERS = ['./', 'popote.css', 'ingredients.js', 'recettes.js', 'precisions.js', 'bases.js', 'portions.js', 'dessins.js', 'gestes.js', 'miennes.js', 'popote.js', 'icone.svg', 'site.webmanifest', 'icone-192.png', 'icone-512.png',
  // partagés avec le site
  '../theme.js', '../ambiance.css', '../ambiance.js', '../images/logo-entete.webp', '../themes.css', '../boutons.css', '../images/lost_but_free-360.webp', '../images/lbf-icon-192.png', '../images/icon-192.png', '../images/lost-and-found-192.png',
  '../compte/perso.js', '../compte/kv.js', '../compte/crypto.js', '../compte/sync_firebase.js', '../compte/account.js',
  '../images/pied/lost-but-free.webp', '../images/lost-in-frames-240.webp', '../radio/icone-192.png',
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
// La copie du téléphone d'abord : tout s'ouvre d'un coup, même avec une barre de réseau.
// Les fichiers de popote/ changent tous ensemble, avec VERSION. Ceux partagés avec le site
// se remettent à jour derrière, pour la fois suivante.
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var ici = u.pathname.indexOf(new URL(self.registration.scope).pathname) === 0;
  var travail = caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (copie) {
      if (copie && ici) return { rep: copie };
      var reseau = fetch(e.request, { cache: 'no-cache' }).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; });
      return copie ? { rep: copie, suite: reseau.catch(function () { /* sans réseau */ }) } : { rep: reseau };
    });
  });
  e.respondWith(travail.then(function (t) { return t.rep; }));
  e.waitUntil(travail.then(function (t) { return t.suite; }).catch(function () { /* sans réseau */ }));
});
