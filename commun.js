/* Bivouac88 · script commun : thème clair / sombre, menu, pied de page, lien de don.
   À charger dans le <head>, sans "defer" : le thème s'applique avant l'affichage. */
(function () {
  'use strict';

  // ---- Adresse de l'API (Google Apps Script) : UNIQUE endroit à modifier ----
  // resume.html, etapes.html et stats.html la récupèrent via B88.API.
  // trace.html garde sa propre copie : elle ne charge pas commun.js (page
  // volontairement minimale, sans menu ni pied de page).
  var API_URL = 'https://script.google.com/macros/s/AKfycbyptX2-OXsxh8yXqk9Hi_ygvcxP1_4vD0AT-KzZPcTFzR9AfEKHbQnBvgi3Pvw5a-LL/exec';
  // ---- Lien de la cagnotte : UNIQUE endroit à modifier ----
  // Les liens <a data-don> de toutes les pages reçoivent cette adresse.
  var DON_URL = 'https://www.leetchi.com/fr/c/bivouac88-4670104';
  var DON_OK = DON_URL.indexOf('https://www.leetchi.com/') === 0;
  // Racine du site = dossier de commun.js (marche à la racine, dans bivouac88/,
  // dans bivouac88/peche/ et sur le site de test dans un sous-dossier).
  var dossier = document.currentScript ? new URL('.', document.currentScript.src).href : '';
  // Pages du projet Bivouac88
  var projet = dossier + 'bivouac88/';
  // Échappe le texte avant de l'insérer dans du HTML (à utiliser sur toute donnée venant d'une API)
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Un payload d'étapes reçu de l'API ressemble-t-il à ce qu'on attend ? (resume.html,
  // etapes.html, stats.html partagent exactement cette vérification avant de l'utiliser)
  function donneesValides(d) {
    return !!d && typeof d === 'object' && !d.erreur && !!d.totaux && Array.isArray(d.etapes);
  }
  // Formats de nombres français, partagés par resume.html/etapes.html/stats.html
  function fmt(n) { return Number(n || 0).toLocaleString('fr-FR'); }
  function fmtDec(n, d) {
    d = (d !== undefined) ? d : 1;
    return Number(n || 0).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  // Anime un nombre de 0 à sa valeur finale (ou l'affiche directement si
  // mouvement réduit). Partagé par resume.html/stats.html.
  function compteur(el, val, suffixe, duree) {
    var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduit || !el) { if (el) el.textContent = fmt(val) + (suffixe || ''); return; }
    var depart = null;
    function pas(horodatage) {
      if (!depart) depart = horodatage;
      var p = Math.min(1, (horodatage - depart) / (duree || 1100));
      var ease = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(val * ease)) + (suffixe || '');
      if (p < 1) requestAnimationFrame(pas);
    }
    requestAnimationFrame(pas);
  }
  // Lit un temps écrit "5 h 42", "4 h 07", "4h30" ou "4:30" en minutes.
  // Partagé par resume.html/stats.html.
  function parseMinutes(str) {
    if (!str) return 0;
    var m = String(str).match(/(\d+)\s*(?:h|:)\s*(\d+)?/i);
    if (m) return (parseInt(m[1], 10) || 0) * 60 + (parseInt(m[2], 10) || 0);
    var num = parseFloat(str);
    return isNaN(num) ? 0 : Math.round(num * 60);
  }
  // SÉCURITÉ DE POSITION : tant que la date de départ n'est pas passée, l'étape
  // à venir ne doit laisser sortir ni ville, ni point sur la carte, ni chiffre.
  // On ne garde que son numéro, avec `secrete: true` pour que les pages affichent
  // « Destination tenue secrète ». Levé tout seul à l'heure du départ. Sans date
  // lisible, on cache tant qu'aucune étape n'est faite. Même règle côté Apps
  // Script (donneesPubliques_ dans 3_Public.gs). Les autres données (lacs,
  // journal…) n'ont pas de liste d'étapes et passent telles quelles.
  function cacherAvantDepart(d) {
    if (!d || !Array.isArray(d.etapes)) return d;
    var cible = d.depart ? new Date(d.depart).getTime() : NaN;
    var enRoute = isNaN(cible)
      ? d.etapes.some(function (e) { return e && e.fait; })
      : cible <= Date.now();
    if (!enRoute) {
      d.etapes = d.etapes.map(function (e) {
        return !e || e.fait ? e : { jour: e.jour, fait: false, secrete: true };
      });
    }
    return d;
  }
  // Dernière version des étapes et du carnet, gardée par notre relais (salon/relais/worker.js,
  // une seule copie écrasée à chaque changement) : elle sert quand l'API tarde ou ne répond pas.
  // Renvoie le texte de la copie, ou échoue si l'adresse demandée n'en a pas.
  function copieDuRelais(url) {
    var m = /\?(public|journal)=1$/.exec(url);
    if (!m) return Promise.reject(new Error('sans copie'));
    return fetch('https://lbf-salon-test.lostbutfree.workers.dev/copie/' + m[1]).then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); });
  }
  // Charge des données JSON avec cache local « stale-while-revalidate » : affiche
  // immédiatement la dernière version connue (si elle est valide), puis va chercher la
  // version à jour en tâche de fond et ne redessine que si le texte a changé. Partagé par
  // resume.html/etapes.html/stats.html, qui utilisent la MÊME clé de cache : naviguer de
  // l'une à l'autre profite déjà du cache rempli par la première page visitée.
  //   opts.cle           : clé localStorage
  //   opts.url           : URL à charger (texte, parsé en JSON ensuite)
  //   opts.valide(d)      : les données ont-elles la forme attendue ?
  //   opts.afficher(d, estCache) : appelé pour dessiner les données (une fois pour la
  //                         version en cache si elle existe, puis à nouveau pour la
  //                         version fraîche si le texte a changé)
  //   opts.messageErreur(affiche) : appelé si le chargement réseau échoue ; `affiche`
  //                         indique si une version en cache a pu être montrée malgré tout
  //   opts.sansDonnees()  : optionnel, appelé seulement si le réseau échoue ET qu'aucune
  //                         version en cache n'existait
  //   opts.verifTaille(txt) : optionnel, garde-fou appelé sur le texte brut avant de le
  //                         parser ; renvoyer false fait échouer le chargement comme une
  //                         erreur réseau (ex. résume.html refuse une réponse > 2 Mo)
  // Première visite (rien dans le navigateur) : la copie du relais s'affiche en attendant l'API.
  function chargerAvecCache(opts) {
    var affiche = null;
    try {
      var brut = localStorage.getItem(opts.cle);
      if (brut) {
        var c = cacherAvantDepart(JSON.parse(brut));
        if (opts.valide(c)) { opts.afficher(c, true); affiche = brut; }
      }
    } catch (e) { affiche = null; }

    var repondu = false, deLaCopie = false;
    var copie = affiche ? Promise.resolve() : copieDuRelais(opts.url).then(function (txt) {
      var d = cacherAvantDepart(JSON.parse(txt));
      if (repondu || !opts.valide(d)) return;
      if (Array.isArray(d.etapes)) txt = JSON.stringify(d);
      opts.afficher(d, true);
      affiche = txt; deLaCopie = true;
    }).catch(function () {});

    fetch(opts.url)
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); })
      .then(function (txt) {
        if (opts.verifTaille && !opts.verifTaille(txt)) throw new Error('taille');
        var d = cacherAvantDepart(JSON.parse(txt));
        if (!opts.valide(d)) throw new Error('format');
        repondu = true;
        // La copie gardée dans le navigateur est la version filtrée.
        if (Array.isArray(d.etapes)) txt = JSON.stringify(d);
        try { localStorage.setItem(opts.cle, txt); } catch (e) {}
        if (txt !== affiche) {
          // Une erreur ici vient de la page, pas du réseau : on la montre
          // dans la console au lieu de la cacher derrière « Données
          // indisponibles », qui ferait croire à un souci de connexion.
          try { opts.afficher(d, false); }
          catch (err) { if (window.console) console.error('[Bivouac88] Affichage impossible :', err); }
        }
      })
      .catch(function () {
        return copie.then(function () {
          if (deLaCopie) return;   // données récentes à l'écran : rien à signaler
          opts.messageErreur(!!affiche);
          if (!affiche && opts.sansDonnees) opts.sansDonnees();
        });
      });
  }
  // Une carte posée au milieu d'une page ne doit pas voler le défilement :
  // la molette (ou un doigt sur téléphone) fait descendre la page. Un clic
  // ou un toucher sur la carte la « réveille » ; elle se rendort quand on
  // en sort. Pas pour les pages où la carte occupe tout l'écran.
  // Partagé par resume.html et peche/meteo.html.
  function carteCalme(map) {
    if (!map || !map.getContainer) return map;
    var el = map.getContainer();
    var tactile = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var bulle = document.createElement('div');
    bulle.className = 'carte-calme-bulle';
    bulle.setAttribute('aria-hidden', 'true');
    bulle.textContent = tactile ? 'Touche la carte pour la déplacer' : 'Clique sur la carte pour zoomer';
    el.appendChild(bulle);
    var minuteur = null, eveillee = false;
    function montrer() {
      if (eveillee) return;
      bulle.classList.add('visible');
      clearTimeout(minuteur);
      minuteur = setTimeout(function () { bulle.classList.remove('visible'); }, 1400);
    }
    function dormir() {
      eveillee = false;
      map.scrollWheelZoom.disable();
      if (tactile && map.dragging) map.dragging.disable();
    }
    function reveiller() {
      if (eveillee) return;
      eveillee = true;
      bulle.classList.remove('visible');
      map.scrollWheelZoom.enable();
      if (map.dragging) map.dragging.enable();
    }
    dormir();
    el.addEventListener('wheel', montrer, { passive: true });
    el.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length === 1) montrer(); }, { passive: true });
    map.on('click focus', reveiller);
    el.addEventListener('mouseleave', dormir);
    document.addEventListener('touchstart', function (e) { if (eveillee && !el.contains(e.target)) dormir(); }, { passive: true });
    return map;
  }
  // Crée un activateur de révélation au scroll pour les éléments .reveal : observe une
  // racine donnée et leur ajoute .in-vue dès qu'ils entrent dans la zone visible (ou
  // immédiatement si mouvement réduit / pas d'IntersectionObserver). L'activateur
  // retourné peut être appelé une seule fois sur tout le document (resume.html,
  // stats.html) ou réutilisé à chaque nouveau rendu (etapes.html, qui réaffiche sa
  // liste d'étapes au fur et à mesure que les données arrivent).
  // Partagé par resume.html/etapes.html/stats.html.
  function creerRevelateur(options) {
    var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var observateur = (!reduit && 'IntersectionObserver' in window)
      ? new IntersectionObserver(function (entrees) {
          entrees.forEach(function (ent) {
            if (ent.isIntersecting) { ent.target.classList.add('in-vue'); observateur.unobserve(ent.target); }
          });
        }, options || { threshold: .1 })
      : null;
    return function (racine) {
      var liste = (racine || document).querySelectorAll('.reveal');
      if (observateur) liste.forEach(function (el) { observateur.observe(el); });
      else liste.forEach(function (el) { el.classList.add('in-vue'); });
    };
  }
  // Émoji résumant des conditions météo, partagé par etapes.html/stats.html
  function iconeMeteo(conditions) {
    var c = (conditions && conditions[0]) || '';
    if (/dégagé/i.test(c)) return '☀️';
    if (/peu nuageux/i.test(c)) return '🌤️';
    if (/nuageux|couvert/i.test(c)) return '☁️';
    if (/orage/i.test(c)) return '⛈️';
    if (/neige/i.test(c)) return '❄️';
    if (/brouillard|brume/i.test(c)) return '🌫️';
    if (/pluie|averse/i.test(c)) return '🌧️';
    return '🌡️';
  }
function b88Cache(cle, fetcher, callback) {
  try {
    var brut = localStorage.getItem(cle);
    if (brut) callback(JSON.parse(brut), false);
  } catch (e) {}
  fetcher(function (data) {
    try { localStorage.setItem(cle, JSON.stringify(data)); } catch (e) {}
    callback(data, true);
  });
}
// callback(pos) dès qu'une position correcte est connue, callback(null) si aucune.
// affiner = true : callback peut être rappelé une 2e fois, avec une position plus précise.
function b88Geo(conteneur, callback, forcer, affiner) {
   var CLE = 'b88-gps-choice';
  var DUREE = 30 * 24 * 60 * 60 * 1000;
  var choix = null;

  function memoriser(valeur) {
    try {
      localStorage.setItem(CLE, JSON.stringify({
        value: valeur,
        expires: Date.now() + DUREE
      }));
    } catch (e) {}
  }

  try {
    var sauvegarde = JSON.parse(localStorage.getItem(CLE));
    if (sauvegarde && sauvegarde.expires > Date.now()) {
      choix = sauvegarde.value === true;
    } else {
      localStorage.removeItem(CLE);
    }
  } catch (e) {}

  function obtenirPosition() {
    if (!navigator.geolocation) {
      callback(null);
      return;
    }

    // 24/12/2026 : avant, on attendait directement le GPS précis (~10 s sur téléphone).
    // Maintenant, d'abord la position rapide (antennes et Wi-Fi, ou une position de moins
    // de 5 min), puis le GPS précis en plus si la page le demande ou si la rapide échoue.
    var donnee = null, enCours = 0;
    function demander(precis) {
      enCours++;
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          enCours--;
          var c = pos.coords;
          if (donnee && c.accuracy >= donnee.accuracy) return;   // rien de mieux que ce qu'on a
          donnee = { lat: c.latitude, lon: c.longitude, accuracy: c.accuracy };
          callback(donnee);
        },
        function (err) {
          enCours--;
          if (donnee) return;
          if (!precis && !affiner && err.code !== 1) { demander(true); return; }   // 1 = refusé
          if (!enCours) callback(null);
        },
        precis ? { enableHighAccuracy: true, maximumAge: 30000, timeout: 20000 }
          : { enableHighAccuracy: false, maximumAge: 300000, timeout: 6000 }
      );
    }
    demander(false);
    if (affiner) demander(true);
  }
// Si la personne a déjà accepté, le bouton sert simplement à
// récupérer sa position et à recentrer la carte.
if (choix === true) {
  obtenirPosition();
  return;
}
// Si elle avait refusé, le bouton lui permet de changer d'avis.
if (choix === false && !forcer) {
  callback(null);
  return;
}
if (!conteneur) {
  callback(null);
  return;
}
var panneau = document.createElement('section');
panneau.className = 'b88-geo-consent';
panneau.setAttribute('role', 'dialog');
panneau.setAttribute('aria-modal', 'true');
panneau.setAttribute('aria-labelledby', 'b88-geo-titre');

var fenetre = document.createElement('div');
fenetre.className = 'b88-geo-dialog';

var titre = document.createElement('h2');
titre.id = 'b88-geo-titre';
titre.textContent = 'Ta position';

var texte = document.createElement('p');
texte.textContent =
  'Pour te montrer la carte et la météo autour de toi, Bivouac88 peut utiliser ta position. ' +
  'Open-Meteo la reçoit, arrondie à 1 km environ, pour les prévisions. ' +
  'OpenStreetMap peut déduire la zone affichée sur la carte. ' +
  'Bivouac88 ne reçoit ni ne conserve tes coordonnées. Ton choix est gardé 30 jours.';

var accepter = document.createElement('button');
accepter.type = 'button';
accepter.className = 'b88-geo-accepter';
accepter.textContent = 'Utiliser ma position';

var refuser = document.createElement('button');
refuser.type = 'button';
refuser.className = 'b88-geo-refuser';
refuser.textContent = 'Continuer sans GPS';

fenetre.appendChild(titre);
fenetre.appendChild(texte);
fenetre.appendChild(accepter);
fenetre.appendChild(refuser);
panneau.appendChild(fenetre);

document.body.appendChild(panneau);
accepter.focus();

  accepter.addEventListener('click', function () {
    memoriser(true);
    panneau.remove();
    obtenirPosition();
  });

  refuser.addEventListener('click', function () {
    memoriser(false);
    panneau.remove();
    callback(null);
  });
}

// Version du site, affichée dans le pied de page. Les pages sans commun.js (Mon espace,
// Être prévenu, lettre de la semaine, Vie privée, radio, 404) l'ont en clair dans leur
// HTML : pour la changer partout, chercher « pied-version ».
// Règle (Tito, 25/12) : petit ajustement 2.2.6.1, vrai changement 2.2.7, grosse mise à jour 2.3 ; Lost in Frames le reprend tout seul (source-lost-in-frames/build.py).
var VERSION = 'v2.4.22.2';

// Badge d'état du voyage (résumé, étapes, stats) : « Préparatifs » tant que
// la date de départ n'est pas passée, « En route » ensuite.
function badgeVoyage(el, depart) {
  if (!el) return;
  var cible = depart ? new Date(depart).getTime() : NaN;
  var avant = !isNaN(cible) && cible > Date.now();
  el.innerHTML = '<i></i>' + (avant ? 'Préparatifs' : 'En route');
}

window.B88 = Object.freeze({
  API: API_URL,
  VERSION: VERSION,
  DON_URL: DON_URL,
  racine: dossier,
  projet: projet,
  esc: esc,
  cache: b88Cache,
  geo: b88Geo,
  donneesValides: donneesValides,
  fmt: fmt,
  fmtDec: fmtDec,
  iconeMeteo: iconeMeteo,
  compteur: compteur,
  parseMinutes: parseMinutes,
  creerRevelateur: creerRevelateur,
  chargerAvecCache: chargerAvecCache,
  copieDuRelais: copieDuRelais,
  cacherAvantDepart: cacherAvantDepart,
  carteCalme: carteCalme,
  badgeVoyage: badgeVoyage,
  // Bouton Partager : utilisé par l'en-tête commun et par le hub (index.html)
  partager: partager
});

   
// ---- Conserver le mode admin pendant la navigation interne ----
document.addEventListener('click', function (event) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) return;

  const lien = event.target.closest('a[href]');
  if (!lien || lien.hasAttribute('download')) return;
  if (lien.target && lien.target !== '_self') return;

  const paramsActuels = new URLSearchParams(window.location.search);

  if (paramsActuels.get('edit') !== 'bivouac88admin') return;

  let destination;

  try {
    destination = new URL(lien.href, window.location.href);
  } catch (error) {
    return;
  }

  // Ne transmettre le mode admin qu'aux pages du même site.
  if (destination.origin !== window.location.origin) return;

  destination.searchParams.set('edit', 'bivouac88admin');
  lien.href = destination.href;
}, true);

   
// ---- Bivouaciste : chargement des scènes publiques et admin ----
var b88Loader = document.createElement('script');
b88Loader.type = 'module';
b88Loader.src = dossier + 'assistant-bivouac88/js/admin-loader.js';
document.head.appendChild(b88Loader);
   
     // ---- Moteur de visite guidée indépendant ----
  var scriptTour = document.createElement('script');
  scriptTour.type = 'module';
  scriptTour.src = dossier + 'assistant-bivouac88/js/tour.js';
  document.head.appendChild(scriptTour);
var SOLEIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
var LUNE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt) n.textContent = txt;
    return n;
  }
  function lienDon(a) {
    if (!DON_OK) return;
    a.href = DON_URL;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }

  // ---- Bouton Partager (un seul code pour toutes les pages) ----
  // Dans le navigateur d'Instagram (Android), ni le partage du système ni
  // le presse-papiers moderne ne sont toujours là : copie à l'ancienne.
  function copierALAncienne(texte) {
    try {
      var zone = document.createElement('textarea');
      zone.value = texte;
      zone.setAttribute('readonly', '');
      zone.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(zone);
      zone.select();
      zone.setSelectionRange(0, texte.length);
      var ok = document.execCommand('copy');
      zone.remove();
      return ok;
    } catch (e) { return false; }
  }
  function partager(btn) {
    var url = location.href;
    function copie(ok) {
      var icone = btn.querySelector('svg') || btn._icone;   // bouton du hub : une flèche, sans texte
      if (icone) { btn._icone = icone; btn.title = ok ? 'Lien copié' : 'Copie impossible'; }
      btn.textContent = icone ? (ok ? '✓' : '✕') : ok ? 'Lien copié ✓' : 'Copie impossible';
      setTimeout(function () {
        if (icone) { btn.replaceChildren(icone); btn.title = 'Partager'; } else btn.textContent = 'Partager';
      }, 2000);
    }
    if (navigator.share) {
      navigator.share({ title: 'Bivouac88', url: url }).catch(function () {});
    } else if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(url).then(function () { copie(true); })
        .catch(function () { copie(copierALAncienne(url)); });
    } else {
      copie(copierALAncienne(url));
    }
  }

  // ---- En-tête commun : logo, nom, Soutenir, Partager ----
  function construireEntete() {
var insta = /Instagram/.test(navigator.userAgent);
var marque = el('div', insta ? 'marque marque--insta' : 'marque');
     var logo = el('a', 'logo');
    logo.href = projet + 'resume.html';
    logo.setAttribute('aria-label', 'Bivouac88 · accueil');
    var img = document.createElement('img');
    img.src = dossier + 'images/logo-entete.webp';
    img.fetchPriority = 'high';
    img.alt = '';
    img.width = 90;
    img.height = 90;
    var nom = el('span', null, 'Bivouac');
    nom.appendChild(el('em', null, '88'));
    logo.appendChild(img);
    logo.appendChild(nom);
    var don = el('a', 'btn-don', 'Soutenir');
    don.setAttribute('data-don', '');
    var part = el('button', 'btn-partage', 'Partager');
    part.type = 'button';
    part.title = 'Partager';
    part.addEventListener('click', function () { partager(part); });
    marque.appendChild(logo);
    marque.appendChild(el('small', null, "Tour d'Europe à vélo"));
    marque.appendChild(don);
    marque.appendChild(part);
    return marque;
  }

  // Le thème lui-même (jour, nuit, couleurs) vit dans theme.js, chargé juste avant.
  function majIcone() {
    var b = document.getElementById('btn-theme');
    if (b) b.innerHTML = (document.documentElement.getAttribute('data-theme') === 'light') ? LUNE : SOLEIL; // SVG constants, aucune donnée externe
  }
  window.addEventListener('lbf:theme', majIcone);

if (/Instagram/.test(navigator.userAgent)) document.documentElement.classList.add('insta');
  // Haut de page (bouton de thème, en-tête, menu). Chaque page l'appelle juste
  // après <div id="entete-site"> pour qu'il soit là dès le premier affichage :
  // ajouté plus tard, il poussait toute la page vers le bas (décalage visible,
  // mauvaise note « CLS » dans Lighthouse). Sinon, rattrapage au DOMContentLoaded.
  var hautMonte = false;
  function monterHaut() {
    if (hautMonte || !document.body) return;
    hautMonte = true;
    var b = document.getElementById('btn-theme');
    if (!b) { // une nouvelle page n'a pas besoin d'ajouter le bouton à la main
      b = el('button', 'bouton-theme');
      b.id = 'btn-theme';
      b.type = 'button';
      b.setAttribute('aria-label', 'Changer de thème');
      b.title = 'Thème';
      (document.querySelector('main') || document.body).prepend(b);
    }
    majIcone();
    b.onclick = LBFTheme.basculer;
    // ---- En-tête commun (si la page contient <div id="entete-site">) ----
    var hote = document.getElementById('entete-site');
    if (hote) hote.replaceWith(construireEntete());
    // ---- Menu commun ----
   if (!document.querySelector('.menu-site') && document.body.dataset.page !== 'hub') {
   var PAGES = [
      { id: 'resume',    nom: 'Aperçu',          url: 'resume.html' },
      { id: 'etapes',    nom: 'Étapes',          url: 'etapes.html' },
        { id: 'stats',     nom: 'Stats',           url: 'stats.html' },
        { id: 'journal',   nom: 'Carnet',          url: 'journal.html' },
        { id: 'meteo',     nom: 'Météo-pêche',     url: 'peche/meteo.html' },
        { id: 'carte-poi', nom: 'Spots',           url: 'carte-poi.html' }
      ];
      // Les liens partent toujours du dossier bivouac88/, d'où que l'on soit
      var segment = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
      var nomCourant = 'Menu';
      var ul = el('ul', 'menu-site__liens');
      ul.id = 'menu-liens';
      PAGES.forEach(function (p) {
        // etape.html (une étape en grand) fait partie de la rubrique Étapes
        var actif = (p.id === segment) || (segment === 'etape' && p.id === 'etapes');
        if (actif) nomCourant = p.nom;
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = projet + p.url;
        a.textContent = p.nom;
        if (actif) a.setAttribute('aria-current', 'page');
        li.appendChild(a);
        ul.appendChild(li);
      });

      // Sur téléphone, ce menu mène aussi à tous les espaces (ailleurs : le ☰ du coin)
      var tous = el('li', 'menu-espaces'); ul.appendChild(tous);   // remplie à la première ouverture : pas d'image chargée pour rien

      var menuNav = el('nav', 'menu-site');
      menuNav.setAttribute('aria-label', 'Navigation principale');
      var barre = el('div', 'menu-site__barre');
      var burger = el('button', 'menu-site__burger');
      burger.type = 'button';
      burger.setAttribute('aria-label', 'Ouvrir le menu');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-controls', 'menu-liens');
      for (var i = 0; i < 3; i++) burger.appendChild(document.createElement('span'));
      // En haut à gauche, comme partout : le logo ramène à Lost but Free
      var maison = el('a', 'menu-site__maison');
      maison.href = dossier || './';
      maison.title = 'Lost but Free';
      maison.setAttribute('aria-label', 'Lost but Free, accueil du site');
      var rond = document.createElement('img');
      rond.src = dossier + 'images/lost_but_free-360.webp'; rond.alt = ''; rond.width = rond.height = 36;
      maison.appendChild(rond);
      maison.appendChild(el('span', null, 'Lost but Free'));
      barre.appendChild(maison);
      barre.appendChild(el('span', 'menu-site__page', nomCourant));
      barre.appendChild(ul);
      barre.appendChild(LBFTheme.coin(dossier));   // Mon espace et Réglages, toujours visibles
      barre.appendChild(burger);
      menuNav.appendChild(barre);
      document.body.insertBefore(menuNav, document.body.firstChild);

      var menuVoile = el('div', 'menu-voile');
      document.body.appendChild(menuVoile);

      function menuOuvrir(oui) {
        if (oui && !tous.firstChild) tous.appendChild(LBFTheme.cases());
        menuNav.classList.toggle('ouvert', oui);
        menuVoile.classList.toggle('visible', oui);
        burger.setAttribute('aria-expanded', oui ? 'true' : 'false');
        burger.setAttribute('aria-label', oui ? 'Fermer le menu' : 'Ouvrir le menu');
      }
      burger.addEventListener('click', function () {
        menuOuvrir(!menuNav.classList.contains('ouvert'));
      });
      menuVoile.addEventListener('click', function () { menuOuvrir(false); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') menuOuvrir(false);
      });
      window.addEventListener('resize', function () {
        if (window.innerWidth > 767) menuOuvrir(false);
      });

      // Petite ombre quand la page défile
      function menuDefile() { menuNav.classList.toggle('defile', window.scrollY > 8); }
      window.addEventListener('scroll', menuDefile, { passive: true });
      menuDefile();
    }

  }
  window.B88haut = monterHaut;

  // Un lien qui sort du site (crédit d'une carte, par exemple) s'ouvre à part : on ne perd pas sa page.
  document.addEventListener('click', function (e) {
    var l = e.target.closest && e.target.closest('a[href^="http"]');
    if (l && !l.target && l.origin !== location.origin) { l.target = '_blank'; l.rel = 'noopener'; }
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    monterHaut();
    // ---- Liens de don ----
    document.querySelectorAll('a[data-don]').forEach(lienDon);
    // Pied de page commun (ajouté seulement s'il n'y en a pas déjà un dans la page)
    if (!document.querySelector('.pied')) {
      var f = el('footer', 'pied');
      // Trois liens seulement : les pages de Bivouac88 sont déjà dans
      // le menu de chaque page (Tito 23/12, trop de liens serrés sur téléphone).
      var liens = el('nav', 'pied-liens');
      liens.setAttribute('aria-label', 'Pied de page');
      var don = el('a', null, 'Soutenir');
      don.setAttribute('data-don', '');
      lienDon(don);
      liens.appendChild(don);
      [['Être prévenu', 'suivre/'], ['Vie privée', 'vie-privee/']].forEach(function (l) {
        var a = el('a', null, l[0]);
        a.href = dossier + l[1];
        liens.appendChild(a);
      });
      f.appendChild(liens);
      if (window.LBFTheme && LBFTheme.espaces) f.appendChild(LBFTheme.espaces());   // retour au hub (theme.js)

// Mention propre à une page
var credit = (document.querySelector('main') || document.body).getAttribute('data-credit');
if (credit) {
  f.appendChild(document.createTextNode(credit));
  f.appendChild(document.createElement('br'));
}

f.appendChild(document.createTextNode('Made with ♥ by Tito '));

// Numéro de version, discret, entre parenthèses à la suite de la ligne
// (plus dans le coin : Niamh se poussait inutilement pour lui, Tito 08/12)
var version = el('span', 'pied-version', '(' + VERSION + ')');
version.title = 'Version du site';
f.appendChild(version);

      (document.querySelector('main') || document.body).appendChild(f);
    }

    // ---- Lien d'évitement : première tabulation d'une page ----
    // Posé en dernier, et en tête du <body>, pour passer devant le menu
    // commun qui s'insère lui aussi au début de la page. Il n'est visible
    // qu'au clavier : sans lui, il faut traverser tout le menu avant
    // d'atteindre le contenu.
    var principal = document.querySelector('main');
    if (principal && !document.querySelector('.saut-contenu')) {
      if (!principal.id) principal.id = 'contenu';
      if (!principal.hasAttribute('tabindex')) principal.setAttribute('tabindex', '-1');
      var saut = el('a', 'saut-contenu', 'Aller au contenu');
      saut.href = '#' + principal.id;
      document.body.insertBefore(saut, document.body.firstChild);
    }
  });
  // ---- Apparition douce au scroll ----
  document.addEventListener('DOMContentLoaded', function () {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // .carte-record et .hero ne correspondent plus à rien dans le HTML actuel
    // (classes renommées lors d'une refonte) ; #journal > .etape a été retiré
    // d'ici car ces éléments portent déjà .reveal sur etapes.html et sont gérés
    // par B88.creerRevelateur — les observer aussi ici les faisait apparaître
    // deux fois, par deux mécanismes différents.
    var CIBLES = '.stat-boite, .stat-secondaire, .carte-stat, .graphique';
    var obs = new IntersectionObserver(function (liste) {
      liste.forEach(function (it) {
        if (!it.isIntersecting) return;
        it.target.classList.add('vu');
        obs.unobserve(it.target);
      });
    }, { threshold: 0.08 });
    function preparer() {
      document.querySelectorAll(CIBLES).forEach(function (n) {
        if (n.classList.contains('revele')) return;
        n.classList.add('revele');
        obs.observe(n);
      });
    }
    preparer();
    // Les cartes créées plus tard par les pages (après chargement des données) sont prises en compte
    var zone = document.querySelector('main') || document.body;
    new MutationObserver(preparer).observe(zone, { childList: true, subtree: true });
  });
})();

// ---- Hors ligne ----
// Le service worker (sw.js, à la racine) garde une copie des pages, des
// bibliothèques et des dernières données reçues : le site s'ouvre même
// sans réseau. Une pastille discrète prévient qu'on lit des données en cache.
(function () {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      var racine = window.B88 && B88.racine || '';
      navigator.serviceWorker.register(racine + 'sw.js').catch(function () {});
      // Sur l'accueil, Lost in Sauce et Lost in Frames se rangent aussi sur l'appareil (0,5 Mo) : prêtes
      // hors ligne même jamais ouvertes. Pas en réseau lent ni en économie de données.
      var reseau = navigator.connection || {};
      if (document.getElementById('hub-bande') && !reseau.saveData && !/2g|3g/.test(reseau.effectiveType || '')) setTimeout(function () {
        ['popote/', 'lost-in-frames/'].forEach(function (d) { navigator.serviceWorker.register(racine + d + 'sw.js').catch(function () {}); });
      }, 8000);
    });
  }
  var pastille = null;
  function etat() {
    var hors = navigator.onLine === false;
    document.documentElement.classList.toggle('hors-ligne', hors);
    if (hors && !pastille && document.body) {
      pastille = document.createElement('div');
      pastille.className = 'b88-hors-ligne';
      pastille.setAttribute('role', 'status');
      pastille.textContent = 'Hors ligne · dernières données connues';
      document.body.appendChild(pastille);
    }
    if (pastille) pastille.hidden = !hors;
  }
  window.addEventListener('online', etat);
  window.addEventListener('offline', etat);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', etat);
  else etat();
})();
