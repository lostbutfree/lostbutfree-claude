/* Script de meteo.html (sorti de la page le 11/12/2026 pour être chargé en « defer » : la page s'affiche sans attendre Leaflet). */
(function () {
function $(id) { return document.getElementById(id); }
  // ── Codes météo ──
  var CODES = {
    0:'☀️ Dégagé', 1:'🌤️ Peu nuageux', 2:'⛅ Partiellement nuageux', 3:'☁️ Couvert',
    45:'🌫️ Brouillard', 48:'🌫️ Brouillard givrant',
    51:'🌦️ Bruine légère', 53:'🌦️ Bruine', 55:'🌧️ Bruine dense',
    61:'🌧️ Pluie faible', 63:'🌧️ Pluie', 65:'🌧️ Pluie forte',
    71:'🌨️ Neige faible', 73:'🌨️ Neige', 75:'❄️ Neige forte',
    80:'🌦️ Averses', 81:'🌧️ Averses mod.', 82:'⛈️ Averses fortes',
    95:'⛈️ Orage', 96:'⛈️ Orage + grêle', 99:'⛈️ Orage + forte grêle'
  };
  var CODES_NUIT = { 0: '🌙 Dégagé', 1: '🌙 Peu nuageux', 2: '☁️ Partiellement nuageux' };
  function ciel(code, jour) { return (jour === 0 && CODES_NUIT[code]) ? CODES_NUIT[code] : (CODES[code] || ''); }
  // ── Utilitaires ──
  function n(v, d) {
    if (v === null || v === undefined) return '–';
    return Number(v).toLocaleString('fr-FR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace(/^[-−](0(,0+)?)$/, '$1');   // jamais « -0° »
  }
  function heures(s) { return (s === null || s === undefined) ? null : s / 3600; }
  /* Règle du dépôt : on passe par B88 plutôt que de recopier un utilitaire.
     B88.esc échappe aussi l'apostrophe, ce que ces copies ne faisaient pas. */
  var esc = B88.esc;
  function signe(v) { return v === null ? '–' : (v >= 0 ? '+' : '') + n(v, 1); }
  function boussole(deg) { return ['N','NE','E','SE','S','SO','O','NO'][Math.round(deg / 45) % 8]; }
  function h(t) { return t ? t.slice(11, 16) : '–'; }
  function jourFr(t) { return new Date(t + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }); }
  function distKm(lat1, lng1, lat2, lng2) {
    var R = 6371, r = Math.PI / 180, dL = (lat2 - lat1) * r, dG = (lng2 - lng1) * r;
    var a = Math.sin(dL / 2) * Math.sin(dL / 2) + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dG / 2) * Math.sin(dG / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function tendance(d) {
    if (d === null) return ['–', ''];
    if (d >= 3) return ['↑↑ hausse rapide', 'hausse'];
    if (d >= 1) return ['↗ hausse', 'hausse'];
    if (d > -1) return ['→ stable', ''];
    if (d > -3) return ['↘ baisse', 'baisse'];
    return ['↓↓ baisse rapide', 'baisse'];
  }
  function l(k, v, cls) { return '<div class="l"><span>' + k + '</span><span' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</span></div>'; }
  function erreur(msg) { var e = $('erreur'); e.textContent = msg; e.style.display = 'block'; }
  function mins(t) { return Number(t.slice(11, 13)) * 60 + Number(t.slice(14, 16)); }
  function hhmm(k) { return ('0' + k).slice(-2) + ':00'; }
    function barres(vals, etiq, max) {
    var W = 300, H = 90, N = vals.length;
    var pts = vals.map(function (v, k) {
      return [(k + 0.5) * W / N, H - 4 - (H - 8) * Math.min(1, (v || 0) / (max || 1))];
    });
    function cl(y) { return Math.max(0, Math.min(H, y)).toFixed(1); }
    var d = 'M' + pts[0][0].toFixed(1) + ',' + cl(pts[0][1]);
    for (var k = 0; k < N - 1; k++) {
      var p0 = pts[k - 1] || pts[k], p1 = pts[k], p2 = pts[k + 1], p3 = pts[k + 2] || p2;
      d += 'C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ',' + cl(p1[1] + (p2[1] - p0[1]) / 6)
        + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ',' + cl(p2[1] - (p3[1] - p1[1]) / 6)
        + ' ' + p2[0].toFixed(1) + ',' + cl(p2[1]);
    }
    var aire = d + 'L' + pts[N - 1][0].toFixed(1) + ',' + H + 'L' + pts[0][0].toFixed(1) + ',' + H + 'Z';
    var s = '<svg class="courbe" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">'
      + '<line x1="0" y1="' + H / 2 + '" x2="' + W + '" y2="' + H / 2 + '"/>'
      + '<path class="z" d="' + aire + '"/><path class="t" d="' + d + '"/></svg><div class="courbe-et">';
    vals.forEach(function (v, k) { s += '<span>' + (k % 3 === 0 ? etiq[k] : '') + '</span>'; });
    return s + '</div>';
  }
  // ── Indicateur pêche (INDICATIF) ──
  // Score = 50 + points de chaque critère (courbes progressives), lissé sur ±2 h, arrondi. Tous les réglages sont ici.
  var PECHE = {
    base: 50, arrondi: 1, min: 0, max: 100,
    // Marge affichée à côté du score : l'eau estimée est la plus grosse incertitude
    marge: { estimee: 12, mesuree: 6 },
    // Fraie (sources chiffrées seulement) : le poisson mange peu pendant, reprend juste après
    fraie: { pendant: -15, apres: 8, apresDegres: 3 },
    // Eau trouble : cumul de pluie des 48 h précédentes (mm), poids selon le type d'eau
    trouble: { de: 10, a: 30, riviere: 8, autre: 4 },
    niveaux: [[75, 'Excellente'], [60, 'Bonne'], [40, 'Correcte'], [25, 'Faible'], [0, 'Mauvaise']],
    // eau : [début de plage, début d'optimum, fin d'optimum, fin de plage, points max] ; inertie : part de l'écart air/eau rattrapée chaque jour
    eau: { inertie: 0.2, carnassiers: [4, 10, 20, 26, 22], carpes: [6, 14, 26, 32, 22], blancs: [2, 8, 20, 27, 20], autres: [4, 10, 22, 28, 18] },
    lumiere: { nuagesDe: 40, nuagesA: 85, neutre: 0.4, poids: 20 },
    ventCarnassiers: { plage: [3, 10, 25, 40], neutre: 0.3, poids: 14 },
    ventFort: { de: 25, a: 45, poids: -8 },
    nuitCarpe: 6,
    pluie: { de: 1, a: 5, poids: -12 },
    orage: -20,
    rafales: { de: 45, a: 70, poids: -8 },
    froid: { de: 3, a: 8, poids: -10 }
  };
  // ── Profils d'espèces (eau douce) ──
  // eau : [début de plage, début d'optimum, fin d'optimum, fin de plage] en °C
  // lum : goût pour la faible lumière (0 aucun, 1 modéré, 2 fort)
  // nuit : points la nuit (positif = actif la nuit, négatif = chasse à vue, peu actif)
  // vent : un vent modéré l'aide (eau ridée, poisson fourrage remué)
  // fraie : [°C début, °C fin, mois (0 = janvier)] d'après FAO (Appendix III, reproduction des poissons
  //   d'élevage) ; seules les espèces avec une source chiffrée l'ont, les autres n'en tiennent pas compte
  // trouble : effet de l'eau trouble après de fortes pluies (-1 chasse à vue, +1 profite de l'eau trouble)
  // Valeurs indicatives tirées de la littérature halieutique courante, à affiner.
  var PROFILS = {
    'brochet':                    { nom: 'Brochet', fam: 'Carnassiers', eau: [4, 8, 18, 24], lum: 1, nuit: -6, vent: true, fraie: [6, 12, [1, 2, 3]], trouble: -1 },
    'sandre':                     { nom: 'Sandre', fam: 'Carnassiers', eau: [6, 12, 22, 27], lum: 2, nuit: 6, vent: true, fraie: [10, 12, [2, 3, 4]], trouble: 0.5 },
    'perche-commune':             { nom: 'Perche', fam: 'Carnassiers', eau: [6, 12, 22, 27], lum: 1, nuit: -8, vent: true, trouble: -1 },
    'black-bass-a-grande-bouche': { nom: 'Black-bass', fam: 'Carnassiers', eau: [12, 18, 27, 32], lum: 2, nuit: -4, vent: false, trouble: -1 },
    'silure-glane':               { nom: 'Silure', fam: 'Carnassiers', eau: [10, 18, 28, 32], lum: 1, nuit: 10, vent: false, fraie: [22, 24, [4, 5]], trouble: 1 },
    'aspe':                       { nom: 'Aspe', fam: 'Carnassiers', eau: [8, 14, 24, 28], lum: 1, nuit: -6, vent: true, trouble: -1 },
    'truite-fario':               { nom: 'Truite fario', fam: 'Salmonidés', eau: [4, 8, 16, 20], lum: 2, nuit: -4, vent: false, trouble: -1 },
    'truite-arc-en-ciel':         { nom: 'Truite arc-en-ciel', fam: 'Salmonidés', eau: [5, 10, 18, 22], lum: 1, nuit: -4, vent: false, trouble: -1 },
    'ombre-commun':               { nom: 'Ombre commun', fam: 'Salmonidés', eau: [4, 8, 16, 20], lum: 1, nuit: -6, vent: false, trouble: -1 },
    'carpe-commune':              { nom: 'Carpe', fam: 'Carpes et blancs', eau: [8, 16, 26, 32], lum: 0, nuit: 6, vent: false, fraie: [18, 22, [3, 4, 5]], trouble: 0 },
    'tanche':                     { nom: 'Tanche', fam: 'Carpes et blancs', eau: [10, 18, 26, 30], lum: 1, nuit: 4, vent: false, fraie: [22, 24, [4, 5]], trouble: 0 },
    'breme-commune':              { nom: 'Brème', fam: 'Carpes et blancs', eau: [8, 14, 24, 28], lum: 1, nuit: 4, vent: false, trouble: 0 },
    'barbeau-fluviatile':         { nom: 'Barbeau', fam: 'Carpes et blancs', eau: [8, 14, 24, 28], lum: 1, nuit: 4, vent: false, trouble: 1 },
    'gardon':                     { nom: 'Gardon', fam: 'Carpes et blancs', eau: [4, 10, 22, 26], lum: 0, nuit: 0, vent: false, trouble: 0 },
    'chevaine':                   { nom: 'Chevesne', fam: 'Carpes et blancs', eau: [4, 10, 22, 27], lum: 0, nuit: -2, vent: false, trouble: 1 },
    'rotengle':                   { nom: 'Rotengle', fam: 'Carpes et blancs', eau: [10, 16, 26, 30], lum: 0, nuit: 0, vent: false, trouble: 0 }
  };
  // ── Type d'eau : vitesse à laquelle l'eau suit l'air (part de l'écart rattrapée par jour) ──
  // Un petit étang peu profond suit l'air en quelques jours, un grand lac profond en plusieurs semaines.
  var TYPES_EAU = {
    etang: { nom: 'Petit étang', k: 0.33 },
    moyen: { nom: 'Étang ou lac moyen', k: 0.2 },
    lac: { nom: 'Grand lac profond', k: 0.1 },
    riviere: { nom: 'Rivière', k: 0.25 }
  };
  var typeEau = 'moyen';
  try { var te = localStorage.getItem('b88-type-eau'); if (te && TYPES_EAU[te]) typeEau = te; } catch (e) {}
  // Température de l'eau mesurée par le visiteur : gardée sur son seul appareil (jamais envoyée),
  // valable 8 h maximum, le jour même et à moins de 10 km, puis effacée automatiquement.
  var MESURE = null;
  try { MESURE = JSON.parse(localStorage.getItem('b88-eau-mesuree') || 'null'); } catch (e) { MESURE = null; }
  function mesureValide() {
    if (!MESURE || typeof MESURE.v !== 'number' || !POS) return null;
    if (!MESURE.t || Date.now() - MESURE.t > 8 * 3600 * 1000) {
      MESURE = null;
      try { localStorage.removeItem('b88-eau-mesuree'); } catch (e) {}
      return null;
    }
    if (distKm(POS.lat, POS.lng, MESURE.lat, MESURE.lng) > 10) return null;
    var auj = new Date(), d = MESURE.date;
    var jourAuj = auj.getFullYear() + '-' + String(auj.getMonth() + 1).padStart(2, '0') + '-' + String(auj.getDate()).padStart(2, '0');
    return d === jourAuj ? MESURE : null;
  }
  var cible = 'brochet';
  try { var cs = localStorage.getItem('especePeche'); if (cs && PROFILS[cs]) cible = cs; } catch (e) {}
  function choisirCible(s) {
    if (!PROFILS[s]) return;
    cible = s;
    try { localStorage.setItem('especePeche', s); } catch (e) {}
    dessinerPeche();
    // Pas de défilement : la page reste où elle est (demande de Tito)
    document.dispatchEvent(new CustomEvent('b88-cible', { detail: s }));
  }

  // ── Pays : détecté sur place, sans réseau (contours simplifiés, Natural Earth) ──
  var PAYS = null, PAYS_P = null;
  function chargerPays() {
    if (!PAYS_P) PAYS_P = fetch('pays.json').then(function (r) { return r.json(); }).catch(function () { return {}; });
    return PAYS_P;
  }
  function dansAnneau(x, y, a) {
    var dedans = false, i, j;
    for (i = 0, j = a.length - 1; i < a.length; j = i++) {
      if ((a[i][1] > y) !== (a[j][1] > y) && x < (a[j][0] - a[i][0]) * (y - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) dedans = !dedans;
    }
    return dedans;
  }
  function trouverPays(contours, lat, lng) {
    var code, best = null, bd = 0.35 * 0.35;
    for (code in contours) {
      if (contours[code].some(function (a) { return dansAnneau(lng, lat, a); })) return code;
    }
    // Au bord de l'eau, le point peut tomber juste hors du contour simplifié : le plus proche, à 35 km près
    for (code in contours) {
      contours[code].forEach(function (a) {
        a.forEach(function (p) { var d = (p[0] - lng) * (p[0] - lng) + (p[1] - lat) * (p[1] - lat); if (d < bd) { bd = d; best = code; } });
      });
    }
    return best;
  }

  // ── Règles par pays : ce qu'il faut pour pêcher et où le vérifier ──
  var REGLES = {
    FR: { nom: 'France', permis: 'Carte de pêche d’une association agréée (AAPPMA) obligatoire : à la journée, à la semaine ou à l’année.',
      liens: [['Acheter la carte (site officiel)', 'https://www.cartedepeche.fr/'], ['Règles et fédérations (FNPF)', 'https://www.generationpeche.fr/']],
      notes: ['Deux catégories de cours d’eau : 1re (salmonidés dominants) et 2e (le reste). Les panneaux sur place disent laquelle.', 'Dates, tailles minimales et quotas sont fixés par arrêté préfectoral : vérifie le site de la fédération du département.'] },
    BE: { nom: 'Belgique', permis: 'Permis de pêche régional : celui de Wallonie ou celui de Flandre (visverlof), selon où tu es. Bruxelles a ses propres règles.',
      liens: [['Permis Wallonie', 'https://wallonie.be/fr/demarches/obtenir-en-ligne-un-permis-de-peche-obligatoire-pour-pecher-dans-les-eaux-libres-de-wallonie'], ['Visverlof Flandre', 'https://www.vlaanderen.be/nl/natuur-en-milieu/water/visverlof']],
      notes: ['Les périodes de fermeture diffèrent entre les deux régions.'] },
    NL: { nom: 'Pays-Bas', permis: 'VISpas (Sportvisserij Nederland) demandé sur la plupart des eaux, avec sa liste des eaux autorisées.',
      liens: [['VISpas', 'https://www.vispas.nl/'], ['Sportvisserij Nederland', 'https://www.sportvisserijnederland.nl/']], notes: [] },
    LU: { nom: 'Luxembourg', permis: 'Permis de pêche national pour les eaux intérieures (et un permis à part pour les eaux frontalières avec l’Allemagne).',
      liens: [['Permis eaux intérieures (guichet.lu)', 'https://guichet.public.lu/fr/citoyens/loisirs/permis-licences/peche/permis-peche-eaux-interieures.html']], notes: [] },
    DE: { nom: 'Allemagne', permis: 'Fischereischein obligatoire (examen), plus une carte de l’eau (Erlaubnisschein). Certains Länder vendent un permis touriste sans examen.',
      liens: [['Fédération allemande (DAFV)', 'https://www.dafv.de/']], notes: ['Les règles changent d’un Land à l’autre.'] },
    CH: { nom: 'Suisse', permis: 'Patente cantonale ; pour une patente longue durée, l’attestation de compétence SaNa est souvent demandée.',
      liens: [['Conseil suisse de la pêche (FIBER)', 'https://www.fischereiberatung.ch/']], notes: ['Chaque canton a ses dates et ses tailles.'] },
    ES: { nom: 'Espagne', permis: 'Licence de pêche continentale délivrée par chaque communauté autonome.', liens: [], notes: [] },
    PT: { nom: 'Portugal', permis: 'Licence de pêche de loisir (ICNF).', liens: [['ICNF', 'https://www.icnf.pt/']], notes: [] },
    IT: { nom: 'Italie', permis: 'Licence de pêche régionale.', liens: [], notes: [] },
    GB: { nom: 'Royaume-Uni', permis: 'Angleterre et pays de Galles : rod licence obligatoire. Écosse : pas de licence, mais l’accord du propriétaire.',
      liens: [['Rod licence (gov.uk)', 'https://www.gov.uk/fishing-licences']], notes: [] },
    IE: { nom: 'Irlande', permis: 'Licence d’État pour le saumon et la truite de mer ; souvent un permis local pour le reste.',
      liens: [['Inland Fisheries Ireland', 'https://www.fisheriesireland.ie/']], notes: [] },
    AT: { nom: 'Autriche', permis: 'Fischerkarte du Land, plus un permis pour l’eau visée.', liens: [], notes: [] },
    DK: { nom: 'Danemark', permis: 'Fisketegn national obligatoire.', liens: [['Fisketegn', 'https://fisketegn.dk/']], notes: [] }
  };

  // ── Fermetures en France (règles nationales du Code de l'environnement) ──
  function dernierJour(an, mois, jourSem) { var d = new Date(an, mois + 1, 0); while (d.getDay() !== jourSem) d.setDate(d.getDate() - 1); return d; }
  function nieme(an, mois, jourSem, n) { var d = new Date(an, mois, 1); while (d.getDay() !== jourSem) d.setDate(d.getDate() + 1); d.setDate(d.getDate() + 7 * (n - 1)); return d; }
  function jma(d) { return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); }
  function jour0(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  // Renvoie null si rien à signaler, sinon { niveau: 'ferme' | 'peut-etre' | 'info', texte }
  function fermetureFR(s, d) {
    var an = d.getFullYear(), j = jour0(d), a, b;
    if (s === 'brochet') {
      a = dernierJour(an, 0, 0); a.setDate(a.getDate() + 1);      // lendemain du dernier dimanche de janvier
      b = dernierJour(an, 3, 6);                                  // dernier samedi d'avril : réouverture
      if (j >= a && j < b) return { niveau: 'ferme', texte: 'Brochet fermé en France jusqu’au ' + jma(b) + ' (réouverture en 2e catégorie). Leurres et vifs sont interdits pendant ce temps.' };
      return null;
    }
    if (s === 'sandre') {
      a = dernierJour(an, 0, 0); a.setDate(a.getDate() + 1); b = dernierJour(an, 3, 6);
      if (j >= a && j < b) return { niveau: 'peut-etre', texte: 'Le sandre est souvent fermé jusqu’au ' + jma(b) + ', comme le brochet : vérifie l’arrêté du département.' };
      return null;
    }
    if (s === 'black-bass-a-grande-bouche') {
      a = dernierJour(an, 3, 6); b = new Date(an, 6, 1);
      if (j >= a && j < b) return { niveau: 'peut-etre', texte: 'Le black-bass est souvent fermé jusqu’au 1er juillet (fraie) : vérifie l’arrêté du département.' };
      return null;
    }
    if (s === 'truite-fario' || s === 'truite-arc-en-ciel') {
      a = nieme(an, 2, 6, 2); b = nieme(an, 8, 0, 3);              // 2e samedi de mars → 3e dimanche de septembre
      if (j < a) return { niveau: 'ferme', texte: 'Truite fermée en France jusqu’au ' + jma(a) + ' (ouverture le 2e samedi de mars).' };
      if (j > b) return { niveau: 'ferme', texte: 'Truite fermée en France depuis le ' + jma(b) + ' ; ouverture le 2e samedi de mars.' };
      return null;
    }
    if (s === 'ombre-commun') {
      a = nieme(an, 4, 6, 3); b = nieme(an, 8, 0, 3);              // 3e samedi de mai ; 1re catégorie jusqu'au 3e dimanche de septembre
      if (j < a) return { niveau: 'ferme', texte: 'Ombre fermé en France jusqu’au ' + jma(a) + ' (3e samedi de mai).' };
      if (j > b) return { niveau: 'peut-etre', texte: 'Ombre fermé en 1re catégorie depuis le ' + jma(b) + ' ; ouvert en 2e catégorie jusqu’au 31 décembre.' };
      return null;
    }
    return null;
  }
  // Espèces à part, quel que soit le pays
  var ALERTES = {
    'anguille-europeenne': 'Anguille : espèce en danger critique. Pêche de loisir interdite en France (moratoire de novembre 2026), très encadrée ailleurs : remise à l’eau immédiate.',
    'saumon-atlantique': 'Saumon : réglementation spécifique (migrateur), souvent sur déclaration et avec quotas.',
    'truite-de-mer': 'Truite de mer : réglementation spécifique (migrateur).'
  };
  var METEO = null, HIST = null, HIST_P = Promise.resolve();
  function rampe(x, a, b) { return Math.max(0, Math.min(1, (x - a) / (b - a))); }
  function bosse(x, a, b, c, d) { return Math.min(rampe(x, a, b), 1 - rampe(x, c, d)); }
  function couleur(s) {
    var t = Math.max(0, Math.min(100, s)), hue = t <= 50 ? t / 50 * 35 : 35 + (t - 50) / 50 * 90;
    return 'hsl(' + Math.round(hue) + ',72%,50%)';
  }
  function libelle(s) {
    var N = PECHE.niveaux, q;
    for (q = 0; q < N.length; q++) { if (s >= N[q][0]) return N[q][1]; }
    return N[N.length - 1][1];
  }
  // Position envoyée au service météo : arrondie à 1 km environ (promis dans vie-privee/)
  function arrondi(x) { return Number(x).toFixed(2); }
  // Historique de l'air (7 jours passés + 7 à venir) : sert à estimer l'eau et à repérer un coup de froid
  function chargerHistorique(lat, lng) {
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + arrondi(lat) + '&longitude=' + arrondi(lng)
      + '&daily=temperature_2m_max,temperature_2m_min&past_days=21&forecast_days=7&timezone=auto';
    HIST_P = fetch(url)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        var mx = d.daily.temperature_2m_max, mn = d.daily.temperature_2m_min, moy = [], eau = [], e, q;
        for (q = 0; q < mx.length; q++) {
          if (mx[q] === null || mn[q] === null) throw new Error('données incomplètes');
          moy.push((mx[q] + mn[q]) / 2);
        }
        HIST = { dates: d.daily.time, moy: moy, t: Date.now() };
        calculerEau();
      })
      .catch(function () {});
    return HIST_P;
  }
  // Eau jour par jour : part de la moyenne de la 1re semaine, rattrape chaque jour une part k de
  // l'écart avec l'air (k selon le type d'eau). Une mesure du jour remplace l'estimation et sert de départ.
  function calculerEau() {
    if (!HIST) return;
    var moy = HIST.moy, k = TYPES_EAU[typeEau].k, e = 0, q, eau = [], m = mesureValide(), qm = m ? HIST.dates.indexOf(m.date) : -1;
    for (q = 0; q < 7; q++) e += moy[q] / 7;
    for (q = 0; q < moy.length; q++) {
      if (q === qm) e = m.v;
      else e += k * (moy[q] - e);
      eau.push(Math.max(1, e));
    }
    HIST.eau = eau; HIST.qm = qm;
  }
  function eauDe(date) { if (!HIST || !HIST.eau) return null; var q = HIST.dates.indexOf(date); return q < 0 ? null : HIST.eau[q]; }
  function eauMesureeDe(date) { return !!(HIST && HIST.qm >= 0 && HIST.dates[HIST.qm] === date); }
  function froidDe(date) { if (!HIST) return null; var q = HIST.dates.indexOf(date); return q < 2 ? null : HIST.moy[q] - HIST.moy[q - 2]; }
  function profilDe(s) { return PROFILS[s] || PROFILS.brochet; }
  function evaluerPeche(s, x) {
    var P = PECHE, F = profilDe(s), T = [], E = F.eau, bo = bosse(x.eau, E[0], E[1], E[2], E[3]), W = P.ventCarnassiers, fl, vf, pl, rf, fr, tot, poidsLum;
    function ajoute(txt, pts, note) { T.push([txt, pts, !!note]); }
    ajoute('Eau ' + (x.mesuree ? 'mesurée ' : 'estimée ') + n(x.eau, x.mesuree ? 1 : 0) + ' °' + (bo > 0.8 ? ' : idéale pour ' + F.nom.toLowerCase() : bo < 0.2 ? ' : peu favorable' : ''), (bo - 0.5) * 2 * 22);
    if (x.nuit) {
      if (F.nuit > 0) ajoute('Nuit : moment fort pour ' + F.nom.toLowerCase(), F.nuit * Math.max(0.3, bo));
      else if (F.nuit < 0) ajoute('Nuit : chasse surtout à vue, peu active', F.nuit);
    } else if (F.lum) {
      poidsLum = F.lum === 2 ? P.lumiere.poids : 12;
      fl = Math.max(x.aubeCrep, rampe(x.nuages, P.lumiere.nuagesDe, P.lumiere.nuagesA));
      ajoute(x.aubeCrep > 0.5 ? 'Aube ou crépuscule : faible lumière' : fl > 0.5 ? 'Ciel couvert (' + n(x.nuages) + ' %) : faible lumière' : 'Forte lumière (' + n(x.nuages) + ' % de nuages)', (fl - P.lumiere.neutre) * poidsLum);
    }
    if (F.vent) {
      ajoute((x.vent < 6 ? 'Vent faible' : x.vent <= 28 ? 'Vent modéré' : 'Vent fort') + ' (' + n(x.vent) + ' km/h)', (bosse(x.vent, W.plage[0], W.plage[1], W.plage[2], W.plage[3]) - W.neutre) * W.poids);
    } else {
      vf = rampe(x.vent, P.ventFort.de, P.ventFort.a);
      if (vf > 0) ajoute('Vent fort (' + n(x.vent) + ' km/h)', vf * P.ventFort.poids);
    }
    if (F.fraie && F.fraie[2].indexOf(x.mois) >= 0) {
      if (x.eau >= F.fraie[0] && x.eau <= F.fraie[1]) ajoute('Fraie probable (' + F.fraie[0] + '–' + F.fraie[1] + ' °) : mange peu', P.fraie.pendant);
      else if (x.eau > F.fraie[1] && x.eau <= F.fraie[1] + P.fraie.apresDegres) ajoute('Juste après la fraie : reprise alimentaire', P.fraie.apres);
    }
    if (F.trouble && x.pluie48 >= P.trouble.de) {
      var tr = rampe(x.pluie48, P.trouble.de, P.trouble.a) * F.trouble * (typeEau === 'riviere' ? P.trouble.riviere : P.trouble.autre);
      ajoute('Eau sans doute trouble (' + n(x.pluie48) + ' mm en 48 h)' + (F.trouble < 0 ? ' : gêne la chasse à vue' : ''), tr);
    }
    if (x.orage) ajoute('Orage', P.orage);
    else { pl = rampe(x.pluie, P.pluie.de, P.pluie.a); if (pl > 0) ajoute('Pluie marquée (' + n(x.pluie, 1) + ' mm)', pl * P.pluie.poids); }
    rf = rampe(x.raf, P.rafales.de, P.rafales.a);
    if (rf > 0) ajoute('Rafales (' + n(x.raf) + ' km/h)', rf * P.rafales.poids);
    if (x.froid !== null) {
      fr = rampe(-x.froid, P.froid.de, P.froid.a);
      if (fr > 0) ajoute('Coup de froid (' + n(x.froid, 1) + ' ° sur 48 h)', fr * P.froid.poids);
    }
    tot = P.base;
    T.forEach(function (c) { tot += c[1]; });
    return {
      score: Math.max(P.min, Math.min(P.max, Math.round(tot / P.arrondi) * P.arrondi)),
      raisons: T.filter(function (c) { return c[2] || Math.abs(c[1]) >= 1; })
        .sort(function (u, v) { return (u[2] ? 1 : 0) - (v[2] ? 1 : 0) || Math.abs(v[1]) - Math.abs(u[1]); })
    };
  }
  // Meilleur créneau d'une journée : la plus longue suite d'heures à 5 points du maximum
  function creneau(M, date, s, depuis) {
    var hh = M.hh, k, v = [], idx = [], mx, a, b, q;
    for (k = Math.max(depuis || 0, 0); k < hh.time.length; k++) {
      if (hh.time[k].slice(0, 10) !== date) continue;
      v.push(evaluerPeche(s, ctxHeure(M, k)).score); idx.push(k);
    }
    if (!v.length) return null;
    mx = Math.max.apply(null, v); q = v.indexOf(mx); a = q; b = q;
    while (a > 0 && v[a - 1] >= mx - 5) a--;
    while (b < v.length - 1 && v[b + 1] >= mx - 5) b++;
    return { score: mx, de: hh.time[idx[a]].slice(11, 13), a: hh.time[idx[b]].slice(11, 13), plat: Math.max.apply(null, v) - Math.min.apply(null, v) < 10 };
  }
  function texteCreneau(c) {
    if (!c) return '–';
    return hhmm(Number(c.de)) + ' – ' + hhmm((Number(c.a) + 1) % 24) + ' · ' + c.score + '/100';
  }
  function moyenne24(hh, k) {
    var somme = 0, nb = 0, q;
    for (q = Math.max(0, k - 24); q <= k; q++) { if (hh.temperature_2m[q] !== null) { somme += hh.temperature_2m[q]; nb++; } }
    return nb ? somme / nb : hh.temperature_2m[k];
  }
  function moyAutour(a, k, r) {
    var s = 0, nb = 0, q;
    for (q = Math.max(0, k - r); q <= Math.min(a.length - 1, k + r); q++) { if (a[q] !== null && a[q] !== undefined) { s += a[q]; nb++; } }
    return nb ? s / nb : 0;
  }
  function sommeAvant(a, k, r) {
    var s = 0, q;
    for (q = Math.max(0, k - r); q < k; q++) { if (a[q]) s += a[q]; }
    return s;
  }
  function maxAutour(a, k, r) {
    var m = 0, q;
    for (q = Math.max(0, k - r); q <= Math.min(a.length - 1, k + r); q++) { if (a[q] !== null && a[q] !== undefined && a[q] > m) m = a[q]; }
    return m;
  }
  // Conditions d'une heure, lissées sur quelques heures pour éviter les sauts
  function ctxHeure(M, k) {
    var hh = M.hh, j = M.j, date = hh.time[k].slice(0, 10), dj = j.time.indexOf(date);
    if (dj < 0) dj = 1;
    var now = mins(hh.time[k]), lev = mins(j.sunrise[dj]), cou = mins(j.sunset[dj]);
    var ecart = Math.min(Math.abs(now - lev), Math.abs(now - cou)), eau = eauDe(date);
    return {
      eau: eau !== null ? eau : moyenne24(hh, k),
      nuages: moyAutour(hh.cloud_cover, k, 2), vent: moyAutour(hh.wind_speed_10m, k, 2),
      raf: maxAutour(hh.wind_gusts_10m, k, 2), pluie: maxAutour(hh.precipitation, k, 1),
      orage: !!hh.weather_code && maxAutour(hh.weather_code, k, 2) >= 95,
      nuit: hh.is_day[k] === 0, aubeCrep: 1 - rampe(ecart, 45, 120),
      froid: froidDe(date), mesuree: eauMesureeDe(date), mois: Number(date.slice(5, 7)) - 1,
      pluie48: sommeAvant(hh.precipitation, k, 48)
    };
  }
  // Score d'un jour = moyenne de ses 6 meilleures heures (à partir de maintenant)
  function scoreJour(M, date) {
    var hh = M.hh, v = [], k, s = 0;
    for (k = M.i; k < hh.time.length; k++) { if (hh.time[k].slice(0, 10) === date) v.push(evaluerPeche(cible, ctxHeure(M, k)).score); }
    if (!v.length) return null;
    v.sort(function (a, b) { return b - a; });
    v = v.slice(0, 6);
    v.forEach(function (x) { s += x; });
    return Math.round(s / v.length / PECHE.arrondi) * PECHE.arrondi;
  }
  // ── Lune ──
  function lune(d) {
    var SYN = 29.530588853, jd = d.getTime() / 86400000 + 2440587.5;
    var age = (((jd - 2451550.1) % SYN) + SYN) % SYN;
    var ill = (1 - Math.cos(2 * Math.PI * age / SYN)) / 2;
    var ph = Math.floor(age / SYN * 8 + 0.5) % 8;
    var noms = ['Nouvelle lune', 'Premier croissant', 'Premier quartier', 'Gibbeuse croissante', 'Pleine lune', 'Gibbeuse décroissante', 'Dernier quartier', 'Dernier croissant'];
    function dans(j) { var t = new Date(d.getTime() + j * 86400000); return t.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' (dans ' + Math.round(j) + ' j)'; }
    return {
      age: age, ill: Math.round(ill * 100), nom: noms[ph],
      icone: ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'][ph],
      pleine: dans((SYN / 2 - age + SYN) % SYN), nouvelle: dans((SYN - age) % SYN)
    };
  }
  // ── Ciel : fond, astres, étoiles, nuages, collines ──
  var MOBILE = window.innerWidth < 700;
  function gen(graine) {
    var s = graine;
    return function () { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 4294967296; };
  }
  function interp(P, e) {
    e = Math.max(P[0][0], Math.min(P[P.length - 1][0], e));
    var i = 0;
    while (i < P.length - 2 && e > P[i + 1][0]) i++;
    var t = (e - P[i][0]) / (P[i + 1][0] - P[i][0]);
    return [1, 2].map(function (c) {
      return [0, 1, 2].map(function (q) { return P[i][c][q] + (P[i + 1][c][q] - P[i][c][q]) * t; });
    });
  }
  function rgb(c) { return 'rgb(' + c.map(Math.round).join(',') + ')'; }
  function griser(c, g) {
    var lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    return c.map(function (v) { return v + (lum * 0.92 - v) * g; });
  }
  function appliquerFond(code) {
    var f = '';
    if (code >= 95) f = 'orage';
    else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) f = 'pluie';
    $('fond-meteo').setAttribute('data-fond', f);
  }
  function meteoCiel(M) {
    var code = M.c.weather_code, nu = M.c.cloud_cover;
    var brume = code === 45 || code === 48;
    var pluie = (code >= 51 && code <= 67) || (code >= 80 && code <= 99);
    var neige = code >= 71 && code <= 77;
    var gris = Math.min(1, nu / 100 * 0.65 + (pluie ? 0.3 : 0) + (neige ? 0.25 : 0) + (brume ? 0.6 : 0));
    return { nu: nu, brume: brume, gris: gris };
  }
  // chaque étape : [hauteur du soleil, couleur haute, couleur basse]
  var P_CIEL = [
    [-18, [8, 12, 32],    [14, 22, 50]],
    [-8,  [18, 28, 66],   [58, 52, 100]],
    [-3,  [44, 58, 110],  [214, 112, 96]],
    [0,   [74, 98, 152],  [244, 150, 84]],
    [6,   [88, 138, 200], [250, 196, 140]],
    [20,  [70, 130, 208], [160, 200, 236]],
    [45,  [46, 110, 200], [130, 184, 232]]
  ];
  var P_NUAGES = [
    [-18, [38, 46, 74],    [20, 25, 44]],
    [-8,  [92, 82, 118],   [50, 45, 76]],
    [-2,  [255, 168, 138], [150, 88, 108]],
    [4,   [255, 206, 172], [172, 130, 132]],
    [14,  [240, 238, 238], [168, 176, 192]],
    [40,  [252, 253, 255], [178, 188, 206]]
  ];
  function couleursCiel(el, E, droite) {
    var f = $('fond-meteo'), c = interp(P_CIEL, el);
    var haut = griser(c[0], E.gris * 0.9), bas = griser(c[1], E.gris);
    if (E.brume) bas = bas.map(function (v) { return Math.min(255, v + 35); });
    f.style.setProperty('--ciel-haut', rgb(haut));
    f.style.setProperty('--ciel-bas', rgb(bas));
    var lueur = Math.max(0, 1 - Math.abs(el - 1) / 9) * (1 - E.gris * 0.7);
    f.style.setProperty('--lueur', 'rgba(255,125,55,' + (0.6 * lueur).toFixed(2) + ')');
    f.style.setProperty('--lueur-x', droite ? '82%' : '18%');
    return bas;
  }
  function couleursSoleil(a, el) {
    // chaque étape : [hauteur, cœur, bord, halo] en [r, g, b, alpha]
    var P = [
      [0,  [255, 190, 110, 1], [255, 130, 50, .65],  [255, 100, 40, .26]],
      [8,  [255, 226, 160, 1], [255, 200, 110, .55], [255, 175, 80, .2]],
      [30, [255, 247, 214, 1], [255, 236, 175, .5],  [255, 226, 150, .16]]
    ];
    var e = Math.max(0, Math.min(30, el)), i = e < 8 ? 0 : 1;
    var t = (e - P[i][0]) / (P[i + 1][0] - P[i][0]);
    function mix(k) {
      var A = P[i][k], B = P[i + 1][k];
      return 'rgba(' + [0, 1, 2].map(function (q) { return Math.round(A[q] + (B[q] - A[q]) * t); }).join(',') + ',' + (A[3] + (B[3] - A[3]) * t).toFixed(2) + ')';
    }
    a.style.setProperty('--sol-coeur', mix(1));
    a.style.setProperty('--sol-bord', mix(2));
    a.style.setProperty('--sol-halo', mix(3));
  }
  function ombreLune(a, jour) {
    var s = a.querySelector('svg.phase');
    if (jour) { if (s) s.remove(); return; }
    var L = lune(new Date()), SYN = 29.530588853;
    var c = Math.cos(2 * Math.PI * L.age / SYN);
    var rx = Math.max(0.01, 100 * Math.abs(c)), sw = c > 0 ? 1 : 0;
    var d = 'M100,0 A100,100 0 0 1 100,200 A' + rx.toFixed(2) + ',100 0 0 ' + sw + ' 100,0 Z';
    var flip = L.age < SYN / 2 ? ' transform="translate(200,0) scale(-1,1)"' : '';
    var cle = d + flip;
    if (s && a.getAttribute('data-ph') === cle) return;
    a.setAttribute('data-ph', cle);
    if (s) s.remove();
    a.insertAdjacentHTML('beforeend',
      '<svg class="phase" viewBox="0 0 200 200" style="position:absolute;inset:0;width:100%;height:100%;clip-path:circle(50%);pointer-events:none">'
      + '<defs><filter id="flou-phase"><feGaussianBlur stdDeviation="3"/></filter></defs>'
      + '<g filter="url(#flou-phase)"><path d="' + d + '" fill="rgba(5,8,24,.9)"' + flip + '/></g></svg>');
  }
  // Étoiles : générées une fois par taille d'écran, seule leur opacité varie
  function dessinerEtoiles(svg, W, H, vis) {
    var cle = W + 'x' + Math.round(H / 120) + (MOBILE ? 'm' : ''), ge;
    if (svg.getAttribute('data-cle') !== cle) {
      svg.setAttribute('data-cle', cle);
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var r = gen(42), nb = MOBILE ? 70 : 150, g = ['', '', ''], k, x, y, ray, op, t, s;
      for (k = 0; k < nb; k++) {
        x = r() * W; y = r() * H * 0.72; t = r();
        ray = t > 0.94 ? 1.5 + r() * 0.7 : 0.4 + r() * 0.8;
        op = 0.35 + r() * 0.6;
        s = '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + ray.toFixed(2) + '" fill="#fff" opacity="' + op.toFixed(2) + '"/>';
        if (t > 0.94) s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (ray * 3).toFixed(2) + '" fill="#cfe0ff" opacity=".12"/>';
        g[Math.floor(r() * 3)] += s;
      }
      svg.innerHTML = '<g id="etoiles" style="opacity:0;transition:opacity 2s"><g class="sc sc1">' + g[0] + '</g><g class="sc sc2">' + g[1] + '</g><g class="sc sc3">' + g[2] + '</g></g>';
    }
    ge = svg.querySelector('#etoiles');
    if (ge) setTimeout(function () { ge.style.opacity = vis.toFixed(2); }, 50);
  }
  // Nuages : amas d'ellipses déformées par feTurbulence puis floutées
  var COUCHES = [
    { top: 5,  op: .55, taille: [170, 300], dur: 420, graine: 5,  echelle: 60,  flou: 9 },
    { top: 15, op: .75, taille: [240, 400], dur: 300, graine: 17, echelle: 80,  flou: 11 },
    { top: 25, op: .9,  taille: [320, 540], dur: 210, graine: 29, echelle: 100, flou: 14 }
  ];
  function filtre(id, seed, echelle, flou) {
    return '<filter id="' + id + '" x="-10%" y="-30%" width="120%" height="160%" color-interpolation-filters="sRGB">'
      + '<feTurbulence type="fractalNoise" baseFrequency="0.007 0.014" numOctaves="' + (MOBILE ? 2 : 4) + '" seed="' + seed + '" result="b"/>'
      + '<feDisplacementMap in="SourceGraphic" in2="b" scale="' + echelle + '" xChannelSelector="R" yChannelSelector="G" result="d"/>'
      + '<feGaussianBlur in="d" stdDeviation="' + flou + '"/></filter>';
  }
  function amas(cx, cy, w, r) {
    var o = '', lu = '', k, nb = 3 + Math.floor(r() * 3), ex, ey, rx, ry;
    for (k = 0; k < nb; k++) {
      rx = w * (0.22 + r() * 0.2); ry = rx * (0.45 + r() * 0.2);
      ex = cx + (r() - 0.5) * w * 0.8; ey = cy - r() * w * 0.12;
      o += '<ellipse cx="' + ex.toFixed(0) + '" cy="' + (ey + ry * 0.45).toFixed(0) + '" rx="' + rx.toFixed(0) + '" ry="' + ry.toFixed(0) + '"/>';
      lu += '<ellipse cx="' + ex.toFixed(0) + '" cy="' + (ey - ry * 0.1).toFixed(0) + '" rx="' + (rx * 0.92).toFixed(0) + '" ry="' + (ry * 0.85).toFixed(0) + '"/>';
    }
    return [o, lu];
  }
  function dessinerNuages(W, H, nu) {
    var box = $('nuages');
    if (!box) return;
    var seuil = nu < 15 ? 0 : Math.ceil(nu / 12);
    var cle = W + 'x' + Math.round(H / 120) + ':' + seuil + (MOBILE ? 'm' : '');
    if (box.getAttribute('data-cle') === cle) return;
    box.setAttribute('data-cle', cle);
    if (!seuil) { box.innerHTML = ''; return; }
    var couches = COUCHES.slice(MOBILE ? 1 : 0), html = '';
    var LW = Math.round(W * 1.4), LH = Math.round(H * 0.42), k = Math.max(0.55, Math.min(1, W / 1400));
    var total = Math.round(nu / 100 * (MOBILE ? 7 : 12)) + 1;
    couches.forEach(function (C, idx) {
      var r = gen(C.graine + seuil), nb = Math.max(1, Math.round(total / couches.length)), o = '', lu = '', q, w, cx, cy, A;
      for (q = 0; q < nb; q++) {
        w = (C.taille[0] + r() * (C.taille[1] - C.taille[0])) * k;
        cx = w * 0.6 + r() * Math.max(10, LW - w * 1.2);
        cy = LH * 0.3 + r() * LH * 0.4;
        A = amas(cx, cy, w, r);
        o += A[0]; lu += A[1];
      }
      html += '<div class="couche-nuages" style="top:' + C.top + '%;opacity:' + C.op + ';animation-duration:' + C.dur + 's' + (idx % 2 ? ';animation-direction:alternate-reverse' : '') + '">'
        + '<svg width="' + LW + '" height="' + LH + '" viewBox="0 0 ' + LW + ' ' + LH + '"><defs>' + filtre('nf' + idx, C.graine, C.echelle, C.flou) + '</defs>'
        + '<g filter="url(#nf' + idx + ')"><g class="nu-o">' + o + '</g><g class="nu-l">' + lu + '</g></g></svg></div>';
    });
    box.innerHTML = html;
  }
  function couleursNuages(el, E) {
    var box = $('nuages');
    if (!box) return;
    var c = interp(P_NUAGES, el);
    function fin(col) { return rgb(griser(col, E.gris).map(function (v) { return v * (1 - 0.3 * E.gris); })); }
    box.style.setProperty('--nu-haut', fin(c[0]));
    box.style.setProperty('--nu-bas', fin(c[1]));
    box.style.opacity = Math.min(1, 0.5 + E.nu / 100 * 0.6).toFixed(2);
  }
  // Collines : trois crêtes, formes tracées une seule fois, seules les couleurs changent
  function crete(base, amp, graine, f) {
    var r = gen(graine), N = 120, p1 = r() * 6.283, p2 = r() * 6.283, p3 = r() * 6.283, d = 'M0,300', k, t, y;
    for (k = 0; k <= N; k++) {
      t = k / N;
      y = base - amp * (0.55 * Math.sin(t * f * 6.283 + p1) + 0.3 * Math.sin(t * f * 2.3 * 6.283 + p2) + 0.15 * Math.sin(t * f * 5.1 * 6.283 + p3)) - amp * 0.1 * r();
      d += ' L' + (t * 1000).toFixed(1) + ',' + y.toFixed(1);
    }
    return d + ' L1000,300 Z';
  }
  function dessinerCollines() {
    var sv = $('collines');
    if (!sv || sv.getAttribute('data-ok')) return;
    sv.setAttribute('data-ok', '1');
    sv.innerHTML = '<path class="c1" d="' + crete(160, 34, 11, 1.1) + '"/><path class="c2" d="' + crete(205, 38, 23, 1.7) + '"/><path class="c3" d="' + crete(250, 30, 37, 2.5) + '"/>';
  }
  function couleursCollines(bas) {
    var s = $('collines');
    if (!s) return;
    [['--col1', 0.86], ['--col2', 0.6], ['--col3', 0.36]].forEach(function (x) {
      s.style.setProperty(x[0], rgb(bas.map(function (v) { return v * x[1]; })));
    });
  }
  function placerAstre() {
    var M = METEO, a = $('astre'), svg = $('ciel-svg');
    if (!M || !a || !svg || document.hidden) return;
    var j = M.j, jour = M.c.is_day === 1, deb, fin;
    function ms(s) { return new Date(s).getTime(); }
    var now = Date.now();
    if (jour) { deb = ms(j.sunrise[1]); fin = ms(j.sunset[1]); }
    else if (now >= ms(j.sunset[1])) { deb = ms(j.sunset[1]); fin = ms(j.sunrise[2]); }
    else { deb = ms(j.sunset[0]); fin = ms(j.sunrise[1]); }
    var p = Math.max(0, Math.min(1, (now - deb) / (fin - deb)));
    var W = window.innerWidth, H = window.innerHeight;
    a.className = jour ? 'soleil' : 'lune';
    var rad = Math.PI / 180, lat = POS ? POS.lat : 50.5;
    var doy = Math.floor((now - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    var dec = 23.44 * Math.sin(2 * Math.PI * (doy - 81) / 365) * rad;
    var midi = (ms(j.sunrise[1]) + ms(j.sunset[1])) / 2;
    var ha = ((now - midi) / 86400000) * 2 * Math.PI;
    var elev = Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
    var E = meteoCiel(M);
    var bas = couleursCiel(elev, E, ha > 0);
    ombreLune(a, jour);
    couleursSoleil(a, elev);
    couleursNuages(elev, E);
    couleursCollines(bas);
    a.style.opacity = Math.max(0.3, 1 - E.nu / 100 * 0.6 - (E.brume ? 0.35 : 0)).toFixed(2);
    a.style.left = (p * (W - 80)) + 'px';
    var menuH = 80;
    a.style.top = (menuH + H * 0.08 + (H * 0.35) * (1 - Math.sin(p * Math.PI))) + 'px';
    var vis = Math.max(0, Math.min(1, (-elev - 4) / 10)) * (1 - E.nu / 100 * 0.9) * (1 - 0.55 * lune(new Date()).ill / 100) * (E.brume ? 0.2 : 1);
    dessinerEtoiles(svg, W, H, vis);
    dessinerNuages(W, H, E.nu);
    dessinerCollines();
  }
  // ── Détails : vent, pluie, UV, pression, lune ──
  function dessinerDetails() {
    var M = METEO, zone = $('petites');
    if (!M || !zone) return;
    var hh = M.hh, i = M.i, idx = [], k;
    for (k = i; k < Math.min(i + 24, hh.time.length); k++) idx.push(k);
    function col(nom) { return idx.map(function (q) { return hh[nom][q]; }); }
    function maxi(a) { return Math.max.apply(null, a.map(function (v) { return v || 0; })); }
    var et = idx.map(function (q) { return hh.time[q].slice(11, 13); });
    var vent = col('wind_speed_10m'), raf = col('wind_gusts_10m'), pluie = col('precipitation'), uv = col('uv_index'), risque = col('precipitation_probability');
    var tot = 0, prochaine = -1;
    pluie.forEach(function (v, q) { tot += v || 0; if (prochaine < 0 && (v || 0) >= 0.1) prochaine = q; });
    var pic = maxi(uv), hpic = uv.indexOf(pic);
    var niveauUV = pic < 3 ? 'faible' : pic < 6 ? 'modéré' : pic < 8 ? 'élevé' : pic < 11 ? 'très élevé' : 'extrême';
    var lu = lune(new Date()), c = M.c;
    var d3 = i >= 3 ? hh.pressure_msl[i] - hh.pressure_msl[i - 3] : null;
    var d6 = i >= 6 ? hh.pressure_msl[i] - hh.pressure_msl[i - 6] : null;
    var t3 = tendance(d3), t6 = tendance(d6);
    function m(lib, val, sous) { return '<div class="mesure"><span>' + lib + '</span><b>' + val + '</b>' + (sous ? '<i>' + sous + '</i>' : '') + '</div>'; }
    var ouvert = !!zone.querySelector('.graphes[open]');
    zone.innerHTML =
      m('💨 Rafale max 24 h', n(maxi(raf)) + ' km/h', 'vent ' + n(vent[0]) + ' km/h ' + boussole(hh.wind_direction_10m[i]))
      + m('💧 Pluie 24 h', n(tot, 1) + ' mm', prochaine < 0 ? 'aucune prévue' : (prochaine === 0 ? 'en cours' : 'dans ' + prochaine + ' h') + ' · ' + n(maxi(risque)) + ' %')
      + m('🧭 Pression', n(c.pressure_msl) + ' hPa', '<span class="' + t3[1] + '">' + t3[0] + '</span> · ' + signe(d3) + ' en 3 h')
      + m('☀️ UV', pic > 0 ? n(pic, 1) : '0', pic > 0 ? niveauUV + ' · pic ' + et[hpic] + ' h' : 'nul')
      + m('👁️ Visibilité', hh.visibility[i] !== null ? n(hh.visibility[i] / 1000, 1) + ' km' : '–', '')
      + m(lu.icone + ' Lune', lu.ill + ' %', lu.nom)
      + '<details class="graphes"' + (ouvert ? ' open' : '') + '><summary>Courbes vent, pluie et UV sur 24 h</summary><div class="graphes-grille">'
      + '<div><h3>Vent (km/h)</h3>' + barres(vent, et, Math.max(10, maxi(raf))) + '</div>'
      + '<div><h3>Pluie (mm)</h3>' + barres(pluie, et, Math.max(1, maxi(pluie))) + '</div>'
      + '<div><h3>UV</h3>' + barres(uv, et, Math.max(8, pic)) + '</div>'
      + '</div>' + l('Pleine lune', lu.pleine) + l('Nouvelle lune', lu.nouvelle) + l('Pression, tendance 6 h', signe(d6) + ' hPa', t6[1]) + '</details>';
  }
  // ── Pêche : bandeau + classement + règles ──
  var ESPECES = { liste: [], infos: {} };   // rempli par la section « À pêcher en… »
  window.B88Peche = {
    profil: function (s) { return PROFILS[s] || null; },
    cible: function () { return cible; },
    choisir: function (s) { choisirCible(s); },
    especes: function (liste, infos) { ESPECES.liste = liste || []; ESPECES.infos = infos || {}; dessinerPeche(); },
    fermeture: function (s) { return alerteEspece(s, new Date()); }
  };
  function slugP(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function alerteEspece(s, d) {
    if (ALERTES[s]) return { niveau: 'info', texte: ALERTES[s] };
    if (PAYS === 'FR') return fermetureFR(s, d);
    return null;
  }
  function photoEspece(s) {
    var f = ESPECES.infos[s];
    return f && /^photos\/wiki\/[a-z0-9-]+\.webp$/.test(f.photo || '') ? f.photo : 'photos/' + s + '.jpg';
  }
  function enSaison(s, mois) {
    var r = ESPECES.liste.filter(function (x) { return slugP(x[0]) === s; })[0];
    return !r || r[3].charAt(mois) === '1';
  }
  function selectEspeces() {
    var fams = {}, html = '<label class="cible"><span>Espèce visée</span><select id="choix-cible">';
    Object.keys(PROFILS).forEach(function (s) { var f = PROFILS[s].fam; (fams[f] = fams[f] || []).push(s); });
    Object.keys(fams).forEach(function (f) {
      html += '<optgroup label="' + f + '">' + fams[f].map(function (s) {
        return '<option value="' + s + '"' + (s === cible ? ' selected' : '') + '>' + PROFILS[s].nom + '</option>';
      }).join('') + '</optgroup>';
    });
    return html + '</select></label>';
  }
  function dessinerPeche() {
    var M = METEO, hero = $('hero-peche'), plus = $('peche-plus'), boiteRegles = $('peche-regles');
    if (!M || !hero) return;
    var hh = M.hh, i = M.i, k, sc = [], et = [], vals, rep, suite, dt, tend, mx, mn, a, b, bande, F = profilDe(cible);
    var auj = M.j.time[1], dem = M.j.time[2], cA = creneau(M, auj, cible, i), cD = creneau(M, dem, cible, 0);
    var al = alerteEspece(cible, new Date());
    for (k = i; k < Math.min(i + 24, hh.time.length); k++) {
      sc.push(evaluerPeche(cible, ctxHeure(M, k)));
      et.push(hh.time[k].slice(11, 13));
    }
    vals = sc.map(function (r) { return r.score; });
    rep = sc[0];
    suite = vals.length > 3 ? (vals[1] + vals[2] + vals[3]) / 3 : vals[0];
    dt = suite - vals[0];
    tend = dt >= 5 ? '↗ en amélioration' : dt <= -5 ? '↘ en baisse' : '→ stable';
    mx = Math.max.apply(null, vals); mn = Math.min.apply(null, vals);
    a = vals.indexOf(mx); b = a;
    while (a > 0 && vals[a - 1] >= mx - 5) a--;
    while (b < vals.length - 1 && vals[b + 1] >= mx - 5) b++;
    bande = '<div class="bande">' + vals.map(function (v, q) {
        return '<span' + ((mx - mn >= 10 && q >= a && q <= b) ? ' class="top"' : '') + ' style="background:' + couleur(v) + '" title="' + et[q] + ' h · ' + v + '/100"></span>';
      }).join('') + '</div><div class="bande-et">' + et.map(function (e, q) { return '<span>' + (q % 3 === 0 ? e : '') + '</span>'; }).join('') + '</div>';
    var mv = mesureValide();
    var html = '<h3>Conditions maintenant</h3>' + selectEspeces()
      + '<div class="p-reglages"><label><span>Type d’eau</span><select id="type-eau">' + Object.keys(TYPES_EAU).map(function (q) {
          return '<option value="' + q + '"' + (q === typeEau ? ' selected' : '') + '>' + TYPES_EAU[q].nom + '</option>';
        }).join('') + '</select></label>'
      + '<label><span>🌡️ Eau mesurée</span><span class="mes"><input id="eau-mes" type="number" inputmode="decimal" step="0.5" min="0" max="35" placeholder="°C" value="' + (mv ? mv.v : '') + '">'
      + (mv ? '<button type="button" id="eau-eff" aria-label="Effacer la mesure">✕</button>' : '') + '</span></label></div>'
      + (al ? '<div class="p-alerte ' + al.niveau + '">' + (al.niveau === 'ferme' ? '⛔ ' : '⚠ ') + esc(al.texte) + '</div>' : '')
      + '<div class="score' + (al && al.niveau === 'ferme' ? ' barre' : '') + '" style="--c:' + couleur(rep.score) + '">' + rep.score + '<small>/100 · ±' + (eauMesureeDe(M.hh.time[i].slice(0, 10)) ? PECHE.marge.mesuree : PECHE.marge.estimee) + '</small></div>'
      + '<div class="verdict" style="--c:' + couleur(rep.score) + '"><span class="v-lib">' + libelle(rep.score) + '</span><span class="v-tend">' + tend + '</span></div>'
      + '<div class="jauge"><span style="left:' + rep.score + '%"></span></div>'
      + '<div class="creneaux"><div><span>Meilleur créneau aujourd’hui</span><b>' + (cA && !cA.plat ? texteCreneau(cA) : cA ? 'stable · ' + cA.score + '/100' : 'journée finie') + '</b></div>'
      + '<div><span>Demain</span><b>' + (cD && !cD.plat ? texteCreneau(cD) : cD ? 'stable · ' + cD.score + '/100' : '–') + '</b></div></div>'
      + '<div class="sous">Les 24 prochaines heures · ' + esc(F.nom) + '</div>' + bande;
    rep.raisons.forEach(function (c) {
      var p = Math.round(c[1]);
      html += '<div class="l"><span>' + esc(c[0]) + '</span><span' + (c[2] ? '' : ' class="' + (p > 0 ? 'hausse' : 'baisse') + '"') + '>' + (c[2] ? '' : (p > 0 ? '+' : '') + n(p)) + '</span></div>';
    });
    html += '<details><summary>Comment ce score est calculé</summary><p>Indice maison de conditions favorables, pas une prédiction de prises. Il part de 50 et ajoute ou retire des points de façon progressive, selon le profil de l’espèce choisie : sa plage de température idéale, son goût pour la faible lumière (aube, crépuscule, ciel couvert), son activité la nuit et l’effet d’un vent modéré. Pour toutes : orage, pluie marquée, rafales et coup de froid (baisse de l’air d’au moins 3 ° sur 48 h) pénalisent. Conditions lissées sur ±2 h. La marge (±12 avec l’eau estimée, ±6 avec une eau mesurée) rappelle que seuls des écarts nets ont un sens.</p>'
      + '<p>Fraie : pour le brochet (6–12 °), le sandre (10–12 °), la carpe (18–22 °), la tanche et le silure (22–24 °), d’après la FAO, au printemps seulement : malus pendant, petit bonus juste après. Les autres espèces n’en tiennent pas compte faute de chiffres sourcés. Eau trouble : au-delà de 10 mm de pluie en 48 h, malus pour les chasseurs à vue, bonus pour chevesne, barbeau et silure, plus fort en rivière.</p>'
      + '<p>Température de l’eau : estimée à partir de l’air des 3 dernières semaines, plus ou moins vite selon le type d’eau choisi. Si tu la mesures (thermomètre), entre-la : elle remplace l’estimation pendant 8 h au plus, puis s’efface. Elle reste sur ton appareil, rien n’est envoyé. Les sondes officielles françaises (Hub’Eau) publient leurs mesures avec plusieurs mois de retard, elles ne servent donc pas au jour le jour. Pression et lune n’entrent pas dans le score : aucun effet démontré n’a été retenu. Profils : <i>' + Object.keys(PROFILS).map(function (s) { var e = PROFILS[s].eau; return PROFILS[s].nom + ' ' + e[1] + '–' + e[2] + ' °'; }).join(', ') + '</i>.</p></details>';
    hero.innerHTML = html;
    var sel = $('choix-cible');
    if (sel) sel.addEventListener('change', function () { choisirCible(sel.value); });
    var te2 = $('type-eau');
    if (te2) te2.addEventListener('change', function () {
      typeEau = te2.value;
      try { localStorage.setItem('b88-type-eau', typeEau); } catch (e) {}
      calculerEau(); dessinerPeche();
    });
    var em = $('eau-mes');
    if (em) em.addEventListener('change', function () {
      var v = parseFloat(String(em.value).replace(',', '.'));
      if (isNaN(v) || v < 0 || v > 35) { enregistrerMesure(null); return; }
      var d = new Date();
      enregistrerMesure({ v: Math.round(v * 2) / 2, lat: POS.lat, lng: POS.lng, t: Date.now(),
        date: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') });
    });
    var ef = $('eau-eff');
    if (ef) ef.addEventListener('click', function () { enregistrerMesure(null); });

    // Qui mord en ce moment ? Meilleur créneau d'aujourd'hui pour chaque espèce de saison
    if (plus) {
      var mois = new Date().getMonth(), lignes = Object.keys(PROFILS).filter(function (s) { return enSaison(s, mois); }).map(function (s) {
        var c = creneau(M, auj, s, i) || creneau(M, dem, s, 0), f = alerteEspece(s, new Date());
        return { s: s, c: c, ferme: !!(f && f.niveau === 'ferme') };
      }).filter(function (x) { return x.c; }).sort(function (u, v) { return (u.ferme - v.ferme) || v.c.score - u.c.score; });
      var top = lignes.slice(0, 6);
      var regle = REGLES[PAYS];
      plus.innerHTML = '<div class="carte-bloc panneau p-classement"><h3>Qui mord aujourd’hui ?</h3>'
        + '<p class="sous">Meilleur créneau de la journée pour chaque espèce de saison, d’après la météo ici.</p><ol>'
        + top.map(function (x) {
            return '<li><button type="button" data-cible="' + x.s + '" aria-pressed="' + (x.s === cible) + '"' + (x.ferme ? ' class="ferme"' : '') + '>'
              + '<img src="' + esc(photoEspece(x.s).replace(/^photos\/wiki\//, 'photos/wiki/petites/')) + '" data-grande="' + esc(photoEspece(x.s)) + '" alt="" loading="lazy" onerror="if(this.src.indexOf(\'/petites/\')>0){this.src=this.dataset.grande}else{this.style.visibility=\'hidden\'}">'
              + '<span class="nom">' + esc(PROFILS[x.s].nom) + (x.ferme ? ' <em>fermé</em>' : '') + '</span>'
              + '<span class="quand">' + (x.c.plat ? 'toute la journée' : hhmm(Number(x.c.de)) + '–' + hhmm((Number(x.c.a) + 1) % 24)) + '</span>'
              + '<span class="note" style="--c:' + couleur(x.c.score) + '">' + x.c.score + '</span></button></li>';
          }).join('') + '</ol></div>';
      if (boiteRegles) boiteRegles.innerHTML = '<div class="carte-bloc panneau p-regles"><h3>Les règles ici' + (regle ? ' · ' + esc(regle.nom) : '') + '</h3>'
        + (regle ? '<p>' + esc(regle.permis) + '</p>'
            + (regle.notes.length ? '<ul>' + regle.notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '')
            + (regle.liens.length ? '<div class="liens">' + regle.liens.map(function (x) { return '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener">' + esc(x[0]) + ' ↗</a>'; }).join('') + '</div>' : '')
            + (PAYS === 'FR' ? fermesMaintenantFR() : '')
          : '<p>' + (PAYS === undefined || PAYS === null ? 'Pays pas encore reconnu.' : 'Pas de fiche pour ce pays pour l’instant.') + ' Renseigne-toi auprès de l’office du tourisme ou d’un magasin de pêche : un permis local est presque toujours obligatoire.</p>')
        + '<p class="pm-avert">Repères généraux, pas un avis juridique. Les règles locales (arrêtés, réserves, parcours no-kill) priment toujours.</p></div>';
    }
    Array.prototype.forEach.call(document.querySelectorAll('.pj'), function (el) {
      var s = scoreJour(M, M.j.time[Number(el.getAttribute('data-m'))]);
      if (s === null) { el.textContent = '–'; return; }
      el.innerHTML = '<span class="pt" style="background:' + couleur(s) + '"></span>' + s;
      el.title = PROFILS[cible].nom + ' : ' + libelle(s) + ' (' + s + '/100) · moyenne des meilleures heures';
    });
  }
  function enregistrerMesure(m) {
    MESURE = m;
    try { if (m) localStorage.setItem('b88-eau-mesuree', JSON.stringify(m)); else localStorage.removeItem('b88-eau-mesuree'); } catch (e) {}
    calculerEau(); dessinerPeche();
  }
  // Liste des espèces fermées aujourd'hui en France (règles nationales)
  function fermesMaintenantFR() {
    var d = new Date(), vus = {}, l = Object.keys(PROFILS).map(function (s) { return [s, fermetureFR(s, d)]; }).filter(function (x) {
      if (!x[1] || vus[x[1].texte]) return false;   // les deux truites partagent la même règle
      return (vus[x[1].texte] = true);
    });
    if (!l.length) return '<p class="ok">Aucune des espèces suivies n’est en fermeture nationale aujourd’hui.</p>';
    return '<div class="sous">En ce moment</div><ul class="fermes">' + l.map(function (x) {
      return '<li class="' + x[1].niveau + '">' + esc(x[1].texte) + '</li>';
    }).join('') + '</ul>';
  }
  $('meteo').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-cible]') : null;
    if (b) choisirCible(b.getAttribute('data-cible'));
  });
  // ── Points d'eau (carte / liste) ──
  var POS = null, tous = [], PAGE = 20, affiches = PAGE;
  var carte = null, points = null, ongletActif = 'meteo', chargeOk = false, typeF = '', PAR_ID = {}, ACTIF = null;
  function sansNom(p) { return !p.nom || p.nom === 'Sans nom'; }
  function libelleType(t) { return t === 'peche' ? '🎣 Pêche' : '💧 Plan d\'eau'; }
  function normType(t) { return (t === 'peche' || String(t).indexOf('Pêche') >= 0) ? 'peche' : 'plan_eau'; }
  function lienGM(p) { return 'https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lng; }

  function filtrer() {
    var masquer = $('f-nom').checked, type = typeF, src = $('f-src').value;
    var dist = Number($('f-dist').value), q = $('f-q').value.trim().toLowerCase();
    return tous.filter(function (p) {
      if (masquer && sansNom(p)) return false;
      if (type && p.type !== type) return false;
      if (src && p.src !== src) return false;
      if (dist && p.km > dist) return false;
      if (q && (p.nom || '').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function grandEcran() { return window.matchMedia && matchMedia('(min-width: 1100px)').matches; }
  function dessinerListe(tab) {
    var html = '<div class="liste">';
    tab.slice(0, affiches).forEach(function (p) {
      html += '<div class="poi' + (p.id === ACTIF ? ' actif' : '') + '" data-type="' + p.type + '" data-id="' + esc(String(p.id)) + '">'
        + '<button type="button" class="voir"><span><span class="nom">' + esc(sansNom(p) ? 'Sans nom' : p.nom) + '</span><br>'
        + '<span class="type">' + libelleType(p.type) + (p.src === 'manuel' ? ' · ⭐ ajouté à la main' : '') + '</span></span>'
        + '<span class="km">' + n(p.km, 1) + ' km</span></button>'
        + '<a class="aller" href="' + lienGM(p) + '" target="_blank" rel="noopener" aria-label="Itinéraire Google Maps">Y aller ↗</a></div>';
    });
    html += '</div>';
    if (tab.length > affiches) html += '<button class="plus" id="plus" type="button">Afficher plus (' + (tab.length - affiches) + ')</button>';
    $('liste-lacs').innerHTML = tab.length ? html : '<div class="etat">Aucun point avec ces filtres.</div>';
    var b = $('plus');
    if (b) b.addEventListener('click', function () { affiches += PAGE; dessinerListe(tab); });
  }
  // Liste → carte : centre le point et ouvre sa bulle
  $('liste-lacs').addEventListener('click', function (e) {
    var v = e.target.closest ? e.target.closest('.voir') : null;
    if (!v || !carte) return;
    var id = v.parentNode.getAttribute('data-id'), p = PAR_ID[id];
    if (!p) return;
    marquerActif(id, false);
    if (!grandEcran()) {
      var r = $('carte').getBoundingClientRect();
      if (r.top < 60 || r.bottom > window.innerHeight) $('carte').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    carte.setView([p.lat, p.lng], Math.max(carte.getZoom(), 14));
    ouvrirPoint(p);
  });
  // Carte → liste : allume la ligne (et la fait défiler dans le panneau sur grand écran)
  function marquerActif(id, defiler) {
    ACTIF = id;
    Array.prototype.forEach.call(document.querySelectorAll('.poi.actif'), function (el) { el.classList.remove('actif'); });
    var el = document.querySelector('.poi[data-id="' + String(id).replace(/"/g, '') + '"]');
    if (!el) return;
    el.classList.add('actif');
    if (defiler && grandEcran()) {
      var box = $('eau-liste'), r = el.getBoundingClientRect(), rb = box.getBoundingClientRect();
      if (r.top < rb.top + 40 || r.bottom > rb.bottom) box.scrollTop += r.top - rb.top - rb.height / 2;
    }
  }
  function ouvrirPoint(p) {
    L.popup({ offset: [0, -4] }).setLatLng([p.lat, p.lng]).setContent('<div class="pop"><div class="nom">' + esc(sansNom(p) ? 'Sans nom' : p.nom) + '</div>'
      + '<div class="info">' + libelleType(p.type) + ' · ' + n(p.km, 1) + ' km</div>'
      + '<a class="gm" href="' + lienGM(p) + '" target="_blank" rel="noopener">Y aller (Google Maps) ↗</a></div>').openOn(carte);
  }
  function dessinerCarte(tab, recentrer) {
    if (!carte) return;
    PAR_ID = {};
    tab.forEach(function (p) { PAR_ID[String(p.id)] = p; });
    // Mêmes grappes légères que la page Spots (js/carte-points.js)
    points.mettre('eau', {
      lat: tab.map(function (p) { return p.lat; }), lon: tab.map(function (p) { return p.lng; }),
      cat: tab.map(function (p) { return p.type === 'peche' ? 0 : 1; }), tab: tab
    });
    points.dessiner();
    if (recentrer && POS) {
      var d = Number($('f-dist').value);
      carte.setView([POS.lat, POS.lng], !d ? 9 : d <= 10 ? 12 : d <= 25 ? 10 : d <= 50 ? 9 : d <= 100 ? 8 : 7);
    }
  }
  function initCarte() {
    if (carte || !POS) return;
    carte = (B88.carteCalme || function (m) { return m; })(L.map('carte').setView([POS.lat, POS.lng], 9));
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(carte);
    var icones = ['peche', 'eau'].map(function (t) { return L.divIcon({ className: 'pt-carte', html: '<i class="pt-' + t + '"></i>', iconSize: [28, 28] }); });
    points = window.B88Points(carte, {
      sansGrappe: 15,
      icone: function (lot, i) { return icones[lot.cat[i]]; },
      titre: function (lot, i) { return lot.tab[i].nom || 'Sans nom'; },
      toucher: function (lot, i) { marquerActif(String(lot.tab[i].id), true); ouvrirPoint(lot.tab[i]); }
    });
    L.circleMarker([POS.lat, POS.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#d33', fillOpacity: 1 }).addTo(carte).bindTooltip('Toi');
  }
  // Leaflet (~180 Ko) n'est chargé que quand on ouvre l'onglet de la carte : la météo s'affiche plus vite.
  var leafletPromesse = null;
  function chargerLeaflet() {
    if (window.L && window.B88Points) return Promise.resolve();
    if (leafletPromesse) return leafletPromesse;
    function script(src) {
      return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
    }
    leafletPromesse = script('../../lib/leaflet.min.js').then(function () { return script('../js/carte-points.js'); });
    leafletPromesse.catch(function () { leafletPromesse = null; });
    return leafletPromesse;
  }
  function majVues(recentrer) {
    if (!chargeOk) return;
    var tab = filtrer();
    $('compte').textContent = tab.length + ' point' + (tab.length > 1 ? 's' : '');
    if (ongletActif !== 'eau') return;
    dessinerListe(tab);
    if (!(window.L && window.B88Points)) { chargerLeaflet().then(function () { majVues(recentrer); }).catch(function () {}); return; }
    initCarte();
    if (carte) { carte.invalidateSize(); dessinerCarte(tab, recentrer); }
  }
  function ouvrir(nom) {
    ongletActif = nom;
    Array.prototype.forEach.call(document.querySelectorAll('.onglets button'), function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-tab') === nom ? 'true' : 'false');
    });
    $('tab-meteo').hidden = nom !== 'meteo';
    $('tab-eau').hidden = nom !== 'eau';
    if ($('tab-carnet')) $('tab-carnet').hidden = nom !== 'carnet';
    if (nom === 'meteo') majFrise();
    affiches = PAGE;
    majVues(nom === 'eau' && !carte);
  }
  Array.prototype.forEach.call(document.querySelectorAll('.onglets button'), function (b) {
    b.addEventListener('click', function () { ouvrir(b.getAttribute('data-tab')); });
  });
  function choisirType(v) {
    typeF = v;
    Array.prototype.forEach.call(document.querySelectorAll('.eau-types button'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-type') === v ? 'true' : 'false');
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.eau-types button'), function (b) {
    b.addEventListener('click', function () { choisirType(b.getAttribute('data-type')); affiches = PAGE; majVues(false); });
  });
  // Module pêche → points d'eau de pêche
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-ouvrir="eau-peche"]') : null;
    if (!b) return;
    choisirType('peche');
    ouvrir('eau');
    // .onglets est collant : on vise le début de l'onglet, sous le menu et les onglets
    var o = document.querySelector('.onglets'), haut = o ? o.getBoundingClientRect().bottom : 140;
    window.scrollTo({ top: Math.max(0, $('tab-eau').getBoundingClientRect().top + window.pageYOffset - haut - 8), behavior: 'smooth' });
  });
  ['f-nom', 'f-src'].forEach(function (id) {
    $(id).addEventListener('change', function () { affiches = PAGE; majVues(false); });
  });
  $('f-dist').addEventListener('change', function () { affiches = PAGE; majVues(true); });
  $('f-q').addEventListener('input', function () { affiches = PAGE; majVues(false); });

  // Plans d'eau sans intérêt pour pêcher (mares, lavoirs, bassins d'orage,
  // stations d'épuration…). Un lac « pêche » ou ajouté à la main n'est
  // jamais retiré. Même filtre que NOMS_EXCLUS_LACS dans 8_Lacs.gs (Apps Script) :
  // si tu changes l'un, change l'autre. Celui-ci reste pour les anciennes copies de lacs.json.
  var NOMS_EXCLUS = /r[ée]tention|orage|incendie|lagunage|[ée]puration|d[ée]cantation|abreuvoir|^puits|piscine|^(la |les )?mares?\b|^bassin (d'orage|de r|ep\b|rp\b)|^zone ?\d|^bassin ?\d|^lavoir|^citerne|eaux? us[ée]es|^STEP\b/i;
  function aGarder(r) { return r[2] === 'peche' || r[5] === 'manuel' || !NOMS_EXCLUS.test(r[1] || ''); }
  function chargerLacs() {
    // Cache local « stale-while-revalidate » (données quasi statiques, mises à jour
    // manuellement) : affichage immédiat dès la 2e visite, mise à jour en tâche de fond.
    B88.chargerAvecCache({
      cle: 'b88-lacs-v1',
      url: 'lacs.json',
      valide: function (d) { return !!(d && Array.isArray(d.lacs)); },
      afficher: function (d) {
        tous = (d.lacs || []).filter(aGarder).map(function (r) {
          return { id: r[0], nom: r[1], type: normType(r[2]), src: r[5] || 'auto', lat: r[3], lng: r[4], km: distKm(POS.lat, POS.lng, r[3], r[4]) };
        }).sort(function (a, b) { return a.km - b.km; });
        var maj = d.maj ? new Date(d.maj).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '';
        $('maj-lacs').textContent = maj ? 'Liste mise à jour le ' + maj : '';
        chargeOk = true;
        majVues(ongletActif === 'eau' && !carte);
      },
      messageErreur: function (affiche) {
        if (!affiche) $('compte').textContent = 'Liste des étangs indisponible.';
      }
    });
  }
  // ── Météo ──
  var DERNIERE = 0;
  // ── Frise 24 h ──
  function frise24(hh, i) {
    var s = '', a, risque, raf, mm, nulle, minuit, nuages;
    for (a = i; a < Math.min(i + 25, hh.time.length); a++) {
      risque = hh.precipitation_probability[a]; raf = hh.wind_gusts_10m[a]; mm = hh.precipitation[a]; nuages = hh.cloud_cover[a];
      nulle = !mm && (risque || 0) < 20;
      minuit = hh.time[a].slice(11, 13) === '00';
      s += '<div class="heure' + (a === i ? ' now' : '') + (hh.is_day[a] === 0 ? ' nuit' : '') + (minuit ? ' minuit' : '') + '">'
        + '<div class="rep">' + (minuit ? new Date(hh.time[a].slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }) : '') + '</div>'
        + '<div class="t">' + h(hh.time[a]) + '</div>'
        + '<div class="temp">' + n(hh.temperature_2m[a]) + '°</div>'
        + '<div class="m' + (nulle ? ' zero' : '') + '"><span class="v' + (risque >= 50 ? ' alerte' : '') + '">💧 ' + n(mm, 1) + ' mm</span><span class="d">risque ' + n(risque) + ' %</span></div>'
        + '<div class="m"><span class="v">💨 ' + n(hh.wind_speed_10m[a]) + ' ' + boussole(hh.wind_direction_10m[a]) + '</span><span class="d' + (raf >= 50 ? ' alerte' : '') + '">raf. ' + n(raf) + '</span></div>'
        + '<div class="m' + (nuages <= 5 ? ' zero' : '') + '"><span class="v">☁️ ' + n(nuages) + ' %</span></div>'
        + '</div>';
    }
    return s;
  }
  // Grand écran : les 24 heures tiennent en un seul tableau, sans rien à faire défiler
  function tableau24(hh, i) {
    var fin = Math.min(i + 24, hh.time.length), nb = fin - i, a, tete = '', temp = '', ciels = '', pluie = '', vent = '', nuages = '', fonds = '', pts = [], tmin = Infinity, tmax = -Infinity, t, y, r, mm, raf, jour;
    for (a = i; a < fin; a++) { t = hh.temperature_2m[a]; if (t !== null) { tmin = Math.min(tmin, t); tmax = Math.max(tmax, t); } }
    for (a = i; a < fin; a++) {
      t = hh.temperature_2m[a]; r = hh.precipitation_probability[a]; mm = hh.precipitation[a]; raf = hh.wind_gusts_10m[a];
      jour = hh.time[a].slice(11, 13) === '00';
      fonds += '<i class="' + (a === i ? 'now ' : '') + (hh.is_day[a] === 0 ? 'nuit ' : '') + (jour ? 'minuit' : '') + '"></i>';
      tete += '<span class="' + (a === i ? 'now' : '') + '">' + (jour ? '<em>' + new Date(hh.time[a].slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short' }) + '</em>' : '') + Number(hh.time[a].slice(11, 13)) + ' h</span>';
      ciels += '<span title="' + ciel(hh.weather_code[a], hh.is_day[a]).replace(/^\S+ /, '') + '">' + ciel(hh.weather_code[a], hh.is_day[a]).split(' ')[0] + '</span>';
      y = t === null ? 50 : 88 - (tmax - tmin < 1 ? 0.5 : (t - tmin) / (tmax - tmin)) * 50;
      if (t !== null) pts.push(((a - i + 0.5) / nb * 100).toFixed(2) + ',' + y.toFixed(1));
      temp += '<span><b style="top:' + y.toFixed(1) + '%">' + n(t) + '°</b></span>';
      pluie += '<span class="' + (!mm && (r || 0) < 20 ? 'zero' : '') + '"><u><s style="height:' + (mm ? Math.max(8, Math.min(100, mm / 4 * 100)) : 0).toFixed(0) + '%"></s></u><b>' + (mm ? n(mm, 1) : '0') + '</b><small' + (r >= 50 ? ' class="alerte"' : '') + '>' + n(r) + ' %</small></span>';
      vent += '<span><b>' + n(hh.wind_speed_10m[a]) + '</b><small>' + boussole(hh.wind_direction_10m[a]) + '</small><small' + (raf >= 50 ? ' class="alerte"' : '') + '>' + n(raf) + '</small></span>';
      nuages += '<span class="' + (hh.cloud_cover[a] <= 5 ? 'zero' : '') + '">' + n(hh.cloud_cover[a]) + '</span>';
    }
    function rang(cls, nom, unite, dedans) { return '<div class="r ' + cls + '"><div class="nom">' + nom + (unite ? '<small>' + unite + '</small>' : '') + '</div><div class="vals">' + dedans + '</div></div>'; }
    return '<div class="fonds">' + fonds + '</div>' + rang('r-h', '', '', tete) + rang('r-c', 'Ciel', '', ciels)
      + rang('r-t', 'Température', '', '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts.join(' ') + '"/></svg>' + temp)
      + rang('r-p', 'Pluie', 'mm<br>risque', pluie) + rang('r-v', 'Vent', 'km/h, direction<br>rafales', vent) + rang('r-n', 'Nuages', '%', nuages);
  }
  // Grand écran : une carte par jour, côte à côte, tout visible
  function cartesJours(j) {
    var s = '', m, rj, gj, bas = Infinity, haut = -Infinity, e;
    for (m = 1; m < j.time.length; m++) { bas = Math.min(bas, j.temperature_2m_min[m]); haut = Math.max(haut, j.temperature_2m_max[m]); }
    e = Math.max(1, haut - bas);
    for (m = 1; m < j.time.length; m++) {
      rj = j.precipitation_probability_max[m]; gj = j.wind_gusts_10m_max[m];
      var c = (CODES[j.weather_code[m]] || '–').split(' ');
      s += '<article class="jc' + (m === 1 ? ' auj' : '') + '"><h3>' + (m === 1 ? 'Aujourd’hui' : new Date(j.time[m] + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })) + '</h3>'
        + '<div class="jc-ico">' + c[0] + '</div><div class="jc-ciel">' + c.slice(1).join(' ') + '</div>'
        + '<div class="jc-t"><small>' + n(j.temperature_2m_min[m]) + '°</small><i><s style="left:' + ((j.temperature_2m_min[m] - bas) / e * 100).toFixed(0) + '%;right:' + ((haut - j.temperature_2m_max[m]) / e * 100).toFixed(0) + '%"></s></i><b>' + n(j.temperature_2m_max[m]) + '°</b></div>'
        + l('Pluie', n(j.precipitation_sum[m], 1) + ' mm') + l('Risque', n(rj) + ' %', rj >= 50 ? 'alerte' : '')
        + l('Vent', n(j.wind_speed_10m_max[m]) + ' km/h') + l('Rafales', n(gj), gj >= 50 ? 'alerte' : '')
        + l('Soleil', n(heures(j.sunshine_duration[m]), 1) + ' h') + l('UV max', n(j.uv_index_max[m], 1))
        + '<div class="jc-s">' + h(j.sunrise[m]) + ' → ' + h(j.sunset[m]) + '</div>'
        + '<div class="jc-p"><span>Pêche</span><span class="pj" data-m="' + m + '"></span></div></article>';
    }
    return s;
  }
  function majFrise() {
    var z = $('heures'), f = $('frise');
    if (!z || !f) return;
    var max = z.scrollWidth - z.clientWidth, x = z.scrollLeft, g = x > 4, d = x < max - 4;
    z.style.setProperty('--fg', g ? '56px' : '0px');
    z.style.setProperty('--fd', d ? '56px' : '0px');
    f.querySelector('.frise-fl.g').classList.toggle('on', g);
    f.querySelector('.frise-fl.d').classList.toggle('on', d);
  }
  var meteoEl = $('meteo'), glisse = null;
  meteoEl.addEventListener('scroll', function (e) { if (e.target && e.target.id === 'heures') majFrise(); }, true);
  window.addEventListener('resize', majFrise);
  meteoEl.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.frise-fl') : null, z = $('heures');
    if (!b || !z) return;
    z.scrollBy({ left: (b.classList.contains('g') ? -1 : 1) * Math.round(z.clientWidth * 0.7), behavior: 'smooth' });
  });
  meteoEl.addEventListener('wheel', function (e) {
    var z = e.target.closest ? e.target.closest('#heures') : null;
    if (!z || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    var max = z.scrollWidth - z.clientWidth;
    if ((e.deltaY < 0 && z.scrollLeft <= 0) || (e.deltaY > 0 && z.scrollLeft >= max - 1)) return;
    e.preventDefault();
    z.scrollLeft += e.deltaY;
  }, { passive: false });
  meteoEl.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    var z = e.target.closest ? e.target.closest('#heures') : null;
    if (z) glisse = { z: z, x: e.clientX, g: z.scrollLeft, bouge: false };
  });
  window.addEventListener('pointermove', function (e) {
    if (!glisse) return;
    var dx = e.clientX - glisse.x;
    if (!glisse.bouge && Math.abs(dx) < 4) return;
    glisse.bouge = true;
    glisse.z.classList.add('glisse');
    glisse.z.scrollLeft = glisse.g - dx;
  });
  window.addEventListener('pointerup', function () {
    if (glisse) glisse.z.classList.remove('glisse');
    glisse = null;
  });
  function majSilencieux(c, hh, j, i) {
    var t = $('meteo').querySelector('.hero-meteo');
    if (t) {
      t.querySelector('.panneau h3').textContent = 'Maintenant · ' + h(c.time);
      t.querySelector('.temp').textContent = n(c.temperature_2m, 1) + '°';
      t.querySelector('.ciel').textContent = ciel(c.weather_code, c.is_day) + ' · ressenti ' + n(c.apparent_temperature, 1) + '°';
      var chips = t.querySelectorAll('.chip b');
      if (chips[0]) chips[0].textContent = n(c.wind_speed_10m) + ' km/h ' + boussole(c.wind_direction_10m);
      if (chips[1]) chips[1].textContent = n(c.wind_gusts_10m);
      if (chips[2]) chips[2].textContent = n(c.precipitation, 1) + ' mm';
      if (chips[3]) chips[3].textContent = n(c.cloud_cover) + ' %';
      if (chips[4]) chips[4].textContent = n(c.relative_humidity_2m) + ' %';
      if (chips[5]) chips[5].textContent = h(j.sunrise[1]) + ' → ' + h(j.sunset[1]);
    }
    var z = $('heures');
    if (z) { var x = z.scrollLeft; z.innerHTML = frise24(hh, i); z.scrollLeft = x; majFrise(); }
    if ($('h24')) $('h24').innerHTML = tableau24(hh, i);
    if ($('jours-c')) $('jours-c').innerHTML = cartesJours(j);
    dessinerDetails();
    dessinerPeche();
  }
  function chargerMeteo(lat, lng, silencieux) {
    var app = $('meteo');
    if (!silencieux) app.innerHTML = '<div class="etat">Chargement météo…</div>';
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + arrondi(lat) + '&longitude=' + arrondi(lng)
      + '&current=is_day,temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m'
      + '&hourly=is_day,weather_code,uv_index,temperature_2m,precipitation_probability,precipitation,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility'
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,sunrise,sunset,uv_index_max,sunshine_duration,daylight_duration'
      + '&past_days=1&forecast_days=7&timezone=auto';
    fetch(url)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { return HIST_P.then(function () { return d; }); })
      .then(function (d) {
        var c = d.current, hh = d.hourly, j = d.daily, i = 0, k;
        for (k = 0; k < hh.time.length; k++) { if (hh.time[k].slice(0, 13) === c.time.slice(0, 13)) { i = k; break; } }
        METEO = { c: c, hh: hh, j: j, i: i };
        DERNIERE = Date.now();
        appliquerFond(c.weather_code);
        placerAstre();
        dessinerDetails();
        dessinerPeche();
        if (silencieux) {
        majSilencieux(c, hh, j, i);
        return;
        }
        var html = '';
    // 1. Bandeau « Maintenant » (j[1] = aujourd'hui, la requête inclut past_days=1)
          html += '<section class="carte-bloc hero-meteo meteo-now"><div><div class="panneau" style="border:0;padding:0;background:none"><h3>Maintenant · ' + h(c.time) + '</h3></div>'
          + '<div class="temp">' + n(c.temperature_2m, 1) + '°</div>'
          + '<div class="ciel">' + ciel(c.weather_code, c.is_day) + ' · ressenti ' + n(c.apparent_temperature, 1) + '°</div></div>'
          + '<div class="chips">'
          + '<span class="chip">Vent <b>' + n(c.wind_speed_10m) + ' km/h ' + boussole(c.wind_direction_10m) + '</b></span>'
          + '<span class="chip">Rafales <b>' + n(c.wind_gusts_10m) + '</b></span>'
          + '<span class="chip">Pluie <b>' + n(c.precipitation, 1) + ' mm</b></span>'
          + '<span class="chip">Nuages <b>' + n(c.cloud_cover) + ' %</b></span>'
          + '<span class="chip">Humidité <b>' + n(c.relative_humidity_2m) + ' %</b></span>'
          + '<span class="chip">Soleil <b>' + h(j.sunrise[1]) + ' → ' + h(j.sunset[1]) + '</b></span>'
          + '</div></section>'
          + '<div class="mesures" id="petites"></div>';
        // 2. Prochaines 24 h
        html += '<section><h2 class="bloc">Prochaines 24 h</h2><div class="frise" id="frise">'
          + '<button type="button" class="frise-fl g" aria-label="Heures précédentes">‹</button>'
          + '<div class="heures" id="heures">' + frise24(hh, i) + '</div>'
          + '<button type="button" class="frise-fl d" aria-label="Heures suivantes">›</button>'
          + '</div><div class="h24" id="h24">' + tableau24(hh, i) + '</div></section>';
        // 3. 7 jours : téléphone, une ligne par jour et le détail au toucher ; grand écran, sept cartes
        html += '<section><h2 class="bloc">7 jours</h2><div class="jours-c" id="jours-c">' + cartesJours(j) + '</div><div class="jours-l">';
        for (var m = 1; m < j.time.length; m++) {
          var rj = j.precipitation_probability_max[m], gj = j.wind_gusts_10m_max[m];
          var court = m === 1 ? 'Auj.' : new Date(j.time[m] + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' });
          html += '<details class="jl"><summary>'
            + '<span class="jl-nom">' + court + '</span>'
            + '<span class="jl-ciel">' + (CODES[j.weather_code[m]] || '–') + '</span>'
            + '<span class="jl-t"><small>' + n(j.temperature_2m_min[m]) + '°</small> <b>' + n(j.temperature_2m_max[m]) + '°</b></span>'
            + '<span class="jl-p' + (rj >= 50 ? ' alerte' : '') + '">💧' + n(rj) + '%</span>'
            + '<span class="jl-v' + (gj >= 50 ? ' alerte' : '') + '">💨' + n(j.wind_speed_10m_max[m]) + '</span>'
            + '<span class="pj" data-m="' + m + '"></span></summary><div class="jl-corps">'
            + l('Jour', jourFr(j.time[m]))
            + l('Pluie', n(j.precipitation_sum[m], 1) + ' mm · ' + n(rj) + ' %', rj >= 50 ? 'alerte' : '')
            + l('Vent max', n(j.wind_speed_10m_max[m]) + ' km/h')
            + l('Rafales', n(gj) + ' km/h', gj >= 50 ? 'alerte' : '')
            + l('Soleil', n(heures(j.sunshine_duration[m]), 1) + ' h · ' + h(j.sunrise[m]) + ' → ' + h(j.sunset[m]))
            + l('UV max', n(j.uv_index_max[m], 1))
            + '</div></details>';
        }
        html += '</div></section>';
        // 4. Module pêche : tout au même endroit
        html += '<section class="module-peche" id="module-peche"><h2 class="bloc">🎣 Pêche</h2>'
          + '<p class="sous">L’outil du pêcheur : conditions selon l’espèce visée, meilleurs créneaux et règles du coin.</p>'
          + '<div class="peche-grille"><div class="carte-bloc panneau" id="hero-peche"></div><div id="peche-plus"></div></div>'
          + '<div id="peche-regles"></div><div id="slot-poissons"></div>'
          + '<button type="button" class="vers-eau" data-ouvrir="eau-peche">📍 Où pêcher près d’ici</button></section>';
        // « À pêcher en [mois] » est rangée dans #meteo : on la remet dehors avant de reconstruire
        var pm = $('poissons-mois'), defil = [];
        if (pm && app.contains(pm)) $('tab-meteo').appendChild(pm);
        Array.prototype.forEach.call(app.querySelectorAll('.heures, .jours'), function (el) { defil.push(el.scrollLeft); });
        app.innerHTML = html;
        Array.prototype.forEach.call(app.querySelectorAll('.heures, .jours'), function (el, q) { el.scrollLeft = defil[q] || 0; });
                var slot = $('slot-poissons');
        if (slot && pm) slot.appendChild(pm);
        majFrise();
        dessinerDetails();
        dessinerPeche();
      })
      .catch(function (e) { if (!silencieux) { app.innerHTML = ''; erreur('Météo indisponible : ' + e.message); } });
  }
  function demarrer(lat, lng) {
    POS = { lat: lat, lng: lng };
    var pos = $('pos');
    pos.textContent = lat.toFixed(4) + ', ' + lng.toFixed(4);
    pos.className = 'pos';
    chargerPays().then(function (c) { PAYS = trouverPays(c, lat, lng); dessinerPeche(); });
    chargerHistorique(lat, lng);
    chargerMeteo(lat, lng);
    chargerLacs();
    window.addEventListener('resize', placerAstre);
    setInterval(placerAstre, 30000);
    setInterval(function () {
      if (document.hidden) return;
      if (HIST && Date.now() - HIST.t > 6 * 3600 * 1000) chargerHistorique(POS.lat, POS.lng);
      chargerMeteo(POS.lat, POS.lng, true);
    }, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', function () {
      document.body.classList.toggle('pause', document.hidden);
    if (document.hidden) return;
    if (Date.now() - DERNIERE > 2 * 60 * 1000) chargerMeteo(POS.lat, POS.lng, true);
    else placerAstre();
    });
  }
  // La question « Ta position » est posée dès l'arrivée par la page
  // (window.B88posMeteo, juste sous #consentement-gps), sans attendre Leaflet.
  (window.B88posMeteo || new Promise(function (ok) { B88.geo($('consentement-gps'), ok); })).then(function (p) {
    if (!p) {
      $('pos').textContent = 'Position par défaut : Namur';
      $('pos').className = 'pos warn';
      demarrer(50.4669, 4.8674);
      return;
    }

    demarrer(p.lat, p.lon);

    if (p.accuracy > 5000) {
      var b = $('pos');
      b.textContent += ' · ±' + Math.round(p.accuracy / 1000) + ' km';
      b.className = 'pos warn';
    }
  });
})();
