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
   - Spots (poi/<carré>.json, spots-leger.json) : copie d'abord, relue au
     serveur seulement quand elle est vieille ou que le carré a changé.
   - Tuiles de carte, photos Google : gardées au fil des visites, avec
     un plafond pour ne pas remplir le téléphone.

   À CHANGER quand la liste PRECACHE change : VERSION (n'importe quelle
   nouvelle valeur). Pour le reste, les mises à jour arrivent seules.
   ===================================================================== */
var VERSION = 'v2.4.27.1';

var PORTEE = self.registration.scope;              // .../ (prod) ou .../<dépôt de dev>/ (dev)
var PREFIXE = 'b88|' + new URL(PORTEE).pathname + '|';
var STATIQUE = PREFIXE + 'statique|' + VERSION;
var DONNEES = PREFIXE + 'donnees';
var TUILES = PREFIXE + 'tuiles';
var PHOTOS = PREFIXE + 'photos';
var SPOTS = PREFIXE + 'spots';
var PLAFONDS = {};
PLAFONDS[TUILES] = 1200;
PLAFONDS[PHOTOS] = 300;
PLAFONDS[DONNEES] = 300;

// Ce qui doit marcher hors ligne dès la première visite.
var PRECACHE = [
  './', 'index.html', 'hors-ligne.html', 'bivouac88/resume.html', 'bivouac88/etapes.html', 'bivouac88/etape.html', 'bivouac88/stats.html', 'bivouac88/carte-poi.html',
  'bivouac88/journal.html', 'bivouac88/peche/meteo.html',
  'style.css', 'theme.js', 'commun.js', 'ambiance.css', 'boutons.css', 'themes.css', 'pages-simples.css', 'ambiance.js', 'saison-jeu.js', 'site.webmanifest', 'bivouac88/site.webmanifest',
  'lib/leaflet.min.css', 'lib/leaflet-cartes.min.css', 'lib/leaflet.min.js',
  'bivouac88/journal/carnet.css', 'bivouac88/journal/carnet.js', 'bivouac88/journal/journal-3d.css', 'bivouac88/journal/journal-3d.js', 'bivouac88/js/mes-spots.js',
  'espace/', 'vie-privee/', 'suivre/', 'suivre/suivre.js', 'suivre/semaine.html', 'suivre/semaine.css', 'suivre/semaine.js', 'salon/salon.js', 'salon/salon.css', 'compte/kv.js', 'compte/crypto.js', 'compte/sync_firebase.js', 'compte/account.js', 'compte/perso.js', 'bivouac88/peche/carnet.js', 'bivouac88/peche/prises.js',
  'images/logo-velo-boussole-512.png', 'images/logo-velo-boussole-400.webp', 'images/lost_but_free.webp', 'images/lost_but_free-360.webp', 'images/accueil-foret.webp',
  'images/favicon.ico', 'images/favicon-32x32.png', 'images/favicon-16x16.png',
  'images/apple-touch-icon.png', 'images/icon-192.png', 'images/lbf-icon-192.png',
  'images/lbf-favicon.ico', 'images/lbf-favicon-32x32.png', 'images/lbf-favicon-16x16.png', 'images/lbf-apple-touch-icon.png',
  'bivouac88/peche/poissons.json', 'bivouac88/peche/especes-infos.json', 'bivouac88/peche/lacs.json', 'bivouac88/peche/pays.json', 'bivouac88/peche/lune.webp',
  'bivouac88/poi/carres.json',
  'bivouac88/js/resume.js', 'bivouac88/js/stats.js', 'bivouac88/js/carte-points.js', 'bivouac88/js/carte-poi.js', 'bivouac88/js/carte-poi-2.js',
  'bivouac88/peche/meteo.js', 'bivouac88/peche/meteo-2.js',
  'images/pied/lost-but-free.webp', 'images/lost-in-frames-240.webp', 'images/mes-spots.svg', 'images/mes-prises.svg', 'popote/icone-192.png', 'radio/icone-192.png',
  'images/logo-entete.webp', 'images/lost_but_free-40.webp', 'images/mon-espace-192.webp',
  'polices/fraunces-latin-0e9bf5.woff2', 'polices/cinzel-latin-63551c.woff2', 'polices/kalam-latin-0a6a7f.woff2', 'polices/charm-latin-e51f4e.woff2',
  'assistant-bivouac88/js/widget.js', 'assistant-bivouac88/js/admin-loader.js', 'assistant-bivouac88/js/bulle.js', 'images/niamh-bulle.webp',
  'assistant-bivouac88/js/tour.js', 'assistant-bivouac88/css/character.css',
  'assistant-bivouac88/css/dialogue.css'
];

// Dossiers du site. Une autre adresse sur le même domaine (un autre dépôt
// GitHub Pages, par exemple) n'est jamais touchée.
var DOSSIERS = { bivouac88: 1, lib: 1, images: 1, polices: 1, 'livre-dor': 1, salon: 1, compte: 1, espace: 1, chiffres: 1, 'vie-privee': 1, suivre: 1, radio: 1, 'assistant-bivouac88': 1 };

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(STATIQUE).then(function (c) {
    // Un fichier manquant ne doit pas bloquer tout le reste.
    // Trois à la fois : 80 fichiers demandés d'un coup prenaient toute la 4G
    // pendant que le visiteur attendait sa page.
    var file = PRECACHE.slice();
    function suivant() {
      var u = file.shift();
      if (!u) return;
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {}).then(suivant);
    }
    return Promise.all([suivant(), suivant(), suivant()]);
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) {
      return k.indexOf(PREFIXE + 'statique|') === 0 && k !== STATIQUE;
    }).map(function (k) { return reprendre(k).then(function () { return caches.delete(k); }); }));
  }).then(function () {
    // Les carrés de spots étaient rangés avec les autres données (avant v2.1)
    return caches.open(DONNEES).then(function (c) {
      return c.keys().then(function (cles) {
        return Promise.all(cles.filter(function (r) { return /\/bivouac88\/poi\//.test(r.url); }).map(function (r) { return c.delete(r); }));
      });
    });
  }).then(function () { return self.clients.claim(); }));
});

// Nouvelle version : ce que la visite avait gardé en plus de PRECACHE (radio, livre d'or, Niamh)
// est repris, sinon ces pages ne s'ouvraient plus hors ligne après chaque mise à jour. Les images
// communes n'en font pas partie : les anciennes ne doivent pas revenir.
function reprendre(ancien) {
  return Promise.all([caches.open(ancien), caches.open(STATIQUE)]).then(function (c) {
    return c[0].keys().then(function (cles) {
      return Promise.all(cles.filter(function (r) { return /^(radio|livre-dor|assistant-bivouac88|lib|polices)\//.test(r.url.slice(PORTEE.length)); }).map(function (r) {
        return c[1].match(r).then(function (deja) { return deja || c[0].match(r).then(function (x) { return x && c[1].put(r, x); }); });
      }));
    });
  }).catch(function () { /* tant pis : la prochaine visite les regardera */ });
}

function duSite(url) {
  if (url.origin !== self.location.origin || url.href.indexOf(PORTEE) !== 0) return false;
  var reste = url.href.slice(PORTEE.length).split(/[?#]/)[0];
  if (reste === '' || reste.indexOf('/') < 0) return reste !== 'sw.js';
  return !!DOSSIERS[reste.split('/')[0]];
}

function ranger(nomCache, req, rep) {
  if (!rep || !(rep.ok || rep.type === 'opaque')) return;
  var double = rep.clone();
  caches.open(nomCache).then(function (c) {
    return c.put(req, double).then(function () { return elaguer(c, nomCache); });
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

// Chaque copie se cherche dans SON cache. caches.match() seul fouille aussi ceux
// de Lost in Sauce et de Lost in Frames, sur la même adresse : une ancienne image
// gardée là-bas passait alors devant la nouvelle, à chaque visite (26/12/2026).
function copie(req, nomCache, options) {
  return caches.open(nomCache).then(function (c) { return c.match(req, options); });
}

// Réseau d'abord, cache si hors ligne. `cle` permet de ranger plusieurs
// adresses sous une seule entrée (météo : la position change sans cesse).
// Avec une seule barre de réseau, une demande peut traîner une minute : pour
// les fichiers du site, passé PATIENCE, la copie s'affiche et le réseau finit derrière.
// Une fois la lenteur constatée, les fichiers suivants n'attendent plus (30 s).
var PATIENCE = 4000, lentJusqua = 0;
function reseauDabord(req, nomCache, cle, revalider) {
  var attente = reseauSeul(req, nomCache, cle, revalider);
  if (nomCache !== STATIQUE) return attente;
  return new Promise(function (oui) {
    var t = setTimeout(function () { lentJusqua = Date.now() + 30000; copie(req, nomCache, { ignoreSearch: req.mode === 'navigate' }).then(function (r) { if (r) oui(r); }); }, Date.now() < lentJusqua ? 200 : PATIENCE);
    attente.then(function (r) { clearTimeout(t); oui(r); });
  });
}
// Page jamais ouverte sur cet appareil, et pas de réseau : on le dit, au lieu de montrer l'accueil à une mauvaise adresse.
function horsLigne() {
  return copie(PORTEE + 'hors-ligne.html', STATIQUE).then(function (r) {
    return r ? r.text().then(function (t) { return new Response(t.replace('<head>', '<head><base href="' + PORTEE + '">'), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }) : Response.error();
  });
}
function reseauSeul(req, nomCache, cle, revalider) {
  var cleCache = cle || req;
  // revalider : demander au serveur si le fichier a changé, au lieu de se
  // contenter de la copie du navigateur (GitHub Pages la garde 10 min).
  return (revalider ? fetch(req, { cache: 'no-cache' }) : fetch(req)).then(function (rep) {
    ranger(nomCache, cleCache, rep);
    return rep;
  }).catch(function () {
    return copie(cleCache, nomCache, { ignoreSearch: !cle && req.mode === 'navigate' }).then(function (r) {
      if (r) return r;
      if (req.mode === 'navigate') return horsLigne();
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
  return copie(req, nomCache).then(function (r) {
    var reseau = chercher(req, cors).then(function (rep) { ranger(nomCache, req, rep); return rep; });
    if (r) { if (revalider) reseau.catch(function () {}); return r; }
    return reseau;
  });
}

// Spots : la copie de l'appareil d'abord (1,9 Mo à ne pas retélécharger à
// chaque visite en 4G). L'adresse porte le nombre de lieux du carré (?n=) :
// s'il change, c'est une nouvelle adresse, donc une nouvelle lecture. Au-delà
// de `jours`, la copie sert encore mais elle est renouvelée en arrière-plan.
function spots(e, req, jours) {
  return caches.open(SPOTS).then(function (c) {
    function lire() {
      return fetch(req).then(function (rep) {
        if (!rep.ok) return rep;
        var copie = rep.clone();
        e.waitUntil(c.delete(req, { ignoreSearch: true }).then(function () { return c.put(req, copie); }).catch(function () {}));
        return rep;
      });
    }
    return c.match(req).then(function (r) {
      if (!r) return lire().catch(function () { return c.match(req, { ignoreSearch: true }).then(function (v) { return v || Response.error(); }); });
      if (!(Date.now() - new Date(r.headers.get('date')).getTime() < jours * 864e5)) e.waitUntil(lire().catch(function () {}));
      return r;
    });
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
  // Boutons de la radio (radio/radio.js) : l'appui est renvoyé à la page qui joue, la notification reste
  if (e.notification.data && e.notification.data.radio) {
    e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
      var page = l.filter(function (c) { return new URL(c.url).pathname === new URL('radio/', PORTEE).pathname; })[0];
      if (page && e.action) { page.postMessage({ radio: e.action }); return; }
      e.notification.close();
      return page ? page.focus() : self.clients.openWindow(new URL('radio/', PORTEE).href);
    }));
    return;
  }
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
      if (/\/spots-leger\.json$/.test(url.pathname)) { e.respondWith(spots(e, req, 1)); return; }
      if (/\/poi\/[^/]+\.json$/.test(url.pathname) && !/carres\.json$/.test(url.pathname)) { e.respondWith(spots(e, req, 7)); return; }
      e.respondWith(reseauDabord(req, STATIQUE));
      return;
    }
    // Bibliothèques (Leaflet, d3…) et polices : elles ne changent jamais sans
    // changer de nom, inutile de redemander au serveur à chaque page.
    if (/^(lib|polices|assistant-bivouac88\/lib)\//.test(url.href.slice(PORTEE.length))) { e.respondWith(cacheDabord(req, STATIQUE, true)); return; }
    if (/\.(m?js|css)$/.test(url.pathname)) { e.respondWith(reseauDabord(req, STATIQUE, null, true)); return; }
    e.respondWith(cacheDabord(req, STATIQUE, true));
    return;
  }

  // Lost in Sauce et Lost in Frames ont leur propre sw.js : ici, seulement la première visite sans réseau
  if (req.mode === 'navigate' && url.href.indexOf(PORTEE) === 0 && /^(popote|lost-in-frames)\//.test(url.href.slice(PORTEE.length))) { e.respondWith(fetch(req).catch(horsLigne)); return; }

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

  // Tout le reste (statistiques Cloudflare, Worker d'authentification…) : réseau normal.
});
