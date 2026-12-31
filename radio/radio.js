/* Le globe des radios : un point par ville, on touche, on choisit, ça joue.
   Données préparées par outils/preparer.mjs. Rien ne se redessine quand rien
   ne bouge, et rien du tout quand la page est cachée (batterie). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var toile = $('globe'), ctx = toile.getContext('2d');
  var RAD = Math.PI / 180;
  var TEST = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var villes = [], partout = {}, zones = {}, regions = [], filtre = '', terre = null, frontieres = null, terreFine = null, frontieresFines = null, fineDemandee = false;
  var L = 0, H = 0, base = 1, haut = 0, zoom = 1, ZMAX = 40;
  var centre = [8, 47];                     // longueur, latitude au milieu de l'écran
  var choisie = null, attente = 0, bouge = false, demande = 0, vol = null, tourne = !calme;
  var projection = d3.geoOrthographic().clipAngle(90).precision(.4);
  var trace = d3.geoPath(projection, ctx);
  var meridiens = d3.geoGraticule10();
  var nomsPays = null;
  try { nomsPays = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) {}
  function nomPays(cc) { try { return nomsPays ? nomsPays.of(cc) : cc; } catch (e) { return cc; } }

  // Une lettre par style, posée par outils/preparer.mjs
  var STYLES = { i: 'Infos et débats', p: 'Pop et hits', r: 'Rock et métal', e: 'Électro', h: 'Hip-hop et soul', j: 'Jazz et blues', c: 'Classique',
    f: 'Folk et chanson', l: 'Latino et reggae', a: 'Calme', o: 'Souvenirs', u: 'Culture et locales', s: 'Sport', t: 'Religion' };
  function decoder(txt) { var o = {}; (txt.match(/[a-zA-Z]\d+/g) || []).forEach(function (m) { o[m[0]] = Number(m.slice(1)); }); return o; }
  // Combien de radios du style choisi, dans une ville ou un paquet { n, s }
  function nombre(x) {
    if (!x) return 0;
    if (Lecteur.eco) return x.s[filtre ? filtre.toUpperCase() : 'Z'] || 0;
    return filtre ? x.s[filtre] || 0 : x.n;
  }
  function legere(s) { return !!s.l || (s.d > 0 && s.d <= 64); }
  function total(liste) { return liste.reduce(function (t, x) { return t + nombre(x); }, 0); }

  /* ---------- Dessin ---------- */
  function mesurer() {
    var r = Math.min(window.devicePixelRatio || 1, 2);
    L = window.innerWidth; H = window.innerHeight;
    toile.width = Math.round(L * r); toile.height = Math.round(H * r);
    vierge = true; // changer la taille vide la toile
    if (window.Terre) Terre.mesurer(toile.width, toile.height);
    ctx.setTransform(r, 0, 0, r, 0, 0);
    base = Math.min(L * .46, H * (L < 760 ? .3 : L < 1180 ? .34 : .37));
    // Grand écran : le globe et son halo tiennent entre les onglets et le bas de page
    haut = 0;
    if (L >= 760 && $('credit').offsetHeight) {
      var plafond = 78, sol = $('credit').getBoundingClientRect().top - 24;
      base = Math.min(base, (sol - plafond) / 2); haut = (sol + plafond) / 2;
    }
    redessiner();
  }
  // Les commandes et la liste ouverte cachent une partie de l'écran : le globe se centre dans la place libre.
  function milieu() {
    var x = L / 2, ouvert = !$('panneau').hidden, y;
    if (L >= 760) { y = haut || H * (L < 1180 ? .45 : .5); if (ouvert) x = (L + 400) / 2; }
    else {
      var bas = H - 62 - ($('lecteur').hidden ? 0 : 66);
      y = (150 + (ouvert ? bas - H * .5 : bas - 30)) / 2;
    }
    return [x, y];
  }
  function redessiner() { if (!demande) demande = requestAnimationFrame(dessiner); }

  // Le globe reste immobile le temps que la page finisse d'arriver : elle répond au doigt tout de suite
  var DEBUT_TOUR = 4000, dernierTour = 0, lentes = 0, vierge = false;
  function dessiner(t) {
    demande = 0;
    if (vol) avancerVol(t);
    else if (tourne && t >= DEBUT_TOUR) {
      // Rotation au repos : 30 images par seconde suffisent, et la batterie dure plus longtemps
      if (t - dernierTour < 30) { redessiner(); return; }
      // Appareil qui n'arrive pas à suivre : le globe s'arrête de tourner tout seul et reste facile à toucher
      if (terre && dernierTour) { lentes = t - dernierTour > 55 ? lentes + 1 : Math.max(0, lentes - 1); if (lentes > 5) tourne = false; }
      centre[0] = tourner(centre[0] + .0036 * Math.min(100, t - dernierTour));
      dernierTour = t;
    }
    var R = base * zoom, m = milieu();
    document.body.classList.toggle('de-pres', zoom > 1.12);
    projection.scale(R).translate(m).rotate([-centre[0], -centre[1]]).clipExtent([[-5, -5], [L + 5, H + 5]]);
    if (!vierge) { ctx.clearRect(0, 0, L, H); vierge = true; }
    if (terre) {
      var fin = zoom >= 2.5 && terreFine && !bouge && !vol;
      var vraie = window.Terre && Terre.prete;
      $('terre').hidden = !vraie;
      if (vraie) { envoyerVilles(); Terre.dessiner(toile.width / L, R, m, centre, grossir()); }
      else {
      vierge = false;
      // Océan
      ctx.beginPath(); ctx.arc(m[0], m[1], R, 0, 2 * Math.PI);
      var g = ctx.createRadialGradient(m[0] - R * .35, m[1] - R * .4, R * .1, m[0], m[1], R);
      g.addColorStop(0, '#2b86a0'); g.addColorStop(1, '#0d3a50');
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,240,168,.45)'; ctx.stroke();
      if (zoom < 4) { ctx.beginPath(); trace(meridiens); ctx.lineWidth = .5; ctx.strokeStyle = 'rgba(207,230,238,.14)'; ctx.stroke(); }
      }
      // Terres. Sur l'image satellite, les traits n'aident que de près : de loin, on ne les calcule pas
      var traits = vraie ? Math.max(0, Math.min(1, (zoom - 1.4) / 3)) : 1;
      if (traits) {
        vierge = false;
        ctx.beginPath(); trace(fin ? terreFine : terre);
        if (!vraie) { ctx.fillStyle = '#2f6b4f'; ctx.fill(); }
        ctx.globalAlpha = traits;
        ctx.lineWidth = .8; ctx.strokeStyle = 'rgba(214,236,190,.5)'; ctx.stroke();
        ctx.beginPath(); trace(fin ? frontieresFines : frontieres); ctx.lineWidth = .6; ctx.strokeStyle = 'rgba(214,236,190,.35)'; ctx.stroke();
        ctx.globalAlpha = 1;
      }
      dessinerVilles(R, m, vraie);
    }
    if (vol || (tourne && terre && !document.hidden && t >= DEBUT_TOUR)) redessiner();
    else if (tourne && t < DEBUT_TOUR && !attente) attente = setTimeout(function () { attente = 0; redessiner(); }, DEBUT_TOUR - t + 20);
  }

  // Position à l'écran de chaque ville visible (calcul direct, plus rapide que d3 pour des milliers de points)
  function placer(R, m) {
    var a = centre[0] * RAD, b = centre[1] * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    villes.forEach(function (v) {
      var est = v.y * ca - v.x * sa, face = v.x * ca + v.y * sa;
      var prof = face * cb + v.z * sb;
      v.vu = prof > .05 && nombre(v) > 0;
      if (!v.vu) return;
      v.px = m[0] + R * est; v.py = m[1] - R * (v.z * cb - face * sb);
      if (v.px < -20 || v.px > L + 20 || v.py < -20 || v.py > H + 20) v.vu = false;
    });
  }
  function grossir() { return Math.min(2.2, .75 + Math.log2(zoom) * .28); }
  // Donne à la carte graphique les villes à montrer, seulement quand le style ou le mode Éco change
  var envoye = null;
  function envoyerVilles() {
    var cle = villes.length + filtre + Lecteur.eco;
    if (envoye === cle) return;
    envoye = cle;
    var t = [];
    villes.forEach(function (v) { if (nombre(v) > 0) t.push(v.x, v.y, v.z, v.r); });
    Terre.villes(new Float32Array(t));
  }
  function dessinerVilles(R, m, vraie) {
    var noms = zoom >= 2.2 && !vol;
    // De loin, tout est déjà peint par la carte graphique : rien à calculer ici
    if (vraie && !noms && !choisie) return;
    placer(R, m); vierge = false;
    var k = grossir();
    // Points lumineux : un halo doré, puis un cœur clair
    if (!vraie) [[2.3, 'rgba(255,190,60,.2)'], [1, '#ffd257'], [.45, '#fffbe6']].forEach(function (c) {
      ctx.fillStyle = c[1]; ctx.beginPath();
      villes.forEach(function (v) {
        if (!v.vu) return;
        var r = k * v.r * c[0];
        // Sous un pixel, un carré de même surface ne se distingue pas d'un rond et se dessine bien plus vite
        if (r < .8) ctx.rect(v.px - r * .886, v.py - r * .886, r * 1.772, r * 1.772);
        else { ctx.moveTo(v.px + r, v.py); ctx.arc(v.px, v.py, r, 0, 7); }
      });
      ctx.fill();
    });
    if (choisie && choisie.vu) {
      ctx.beginPath(); ctx.arc(choisie.px, choisie.py, k * choisie.r + 6, 0, 7);
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    if (noms) etiqueter(k);
  }
  function etiqueter(k) {
    var prises = [], max = L < 760 ? 14 : 30, haut = L < 760 ? 172 : 130; // rien sous le titre ni les boutons
    ctx.font = '500 13px Fraunces, Georgia, serif'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    (choisie ? [choisie].concat(villes) : villes).some(function (v) {
      if (!v.vu || v.py < haut || (v === choisie && prises.length)) return false;
      var w = v.w || (v.w = ctx.measureText(v.nom).width), x = v.px + k * v.r + 5, y = v.py;
      var boite = [x - 3, y - 9, x + w + 3, y + 9];
      if (boite[2] > L - 0 || prises.some(function (p) { return p[0] < boite[2] && p[2] > boite[0] && p[1] < boite[3] && p[3] > boite[1]; })) return false;
      prises.push(boite);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,23,32,.85)'; ctx.strokeText(v.nom, x, y);
      ctx.fillStyle = v === choisie ? '#fff0a8' : '#f4fbff'; ctx.fillText(v.nom, x, y);
      return prises.length >= max;
    });
  }

  /* ---------- Mouvements ---------- */
  function tourner(lo) { return ((lo + 540) % 360 + 360) % 360 - 180; }
  function borner(z) { return Math.max(.8, Math.min(ZMAX, z)); }
  function chargerFin() {
    // L'image satellite fine pèse 4 fois plus : pas en mode Éco
    if (window.Terre && zoom > 1.6 && !Lecteur.eco) Terre.affiner();
    if (fineDemandee || zoom < 2.5) return;
    fineDemandee = true;
    fetch('../livre-dor/pays.json').then(function (r) { return r.json(); }).then(function (w) {
      terreFine = topojson.feature(w, w.objects.countries);
      frontieresFines = topojson.mesh(w, w.objects.countries, function (a, b) { return a !== b; });
      redessiner();
    }).catch(function () { fineDemandee = false; });
  }
  function zoomer(z) { vol = null; tourne = false; zoom = borner(z); chargerFin(); redessiner(); }
  function aller(lo, la, z) {
    tourne = false; z = borner(z || zoom);
    if (calme) { centre = [lo, la]; zoom = z; chargerFin(); redessiner(); return; }
    vol = { t0: 0, de: centre.slice(), dz: zoom, i: d3.geoInterpolate(centre, [lo, la]), z: z };
    redessiner();
  }
  function avancerVol(t) {
    if (!vol.t0) vol.t0 = t;
    var p = Math.min(1, (t - vol.t0) / 900), e = 1 - Math.pow(1 - p, 3);
    centre = vol.i(e);
    zoom = vol.dz * Math.pow(vol.z / vol.dz, e);
    if (p >= 1) { vol = null; chargerFin(); }
  }

  var doigts = new Map(), depart = null, ecart = 0, glisse = 0;
  toile.addEventListener('pointerdown', function (e) {
    toile.setPointerCapture(e.pointerId);
    doigts.set(e.pointerId, [e.clientX, e.clientY]);
    tourne = false; vol = null; ecart = 0;
    if (doigts.size === 1) { depart = [e.clientX, e.clientY]; glisse = 0; } else glisse = 99;
    fermerResultats();
  });
  toile.addEventListener('pointermove', function (e) {
    var avant = doigts.get(e.pointerId);
    if (!avant) return;
    var ici = [e.clientX, e.clientY];
    doigts.set(e.pointerId, ici);
    if (doigts.size === 1) {
      glisse = Math.max(glisse, Math.hypot(ici[0] - depart[0], ici[1] - depart[1]));
      if (glisse < 7) return;
      bouge = true; toile.classList.add('tire');
      var pas = 1 / (base * zoom * RAD);
      centre[0] = tourner(centre[0] - (ici[0] - avant[0]) * pas / Math.max(.3, Math.cos(centre[1] * RAD)));
      centre[1] = Math.max(-85, Math.min(85, centre[1] + (ici[1] - avant[1]) * pas));
    } else {
      var p = Array.from(doigts.values()), d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
      if (ecart) zoom = borner(zoom * d / ecart);
      ecart = d; bouge = true;
    }
    redessiner();
  });
  function lacher(e) {
    if (!doigts.delete(e.pointerId)) return;
    ecart = 0;
    if (doigts.size) return;
    bouge = false; toile.classList.remove('tire'); chargerFin(); redessiner();
    if (e.type === 'pointerup' && glisse < 7) toucher(e.clientX, e.clientY);
  }
  toile.addEventListener('pointerup', lacher);
  toile.addEventListener('pointercancel', lacher);
  toile.addEventListener('wheel', function (e) { e.preventDefault(); zoomer(zoom * Math.pow(1.0016, -e.deltaY)); }, { passive: false });
  $('plus').onclick = function () { aller(centre[0], centre[1], zoom * 1.8); };
  $('moins').onclick = function () { aller(centre[0], centre[1], zoom / 1.8); };

  function toucher(x, y) {
    var mieux = null, dm = 26;
    placer(base * zoom, milieu());
    villes.forEach(function (v) {
      if (!v.vu) return;
      var d = Math.hypot(v.px - x, v.py - y) - v.r;
      if (d < dm) { dm = d; mieux = v; }
    });
    if (mieux) ouvrirVille(mieux);
  }

  /* ---------- Liste d'une ville, ou de mes radios ---------- */
  var pays = {}, demandeVille = 0;
  function station(s, lieu, cc, cle) { return { n: s[0], u: s[1], c: s[2], d: s[3], g: s[4], u2: s[5], l: s[6], ld: s[7], v: lieu, cc: cc, k: cle }; }
  // Ligne d'une liste toute faite (ambiances, styles) : le pays et la ville sont au bout
  function deListe(s) { return station(s, [s[9], nomPays(s[8])].filter(Boolean).join(', '), s[8], ''); }
  function lirePays(cc) {
    if (!pays[cc]) {
      pays[cc] = fetch('pays/' + cc + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      pays[cc].catch(function () { delete pays[cc]; });
    }
    return pays[cc];
  }
  function stationsDe(cc, cle, lieu) {
    return lirePays(cc).then(function (d) {
      return (d[cle] || []).filter(function (s) { return !filtre || s[4].indexOf(filtre) >= 0; })
        .map(function (s) { return station(s, lieu, cc, cle); })
        .filter(function (s) { return !Lecteur.eco || legere(s); });
    });
  }
  function ouvrirVille(v) {
    var n = ++demandeVille;
    onglet('explorer'); choisie = v; vue(function () { ouvrirVille(v); }, function () { if (v.reg >= 0) ouvrirRegion(v.cc, v.reg); else ouvrirPays(v.cc); });
    afficher(v.nom, nomPays(v.cc), []);
    aller(v.lo, v.la, Math.max(zoom, 6));
    stationsDe(v.cc, v.cle, v.nom + ', ' + nomPays(v.cc)).then(function (l) {
      if (n !== demandeVille) return;
      afficher(v.nom, l.length ? nomPays(v.cc) : Lecteur.eco ? 'Aucune radio légère ici. Coupe le mode Éco pour tout voir.' : 'Aucune radio de ce style ici.', l);
    }).catch(function () { panne(n, v.nom); });
  }
  function panne(n, titre) {
    if (n === demandeVille) afficher(titre, 'Pas de réseau pour charger ces radios. Réessaie dans un moment.', []);
  }
  function styles(s) { return String(s.g || '').split('').map(function (k) { return STYLES[k]; }).filter(Boolean).slice(0, 2).join(', '); }
  function parHeure(s) { var d = Lecteur.debit(s); return d ? Math.round(d * .45) + ' Mo/h' : ''; }
  function detail(s, avecVille) {
    // débit en kb/s × 3600 s / 8 / 1000 = Mo par heure
    return [avecVille ? s.v : styles(s), parHeure(s)].filter(Boolean).join(' · ');
  }
  function afficher(titre, note, liste, avecVille) {
    $('p-titre').textContent = titre; $('p-note').textContent = note;
    var ul = $('p-liste'); ul.textContent = '';
    liste.forEach(function (s) {
      var li = document.createElement('li'), b = document.createElement('button'), i = document.createElement('small');
      b.type = 'button'; b.dataset.u = s.u;
      b.appendChild(document.createTextNode(s.n));
      i.textContent = detail(s, avecVille); if (i.textContent) b.appendChild(i);
      b.onclick = function () { Lecteur.jouer(s, liste); };
      li.appendChild(b); ul.appendChild(li);
    });
    if (!dessus) {                           // premier niveau d'un onglet : le bas de page du site ferme la liste
      var bas = document.createElement('li'); bas.className = 'sources';
      Array.prototype.forEach.call($('credit').childNodes, function (n) { bas.appendChild(n.cloneNode(true)); });
      ul.appendChild(bas);
    }
    ul.scrollTop = 0; ul.className = '';
    deplier();
    marquer(); redessiner();
  }
  function marquer() {
    var s = Lecteur.station;
    document.querySelectorAll('#p-liste button').forEach(function (b) {
      if (s && b.dataset.u === s.u) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }
  /* Le bouton retour du téléphone remonte d'un niveau dans la liste, puis la ferme.
     L'historique est partagé avec visite.js : { site, p } = site affiché, liste ouverte. */
  var fermeture = false;
  function deplier() {
    if ($('panneau').hidden && !(history.state && history.state.p)) history.pushState({ site: false, p: true }, '');
    $('panneau').hidden = false; document.body.classList.add('avec-panneau');
  }
  function replier() {
    demandeVille++; $('panneau').hidden = true; document.body.classList.remove('avec-panneau');
    choisie = null; ici = null; dessus = null; onglet('o-globe'); redessiner();
  }
  function fermer() {
    if ($('panneau').hidden) return;
    if (history.state && history.state.p) { fermeture = true; history.back(); } else replier();
  }
  window.addEventListener('popstate', function (e) {
    var s = e.state || {}, voulue = fermeture; fermeture = false;
    if (s.site) return;
    if (s.p) { if (ici) ici(); else if ($('panneau').hidden) history.back(); return; }
    if ($('panneau').hidden) return;
    if (dessus && !voulue) { history.pushState({ site: false, p: true }, ''); dessus(); } else replier();
  });
  $('p-fermer').onclick = $('o-globe').onclick = fermer;
  function onglet(id) {
    document.querySelectorAll('#onglets button').forEach(function (b) {
      if (b.id === id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }

  /* ---------- Explorer : zone, pays, région ---------- */
  var ici = null, dessus = null;            // vue ouverte (pour la refaire si le style change), vue du dessus
  function vue(f, parent) { ici = f; dessus = parent || null; $('p-retour').hidden = !dessus; }
  $('p-retour').onclick = function () { if (dessus) dessus(); };
  function ligne(nom, n, fait) {
    var li = document.createElement('li'), b = document.createElement('button'), i = document.createElement('small');
    b.type = 'button'; b.className = 'lieu'; b.textContent = nom; i.textContent = n.toLocaleString('fr-FR'); b.appendChild(i);
    b.onclick = fait; li.appendChild(b); return li;
  }
  function lignes(liste) {
    var ul = $('p-liste'), avant = ul.firstChild;
    liste.forEach(function (l) { ul.insertBefore(l, avant); });
  }
  function duPays(cc) { return villes.filter(function (v) { return v.cc === cc; }); }
  function radiosPays(cc) { return total(duPays(cc)) + nombre(partout[cc]); }
  function alpha(a, b) { return a.localeCompare(b, 'fr'); }
  function survoler(liste, z) {              // milieu d'un groupe de villes
    var x = 0, y = 0, h = 0;
    liste.forEach(function (v) { x += v.x; y += v.y; h += v.z; });
    if (liste.length) aller(Math.atan2(y, x) / RAD, Math.atan2(h, Math.hypot(x, y)) / RAD, z);
  }
  function ouvrirMonde() {
    demandeVille++; choisie = null; onglet('explorer'); vue(ouvrirMonde);
    afficher('Lieux', filtre ? STYLES[filtre] + ' seulement.' : '', []);
    var parZone = {};
    Object.keys(zones).forEach(function (cc) { parZone[zones[cc]] = (parZone[zones[cc]] || 0) + radiosPays(cc); });
    lignes(Object.keys(parZone).sort(alpha).filter(function (z) { return parZone[z]; }).map(function (z) { return ligne(z, parZone[z], function () { ouvrirZone(z); }); }));
  }
  function ouvrirZone(z) {
    demandeVille++; choisie = null; vue(function () { ouvrirZone(z); }, ouvrirMonde);
    afficher(z, '', []);
    lignes(Object.keys(zones).filter(function (cc) { return zones[cc] === z && radiosPays(cc); })
      .sort(function (a, b) { return alpha(nomPays(a), nomPays(b)); })
      .map(function (cc) { return ligne(nomPays(cc), radiosPays(cc), function () { ouvrirPays(cc); }); }));
    survoler(villes.filter(function (v) { return zones[v.cc] === z; }), z === 'Europe' ? 2.6 : 1.3);
  }
  function ouvrirPays(cc) {
    var n = ++demandeVille, nom = nomPays(cc), siennes = duPays(cc), parRegion = {};
    choisie = null; vue(function () { ouvrirPays(cc); }, function () { ouvrirZone(zones[cc]); });
    siennes.forEach(function (v) { if (v.reg >= 0 && nombre(v)) parRegion[v.reg] = (parRegion[v.reg] || 0) + nombre(v); });
    function montrer(l) {
      afficher(nom, l.length ? 'Les régions, puis les radios nationales ou sans ville connue.' : '', l);
      lignes(Object.keys(parRegion).sort(function (a, b) { return alpha(regions[a], regions[b]); })
        .map(function (r) { return ligne(regions[r], parRegion[r], function () { ouvrirRegion(cc, Number(r)); }); }));
    }
    montrer([]);
    survoler(siennes, 5);
    if (nombre(partout[cc])) stationsDe(cc, '*', nom).then(function (l) { if (n === demandeVille) montrer(l); }).catch(function () { panne(n, nom); });
  }
  function ouvrirRegion(cc, r) {
    var n = ++demandeVille, l = duPays(cc).filter(function (v) { return v.reg === r; });
    choisie = null; vue(function () { ouvrirRegion(cc, r); }, function () { ouvrirPays(cc); });
    afficher(regions[r], nomPays(cc), []);
    survoler(l, 10);
    Promise.all(l.map(function (v) { return stationsDe(cc, v.cle, v.nom); })).then(function (p) {
      if (n === demandeVille) afficher(regions[r], nomPays(cc), [].concat.apply([], p), true);
    }).catch(function () { panne(n, regions[r]); });
  }
  $('explorer').onclick = ouvrirMonde;

  /* ---------- Ambiances : nos listes, choisies à la main (outils/ambiances.mjs) ---------- */
  var DESSINS = {
    bivouac: 'M3 19 12 5l9 14zM12 5v14M9 19l3-5 3 5', moral: 'M12 20C5 15 3.5 11.5 4.5 8.5 5.7 5.3 9.8 5 12 8.2 14.2 5 18.3 5.3 19.5 8.5c1 3-.5 6.5-7.5 11.5z',
    cote: 'M2 19 14 7l3 3 5-5M17 5h5v5', soleil: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
    pluie: 'M7 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.3 3.3 0 0 1 17 14zM8 17l-1 3M12 17l-1 3M16 17l-1 3', folk: 'M20 4l-7.5 7.5M18 3l3 3M12.5 10a3 3 0 0 0-4.5.5C7 12 5.5 11.5 4.3 13a4.5 4.5 0 0 0 6.7 6.7c1.5-1.2 1-2.7 2.5-3.7a3 3 0 0 0 .5-4.5z',
    monde: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', nuit: 'M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5z',
    cafe: 'M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM16 11h2a2 2 0 0 1 0 5h-2M8 3v3M12 3v3', perchees: 'M3 12c3 0 4-5 8-5 3 0 4 2 4 4 0 4-4 6-8 6M15 9l4-1-3 3M9 17v4M12 16v5'
  };
  var listes = null;
  function lireListes() {
    if (!listes) { listes = json('ambiances.json'); listes.catch(function () { listes = null; }); }
    return listes;
  }
  // Une ligne ou une case avec un dessin, un nom et une phrase
  function carte(nom, phrase, dessin, classe, fait) {
    var li = ligne(nom, 0, fait), b = li.firstChild, i = b.lastChild, NS = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'), t = document.createElement('span');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', dessin); s.appendChild(p);
    t.textContent = nom; i.textContent = phrase; t.appendChild(i);
    b.textContent = ''; b.className = classe; b.appendChild(s); b.appendChild(t);
    return li;
  }
  function ouvrirAmbiances() {
    var n = ++demandeVille; choisie = null; onglet('ambiances'); vue(ouvrirAmbiances);
    afficher('Ambiances', '', []);
    lireListes().then(function (l) {
      if (n !== demandeVille) return;
      lignes(l.map(function (a) {
        return carte(a.nom, a.phrase, DESSINS[a.id] || DESSINS.monde, 'ambiance', function () { ouvrirAmbiance(a); });
      }));
    }).catch(function () { panne(n, 'Ambiances'); });
  }
  function ouvrirAmbiance(a) {
    demandeVille++; choisie = null; onglet('ambiances'); vue(function () { ouvrirAmbiance(a); }, ouvrirAmbiances);
    var toutes = a.radios.map(deListe);
    var l = toutes.filter(function (s) { return !Lecteur.eco || legere(s); });
    afficher(a.nom, l.length ? a.phrase : 'Pas de version légère pour cette liste. Coupe le mode Éco pour l\'écouter.', l, true);
  }
  $('ambiances').onclick = ouvrirAmbiances;

  // Au départ, une idée selon l'heure
  function proposer() {
    var h = new Date().getHours();
    var x = h < 5 || h >= 22 ? ['nuit', 'Il est tard'] : h < 11 ? ['cafe', 'Pour commencer la journée'] : h < 18 ? ['soleil', 'Pour cet après-midi'] : ['bivouac', 'Pour ce soir'];
    lireListes().then(function (l) {
      var a = l.filter(function (y) { return y.id === x[0]; })[0]; if (!a) return;
      $('idee').firstChild.textContent = x[1]; $('idee').lastChild.textContent = a.nom;
      $('idee').onclick = function () { ouvrirAmbiance(a); };
      $('idee').hidden = false;
    }).catch(function () {});
  }

  /* ---------- Data : mode Éco et compteur du mois (gardés sur cet appareil) ---------- */
  var depuis = 0, debitEnCours = 0;
  function moisEnCours() { return new Date().toISOString().slice(0, 7); }
  function noterData() {
    if (!depuis) return;
    var t = Date.now(), c = lire('radio-data', {}), mois = moisEnCours();
    if (c.mois !== mois) c = { mois: mois, ko: 0 };
    c.ko += debitEnCours / 8 * (t - depuis) / 1000;
    depuis = t; ecrire('radio-data', c);
  }
  function compterData(etat, s) {
    noterData();
    // Débit inconnu : on compte 128 kb/s, le plus courant
    if (etat === 'lecture') { depuis = Date.now(); debitEnCours = Lecteur.debit(s) || 128; }
    else depuis = 0;
  }
  setInterval(noterData, 60000);
  window.addEventListener('pagehide', noterData);
  function dataDuMois() {
    noterData();
    var c = lire('radio-data', {}), mo = c.mois === moisEnCours() ? c.ko / 1000 : 0;
    return mo < 1 ? '' : 'Radio écoutée ce mois-ci : environ ' + (mo < 1000 ? Math.round(mo) + ' Mo' : (mo / 1000).toFixed(1).replace('.', ',') + ' Go') + '.';
  }
  function boutonEco() { document.querySelectorAll('.inter').forEach(function (b) { b.setAttribute('aria-checked', String(Lecteur.eco)); }); }
  $('eco').onclick = function () {
    Lecteur.eco = !Lecteur.eco; ecrire('radio-eco', Lecteur.eco); boutonEco();
    if (!$('panneau').hidden && ici) ici();
    redessiner();
  };
  // Dans le panneau Réglages (../theme.js)
  LBFTheme.section('Lost in Waves', function () {
    var eco = LBFTheme.ligne('Mode Éco', 'Radios légères, 29 Mo par heure au plus. ' + dataDuMois(), { actif: Lecteur.eco, clic: function () { $('eco').onclick(); } });
    eco.classList.add('inter');   // suit le bouton Éco de la page
    var garder = LBFTheme.ligne('Garder depuis la notification', 'Une deuxième notification, muette, avec « Garder » et « Au hasard ».', { actif: boutonsVoulus(), clic: function (l) {
      if (boutonsVoulus()) { ecrire('radio-boutons', false); l.setAttribute('aria-checked', 'false'); boutonsNotif(); return; }
      if (!window.Notification || !navigator.serviceWorker) { l.querySelector('small').textContent = 'Ce navigateur ne le permet pas.'; return; }
      Notification.requestPermission().then(function (p) {
        if (p !== 'granted') { l.querySelector('small').textContent = 'Notifications refusées : autorise-les dans les réglages du téléphone, puis réessaie.'; return; }
        ecrire('radio-boutons', true); l.setAttribute('aria-checked', 'true'); boutonsNotif();
      });
    } });
    return [eco, garder];
  });

  /* ---------- Styles : une case par style, puis de quoi commencer ---------- */
  var DESSINS_STYLES = {
    i: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4', p: 'M12 3l2.5 5.5 6 .7-4.5 4 1.3 5.8-5.3-3-5.3 3L8 13.2l-4.5-4 6-.7z',
    r: 'M13 2 5 13h6l-1 9 8-12h-6z', e: 'M3 12h3l2-7 4 14 3-10 2 3h4', h: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
    j: 'M15 3h4M17 3v9a6 6 0 0 1-12 0c0-2 1.5-3 3-3s2.5 1 2.5 2.5M17 7l-3 1M17 11l-3 .5', c: 'M10 21c-3 0-5-2-5-4.5C5 12 13 11 13 6c0-2-1-3-1.5-3S10 4 10 7l3 12c.4 2-3 2.5-3 .5M8.5 16.5c0-3 6-3.5 6.5 0 .3 2.5-2.5 3.5-5 3.5',
    f: DESSINS.folk, l: 'M8 3h8l-1.5 6h-5zM9.5 9 8 21h8L14.5 9M8.7 14h6.6', a: 'M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0',
    o: 'M4 6h16v12H4zM8 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM16 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM10 12h4', u: 'M12 5C9 3 6 3 3 4v14c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1zM12 5v14',
    s: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8l4 3-1.5 4.5h-5L8 11zM12 3v5M20.5 10 16 11M17.5 19l-3-3.5M6.5 19l3-3.5M3.5 10 8 11', t: 'M12 21V9M12 9c0-3-2-4-2-6 1.5.5 4 2.5 2 6zM9 12h6v9H9z'
  };
  var parStyle = null;
  function choisirStyle(k) {
    filtre = k;
    $('sans-style').hidden = !k; $('sans-style').textContent = k ? STYLES[k] : '';
    $('sans-style').setAttribute('aria-label', k ? 'Enlever le filtre ' + STYLES[k] : '');
    redessiner();
  }
  function combien(k) { var f = filtre; filtre = k; var n = total(villes) + total(Object.values(partout)); filtre = f; return n; }
  function ouvrirStyles() {
    demandeVille++; choisie = null; onglet('o-styles'); vue(ouvrirStyles);
    afficher('Styles', 'Le globe ne garde que les villes du style choisi.', []);
    lignes(Object.keys(STYLES).map(function (k) {
      var li = carte(STYLES[k], combien(k).toLocaleString('fr-FR') + ' radios', DESSINS_STYLES[k], 'case', function () { choisirStyle(k); ouvrirStyle(k); });
      if (k === filtre) li.firstChild.setAttribute('aria-pressed', 'true');
      return li;
    }));
    $('p-liste').className = 'cases';
  }
  function ouvrirStyle(k) {
    var n = ++demandeVille; choisie = null; onglet('o-styles'); vue(function () { ouvrirStyle(k); }, ouvrirStyles);
    var note = 'Pour commencer. Il y en a ' + combien(k).toLocaleString('fr-FR') + ' sur le globe.';
    afficher(STYLES[k], note, []);
    if (!parStyle) { parStyle = json('styles.json'); parStyle.catch(function () { parStyle = null; }); }
    parStyle.then(function (d) {
      if (n !== demandeVille) return;
      afficher(STYLES[k], note, d[k].map(deListe).filter(function (s) { return !Lecteur.eco || legere(s); }), true);
    }).catch(function () { panne(n, STYLES[k]); });
  }
  $('o-styles').onclick = ouvrirStyles;
  $('sans-style').onclick = function () { choisirStyle(''); if (!$('panneau').hidden) { if ($('o-styles').hasAttribute('aria-current')) ouvrirStyles(); else if (ici) ici(); } };

  /* ---------- Au hasard : une ville tirée au sort, puis une de ses radios ---------- */
  var essaisHasard = 0;
  function hasard() {
    var l = villes.filter(function (v) { return nombre(v); }); if (!l.length) return;
    var v = l[Math.floor(Math.random() * l.length)];
    // Pas de liste : elle cacherait le bouton, et on veut pouvoir retirer au sort aussitôt.
    // Les autres radios de la ville sont dans la fiche (appui sur le nom, puis « Voir sur le globe »).
    fermer(); aller(v.lo, v.la, Math.max(zoom, 6));
    stationsDe(v.cc, v.cle, v.nom + ', ' + nomPays(v.cc)).then(function (s) { choisie = v; redessiner(); if (s.length) Lecteur.jouer(s[Math.floor(Math.random() * s.length)], s); }).catch(function () {});
  }
  $('hasard').onclick = function () { essaisHasard = 3; hasard(); };
  // « Suivante » dans la notification, avec une seule radio dans la liste : mes radios, sinon au hasard
  Lecteur.secours = function () {
    var s = Lecteur.station, l = mes.filter(function (x) { return x.u !== s.u; });
    if (l.length) Lecteur.jouer(l[0], mes); else $('hasard').onclick();
  };

  /* ---------- Mes radios (gardées sur cet appareil) ---------- */
  function lire(cle, defaut) { try { return JSON.parse(localStorage.getItem(TEST + cle)) || defaut; } catch (e) { return defaut; } }
  function ecrire(cle, v) { try { localStorage.setItem(TEST + cle, JSON.stringify(v)); } catch (e) {} }
  var mes = lire('radio-favoris', []);
  if (!Array.isArray(mes)) mes = [];
  function garde(s) { return mes.some(function (x) { return x.u === s.u; }); }
  /* Avec un compte Lost but Free, la liste suit d'un appareil à l'autre, chiffrée comme le reste
     de l'espace perso (boîte « profil », élément « radios »). Le changement le plus récent gagne ;
     à la première rencontre, les deux listes sont réunies. */
  var profil = window.LBFPerso && LBFPerso.connecte() ? LBFPerso.boite('profil') : null;
  function rangerMes() {
    ecrire('radio-favoris', mes); ecrire('radio-favoris-t', Date.now());
    if (profil) profil.pret.then(function () { if (profil.ok) { ecrire('radio-favoris-t', profil.mettre({ id: 'radios', l: mes }).t); ecrire('radio-lies', true); } });
  }
  function recevoirMes() {
    var r = profil.items().filter(function (x) { return x.id === 'radios'; })[0];
    if (!r || !Array.isArray(r.l)) { if (mes.length) rangerMes(); return; }
    var t = lire('radio-favoris-t', 0);
    if (lire('radio-lies', false)) {
      if (r.t < t) rangerMes();
      if (r.t <= t) return;
      mes = r.l;
    } else {
      var avant = mes.filter(function (s) { return !r.l.some(function (x) { return x.u === s.u; }); });
      mes = r.l.concat(avant); ecrire('radio-lies', true);
      if (avant.length) rangerMes();
    }
    ecrire('radio-favoris', mes); if (!avant || !avant.length) ecrire('radio-favoris-t', r.t);
    etoile();
    if (!$('panneau').hidden && $('p-titre').textContent === 'Mes radios') montrerMes();
  }
  if (profil) profil.pret.then(function () { if (profil.ok) { recevoirMes(); profil.ecouter(recevoirMes); } });

  function montrerMes() {
    demandeVille++; choisie = null; onglet('favoris'); vue(montrerMes);
    afficher('Mes radios', mes.length ? dataDuMois() : 'Touche l\'étoile pendant qu\'une radio joue pour la garder ici.', mes, true);
  }
  $('favoris').onclick = montrerMes;
  $('l-etoile').onclick = function () {
    var s = Lecteur.station; if (!s) return;
    mes = garde(s) ? mes.filter(function (x) { return x.u !== s.u; }) : mes.concat([s]);
    rangerMes(); etoile();
    if (!$('panneau').hidden && $('p-titre').textContent === 'Mes radios') montrerMes();
  };
  function etoile() { var s = Lecteur.station; $('l-etoile').setAttribute('aria-pressed', String(!!s && garde(s))); boutonsNotif(); }

  /* Garder une radio depuis les notifications. Le lecteur d'Android n'accepte d'une page web que
     lecture, précédente et suivante : nos boutons vont donc dans une notification à part, muette,
     seulement si on l'a demandée (Réglages) et tant que la radio joue. ../sw.js renvoie les appuis ici. */
  var TAG = 'radio-boutons', notifVue = boutonsVoulus() ? null : '';   // null : une ancienne est peut-être restée
  function boutonsVoulus() { return lire('radio-boutons', false) === true && !!window.Notification && Notification.permission === 'granted' && !!navigator.serviceWorker; }
  function boutonsNotif() {
    var s = Lecteur.station, oui = boutonsVoulus() && Lecteur.actif && !!s, gardee = oui && garde(s), cle = oui ? s.u + gardee : '';
    if (cle === notifVue) return;
    notifVue = cle;
    navigator.serviceWorker.register('../sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (r) {
      if (cle !== notifVue) return;                       // déjà passé à une autre radio
      if (!oui) return r.getNotifications({ tag: TAG }).then(function (l) { l.forEach(function (n) { n.close(); }); });
      return r.showNotification((gardee ? '★ ' : '') + s.n, { tag: TAG, silent: true, body: gardee ? 'Dans Mes radios' : s.v || 'Radio', icon: 'icone-192.png', data: { radio: true },
        actions: [{ action: 'garder', title: gardee ? 'Retirer' : '★ Garder' }, { action: 'hasard', title: 'Au hasard' }] });
    }).catch(function () {});
  }
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', function (e) {
    var a = e.data && e.data.radio;
    if (a === 'garder') $('l-etoile').onclick(); else if (a === 'hasard') hasard();
  });

  /* ---------- Barre du lecteur ---------- */
  var MOTS = { connexion: 'Connexion…', reprise: 'Coupure, je réessaie…', echec: 'Cette radio ne répond pas. Essaie une autre.', coupee: 'Son coupé par le téléphone. Appuie sur ▶' };
  Lecteur.suivre(function (etat, s) {
    if ($('lecteur').hidden) { $('lecteur').hidden = false; document.body.classList.add('avec-lecteur'); mesurer(); }   // la barre remonte le bas de page
    $('lecteur').classList.toggle('joue', Lecteur.actif);
    $('l-jouer').setAttribute('aria-label', Lecteur.actif ? 'Pause' : 'Lire');
    $('l-nom').textContent = s.n;
    var geste = attendGeste && etat === 'pause';
    if (etat === 'lecture' || etat === 'pause') attendGeste = false;
    $('geste').hidden = !geste; if (geste) $('geste-nom').textContent = s.n;
    $('l-etat').textContent = MOTS[etat] || (geste ? 'Appuie sur ▶ pour écouter' : '') || [parHeure(s), s.v].filter(Boolean).join(' · ');
    compterData(etat, s);
    document.title = (Lecteur.actif ? s.n + ' · ' : '') + 'Lost in Waves · Lost but Free';
    if (etat === 'lecture') ecrire('radio-derniere', s);
    etoile(); marquer();
    document.body.classList.toggle('joue', Lecteur.actif);
    if (etat === 'lecture') essaisHasard = 0;
    else if (etat === 'pause') essaisHasard = 0;
    else if (etat === 'echec' && essaisHasard) { essaisHasard--; hasard(); }
  });
  $('l-jouer').onclick = Lecteur.basculer;
  $('l-prec').onclick = function () { Lecteur.voisine(-1); };
  $('l-suiv').onclick = function () { Lecteur.voisine(1); };

  /* ---------- Volume ---------- */
  // Écran large : curseur dans la barre, le haut-parleur coupe et remet le son.
  // Téléphone : le haut-parleur ouvre le curseur au-dessus de la barre.
  var large = window.matchMedia('(min-width: 760px)');
  var dernierVolume = Math.min(1, Math.max(.05, +lire('radio-volume', .8) || .8));   // le dernier audible
  function montrerVolume() {
    var v = Lecteur.volume, ouvert = $('l-son').classList.contains('ouvert');
    $('l-curseur').value = Math.round(v * 100);
    $('l-curseur').style.setProperty('--plein', Math.round(v * 100) + '%');
    $('l-son').classList.toggle('muet', !v); $('l-son').classList.toggle('bas', v > 0 && v <= .5);
    var b = $('l-volume');
    b.title = !large.matches ? 'Volume' : v ? 'Couper le son' : 'Remettre le son';
    b.setAttribute('aria-label', b.title);
    if (large.matches) b.removeAttribute('aria-expanded'); else b.setAttribute('aria-expanded', String(ouvert));
  }
  function mettreVolume(v) {
    Lecteur.volume = v;
    if (v) { dernierVolume = v; ecrire('radio-volume', v); }
    montrerVolume();
  }
  function ouvrirVolume(oui) {
    $('l-son').classList.toggle('ouvert', oui); montrerVolume();
    if (oui) $('l-curseur').focus();
  }
  $('l-son').hidden = !Lecteur.volumeReglable;
  $('l-volume').onclick = function () {
    if (large.matches) mettreVolume(Lecteur.volume ? 0 : dernierVolume);
    else ouvrirVolume(!$('l-son').classList.contains('ouvert'));
  };
  $('l-curseur').oninput = function () { mettreVolume(this.value / 100); };
  document.addEventListener('pointerdown', function (e) { if (!$('l-son').contains(e.target)) ouvrirVolume(false); });
  window.addEventListener('blur', function () { ouvrirVolume(false); });   // appui dans le site affiché en cadre
  $('l-son').addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && this.classList.contains('ouvert')) { e.stopPropagation(); ouvrirVolume(false); $('l-volume').focus(); }
  });
  large.addEventListener('change', function () { ouvrirVolume(false); });
  mettreVolume(dernierVolume);

  /* ---------- Fiche de la radio en cours, et minuterie ---------- */
  var arret = 0, veille = null;
  function reste() { return arret ? Math.max(1, Math.ceil((arret - Date.now()) / 60000)) : 0; }
  function regler(min) {
    clearInterval(veille); Lecteur.fondu = 1; arret = min ? Date.now() + min * 60000 : 0;
    if (arret) veille = setInterval(function () {
      var s = (arret - Date.now()) / 1000;
      if (s <= 0) { regler(0); if (Lecteur.actif) Lecteur.pause(); }
      else if (s < 20) Lecteur.fondu = s / 20;   // le son baisse doucement
    }, 1000);
    ouvrirFiche();
  }
  function villeDe(s) {
    return villes.filter(function (v) { return v.cc === s.cc && (s.k ? v.cle === s.k : s.v.indexOf(v.nom + ',') === 0); })[0];
  }
  function ouvrirFiche() {
    var s = Lecteur.station; if (!s) return;
    demandeVille++; choisie = null; onglet(''); vue(ouvrirFiche);
    afficher(s.n, [s.v, styles(s), parHeure(s)].filter(Boolean).join(' · '), []);
    var v = villeDe(s), l = [];
    var p = carte('Partager cette radio', 'Le lien ouvre le globe sur elle, prête à jouer.', 'M12 15V4M8 7.500 12 3.500l4 4M6 11.500H5V20h14v-8.500h-1', 'ambiance', function () {
      partager(function (mot) { p.querySelector('small').textContent = mot; });
    });
    l.push(p);
    if (v) l.push(carte('Voir sur le globe', v.nom + ', ' + nomPays(v.cc), DESSINS.monde, 'ambiance', function () { ouvrirVille(v); }));
    var li = document.createElement('li'), t = document.createElement('p'), g = document.createElement('div');
    li.className = 'minuterie'; t.textContent = arret ? 'La radio s\'arrête dans ' + reste() + ' min.' : 'S\'endormir en musique : arrêter dans';
    [15, 30, 60, 90].concat(arret ? [0] : []).forEach(function (m) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = m ? m + ' min' : 'Annuler';
      b.onclick = function () { regler(m); }; g.appendChild(b);
    });
    li.appendChild(t); li.appendChild(g); l.push(li);
    lignes(l);
  }
  $('l-texte').addEventListener('click', ouvrirFiche);

  /* ---------- Recherche et « autour de moi » ---------- */
  function plat(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  var noms = null;
  // Radios dont le nom contient les mots cherchés
  function radiosNommees(q) {
    var mots = q.split(/\s+/), l = [];
    Object.keys(noms || {}).forEach(function (cc) {
      Object.keys(noms[cc]).forEach(function (cle) {
        var txt = noms[cc][cle], p = plat(txt);
        if (mots.some(function (m) { return p.indexOf(m) < 0; })) return;
        var vrais = txt.split('\n');
        p.split('\n').forEach(function (n, i) {
          if (mots.every(function (m) { return n.indexOf(m) >= 0; })) l.push({ nom: vrais[i], cc: cc, cle: cle, rang: n === q ? 0 : n.indexOf(q) === 0 ? 1 : 2 });
        });
      });
    });
    return l.sort(function (a, b) { return a.rang - b.rang || a.nom.length - b.nom.length; }).slice(0, 25);
  }
  function lancerNommee(r) {
    var v = villes.filter(function (x) { return x.cc === r.cc && x.cle === r.cle; })[0], lieu = (v ? v.nom + ', ' : '') + nomPays(r.cc);
    lirePays(r.cc).then(function (d) {
      var l = d[r.cle].map(function (s) { return station(s, lieu, r.cc, r.cle); });
      Lecteur.jouer(l.filter(function (s) { return s.n === r.nom; })[0], l);
      if (v) aller(v.lo, v.la, Math.max(zoom, 6));
    }).catch(function () { afficher(r.nom, 'Pas de réseau pour charger cette radio. Réessaie dans un moment.', []); });
  }
  /* Lien direct vers une radio, donné par « Partager » ou par le bot Discord (/radio) : #r=PAYS;ville;nom
     (ville « * » : radio nationale ou sans ville connue).
     Le navigateur demande souvent un geste avant le premier son : dans ce cas, un grand ▶
     couvre l'écran et le premier appui, n'importe où, lance la radio. */
  $('geste').onclick = function () { Lecteur.jouer(); };
  var attendGeste = false;
  function ouvrirLien() {
    if (location.hash === '#mes-radios') { montrerMes(); return; }   // depuis Mon espace
    var m = /^#r=([A-Z]{2});([^;]+);(.+)$/.exec(location.hash); if (!m) return;
    var cc = m[1], cle, nom; try { cle = decodeURIComponent(m[2]); nom = decodeURIComponent(m[3]); } catch (e) { return; }
    var v = villes.filter(function (x) { return x.cc === cc && x.cle === cle; })[0]; if (!v && !(cle === '*' && partout[cc])) return;
    if (v) ouvrirVille(v); else { onglet('explorer'); ouvrirPays(cc); }
    lirePays(cc).then(function (d) {
      var l = (d[cle] || []).map(function (s) { return station(s, (v ? v.nom + ', ' : '') + nomPays(cc), cc, cle); });
      var s = l.filter(function (x) { return x.n === nom; })[0]; if (!s) return;
      attendGeste = true; Lecteur.jouer(s, l);
    }).catch(function () {});              // ouvrirVille affiche déjà la panne
  }
  window.addEventListener('hashchange', ouvrirLien);
  // Une radio venue d'une liste toute faite ne connaît pas sa ville exacte : on la retrouve par son flux
  function lienDe(s) {
    var cle = s.k ? Promise.resolve(s.k) : lirePays(s.cc).then(function (d) {
      return Object.keys(d).filter(function (k) { return d[k].some(function (x) { return x[1] === s.u && x[0] === s.n; }); })[0];
    });
    return cle.then(function (k) {
      if (!k) throw new Error('radio introuvable');
      // Parenthèses, étoiles… : certaines messageries coupent le lien dessus
      return location.origin + location.pathname + '#r=' + s.cc + ';' + encodeURIComponent(k).replace('%2C', ',').replace('*', '%2A') + ';' +
        encodeURIComponent(s.n).replace(/[!'()*~]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }).replace(/\.$/, '%2E');
    });
  }
  function partager(dire) {
    var s = Lecteur.station; if (!s) return;
    lienDe(s).then(function (url) {
      if (navigator.share) return navigator.share({ title: s.n, text: '♪ ' + s.n + (s.v ? ' · ' + s.v : ''), url: url }).catch(function (e) { if (e.name !== 'AbortError') throw e; });
      return navigator.clipboard.writeText(url).then(function () { dire('Lien copié'); });
    }).catch(function () { dire('Le lien n\'a pas pu être préparé. Réessaie.'); });
  }
  $('l-partager').onclick = function () {
    partager(function (mot) { var e = $('l-etat'), avant = e.textContent; e.textContent = mot; setTimeout(function () { if (e.textContent === mot) e.textContent = avant; }, 2500); });
  };
  function fermerResultats() { $('resultats').hidden = true; }
  function chercher() {
    var q = plat($('saisie').value.trim()), ul = $('resultats');
    ul.textContent = '';
    if (q.length < 2) { ul.hidden = true; return; }
    if (q.length > 2 && !noms) {               // 270 Ko une fois compressé : seulement quand on cherche
      noms = {}; json('noms.json').then(function (d) { noms = d; chercher(); }).catch(function () { noms = null; });
    }
    var trouves = [], dejaPays = {};
    villes.forEach(function (v) {
      if (!dejaPays[v.cc]) {
        dejaPays[v.cc] = 1;
        if (plat(nomPays(v.cc)).indexOf(q) === 0) trouves.push({ rang: 0, nom: nomPays(v.cc), note: 'pays', fait: function () { ouvrirPays(v.cc); } });
      }
      if (v.reg >= 0 && !dejaPays[v.cc + v.reg]) {
        dejaPays[v.cc + v.reg] = 1;
        if (plat(regions[v.reg]).indexOf(q) === 0) trouves.push({ rang: .5, nom: regions[v.reg], note: 'région, ' + nomPays(v.cc), fait: function () { ouvrirRegion(v.cc, v.reg); } });
      }
      var i = v.plat.indexOf(q);
      if (i >= 0) trouves.push({ rang: i === 0 ? 1 : 2, nom: v.nom, note: nomPays(v.cc) + ' · ' + v.n, fait: function () { ouvrirVille(v); } });
    });
    trouves.sort(function (a, b) { return a.rang - b.rang; });
    trouves = trouves.slice(0, 8).concat(q.length > 2 ? radiosNommees(q).map(function (r) {
      var v = villes.filter(function (x) { return x.cc === r.cc && x.cle === r.cle; })[0];
      return { nom: r.nom, note: '♪ ' + (v ? v.nom + ', ' : '') + nomPays(r.cc), fait: function () { lancerNommee(r); } };
    }) : []);
    trouves.forEach(function (r) {
      var li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('small');
      b.type = 'button'; b.textContent = r.nom; s.textContent = r.note; b.appendChild(s);
      b.onclick = function () { fermerResultats(); $('saisie').value = ''; $('saisie').blur(); r.fait(); };
      li.appendChild(b); ul.appendChild(li);
    });
    if (!trouves.length) { var li = document.createElement('li'); li.className = 'vide'; li.textContent = noms && !Object.keys(noms).length ? 'Je cherche…' : 'Aucune radio trouvée par ici.'; ul.appendChild(li); }
    ul.hidden = false;
  }
  $('saisie').addEventListener('input', chercher);
  $('saisie').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var b = $('resultats').querySelector('button'); if (b) b.click(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('resultats').hidden) fermerResultats(); else if (!$('panneau').hidden) fermer();
  });
  $('ici').onclick = function () {
    if (!navigator.geolocation) return;
    // La position sert ici, dans le téléphone, et n'est envoyée nulle part.
    navigator.geolocation.getCurrentPosition(function (p) {
      var ou = [p.coords.longitude, p.coords.latitude], mieux = null, dm = Infinity;
      villes.forEach(function (v) { var d = d3.geoDistance(ou, [v.lo, v.la]); if (nombre(v) && d < dm) { dm = d; mieux = v; } });
      if (mieux) { ouvrirVille(mieux); aller(mieux.lo, mieux.la, Math.max(zoom, 14)); }
    }, function () {
      afficher('Autour de moi', 'Je n\'ai pas accès à ta position. Tu peux chercher ta ville à la place.', []);
    }, { maximumAge: 600000, timeout: 15000 });
  };

  Lecteur.eco = lire('radio-eco', false) === true; boutonEco();
  if (window.Terre) Terre.suivre(redessiner);

  /* ---------- Départ ---------- */
  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  mesurer();
  window.addEventListener('resize', mesurer);
  if (window.ResizeObserver) new ResizeObserver(mesurer).observe($('credit'));   // polices et liens arrivés après coup
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { dernierTour = 0; redessiner(); } });
  // Chaque morceau s'affiche dès qu'il arrive : l'idée du moment, le globe, puis les villes
  proposer();
  var fond = json('terre.json').then(function (d) {
    terre = topojson.feature(d, d.objects.countries);
    frontieres = topojson.mesh(d, d.objects.countries, function (a, b) { return a !== b; });
    $('attente').hidden = true; redessiner();
  });
  Promise.all([fond, json('villes.json')]).then(function (d) {
    zones = d[1].zones; regions = d[1].regions;
    Object.keys(d[1].partout).forEach(function (cc) { var p = d[1].partout[cc]; partout[cc] = { n: p[0], s: decoder(p[1]) }; });
    villes = d[1].villes.map(function (v) {
      var la = v[2] * RAD, lo = v[3] * RAD;
      return { nom: v[0], cc: v[1], la: v[2], lo: v[3], n: v[4], reg: v[5], s: decoder(v[6]), plat: plat(v[0]), cle: v[2].toFixed(2) + ',' + v[3].toFixed(2),
        r: 1.6 + Math.min(2.6, Math.sqrt(v[4]) * .4),
        x: Math.cos(la) * Math.cos(lo), y: Math.cos(la) * Math.sin(lo), z: Math.sin(la) };
    });
    ouvrirLien();
    redessiner();
  }).catch(function () { $('attente').hidden = false; $('attente').textContent = 'Le globe n\'a pas pu se charger. Vérifie le réseau, puis recharge la page.'; });

  // La dernière radio écoutée attend dans la barre, prête à repartir.
  var derniere = lire('radio-derniere', null);
  if (derniere && derniere.u && derniere.n) Lecteur.preparer(derniere, mes.length ? mes : [derniere]);
})();
