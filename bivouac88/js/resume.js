/* Script de resume.html (sorti de la page le 11/12/2026 pour être chargé en « defer » : la page s'affiche sans attendre Leaflet). */
(function () {
  'use strict';
  var API = B88.API;
  var CLE_CACHE = 'b88-cache-v1';
  var $ = function (id) { return document.getElementById(id); };
  var fmt = B88.fmt;
  var fmtDec = B88.fmtDec;
  var REDUIT = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TACTILE = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  // Toute donnée venant de l'API passe par esc() avant d'être mise dans du HTML
  // (fonction partagée, déjà exposée par commun.js — même motif que etapes.html)
  var esc = B88.esc;
  var compteur = B88.compteur;
  // Lueur qui suit la souris dans le hero (désactivée au tactile / reduced-motion)
  (function () {
    var zone = $('hero-resume');
    if (!zone || REDUIT || TACTILE) return;
    zone.addEventListener('mousemove', function (e) {
      var r = zone.getBoundingClientRect();
      zone.style.setProperty('--sx', ((e.clientX - r.left) / r.width * 100) + '%');
      zone.style.setProperty('--sy', ((e.clientY - r.top) / r.height * 100) + '%');
    });
  })();

  // ---- Carte ----
  var map = (B88.carteCalme || function (m) { return m; })(L.map('map').setView([46.6, 2.5], 5));
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  }).addTo(map);

  var pistes = {};            // jour -> polyline
  var etapesParJour = {};
  var toutesLesVillesCoords = [];
  var marqueursVilles = [];
  var generation = 0;         // invalide les GPX d'un rendu précédent

  // Temps "5 h 42", "4 h 07", "4h30", "4:30"
  var parseMinutes = B88.parseMinutes;
  function formaterDuree(mt) {
    var h = Math.floor(mt / 60), min = mt % 60;
    return min === 0 ? h + ' h' : h + ' h ' + (min < 10 ? '0' : '') + min;
  }
  function couleursVille(v, estClair) {
    return {
      bord: v.atteinte ? '#e58e26' : (v.prochaine ? '#f5a742' : (estClair ? '#8a7d6c' : '#736654')),
      fond: v.atteinte ? '#e58e26' : (v.prochaine ? (estClair ? '#faeee1' : '#2a2016') : (estClair ? '#f7f3eb' : '#12100e'))
    };
  }
  // Appelée par commun.js au changement de thème
  window.mettreAJourMarqueursTheme = function (theme) {
    var estClair = (theme === 'light');
    marqueursVilles.forEach(function (it) {
      var c = couleursVille(it, estClair);
      it.marker.setStyle({ color: c.bord, fillColor: c.fond });
    });
  };

function afficherStats(t, etapes) {
  var totalJours = t.jours || etapes.length;
  var faitsJours = t.jours_faits || 0;
  var restantsJours = Math.max(0, totalJours - faitsJours);
  var pluriel = function (n, mot) { return n + ' ' + mot + (n > 1 ? 's' : ''); };
  var avancement = Number(t.avancement) || 0;

  $('s-etapes').textContent = faitsJours + ' / ' + totalJours;
  $('s-etapes-detail').textContent = restantsJours + ' restante' + (restantsJours > 1 ? 's' : '');
  compteur($('s-km'), Number(t.km_faits) || 0, ' km', 1300);
  if (t.km_total !== undefined) $('s-km-detail').textContent = 'sur ' + fmt(t.km_total) + ' km';
  compteur($('s-reste'), Number(t.km_restants) || 0, ' km', 1300);
  $('s-reste-detail').textContent = pluriel(restantsJours, 'étape');
  $('s-d').textContent = '+' + fmt(t.denivele_fait) + ' m';
  if (t.denivele_total !== undefined) $('s-d-detail').textContent = 'sur +' + fmt(t.denivele_total) + ' m';

  // --- Dial (anneau) : seule occurrence du pourcentage sur la page ---
  var anneau = $('anneau');
  var circonference = 2 * Math.PI * 96;
  anneau.setAttribute('stroke-dasharray', circonference.toFixed(1));
  var pctAnneau = Math.max(0, Math.min(100, avancement));
  requestAnimationFrame(function () {
    anneau.setAttribute('stroke-dashoffset', (circonference * (1 - pctAnneau / 100)).toFixed(1));
  });
  compteur($('pct'), pctAnneau, ' %', 1200);
  $('badge-enroute').style.display = restantsJours > 0 ? '' : 'none';
  $('sous-titre-resume').textContent = faitsJours + ' / ' + totalJours + ' étapes · ' + avancement + ' % du parcours';

  // Petite touche narrative, dérivée du nombre d'étapes restantes
  // (déjà public) : aucune donnée supplémentaire exposée.
  var eqEl = $('equivalences-resume');
  if (eqEl) {
    eqEl.innerHTML = '';
    var lignes = [];
    if (restantsJours > 0) {
      lignes.push('Encore ' + pluriel(restantsJours, 'étape') + (restantsJours > 1 ? ' prévues' : ' prévue') + ', et la route décidera du reste.');
    }
    if (lignes.length) {
      var titre = document.createElement('div');
      titre.className = 'titre-eq';
      titre.textContent = 'En quelques mots';
      eqEl.appendChild(titre);
      lignes.forEach(function (txt) {
        var ligne = document.createElement('div');
        ligne.className = 'ligne-eq';
        var ic = document.createElement('span');
        ic.className = 'ic';
        ic.setAttribute('aria-hidden', 'true');
        ic.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M12 2l2.4 7.2H22l-6 4.4 2.3 7.1L12 16.3 5.7 20.7 8 13.6 2 9.2h7.6z"/></svg>';
        var texte = document.createElement('span');
        texte.textContent = txt;    // esc() inutile : texte 100% généré par nous, aucune donnée brute de l'API
        ligne.appendChild(ic);
        ligne.appendChild(texte);
        eqEl.appendChild(ligne);
      });
    }
  }

  // Seule la moyenne globale reste calculable sans exposer le détail des étapes futures.
  var kmTotal = Number(t.km_total) || 0;
  $('s-km-moyen').textContent = fmtDec(totalJours ? kmTotal / totalJours : 0, 1) + ' km';
  $('s-km-moyen-detail').textContent = totalJours + ' étapes au total';

  // Le chiffre du record reste visible même pour une étape future (aucune
  // fuite d'info), mais les noms de villes ne s'affichent que si l'étape
  // est déjà faite ou si c'est la toute prochaine — sinon on les masque.
  var premierNonFaitJour = null;
  for (var pi = 0; pi < etapes.length; pi++) {
    if (!etapes[pi].fait) { premierNonFaitJour = etapes[pi].jour; break; }
  }

  function detailRecord(rec) {
    if (!rec) return '';
    var e = etapes.find(function (x) { return Number(x.jour) === Number(rec.jour); });
    var visible = e && !e.secrete && (e.fait || e.jour === premierNonFaitJour);
    var trajet = visible ? (rec.depart + ' → ' + rec.arrivee) : '**** → ****';
    return 'Étape ' + rec.jour + ' · ' + trajet;
  }

  if (t.record_km) {
    $('s-max-km').textContent = fmtDec(t.record_km.km, 1) + ' km';
    $('s-max-km-detail').textContent = detailRecord(t.record_km);
  }
  if (t.record_denivele) {
    $('s-max-d').textContent = '+' + fmt(t.record_denivele.denivele) + ' m';
    $('s-max-d-detail').textContent = detailRecord(t.record_denivele);
  }
  $('s-temps-total').textContent = formaterDuree(Number(t.temps_total_min) || 0);
  $('s-etapes-restantes-detail').textContent = pluriel(restantsJours, 'étape') + ' restante' + (restantsJours > 1 ? 's' : '');
  var prochaine = etapes.find(function (e) { return !e.fait; });
  var bloc = $('bloc-prochaine');
  if (prochaine) {
    bloc.style.display = 'block';
    $('p-jour').textContent = 'Étape ' + prochaine.jour + ' · ';
    // Avant le départ, l'étape arrive sans villes (B88.cacherAvantDepart)
    var connue = !!(prochaine.depart && prochaine.arrivee);
    $('p-dep').textContent = connue ? prochaine.depart : 'Destination tenue secrète';
    $('p-arr').textContent = connue ? prochaine.arrivee : '';
    bloc.querySelector('.prochaine-trajet i').style.display = connue ? '' : 'none';
    var meta = bloc.querySelector('.prochaine-meta');
    if (meta) meta.style.display = 'none';
    bloc.onclick = null;
    bloc.onkeydown = null;
  } else {
    bloc.style.display = 'none';
  }
}

function afficherJournal(etapes) {
    var ol = $('journal');
    ol.innerHTML = '';
    $('journal-compteur').textContent = etapes.length + (etapes.length > 1 ? ' étapes' : ' étape');

    var premierNonFait = -1;
    for (var i = 0; i < etapes.length; i++) { if (!etapes[i].fait) { premierNonFait = i; break; } }

    // Centre de la fenêtre : la prochaine étape, ou la dernière si tout est fait
    var centre = (premierNonFait === -1) ? etapes.length - 1 : premierNonFait;

    // Fenêtre de 4 étapes autour du centre (1-2 faites avant + la prochaine + les suivantes),
    // ajustée pour ne jamais dépasser les bornes réelles du tableau
    var debut = Math.max(0, Math.min(centre - 1, etapes.length - 4));
    var fin = Math.min(etapes.length - 1, debut + 3);

    etapesParJour = {};
    etapes.forEach(function (e, index) {
      etapesParJour[e.jour] = e;
      var estProchaine = (index === premierNonFait);
      // Sécurité de position : au-delà de la toute prochaine étape, aucune
      // vraie donnée (ville, km, dénivelé) ni action de zoom carte ne doit
      // être accessible, même pour une entrée comprise dans la fenêtre
      // d'affichage. Même règle que etapes.html/stats.html. Ne pas modifier.
      var estSecrete = !e.fait && (!estProchaine || !e.depart || !e.arrivee);
      var classe = 'etape' + (e.fait ? ' fait' : '') + (estProchaine ? ' prochaine-liste' : '') + (estSecrete ? ' secrete' : '') + ((index < debut || index > fin) ? ' etape-masquee' : '');

      var li = document.createElement('li');
      li.className = classe;
      li.setAttribute('data-index', index);
      li.style.transitionDelay = (Math.min(Math.max(index - debut, 0), 4) * 60) + 'ms';

      if (estSecrete) {
        li.innerHTML =
          '<div class="etape-puce-col"><div class="etape-puce">' + esc(e.jour) + '</div></div>' +
          '<div class="etape-corps mystere">' +
            '<div class="etape-entete-ligne"><span class="jour">Étape ' + esc(e.jour) + '</span>' +
              '<span class="etape-badge-etat">Secret</span></div>' +
            '<div class="mystere-contenu">' +
              '<div class="mystere-sceau"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.2" opacity=".55"/><path d="M12 3.2 13.5 12 12 10.7 10.5 12Z"/><path d="M12 20.8 13.5 12 12 13.3 10.5 12Z" opacity=".5"/><path d="M3.2 12 12 10.5 10.7 12 12 13.5Z" opacity=".5"/><path d="M20.8 12 12 10.5 13.3 12 12 13.5Z" opacity=".5"/></svg></div>' +
              '<div>Destination tenue secrète</div>' +
              '<div class="mystere-sous">' + (estProchaine ? 'Révélée au départ' : 'Révélée une fois validée') + '</div>' +
            '</div>' +
          '</div>';
        ol.appendChild(li);
        return;
      }

      var badge = e.fait ? 'Faite' : 'À venir';
      li.setAttribute('role', 'button');
      li.tabIndex = 0;
      li.innerHTML =
        '<div class="etape-puce-col"><div class="etape-puce">' + esc(e.jour) + '</div></div>' +
        '<div class="etape-corps">' +
          '<div class="etape-entete-ligne"><span class="jour">Étape ' + esc(e.jour) + '</span>' +
            '<span class="etape-badge-etat">' + badge + '</span></div>' +
      '<div class="trajet"><span>' + esc(e.depart) + '</span><i>→</i><span>' + esc(e.arrivee) + '</span></div>' +
      (e.fait
        ? '<div class="meta"><span>' + fmtDec(e.km, 1) + ' km</span><span class="separateur">·</span>' +
            '<span>+' + fmt(e.denivele) + ' m</span><span class="separateur">·</span>' +
            '<span>' + esc(e.temps || '–') + '</span></div>'
        : '') +
        '</div>';
      li.addEventListener('click', function () { zoomer(e.jour); });
      li.addEventListener('keydown', function (evt) {
        if (evt.key === 'Enter' || evt.key === ' ') { evt.preventDefault(); zoomer(e.jour); }
      });
      ol.appendChild(li);
    });
  }

  function zoomer(jour) {
    var e = etapesParJour[jour], cible = null;
    if (pistes[jour]) cible = pistes[jour].getBounds();
    else if (e && e.dep && e.arr) cible = L.latLngBounds([[e.dep.lat, e.dep.lng], [e.arr.lat, e.arr.lng]]);
    if (!cible) return;
    $('map').scrollIntoView({ behavior: 'smooth', block: 'center' });
    map.fitBounds(cible, { padding: [40, 40], maxZoom: 13 });
  }

function afficherVilles(etapes) {
    marqueursVilles.forEach(function (it) { map.removeLayer(it.marker); });
    marqueursVilles = [];
    toutesLesVillesCoords = [];

    var villes = {}, premierJourNonFait = -1;
    for (var k = 0; k < etapes.length; k++) { if (!etapes[k].fait) { premierJourNonFait = etapes[k].jour; break; } }
    etapes.forEach(function (e) {
      // On ignore toute étape future au-delà de la prochaine : seules les
      // étapes faites et la toute prochaine doivent apposer un point sur la carte
      if (!e.fait && e.jour !== premierJourNonFait) return;

      [[e.depart, e.dep], [e.arrivee, e.arr]].forEach(function (c) {
        if (!c[1] || isNaN(+c[1].lat) || isNaN(+c[1].lng)) return;
        var v = villes[c[0]] || (villes[c[0]] = { lat: +c[1].lat, lng: +c[1].lng, atteinte: false, prochaine: false });
        if (e.fait) v.atteinte = true;
        if (e.jour === premierJourNonFait) v.prochaine = true;
      });
    });

    var estClair = (document.documentElement.getAttribute('data-theme') === 'light');
    Object.keys(villes).forEach(function (nom) {
      var v = villes[nom], c = couleursVille(v, estClair);
      toutesLesVillesCoords.push([v.lat, v.lng]);
      var tip = document.createElement('span');     // DOM + textContent : pas d'injection HTML
      tip.textContent = nom;
      var marker = L.circleMarker([v.lat, v.lng], {
        radius: (v.atteinte || v.prochaine) ? 6 : 4,
        color: c.bord, fillColor: c.fond, fillOpacity: 1,
        weight: v.prochaine ? 2.5 : 1.5
      }).addTo(map).bindTooltip(tip, { direction: 'top', offset: [0, -6] });
      marqueursVilles.push({ marker: marker, atteinte: v.atteinte, prochaine: v.prochaine });
    });

    if (toutesLesVillesCoords.length) map.fitBounds(toutesLesVillesCoords, { padding: [36, 36] });
    $('btn-recentrer').onclick = function () {
      if (toutesLesVillesCoords.length) map.fitBounds(toutesLesVillesCoords, { padding: [36, 36] });
    };
  }

  function lirePoints(txt) {
    var xml = new DOMParser().parseFromString(txt, 'text/xml');
    var pts = [].slice.call(xml.getElementsByTagName('trkpt'));
    if (!pts.length) pts = [].slice.call(xml.getElementsByTagName('rtept'));
    var pas = Math.max(1, Math.floor(pts.length / 500)), ll = [];
    pts.forEach(function (p, i) {
      if (i % pas === 0 || i === pts.length - 1) {
        var la = +p.getAttribute('lat'), lo = +p.getAttribute('lon');
        if (!isNaN(la) && !isNaN(lo)) ll.push([la, lo]);
      }
    });
    return ll;
  }

  function chargerPistes(etapes, gen) {
    Object.keys(pistes).forEach(function (j) { map.removeLayer(pistes[j]); });
    pistes = {};
    var jours = etapes.filter(function (e) { return e.fait && /^\d{1,3}$/.test(String(e.jour)); })
                      .map(function (e) { return e.jour; });
    var i = 0;
    function suivant() {
      if (i >= jours.length || gen !== generation) return;
      var j = jours[i++];
      fetch(API + '?gpx=' + encodeURIComponent(j))
        .then(function (r) { return r.text(); })
        .then(function (txt) {
          if (gen !== generation || txt.indexOf('ERREUR:') === 0) return;
          var ll = lirePoints(txt);
          if (ll.length) {
            pistes[j] = L.polyline(ll, { color: '#e58e26', weight: 4, opacity: .95, lineJoin: 'round', lineCap: 'round' }).addTo(map);
          }
        })
        .catch(function () {})
        .then(suivant);
    }
    for (var k = 0; k < 3; k++) suivant();
  }

  // ---- Cases de stats cliquables ----
  document.querySelectorAll('.stat-boite, .stat-secondaire').forEach(function (el) {
    var url = el.querySelector('#s-etapes') ? 'etapes.html' : 'stats.html';
    el.setAttribute('role', 'link');
    el.tabIndex = 0;
    el.classList.add('cliquable');
    el.addEventListener('click', function () { window.location.href = url; });
    el.addEventListener('keydown', function (evt) {
      if (evt.key === 'Enter' || evt.key === ' ') { evt.preventDefault(); window.location.href = url; }
    });
  });

  // ---- Données : cache local puis réseau ----
  var valide = B88.donneesValides;
  // ---- Compte à rebours ----
  var minuteur = null;
  function compte(depart) {
    clearInterval(minuteur);
    var bloc = $('compte');
    var cible = depart ? new Date(depart).getTime() : NaN;
    if (isNaN(cible) || cible <= Date.now()) { bloc.classList.remove('visible'); return; }
    var ids = ['c-j', 'c-h', 'c-m', 'c-s'];
    function maj() {
      var reste = Math.floor((cible - Date.now()) / 1000);
      if (reste <= 0) { clearInterval(minuteur); bloc.classList.remove('visible'); return; }
      var v = [Math.floor(reste / 86400), Math.floor(reste % 86400 / 3600), Math.floor(reste % 3600 / 60), reste % 60];
      ids.forEach(function (id, i) {
        var b = $(id), t = (v[i] < 10 ? '0' : '') + v[i];
        if (b.textContent === t) return;
        b.textContent = t;
        var carte = b.parentNode;
        carte.classList.remove('tourne');
        void carte.offsetWidth;
        carte.classList.add('tourne');
      });
    }
    bloc.classList.add('visible');
    maj();
    minuteur = setInterval(maj, 1000);
  }

  function rendre(d) {
    compte(d.depart);
    B88.badgeVoyage($('badge-enroute'), d.depart);
    generation++;
    afficherStats(d.totaux, d.etapes);
    afficherJournal(d.etapes);
    afficherVilles(d.etapes);
    chargerPistes(d.etapes, generation);
  }
  function message(txt) { $('erreur').textContent = txt || ''; }

  B88.chargerAvecCache({
    cle: CLE_CACHE,
    url: API + '?public=1',
    valide: valide,
    verifTaille: function (txt) { return txt.length <= 2000000; },
    afficher: function (d) { rendre(d); message(''); },
    messageErreur: function (affiche) {
      message(affiche
        ? 'Connexion impossible : affichage de la dernière version enregistrée. Réessaie dans un instant.'
        : 'Données indisponibles pour le moment. Réessaie dans un instant.');
    }
  });

  // ---- Révélation au scroll (purement visuel, indépendant des données) ----
  B88.creerRevelateur({ threshold: .1, rootMargin: '0px 0px -40px 0px' })(document);
})();
