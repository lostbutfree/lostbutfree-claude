/* Beaucoup de points sur une carte Leaflet, sans ralentir le téléphone (24/12/2026).
   Partagé par carte-poi.html (86 000 spots) et peche/meteo.html (4 000 plans d'eau).

   Avant, Leaflet.markercluster fabriquait un objet par lieu et rangeait tout l'arbre des
   grappes à chaque coche : 5 à 10 s pour « Tout afficher » sur téléphone. Ici, les lieux
   restent de simples nombres. À chaque déplacement, on ne regarde que ceux de l'écran, on
   les regroupe par cases, et seules ces quelques dizaines de pastilles deviennent des marqueurs.

   var pts = B88Points(carte, {
     icone:   function (lot, i) → L.icon d'un lieu seul,
     toucher: function (lot, i),
     titre:   function (lot, i) → texte lu au survol (facultatif),
     sansGrappe: 17                // à partir de ce zoom, plus de regroupement
   });
   pts.mettre(id, { lat, lon, cat, … })   // tableaux de même longueur ; même id = remplace
   pts.actifs = function (cat) → bool     // catégories montrées
   lot.ok = Uint8Array ou null            // filtre lieu par lieu (recherche)
   pts.dessiner()                                                                       */
window.B88Points = function (carte, options) {
  'use strict';
  var RAD = Math.PI / 180;
  var CASE = 62;                 // côté d'une case de regroupement, en pixels
  var sansGrappe = options.sansGrappe || 17;
  var lots = {}, marqueurs = new Map(), prevu = 0, numero = 0;

  function mettre(id, lot) {
    var n = lot.lat.length, x = new Float64Array(n), y = new Float64Array(n);
    var o = Infinity, e = -Infinity, h = Infinity, b = -Infinity;
    for (var i = 0; i < n; i++) {
      // Projection de la carte (Mercator), ramenée entre 0 et 1 : le zoom n'est plus qu'une multiplication
      var s = Math.sin(lot.lat[i] * RAD);
      x[i] = lot.lon[i] / 360 + 0.5;
      y[i] = 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
      if (x[i] < o) o = x[i]; if (x[i] > e) e = x[i];
      if (y[i] < h) h = y[i]; if (y[i] > b) b = y[i];
    }
    lot.id = id; lot.n = n; lot.x = x; lot.y = y; lot.cadre = [o, h, e, b];
    lot.numero = ++numero;
    if (lot.ok === undefined) lot.ok = null;
    lots[id] = lot;
    return lot;
  }

  // Ce que montre l'écran, en coordonnées 0-1, avec une marge pour les petits glissements
  function vue(marge) {
    var taille = 256 * Math.pow(2, carte.getZoom()), p = carte.getPixelBounds(), t = carte.getSize();
    return [(p.min.x - t.x * marge) / taille, (p.min.y - t.y * marge) / taille,
      (p.max.x + t.x * marge) / taille, (p.max.y + t.y * marge) / taille];
  }
  function touche(c, v) { return c[0] <= v[2] && c[2] >= v[0] && c[1] <= v[3] && c[3] >= v[1]; }

  function regrouper(seuls) {
    var z = carte.getZoom(), taille = 256 * Math.pow(2, z), v = vue(0.3), groupe = z < sansGrappe && !seuls, montres = 0;
    var cases = new Map(), pas = taille / CASE, actifs = pts.actifs, memo = [];
    for (var id in lots) {
      var lot = lots[id];
      if (!lot.n || !touche(lot.cadre, v)) continue;
      var x = lot.x, y = lot.y, cat = lot.cat, ok = lot.ok;
      for (var i = 0; i < lot.n; i++) {
        var c = cat[i], actif = memo[c];
        if (actif === undefined) actif = memo[c] = !!actifs(c);
        if (!actif || (ok && !ok[i])) continue;
        var px = x[i], py = y[i];
        if (px < v[0] || px > v[2] || py < v[1] || py > v[3]) continue;
        montres++;
        var cle = groupe ? Math.floor(px * pas) * 67108864 + Math.floor(py * pas) : lot.numero * 1048576 + i;
        var g = cases.get(cle);
        if (!g) cases.set(cle, { n: 1, sx: px, sy: py, o: px, e: px, h: py, b: py, lot: lot, i: i });
        else {
          g.n++; g.sx += px; g.sy += py;
          if (px < g.o) g.o = px; else if (px > g.e) g.e = px;
          if (py < g.h) g.h = py; else if (py > g.b) g.b = py;
        }
      }
    }
    // De près et peu nombreux : inutile de les cacher dans des grappes
    if (groupe && z >= 12 && montres <= 60) return regrouper(true);
    return groupe ? separer(cases, pas) : cases;
  }

  // Deux cases voisines dont les centres se touchent ne font qu'une pastille
  // (sinon les nombres se chevauchent et deviennent illisibles)
  function separer(cases, pas) {
    var proche = 42 / CASE;
    cases.forEach(function (g, cle) {
      if (!g.n) return;
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
        var v = (dx || dy) && cases.get(cle + dx * 67108864 + dy);
        if (!v || !v.n) continue;
        if (Math.hypot(g.sx / g.n - v.sx / v.n, g.sy / g.n - v.sy / v.n) * pas > proche) continue;
        g.n += v.n; g.sx += v.sx; g.sy += v.sy;
        g.o = Math.min(g.o, v.o); g.e = Math.max(g.e, v.e); g.h = Math.min(g.h, v.h); g.b = Math.max(g.b, v.b);
        v.n = 0;
      }
    });
    cases.forEach(function (g, cle) { if (!g.n) cases.delete(cle); });
    return cases;
  }

  function enLatLng(x, y) {
    var z = carte.getZoom(), taille = 256 * Math.pow(2, z);
    return carte.unproject([x * taille, y * taille], z);
  }

  function iconeGrappe(n) {
    return L.divIcon({
      html: '<div><span>' + (n < 10000 ? n : Math.round(n / 1000) + 'k') + '</span></div>',
      className: 'marker-cluster marker-cluster-' + (n < 10 ? 'small' : n < 100 ? 'medium' : 'large'),
      iconSize: [40, 40]
    });
  }
  function ouvrirGrappe(g) {
    var bornes = L.latLngBounds(enLatLng(g.o, g.b), enLatLng(g.e, g.h));
    var z = Math.min(Math.max(carte.getBoundsZoom(bornes, false, L.point(40, 40)), carte.getZoom() + 1), Math.max(sansGrappe, carte.getZoom() + 1), carte.getMaxZoom());
    carte.setView(bornes.getCenter(), z);
  }

  function dessiner() {
    if (prevu) { cancelAnimationFrame(prevu); prevu = 0; }
    if (!carte._loaded) return;
    var vus = new Set();
    regrouper().forEach(function (g) {
      var seul = g.n === 1, x = g.sx / g.n, y = g.sy / g.n;
      var cle = seul ? 'p' + g.lot.numero + ':' + g.i : 'g' + carte.getZoom() + ':' + g.n + ':' + x + ':' + y;
      vus.add(cle);
      if (marqueurs.has(cle)) return;   // déjà en place : on n'y touche pas
      var titre = seul ? (options.titre ? options.titre(g.lot, g.i) : '') : g.n.toLocaleString('fr-FR') + ' lieux : toucher pour zoomer';
      var m = L.marker(enLatLng(x, y), { icon: seul ? options.icone(g.lot, g.i) : iconeGrappe(g.n), title: titre });
      m.on('click', function () { if (seul) options.toucher(g.lot, g.i); else ouvrirGrappe(g); });
      marqueurs.set(cle, m.addTo(carte));
    });
    marqueurs.forEach(function (m, cle) { if (!vus.has(cle)) { m.remove(); marqueurs.delete(cle); } });
  }
  function prevoir() { if (!prevu) prevu = requestAnimationFrame(function () { prevu = 0; dessiner(); }); }

  carte.on('moveend resize', prevoir);

  var pts = {
    lots: lots,
    actifs: function () { return true; },
    mettre: mettre,
    enlever: function (id) { delete lots[id]; },
    dessiner: dessiner,
    // Lots visibles à l'écran (pour charger leur détail)
    visibles: function () { var v = vue(0); return Object.keys(lots).filter(function (id) { return lots[id].n && touche(lots[id].cadre, v); }); },
    // À appeler quand une icône change d'aspect : tout est refait au prochain dessin
    oublier: function () { marqueurs.forEach(function (m) { m.remove(); }); marqueurs.clear(); }
  };
  return pts;
};
