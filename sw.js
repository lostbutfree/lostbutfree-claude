/* =====================================================================
   sw.js — Bivouac88 hors ligne
   Enregistré par commun.js sur toutes les pages (sauf trace.html et 404).

   Principe : le site doit s'ouvrir même sans réseau, avec les dernières
   données connues. Aucune donnée n'est inventée : on ne sert que ce que
   le navigateur a déjà reçu du serveur, donc la règle de discrétion
   (filtrage côté serveur + côté page) s'applique telle quelle.

   - Pages HTML et données (API, JSON, météo) : réseau d'abord, copie en
     cache si le réseau manque.
   - CSS et JS du site : réseau d'abord aussi (en revalidant auprès du
     serveur), sinon une mise à jour n'apparaissait qu'à la visite
     suivante, voire plus tard (2026-12-06 : ancienne Niamh qui restait).
   - Images, modèles 3D, bibliothèques : copie en cache tout de suite, mise
     à jour en arrière-plan pour la visite suivante.
   - Tuiles de carte, photos Google, POI : gardées au fil des visites, avec
     un plafond pour ne pas remplir le téléphone.

   À CHANGER quand la liste PRECACHE change : VERSION (n'importe quelle
   nouvelle valeur). Pour le reste, les mises à jour arrivent seules.
   ===================================================================== */
var VERSION = 'v2.0.0-compte';

var PORTEE = self.registration.scope;              // .../ (prod) ou .../<dépôt de dev>/ (dev)
var PREFIXE = 'b88|' + new URL(PORTEE).pathname + '|';
var STATIQUE = PREFIXE + 'statique|' + VERSION;
var DONNEES = PREFIXE + 'donnees';
var TUILES = PREFIXE + 'tuiles';
var PHOTOS = PREFIXE + 'photos';
var PLAFONDS = {};
PLAFONDS[TUILES] = 1200;
PLAFONDS[PHOTOS] = 300;
PLAFONDS[DONNEES] = 300;

// Ce qui doit marcher hors ligne dès la première visite.
var PRECACHE = [
  './', 'index.html', 'bivouac88/resume.html', 'bivouac88/etapes.html', 'bivouac88/etape.html', 'bivouac88/stats.html', 'bivouac88/carte-poi.html',
  'bivouac88/journal.html', 'bivouac88/peche/meteo.html',
  'style.css', 'commun.js', 'ambiance.css', 'boutons.css', 'ambiance.js', 'site.webmanifest', 'bivouac88/site.webmanifest',
  'lib/leaflet.min.css', 'lib/leaflet-cartes.min.css', 'lib/leaflet.min.js', 'lib/MarkerCluster.min.css',
  'lib/MarkerCluster.Default.min.css', 'lib/leaflet.markercluster.min.js',
  'bivouac88/journal/carnet.css', 'bivouac88/journal/carnet.js', 'bivouac88/journal/journal-3d.css', 'bivouac88/journal/journal-3d.js', 'bivouac88/js/mes-spots.js',
  'espace/', 'vie-privee/', 'suivre/', 'suivre/suivre.js', 'suivre/semaine.html', 'suivre/semaine.css', 'suivre/semaine.js', 'salon/salon.js', 'salon/salon.css', 'compte/kv.js', 'compte/crypto.js', 'compte/sync_firebase.js', 'compte/account.js', 'compte/partage.js', 'compte/perso.js', 'bivouac88/peche/carnet.js', 'bivouac88/peche/prises.js',
  'images/logo-velo-boussole-512.png', 'images/lost_but_free.webp', 'images/lost_but_free-360.webp', 'images/accueil-foret.webp',
  'images/favicon.ico', 'images/favicon-32x32.png', 'images/favicon-16x16.png',
  'images/apple-touch-icon.png', 'images/icon-192.png', 'images/lbf-icon-192.png',
  'images/lbf-favicon.ico', 'images/lbf-favicon-32x32.png', 'images/lbf-favicon-16x16.png', 'images/lbf-apple-touch-icon.png',
  'bivouac88/peche/poissons.json', 'bivouac88/peche/especes-infos.json', 'bivouac88/peche/lacs.json', 'bivouac88/peche/pays.json', 'bivouac88/peche/lune.webp',
  'bivouac88/poi/carres.json',
  'bivouac88/js/resume.js', 'bivouac88/js/carte-poi.js', 'bivouac88/js/carte-poi-2.js',
  'bivouac88/peche/meteo.js', 'bivouac88/peche/meteo-2.js',
  'images/logo-entete.webp', 'images/lost_but_free-40.webp',
  'polices/fraunces-latin-0e9bf5.woff2', 'polices/cinzel-latin-63551c.woff2',
  'assistant-bivouac88/js/widget.js', 'assistant-bivouac88/js/admin-loader.js',
  'assistant-bivouac88/js/tour.js', 'assistant-bivouac88/css/character.css',
  'assistant-bivouac88/css/dialogue.css'
];

// Dossiers du site. Une autre adresse sur le même domaine (un autre dépôt
// GitHub Pages, par exemple) n'est jamais touchée.
var DOSSIERS = { bivouac88: 1, lib: 1, images: 1, polices: 1, 'livre-dor': 1, salon: 1, compte: 1, espace: 1, 'vie-privee': 1, suivre: 1, radio: 1, 'assistant-bivouac88': 1 };

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(STATIQUE).then(function (c) {
    // Un fichier manquant ne doit pas bloquer tout le reste.
    return Promise.all(PRECACHE.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) {
      return k.indexOf(PREFIXE + 'statique|') === 0 && k !== STATIQUE;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function duSite(url) {
  if (url.origin !== self.location.origin || url.href.indexOf(PORTEE) !== 0) return false;
  var reste = url.href.slice(PORTEE.length).split(/[?#]/)[0];
  if (reste === '' || reste.indexOf('/') < 0) return reste !== 'sw.js';
  return !!DOSSIERS[reste.split('/')[0]];
}

function ranger(nomCache, req, rep) {
  if (!rep || !(rep.ok || rep.type === 'opaque')) return;
  var copie = rep.clone();
  caches.open(nomCache).then(function (c) {
    return c.put(req, copie).then(function () { return elaguer(c, nomCache); });
  }).catch(function () {});
}

function elaguer(c, nomCache) {
  var max = PLAFONDS[nomCache];
  if (!max) return;
  return c.keys().then(function (cles) {
    // Les plus anciennes entrées partent en premier.
    return Promise.all(cles.slice(0, Math.max(0, cles.length - max)).map(function (k) { return c.delete(k); }));
  });
}

// Réseau d'abord, cache si hors ligne. `cle` permet de ranger plusieurs
// adresses sous une seule entrée (météo : la position change sans cesse).
function reseauDabord(req, nomCache, cle, revalider) {
  var cleCache = cle || req;
  // revalider : demander au serveur si le fichier a changé, au lieu de se
  // contenter de la copie du navigateur (GitHub Pages la garde 10 min).
  return (revalider ? fetch(req, { cache: 'no-cache' }) : fetch(req)).then(function (rep) {
    ranger(nomCache, cleCache, rep);
    return rep;
  }).catch(function () {
    return caches.match(cleCache, { ignoreSearch: !cle && req.mode === 'navigate' }).then(function (r) {
      if (r) return r;
      if (req.mode === 'navigate') return caches.match(PORTEE, { ignoreSearch: true }).then(function (i) { return i || Response.error(); });
      return Response.error();
    });
  });
}

// Images d'un autre site : on les redemande en mode CORS quand c'est
// possible. Une réponse « opaque » compte pour plusieurs Mo dans le quota
// du navigateur, une réponse CORS pour sa vraie taille.
function chercher(req, cors) {
  if (!cors) return fetch(req);
  return fetch(req.url, { mode: 'cors', credentials: 'omit' }).catch(function () { return fetch(req); });
}

// Cache tout de suite, mise à jour en arrière-plan.
function cacheDabord(req, nomCache, revalider, cors) {
  return caches.match(req).then(function (r) {
    var reseau = chercher(req, cors).then(function (rep) { ranger(nomCache, req, rep); return rep; });
    if (r) { if (revalider) reseau.catch(function () {}); return r; }
    return reseau;
  });
}

// ---------- Notifications (page suivre/) ----------
// Le message reçu est vide : la nouvelle est lue ici, sur le relais. Jamais de lieu.
var RELAIS = 'https://lbf-salon-test.lostbutfree.workers.dev';
self.addEventListener('push', function (e) {
  e.waitUntil(fetch(RELAIS + '/suivre', { cache: 'no-store' }).then(function (r) { return r.json(); })
    .then(function (d) { return d.dernier; }).catch(function () { return null; })
    .then(function (n) {
      // Le navigateur exige d'afficher quelque chose, même si le relais n'a pas répondu.
      n = n || { titre: 'La lettre de la semaine', texte: 'À découvrir sur le site.', chemin: 'suivre/semaine.html' };
      return self.registration.showNotification(n.titre, {
        body: n.texte, icon: PORTEE + 'images/lbf-icon-192.png', badge: PORTEE + 'images/notif-pastille.png', image: PORTEE + 'images/notif-lettre.webp', tag: 'lbf-suivre', renotify: true, lang: 'fr', data: { chemin: n.chemin }
      });
    }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL(e.notification.data && e.notification.data.chemin || '', PORTEE).href;
  if (url.indexOf(PORTEE) !== 0) url = PORTEE;
  e.waitUntil(self.clients.openWindow(url));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;          // commentaires, likes, connexion admin : jamais en cache
  var url = new URL(req.url);

  // Liens reçus par e-mail (code à usage unique dans l'adresse) : jamais en cache
  if (url.searchParams.has('oobCode')) return;

  // Site lui-même
  if (duSite(url)) {
    if (req.mode === 'navigate' || /\.html$/.test(url.pathname)) { e.respondWith(reseauDabord(req, STATIQUE)); return; }
    // Manifestes : réseau d'abord, sinon Chrome installe l'appli avec un
    // ancien nom ou d'anciennes icônes restés en cache.
    if (/\.webmanifest$/.test(url.pathname)) { e.respondWith(reseauDabord(req, STATIQUE)); return; }
    if (/\.json$/.test(url.pathname)) {
      // poi/<carré>.json : volumineux, gardés au fil des visites
      e.respondWith(reseauDabord(req, /\/poi\/[^/]+\.json$/.test(url.pathname) && !/carres\.json$/.test(url.pathname) ? DONNEES : STATIQUE));
      return;
    }
    // Bibliothèques (Leaflet, d3…) et polices : elles ne changent jamais sans
    // changer de nom, inutile de redemander au serveur à chaque page.
    if (/^(lib|polices)\//.test(url.href.slice(PORTEE.length))) { e.respondWith(cacheDabord(req, STATIQUE, true)); return; }
    if (/\.(m?js|css)$/.test(url.pathname)) { e.respondWith(reseauDabord(req, STATIQUE, null, true)); return; }
    e.respondWith(cacheDabord(req, STATIQUE, true));
    return;
  }

  // API Apps Script (étapes, journal, GPX, commentaires…)
  if (url.hostname === 'script.google.com' || url.hostname === 'script.googleusercontent.com') {
    e.respondWith(reseauDabord(req, DONNEES)); return;
  }

  // Météo : une seule copie par type de requête, quelle que soit la position
  if (url.hostname === 'api.open-meteo.com') {
    var type = url.searchParams.has('past_days') ? 'historique' : 'prevision';
    e.respondWith(reseauDabord(req, DONNEES, new Request(PORTEE + '__meteo-' + type)));
    return;
  }

  // Tuiles de carte
  if (/(^|\.)tile\.openstreetmap\.org$/.test(url.hostname)) { e.respondWith(cacheDabord(req, TUILES, false, true)); return; }

  // Photos (étapes, journal, galerie)
  if (url.hostname === 'lh3.googleusercontent.com') { e.respondWith(cacheDabord(req, PHOTOS, false, true)); return; }

  // Bibliothèques et polices versionnées
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com' || url.hostname === 'www.gstatic.com') {
    e.respondWith(cacheDabord(req, STATIQUE, url.hostname === 'fonts.googleapis.com'));
  }
  // Tout le reste (statistiques Cloudflare, Worker d'authentification…) : réseau normal.
});
