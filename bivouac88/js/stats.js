/* Page Stats (refaite le 24/12/2026).
   Avant le départ : compte à rebours et ce que le tour va représenter (jamais une page de zéros).
   En route : où en est le tour, chaque étape faite, les records, la météo rencontrée.

   SÉCURITÉ DE POSITION, ne pas modifier : ni villes ni chiffres d'une étape au-delà de la
   toute prochaine (visible() plus bas), et rien d'elle avant le départ (B88.cacherAvantDepart).
   Le relief du panorama est un DÉCOR inventé, toujours le même : il ne montre jamais le vrai profil. */
(function () {
  'use strict';
  var EVEREST = 8849, NORDKAPP_TARIFA = 6000;   // Nordkapp → Tarifa : distance approximative à vélo
  var REDUIT = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = B88.fmt, fmtDec = B88.fmtDec, esc = B88.esc, parseMinutes = B88.parseMinutes;

  var premierAVenir = null;
  function visible(e) { return !!e && !e.secrete && (e.fait || e.jour === premierAVenir); }
  function trajet(e) { return 'Étape ' + e.jour + (visible(e) ? ' · ' + e.depart + ' → ' + e.arrivee : ' · secrète'); }

  function pluriel(n, mot) { return fmt(n) + ' ' + mot + (n > 1 ? 's' : ''); }
  function duree(min) {
    min = Math.round(min);
    var h = Math.floor(min / 60), r = min % 60;
    return fmt(h) + ' h' + (r ? ' ' + (r < 10 ? '0' : '') + r : '');
  }
  function somme(l, f) { return l.reduce(function (a, e) { return a + f(e); }, 0); }
  function extreme(l, f, grand) {
    var m = null;
    l.forEach(function (e) { var v = f(e); if (v > 0 && (!m || (grand ? v > f(m) : v < f(m)))) m = e; });
    return m;
  }
  var km = function (e) { return Number(e.km) || 0; };
  var den = function (e) { return Number(e.denivele) || 0; };
  var min = function (e) { return parseMinutes(e.temps); };

  // Dessins au trait, 24 × 24
  var TRAITS = {
    velo: '<circle cx="5.5" cy="16.5" r="3.7"/><circle cx="18.5" cy="16.5" r="3.7"/><path d="M5.5 16.5 9 9h6.5l3 7.5M9 9l3.5 7.5L15.5 9M5.5 16.5h7M15.5 9l-.8-2.5h2.3M7.5 6.8h3"/>',
    mont: '<path d="M2 19 9 6l4 7 2.2-3.5L22 19zM6.8 10.2 9 12l2.1-2"/>',
    court: '<path d="M12 4 3 19h18zM12 10l-4 9h8z"/>',
    vite: '<path d="M4 17a8.5 8.5 0 1 1 16 0M12 15l4-5.5M12 6.5v1.5M5.8 11l1.3.7"/><circle cx="12" cy="15" r="1.2"/>'
  };
  function icone(nom) { return '<svg class="st-ic" viewBox="0 0 24 24" aria-hidden="true">' + TRAITS[nom] + '</svg>'; }

  // ----- Panorama -----
  var avancement = 0;      // 0 à 1
  function relief(graine, x) {   // une ligne de crête inventée, 0 (bas) à 1 (haut)
    var y = 0, a = 1, f = 1.7, t = 0;
    for (var i = 0; i < 6; i++) {
      var p = x * f + graine * (i + 1) * 1.37;
      y += a * (1 - Math.abs(((p % 2) + 2) % 2 - 1) * 2);
      t += a; a *= .5; f *= 2.13;
    }
    return .5 + y / t / 2;
  }
  function dessinerPano() {
    var svg = $('pano-dessin'), L = svg.clientWidth, H = svg.clientHeight;
    if (!L) return;
    svg.setAttribute('viewBox', '0 0 ' + L + ' ' + H);
    var pas = 5, etire = Math.min(1.6, Math.max(.55, L / 900));
    function crete(graine, base, haut) {
      var pts = [];
      for (var x = 0; x <= L + pas; x += pas) pts.push([x, base - haut * relief(graine, x / L * etire * 1.5)]);
      return pts;
    }
    function trace(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1].toFixed(1); }).join(''); }
    function plein(pts, couleur, op) { return '<path d="' + trace(pts) + 'V' + H + 'H0Z" fill="' + couleur + '" opacity="' + (op || 1) + '"/>'; }

    var s = '<defs><linearGradient id="pn-or" x1="0" x2="1"><stop offset="0" stop-color="#e58e26"/><stop offset="1" stop-color="#ffd98f"/></linearGradient>'
      + '<radialGradient id="pn-feu"><stop offset="0" stop-color="#ffb347" stop-opacity=".75"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>';
    // Étoiles (transparentes en mode jour)
    for (var e = 0; e < L / 16; e++) {
      var r1 = Math.abs(Math.sin(e * 91.7) * 1e4) % 1, r2 = Math.abs(Math.sin(e * 37.3 + 2) * 1e4) % 1;
      s += '<circle cx="' + (r1 * L).toFixed(0) + '" cy="' + (r2 * H * .4).toFixed(0) + '" r="' + (.5 + r2).toFixed(1) + '" fill="var(--etoile)" opacity="' + (.25 + r1 * .55).toFixed(2) + '"/>';
    }
    s += plein(crete(3.1, H * .74, H * .56), 'var(--mont-3)', .75) + plein(crete(7.4, H * .88, H * .5), 'var(--mont-2)', .92);

    // La crête du tour : douce, pour que la route se lise
    var marge = Math.max(34, L * .05), route = [];
    for (var x = 0; x <= L + pas; x += pas) {
      var u = x / L;
      route.push([x, H * .84 - H * .3 * relief(5.2, u * etire * .9) - H * .08 * Math.sin(u * Math.PI)]);
    }
    function yA(x) { var i = Math.max(0, Math.min(route.length - 2, Math.floor(x / pas))), t = x / pas - i; return route[i][1] * (1 - t) + route[i + 1][1] * t; }
    s += plein(route, 'var(--mont-1)');
    // Sapins au premier plan, sous la route
    for (var a = 0; a < L / 13; a++) {
      var q = Math.abs(Math.sin(a * 53.1 + 1) * 1e4) % 1, ax = a * 13 + q * 9, h = 12 + q * 20, ay = yA(ax) + 26 + h + q * (H * .16);
      s += '<path d="M' + ax.toFixed(1) + ' ' + (ay - h).toFixed(1) + 'l' + (h * .26).toFixed(1) + ' ' + h.toFixed(1) + 'h-' + (h * .52).toFixed(1) + 'z" fill="var(--sapin)"/>';
    }

    var utile = L - marge * 2, xMoi = marge + utile * avancement;
    function morceau(de, a) {
      var pts = [[de, yA(de)]];
      route.forEach(function (p) { if (p[0] > de && p[0] < a) pts.push(p); });
      pts.push([a, yA(a)]);
      return trace(pts.map(function (p) { return [+p[0].toFixed(1), p[1]]; }));
    }
    s += '<path d="' + morceau(xMoi, L - marge) + '" fill="none" stroke="#f3dfb4" stroke-opacity=".55" stroke-width="2.5" stroke-dasharray="1 9" stroke-linecap="round"/>';
    if (avancement > 0) {
      var d = morceau(marge, xMoi);
      s += '<path d="' + d + '" fill="none" stroke="#ffb347" stroke-opacity=".28" stroke-width="12" stroke-linecap="round"/>'
        + '<path class="fait" pathLength="1" d="' + d + '" fill="none" stroke="url(#pn-or)" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="1" stroke-dashoffset="' + (REDUIT ? 0 : 1) + '"/>';
    }
    // Arrivée : un fanion
    var xF = L - marge, yF = yA(xF);
    s += '<path d="M' + xF + ' ' + yF + 'v-30" stroke="#f3dfb4" stroke-width="2" stroke-linecap="round"/><path d="M' + xF + ' ' + (yF - 30) + 'l-19 6 19 6z" fill="' + (avancement >= 1 ? '#ffd98f' : '#f3dfb4') + '" fill-opacity="' + (avancement >= 1 ? 1 : .6) + '"/>';
    var yM = yA(xMoi);
    if (avancement > 0) {
      s += '<circle cx="' + xMoi + '" cy="' + (yM - 25) + '" r="32" fill="url(#pn-feu)"/><circle cx="' + xMoi + '" cy="' + (yM - 25) + '" r="18" fill="#1b1410" stroke="#ffd98f" stroke-width="1.5"/>'
        + '<g transform="translate(' + (xMoi - 12) + ' ' + (yM - 37) + ')" fill="none" stroke="#ffd98f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + TRAITS.velo + '</g>'
        + '<path d="M' + (xMoi - 5) + ' ' + (yM - 8) + 'h10l-5 6z" fill="#ffd98f"/>';
    } else {
      // Avant le départ : la tente, encore posée au début de la route
      s += '<circle cx="' + (xMoi + 6) + '" cy="' + (yM - 10) + '" r="58" fill="url(#pn-feu)"/>'
        + '<path d="M' + (xMoi - 22) + ' ' + (yM + 5) + 'l26-37 28 37z" fill="#e58e26"/><path d="M' + (xMoi + 4) + ' ' + (yM - 32) + 'l28 37h-17z" fill="#a85a15"/>'
        + '<path d="M' + (xMoi - 8) + ' ' + (yM + 5) + 'l12-26 11 26z" fill="#ffe2a8"/>';
    }
    svg.innerHTML = s;
    svg.setAttribute('aria-label', avancement > 0 ? Math.round(avancement * 100) + ' % du tour parcouru' : 'Le tour n’a pas encore commencé');
    var fait = svg.querySelector('.fait');
    if (fait && !REDUIT) { fait.getBoundingClientRect(); fait.style.strokeDashoffset = 0; }
  }
  var largeur = 0;
  if (window.ResizeObserver) new ResizeObserver(function () {
    var l = $('pano-dessin').clientWidth;
    if (l !== largeur) { largeur = l; dessinerPano(); }
  }).observe($('pano-dessin'));

  // ----- Ça représente : une jauge par image -----
  function anneau(part, dedans) {
    var C = 2 * Math.PI * 42, p = Math.max(0, Math.min(1, part));
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--trait)" stroke-width="5"/>'
      + (p > 0 ? '<circle cx="50" cy="50" r="42" fill="none" stroke="var(--lbf-or)" stroke-width="5" stroke-linecap="round" transform="rotate(-90 50 50)" stroke-dasharray="' + (C * p).toFixed(1) + ' ' + C.toFixed(1) + '"/>' : '')
      + '<g transform="translate(26 26) scale(2)" fill="none" stroke="var(--papier-doux)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">' + dedans + '</g></svg>';
  }
  var DESSINS = {
    europe: '<path d="M12 2v20M12 2 9 5M12 2l3 3M12 22l-3-3M12 22l3-3M7 9h10M7 15h10"/>',
    everest: '<path d="M1 20 10 4l3.5 6L16 7l7 13zM7.2 9 10 11l2.3-2.7"/>',
    selle: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2.5"/>'
  };
  function fois(v) { return v >= 1 ? fmtDec(v, 1) + ' fois' : Math.round(v * 100) + ' %'; }
  function representer(k, d, m) {
    function carte(part, dessin, gros, texte) {
      return '<article class="panneau repr-carte">' + anneau(part, DESSINS[dessin]) + '<div><b class="st-chiffre">' + gros + '</b><p class="st-petit">' + texte + '</p></div></article>';
    }
    var jours = m / 1440;
    $('repr').innerHTML = carte(k / NORDKAPP_TARIFA, 'europe', fois(k / NORDKAPP_TARIFA), 'la route du cap Nord à Tarifa, tout en haut et tout en bas de l’Europe')
      + carte(d / EVEREST, 'everest', fois(d / EVEREST), 'la hauteur de l’Everest, en montées mises bout à bout')
      + carte(jours, 'selle', duree(m), jours >= 1 ? 'en selle, soit ' + (Math.round(jours * 10) / 10).toLocaleString('fr-FR') + ' jours et nuits sans s’arrêter' : 'en selle');
  }

  // ----- Étape par étape -----
  var MESURES = [
    { id: 'km', nom: 'Distance', v: km, f: function (v) { return fmtDec(v, 1) + ' km'; } },
    { id: 'den', nom: 'Montée', v: den, f: function (v) { return '+' + fmt(v) + ' m'; } },
    { id: 'temp', nom: 'Chaleur', v: function (e) { return e.meteo ? Number(e.meteo.tmax) : NaN; }, f: function (v) { return fmtDec(v, 0) + '°'; }, meteo: true }
  ];
  var mesure = MESURES[0], choisie = null, lesEtapes = [];
  function dessinerBarres(defiler) {
    var liste = lesEtapes.filter(function (e) { return visible(e) && !isNaN(mesure.v(e)); });
    var faites = liste.filter(function (e) { return e.fait; });
    var valeurs = liste.map(mesure.v), max = Math.max.apply(null, valeurs), bas = Math.min(0, Math.min.apply(null, valeurs));
    if (!(max > bas)) max = bas + 1;
    function part(v) { return (v - bas) / (max - bas); }
    if (!liste.some(function (e) { return e.jour === choisie; })) choisie = faites.length ? faites[faites.length - 1].jour : liste[0].jour;
    var zone = $('barres');
    zone.textContent = '';
    liste.forEach(function (e) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'barre' + (e.fait ? '' : ' avenir');
      b.setAttribute('aria-label', trajet(e) + ' : ' + mesure.f(mesure.v(e)));
      b.setAttribute('aria-pressed', e.jour === choisie);
      b.innerHTML = '<i style="height:' + (part(mesure.v(e)) * 86).toFixed(1) + '%"></i><small></small>';
      b.lastChild.textContent = e.jour;
      b.addEventListener('click', function () {
        choisie = e.jour;
        zone.querySelectorAll('[aria-pressed="true"]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        montrer(e);
      });
      zone.appendChild(b);
      if (e.jour === choisie) montrer(e);
    });
    if (defiler) zone.scrollLeft = zone.scrollWidth;
    var moy = faites.length > 1 ? somme(faites, mesure.v) / faites.length : NaN, ligne = $('moyenne');
    ligne.hidden = $('moyenne-texte').hidden = isNaN(moy);
    if (!isNaN(moy)) {
      ligne.style.top = (210 - 24 - part(moy) * .86 * 210) + 'px';   // mêmes repères que .barres : 210 px, 24 px de numéros
      $('moyenne-texte').textContent = 'En moyenne : ' + mesure.f(mesure.id === 'den' ? Math.round(moy) : moy);
    }
  }
  function montrer(e) {
    $('choix-valeur').textContent = mesure.f(mesure.v(e));
    $('choix-etape').textContent = trajet(e) + (e.fait ? '' : ' · à venir');
  }
  function choisirMesures(avecMeteo) {
    var zone = $('mesures');
    zone.textContent = '';
    MESURES.filter(function (m) { return !m.meteo || avecMeteo; }).forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = m.nom;
      b.setAttribute('aria-pressed', m === mesure);
      b.addEventListener('click', function () {
        mesure = m;
        Array.prototype.forEach.call(zone.children, function (x) { x.setAttribute('aria-pressed', x === b); });
        dessinerBarres(false);
      });
      zone.appendChild(b);
    });
  }

  // ----- Records -----
  function records(faites) {
    var allure = function (e) { return min(e) ? km(e) / (min(e) / 60) : 0; };
    $('records').innerHTML = [
      ['velo', 'La plus longue', extreme(faites, km, true), function (e) { return fmtDec(km(e), 1) + ' km'; }],
      ['mont', 'La plus grimpante', extreme(faites, den, true), function (e) { return '+' + fmt(den(e)) + ' m'; }],
      ['vite', 'La plus rapide', extreme(faites, allure, true), function (e) { return fmtDec(allure(e), 1) + ' km/h'; }],
      ['court', 'La plus courte', extreme(faites, km, false), function (e) { return fmtDec(km(e), 1) + ' km'; }]
    ].map(function (r) {
      return '<article class="panneau rec' + (r[2] ? '' : ' vide') + '"><span class="rec-sceau">' + icone(r[0]) + '</span><h3>' + r[1] + '</h3><b class="st-chiffre">'
        + (r[2] ? r[3](r[2]) + '</b><p class="st-petit">' + esc(trajet(r[2])) + '</p>' : '</b>') + '</article>';
    }).join('');
  }

  // ----- Météo rencontrée -----
  function meteo(l) {
    $('section-meteo').hidden = !l.length;
    if (!l.length) return;
    var n = function (cle) { return function (e) { return Number(e.meteo[cle]) || 0; }; };
    var tmin = n('tmin'), tmax = n('tmax'), pluie = n('pluie'), vent = n('rafales');
    var chaud = l.reduce(function (a, e) { return tmax(e) > tmax(a) ? e : a; });
    var froid = l.reduce(function (a, e) { return tmin(e) < tmin(a) ? e : a; });
    var moy = somme(l, function (e) { return (tmin(e) + tmax(e)) / 2; }) / l.length;
    function place(t) { return Math.max(3, Math.min(97, (t + 10) / 50 * 100)); }   // de −10 à 40°
    var jPluie = l.filter(function (e) { return pluie(e) >= 1; }).length;
    var jSoleil = l.filter(function (e) { return pluie(e) < 1 && /Dégagé|Peu nuageux/.test((e.meteo.conditions || [])[0] || ''); }).length;
    var ciels = [['soleil', 'de soleil', jSoleil], ['gris', 'de gris', l.length - jPluie - jSoleil], ['pluie', 'de pluie', jPluie]].filter(function (c) { return c[2]; });
    var venteux = extreme(l, vent, true), mouille = extreme(l, pluie, true);
    function plus(valeur, texte) { return '<div><b class="st-chiffre">' + valeur + '</b><span class="st-petit">' + esc(texte) + '</span></div>'; }
    $('temps').innerHTML = '<div><h3>Températures</h3><div class="thermo">'
      + [tmin(froid), tmax(chaud)].map(function (t) { return '<i style="left:' + place(t).toFixed(1) + '%"><span>' + fmtDec(t, 0) + '°</span></i>'; }).join('')
      + '</div><div class="thermo-pied st-petit"><span>Le plus froid :<br>étape ' + esc(froid.jour) + '</span><span>Le plus chaud :<br>étape ' + esc(chaud.jour) + '</span></div></div>'
      + '<div><h3>Le ciel, jour après jour</h3><div class="ciels" aria-hidden="true">' + ciels.map(function (c) { return '<i class="ciel-' + c[0] + '" style="flex:' + c[2] + '"></i>'; }).join('')
      + '</div><div class="ciels-legende st-petit">' + ciels.map(function (c) { return '<span><i class="ciel-' + c[0] + '"></i>' + pluriel(c[2], 'jour') + ' ' + c[1] + '</span>'; }).join('') + '</div></div>'
      + '<div class="meteo-plus">' + plus(fmtDec(moy, 1) + '°', 'en moyenne')
      + (mouille ? plus(fmtDec(somme(l, pluie), 0) + ' mm', 'de pluie en tout') + plus(fmtDec(pluie(mouille), 0) + ' mm', 'le jour le plus mouillé, étape ' + mouille.jour) : '')
      + (venteux ? plus(fmtDec(vent(venteux), 0) + ' km/h', 'la plus forte rafale, étape ' + venteux.jour) : '') + '</div>';
  }

  // ----- Toute la page -----
  var animee = false;
  function repere(valeur, texte) { return '<div class="repere"><b class="st-chiffre">' + valeur + '</b><small>' + texte + '</small></div>'; }
  function afficher(d) {
    var t = d.totaux;
    lesEtapes = d.etapes.slice().sort(function (a, b) { return (Number(a.jour) || 0) - (Number(b.jour) || 0); });
    var prochaine = lesEtapes.find(function (e) { return !e.fait; });
    premierAVenir = prochaine ? prochaine.jour : null;
    var faites = lesEtapes.filter(function (e) { return e.fait; });
    // Le serveur n'envoie que les étapes publiées et la prochaine : les totaux viennent de t
    var total = Number(t.jours) || lesEtapes.length, nFaites = Number(t.jours_faits) || 0;
    var kmTotal = Number(t.km_total) || somme(lesEtapes, km), denTotal = Number(t.denivele_total) || somme(lesEtapes, den);
    var minTotal = Number(t.temps_total_min) || somme(lesEtapes, min), minFait = somme(faites, min);
    var kmFaits = Number(t.km_faits) || 0, denFait = Number(t.denivele_fait) || 0;
    var depart = d.depart ? new Date(d.depart).getTime() : NaN, reste = depart > Date.now() ? Math.max(1, Math.round((new Date(depart).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5)) : Math.ceil((depart - Date.now()) / 864e5);
    var avant = nFaites === 0, fini = total > 0 && nFaites >= total;

    $('etat').innerHTML = '<i></i>' + (fini ? 'Tour bouclé' : avant && !(reste <= 0) ? 'Préparatifs' : 'En route');
    if (avant) {
      $('grand').textContent = reste > 0 ? pluriel(reste, 'jour') : '0 km';
      $('sous').textContent = reste > 0 ? 'avant le premier coup de pédale' : 'La route commence.';
    } else {
      if (animee || REDUIT) $('grand').textContent = fmt(kmFaits) + ' km';
      else B88.compteur($('grand'), kmFaits, ' km', 1500);
      animee = true;
      $('sous').textContent = (kmTotal ? 'sur ' + fmt(kmTotal) + ' km, ' : '') + fmtDec(t.avancement, 0) + ' % du tour';
    }
    avancement = avant ? 0 : Math.max(.01, Math.min(1, (Number(t.avancement) || 0) / 100));
    dessinerPano();
    $('reperes').innerHTML = avant
      ? repere(fmt(kmTotal) + ' km', 'à parcourir') + repere(fmt(total), 'étapes prévues') + repere('+' + fmt(denTotal) + ' m', 'à grimper') + repere(duree(minTotal), 'en selle, environ')
      : repere(fmt(nFaites) + ' / ' + fmt(total), 'étapes faites') + repere(fmt(t.km_restants) + ' km', 'encore à rouler') + repere('+' + fmt(denFait) + ' m', 'grimpés') + repere(duree(minFait), 'en selle');

    $('repr-titre').textContent = avant ? 'Ce que ça représentera' : 'Ça représente déjà';
    if (avant) representer(kmTotal, denTotal, minTotal); else representer(kmFaits, denFait, minFait);

    $('section-etapes').hidden = !faites.length;
    var avecMeteo = faites.filter(function (e) { return e.meteo; });
    if (faites.length) { choisirMesures(avecMeteo.length > 0); $('suite').hidden = false; dessinerBarres(true); }
    records(faites);
    var n = total || 1;
    $('type').innerHTML = [[fmtDec(kmTotal / n, 1) + ' km', 'de distance'], ['+' + fmt(Math.round(denTotal / n)) + ' m', 'de montée'], [duree(minTotal / n), 'en selle'],
      ['+' + fmt(kmTotal ? Math.round(denTotal / kmTotal * 100) : 0) + ' m', 'de montée tous les 100 km']]
      .map(function (x) { return '<div><span class="st-petit">' + x[1] + '</span><b class="st-chiffre">' + x[0] + '</b></div>'; }).join('');
    meteo(avecMeteo);
    $('suite').hidden = false;
  }

  function message(txt) { $('erreur').textContent = txt || ''; $('erreur').style.display = txt ? 'block' : 'none'; }
  // Même copie locale que l'Aperçu et les Étapes : affichage immédiat, puis mise à jour
  B88.chargerAvecCache({
    cle: 'b88-cache-v1',
    url: B88.API + '?public=1',
    valide: B88.donneesValides,
    afficher: function (d) { afficher(d); message(''); },
    messageErreur: function (affiche) {
      message(affiche ? 'Connexion impossible : affichage de la dernière version enregistrée.' : 'Données indisponibles pour le moment.');
    },
    sansDonnees: function () { $('etat').parentNode.style.visibility = 'hidden'; }
  });
})();
