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
  var L = 0, H = 0, base = 1, zoom = 1, ZMAX = 40;
  var centre = [8, 47];                     // longueur, latitude au milieu de l'écran
  var choisie = null, bouge = false, demande = 0, vol = null, tourne = !calme;
  var projection = d3.geoOrthographic().clipAngle(90).precision(.4);
  var trace = d3.geoPath(projection, ctx);
  var meridiens = d3.geoGraticule10();
  var nomsPays = null;
  try { nomsPays = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) {}
  function nomPays(cc) { try { return nomsPays ? nomsPays.of(cc) : cc; } catch (e) { return cc; } }

  // Une lettre par style, posée par outils/preparer.mjs
  var STYLES = { i: 'Infos et débats', p: 'Pop et hits', r: 'Rock et métal', e: 'Électro', h: 'Hip-hop et soul', j: 'Jazz et blues', c: 'Classique',
    f: 'Folk et chanson', l: 'Latino et reggae', a: 'Calme', o: 'Souvenirs', u: 'Culture et locales', s: 'Sport', t: 'Religion' };
  function decoder(txt) { var o = {}; (txt.match(/[a-z]\d+/g) || []).forEach(function (m) { o[m[0]] = Number(m.slice(1)); }); return o; }
  // Combien de radios du style choisi, dans une ville ou un paquet { n, s }
  function nombre(x) { return !x ? 0 : filtre ? x.s[filtre] || 0 : x.n; }
  function total(liste) { return liste.reduce(function (t, x) { return t + nombre(x); }, 0); }

  /* ---------- Dessin ---------- */
  function mesurer() {
    var r = Math.min(window.devicePixelRatio || 1, 2);
    L = window.innerWidth; H = window.innerHeight;
    toile.width = Math.round(L * r); toile.height = Math.round(H * r);
    ctx.setTransform(r, 0, 0, r, 0, 0);
    base = Math.min(L * .46, H * .36);
    redessiner();
  }
  // La liste ouverte cache une partie de l'écran : le globe se décale dans la place libre.
  function milieu() {
    var x = L / 2, y = H * .5;
    if (!$('panneau').hidden) { if (L >= 760) x = (L + 384) / 2; else y = H * .32; }
    return [x, y];
  }
  function redessiner() { if (!demande) demande = requestAnimationFrame(dessiner); }

  function dessiner(t) {
    demande = 0;
    if (vol) avancerVol(t);
    else if (tourne) { centre[0] = tourner(centre[0] + .06); }
    var R = base * zoom, m = milieu();
    projection.scale(R).translate(m).rotate([-centre[0], -centre[1]]).clipExtent([[-5, -5], [L + 5, H + 5]]);
    ctx.clearRect(0, 0, L, H);
    if (terre) {
      var fin = zoom >= 2.5 && terreFine && !bouge && !vol;
      // Océan
      ctx.beginPath(); ctx.arc(m[0], m[1], R, 0, 2 * Math.PI);
      var g = ctx.createRadialGradient(m[0] - R * .35, m[1] - R * .4, R * .1, m[0], m[1], R);
      g.addColorStop(0, '#2b86a0'); g.addColorStop(1, '#0d3a50');
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,240,168,.45)'; ctx.stroke();
      if (zoom < 4) { ctx.beginPath(); trace(meridiens); ctx.lineWidth = .5; ctx.strokeStyle = 'rgba(207,230,238,.14)'; ctx.stroke(); }
      // Terres
      ctx.beginPath(); trace(fin ? terreFine : terre); ctx.fillStyle = '#2f6b4f'; ctx.fill();
      ctx.lineWidth = .8; ctx.strokeStyle = 'rgba(214,236,190,.5)'; ctx.stroke();
      ctx.beginPath(); trace(fin ? frontieresFines : frontieres); ctx.lineWidth = .6; ctx.strokeStyle = 'rgba(214,236,190,.35)'; ctx.stroke();
      dessinerVilles(R, m);
    }
    if (vol || (tourne && terre && !document.hidden)) redessiner();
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
  function dessinerVilles(R, m) {
    placer(R, m);
    var k = Math.min(2.2, .75 + Math.log2(zoom) * .28);
    ctx.fillStyle = '#ffd257'; ctx.beginPath();
    villes.forEach(function (v) {
      if (!v.vu) return;
      var r = k * v.r; ctx.moveTo(v.px + r, v.py); ctx.arc(v.px, v.py, r, 0, 7);
    });
    ctx.fill();
    if (choisie && choisie.vu) {
      ctx.beginPath(); ctx.arc(choisie.px, choisie.py, k * choisie.r + 6, 0, 7);
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    if (zoom >= 2.2 && !vol) etiqueter(k);
  }
  function etiqueter(k) {
    var prises = [], max = L < 760 ? 14 : 30, haut = L < 760 ? 184 : 170; // rien sous le titre ni les boutons
    ctx.font = '500 13px Fraunces, Georgia, serif'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    (choisie ? [choisie].concat(villes) : villes).some(function (v) {
      if (!v.vu || v.py < haut || (v === choisie && prises.length)) return false;
      var w = v.w || (v.w = ctx.measureText(v.nom).width), x = v.px + k * v.r + 5, y = v.py;
      var boite = [x - 3, y - 9, x + w + 3, y + 9];
      if (boite[2] > L - (L < 760 && y < haut + 110 ? 66 : 0) || prises.some(function (p) { return p[0] < boite[2] && p[2] > boite[0] && p[1] < boite[3] && p[3] > boite[1]; })) return false;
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
    villes.forEach(function (v) {
      if (!v.vu) return;
      var d = Math.hypot(v.px - x, v.py - y) - v.r;
      if (d < dm) { dm = d; mieux = v; }
    });
    if (mieux) ouvrirVille(mieux);
  }

  /* ---------- Liste d'une ville, ou de mes radios ---------- */
  var pays = {}, demandeVille = 0;
  function stationsDe(cc, cle, lieu) {
    if (!pays[cc]) {
      pays[cc] = fetch('pays/' + cc + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      pays[cc].catch(function () { delete pays[cc]; });
    }
    return pays[cc].then(function (d) {
      return (d[cle] || []).filter(function (s) { return !filtre || s[4].indexOf(filtre) >= 0; }).map(function (s) {
        return { n: s[0], u: s[1], c: s[2], d: s[3], g: s[4], u2: s[5], v: lieu };
      });
    });
  }
  function ouvrirVille(v) {
    var n = ++demandeVille;
    choisie = v; vue(function () { ouvrirVille(v); }, function () { if (v.reg >= 0) ouvrirRegion(v.cc, v.reg); else ouvrirPays(v.cc); });
    afficher(v.nom, nomPays(v.cc), []);
    aller(v.lo, v.la, Math.max(zoom, 6));
    stationsDe(v.cc, v.cle, v.nom + ', ' + nomPays(v.cc)).then(function (l) {
      if (n !== demandeVille) return;
      afficher(v.nom, l.length ? nomPays(v.cc) : 'Aucune radio de ce style ici.', l);
    }).catch(function () { panne(n, v.nom); });
  }
  function panne(n, titre) {
    if (n === demandeVille) afficher(titre, 'Pas de réseau pour charger ces radios. Réessaie dans un moment.', []);
  }
  function styles(s) { return String(s.g || '').split('').map(function (k) { return STYLES[k]; }).filter(Boolean).slice(0, 2).join(', '); }
  function detail(s, avecVille) {
    // débit en kb/s × 3600 s / 8 / 1000 = Mo par heure
    return [avecVille ? s.v : styles(s), s.d ? Math.round(s.d * .45) + ' Mo/h' : ''].filter(Boolean).join(' · ');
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
    ul.scrollTop = 0;
    $('panneau').hidden = false;
    marquer(); redessiner();
  }
  function marquer() {
    var s = Lecteur.station;
    document.querySelectorAll('#p-liste button').forEach(function (b) {
      if (s && b.dataset.u === s.u) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }
  function fermer() { demandeVille++; $('panneau').hidden = true; choisie = null; ici = null; redessiner(); }
  $('p-fermer').onclick = fermer;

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
    demandeVille++; choisie = null; vue(ouvrirMonde);
    afficher('Explorer', '', []);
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

  /* ---------- Styles ---------- */
  [''].concat(Object.keys(STYLES)).forEach(function (k) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = k ? STYLES[k] : 'Tous les styles'; b.setAttribute('aria-pressed', String(!k));
    b.onclick = function () {
      filtre = k;
      document.querySelectorAll('#styles button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      if (!$('panneau').hidden && ici) ici();
      redessiner();
    };
    $('styles').appendChild(b);
  });

  /* ---------- Mes radios (gardées sur cet appareil) ---------- */
  function lire(cle, defaut) { try { return JSON.parse(localStorage.getItem(TEST + cle)) || defaut; } catch (e) { return defaut; } }
  function ecrire(cle, v) { try { localStorage.setItem(TEST + cle, JSON.stringify(v)); } catch (e) {} }
  var mes = lire('radio-favoris', []);
  if (!Array.isArray(mes)) mes = [];
  function garde(s) { return mes.some(function (x) { return x.u === s.u; }); }
  function montrerMes() {
    demandeVille++; choisie = null; vue(null);
    afficher('Mes radios', mes.length ? '' : 'Touche l\'étoile pendant qu\'une radio joue pour la garder ici.', mes, true);
  }
  $('favoris').onclick = montrerMes;
  $('l-etoile').onclick = function () {
    var s = Lecteur.station; if (!s) return;
    mes = garde(s) ? mes.filter(function (x) { return x.u !== s.u; }) : mes.concat([s]);
    ecrire('radio-favoris', mes); etoile();
    if (!$('panneau').hidden && $('p-titre').textContent === 'Mes radios') montrerMes();
  };
  function etoile() { var s = Lecteur.station; $('l-etoile').setAttribute('aria-pressed', String(!!s && garde(s))); }

  /* ---------- Barre du lecteur ---------- */
  var MOTS = { connexion: 'Connexion…', reprise: 'Coupure, je réessaie…', echec: 'Cette radio ne répond pas. Essaie une autre.' };
  Lecteur.suivre(function (etat, s) {
    $('lecteur').hidden = false; document.body.classList.add('avec-lecteur');
    $('lecteur').classList.toggle('joue', Lecteur.actif);
    $('l-jouer').setAttribute('aria-label', Lecteur.actif ? 'Pause' : 'Lire');
    $('l-nom').textContent = s.n;
    $('l-etat').textContent = MOTS[etat] || [s.v, s.d ? Math.round(s.d * .45) + ' Mo/h' : ''].filter(Boolean).join(' · ');
    document.title = (Lecteur.actif ? s.n + ' · ' : '') + 'Radio · Lost but Free';
    if (etat === 'lecture') ecrire('radio-derniere', s);
    etoile(); marquer();
  });
  $('l-jouer').onclick = Lecteur.basculer;
  $('l-prec').onclick = function () { Lecteur.voisine(-1); };
  $('l-suiv').onclick = function () { Lecteur.voisine(1); };

  /* ---------- Recherche et « autour de moi » ---------- */
  function plat(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function fermerResultats() { $('resultats').hidden = true; }
  function chercher() {
    var q = plat($('saisie').value.trim()), ul = $('resultats');
    ul.textContent = '';
    if (q.length < 2) { ul.hidden = true; return; }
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
    trouves.slice(0, 12).forEach(function (r) {
      var li = document.createElement('li'), b = document.createElement('button'), s = document.createElement('small');
      b.type = 'button'; b.textContent = r.nom; s.textContent = r.note; b.appendChild(s);
      b.onclick = function () { fermerResultats(); $('saisie').value = ''; $('saisie').blur(); r.fait(); };
      li.appendChild(b); ul.appendChild(li);
    });
    if (!trouves.length) { var li = document.createElement('li'); li.className = 'vide'; li.textContent = 'Aucune radio trouvée par ici.'; ul.appendChild(li); }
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

  /* ---------- Départ ---------- */
  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  mesurer();
  window.addEventListener('resize', mesurer);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) redessiner(); });
  Promise.all([json('terre.json'), json('villes.json')]).then(function (d) {
    terre = topojson.feature(d[0], d[0].objects.countries);
    frontieres = topojson.mesh(d[0], d[0].objects.countries, function (a, b) { return a !== b; });
    zones = d[1].zones; regions = d[1].regions;
    Object.keys(d[1].partout).forEach(function (cc) { var p = d[1].partout[cc]; partout[cc] = { n: p[0], s: decoder(p[1]) }; });
    villes = d[1].villes.map(function (v) {
      var la = v[2] * RAD, lo = v[3] * RAD;
      return { nom: v[0], cc: v[1], la: v[2], lo: v[3], n: v[4], reg: v[5], s: decoder(v[6]), plat: plat(v[0]), cle: v[2].toFixed(2) + ',' + v[3].toFixed(2),
        r: 1.6 + Math.min(2.6, Math.sqrt(v[4]) * .4),
        x: Math.cos(la) * Math.cos(lo), y: Math.cos(la) * Math.sin(lo), z: Math.sin(la) };
    });
    $('attente').hidden = true;
    redessiner();
  }).catch(function () { $('attente').textContent = 'Le globe n\'a pas pu se charger. Vérifie le réseau, puis recharge la page.'; });

  // La dernière radio écoutée attend dans la barre, prête à repartir.
  var derniere = lire('radio-derniere', null);
  if (derniere && derniere.u && derniere.n) Lecteur.preparer(derniere, mes.length ? mes : [derniere]);
})();
