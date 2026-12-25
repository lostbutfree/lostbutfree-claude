/* Lost in Sauce : ce que j'ai -> ce que je peux manger. Tout reste sur l'appareil. */
(function () {
  'use strict';
  var RAYONS = window.POPOTE_RAYONS, RECETTES = window.POPOTE_RECETTES, GENRES = window.POPOTE_GENRES, BASES = window.POPOTE_BASES;
  var dessin = window.popoteDessin, G = window.popoteGestes, M = window.popoteMiennes;
  var $ = function (id) { return document.getElementById(id); };
  var calme = matchMedia('(prefers-reduced-motion: reduce)');
  var large = matchMedia('(min-width: 1000px)');
  var nu = G.nu;

  var NOMS = {}, FRAIS = {}, PAR_ID = {}, PAR_BASE = {};
  RAYONS.forEach(function (r) { r.ing.forEach(function (i) { NOMS[i[0]] = i[1]; if (i[2]) FRAIS[i[0]] = true; }); });
  RECETTES.forEach(function (r) { PAR_ID[r.id] = r; });
  BASES.forEach(function (b) { PAR_BASE[b.id] = b; });

  // Ce qui peut en remplacer un autre sans changer la recette.
  var REMPLACE = {
    tomatesboite: [['tomate', 'Pas de tomates en boîte ? Deux ou trois tomates fraîches en dés feront l’affaire.']],
    tomate: [['tomatesboite', 'Pas de tomates fraîches ? Prends celles en boîte.']],
    concentre: [['tomatesboite', 'Pas de concentré ? Mets quelques cuillères de tomates en boîte et un peu moins d’eau.']],
    ail: [['ailpoudre', 'Pas d’ail frais ? Une pincée d’ail en poudre par gousse, ajoutée avec le liquide : il brûle vite dans l’huile.']],
    paprika: [['fume', 'Pas de paprika doux ? Le paprika fumé va très bien, avec un goût de feu de bois.']],
    curry: [['garam', 'Pas de curry ? Mets du garam masala, un peu moins : il est plus fort.']],
    feta: [['chevre', 'Pas de feta ? Le chèvre fait l’affaire.']],
    creme: [['tartiner', 'Pas de crème ? Deux cuillères de fromage à tartiner nature et un peu d’eau.']],
    poulet: [['dinde', 'Pas de poulet ? La dinde se cuit pareil : plus rien de rose.']],
    dinde: [['poulet', 'Pas de dinde ? Le poulet se cuit pareil : plus rien de rose.']],
    saucisse: [['merguez', 'Pas de saucisse ? Des merguez, bien cuites. Ce sera plus relevé.'], ['knacks', 'Pas de saucisse fraîche ? Celles en bocal sont déjà cuites : trois minutes suffisent.']],
    merguez: [['saucisse', 'Pas de merguez ? Une saucisse bien cuite, avec un peu de piment ou de cumin.']],
    knacks: [['saucisse', 'Pas de saucisses en bocal ? Une saucisse fraîche, mais cuis-la à cœur avant.']],
    fume: [['paprika', 'Pas de paprika fumé ? Le doux suffit.']],
    poisson: [['saumon', 'Pas de poisson blanc ? Le saumon se cuit pareil.']],
    chorizo: [['saucisson', 'Pas de chorizo ? Du saucisson, avec un peu de paprika ou de piment.']],
    persil: [['coriandre', 'Pas de persil ? La coriandre fait l’affaire, avec un autre goût.']],
    coriandre: [['persil', 'Pas de coriandre ? Le persil fait l’affaire, avec un autre goût.']],
    herbes: [['thym', 'Pas d’herbes de Provence ? Le thym suffit.'], ['origan', 'Pas d’herbes de Provence ? L’origan suffit.'], ['romarin', 'Pas d’herbes de Provence ? Le romarin suffit.']],
    romarin: [['herbes', 'Pas de romarin ? Mets des herbes de Provence.'], ['thym', 'Pas de romarin ? Mets du thym.']],
    origan: [['herbes', 'Pas d’origan ? Mets des herbes de Provence.'], ['thym', 'Pas d’origan ? Mets du thym.']],
    raselhanout: [['cumin', 'Pas de ras el hanout ? Mets du cumin, et une pincée de cannelle si tu en as.']],
    haricotsrouges: [['haricotsblancs', 'Pas de haricots rouges ? Les blancs font l’affaire.']],
    haricotsblancs: [['haricotsrouges', 'Pas de haricots blancs ? Les rouges font l’affaire.']],
    vinaigre: [['citron', 'Pas de vinaigre ? Mets un peu de jus de citron.']],
    harissa: [['piment', 'Pas de harissa ? Une pincée de piment et un peu d’ail la remplacent.']]
  };

  /* ---------- Mémoire ---------- */
  function lire(cle) { try { var v = JSON.parse(localStorage.getItem(cle)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function garder(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) { /* navigation privée */ } }
  var jai = lire('popote-sac').filter(function (id) { return NOMS[id]; });
  var aime = lire('popote-aime').filter(function (id) { return PAR_ID[id]; });
  var rubrique = 'recettes', tri = '', cherche = '', combien = 8, precedent = null, faites = {}, pers = 1, rayon = RAYONS[0].id;
  try { pers = localStorage.getItem('popote-pers') === '2' ? 2 : 1; } catch (e) { /* 1 personne */ }
  var mix = {};
  try { mix = JSON.parse(localStorage.getItem('popote-mix')) || {}; } catch (e) { /* rien de gardé */ }

  // Mon carnet : une note et le nombre de fois où la recette a été cuisinée.
  var carnet = {};
  try { carnet = JSON.parse(localStorage.getItem('popote-carnet')) || {}; } catch (e) { /* rien de gardé */ }
  function ecrireCarnet(id, f) {
    var c = carnet[id] || (carnet[id] = { n: '', f: 0, d: 0 }); f(c);
    if (!c.n && !c.f) delete carnet[id];
    try { localStorage.setItem('popote-carnet', JSON.stringify(carnet)); } catch (e) { /* navigation privée */ }
  }
  function fois(id) { return carnet[id] ? carnet[id].f : 0; }
  function cuisinee(id) { ecrireCarnet(id, function (c) { c.f++; c.d = Date.now(); }); }

  // Les étapes cochées survivent à une page rechargée en pleine cuisson, puis s'effacent après 6 heures.
  var REPAS = 6 * 3600e3;
  try { faites = JSON.parse(localStorage.getItem('popote-etapes')) || {}; } catch (e) { /* rien de gardé */ }
  function coches(cle) { var f = faites[cle]; return f && Date.now() - f.t < REPAS ? f : (faites[cle] = {}); }
  function cocher(cle, n) {
    var f = coches(cle); f[n] = !f[n]; f.t = Date.now();
    Object.keys(faites).forEach(function (k) { if (!(Date.now() - faites[k].t < REPAS)) delete faites[k]; });
    try { localStorage.setItem('popote-etapes', JSON.stringify(faites)); } catch (e) { /* navigation privée */ }
    return f[n];
  }

  /* ---------- Ce qui est possible ---------- */
  function remplacant(r, id) {
    var l = REMPLACE[id];
    if (!l || jai.indexOf(id) >= 0 || (id === 'tomate' && !r.feu)) return null;
    var emiette = r.etapes.some(function (e) { return /miette/i.test(e.t); }); // une saucisse à émietter doit être crue
    for (var i = 0; i < l.length; i++) {
      var autre = l[i][0];
      if (autre === 'knacks' && emiette) continue;
      // pas de remplacement par un ingrédient que la recette utilise déjà
      if (jai.indexOf(autre) >= 0 && !r.ing.some(function (x) { return x.id === autre; })) return l[i];
    }
    return null;
  }
  function ai(id) { return jai.indexOf(id) >= 0; }
  function a(r, id) { return ai(id) || !!remplacant(r, id); }
  // Les ingrédients qui manquent. Pour un plat « à toutes les sauces », seulement sa base : le reste s'adapte.
  function manque(r) {
    if (r.socle) return r.socle.filter(function (g) { return !g.some(function (i) { return ai(i.id); }); }).map(function (g) { return g[0]; });
    return r.ing.filter(function (i) { return !i.fac && !a(r, i.id); });
  }
  function taille(r) { return r.ing.filter(function (i) { return !i.fac; }).length; }
  RECETTES.forEach(function (r) { r.mots = nu([r.nom, r.origine].concat(r.ing.map(function (i) { return NOMS[i.id]; })).join(' ')); });
  var ANIMAL = 'thon sardines poisson lardons saucisse jambon poulet hache chorizo crevettes maquereau anchois raviolis dinde boeuf porc merguez saumon saucisson knacks corned pate'.split(' ');
  var TRIS = [['', 'Tout'], ['vite', '15 min max']].concat(GENRES.filter(function (g) { return g[0] !== 'sac'; }), [['vege', 'Sans viande ni poisson']]);
  function garde(r) {
    if (rubrique === 'aime') return aime.indexOf(r.id) >= 0 || !!carnet[r.id];
    if (tri === 'vite' ? r.temps > 15 : tri === 'vege' ? r.ing.some(function (i) { return !i.fac && ANIMAL.indexOf(i.id) >= 0; }) : tri && r.genre !== tri) return false;
    return nu(cherche).split(/\s+/).every(function (m) { return r.mots.indexOf(m) >= 0; });
  }
  function classer(l) {
    // le moins à acheter d'abord, puis le plus simple, puis le plus rapide
    return l.map(function (r) { return { r: r, m: jai.length ? manque(r) : [] }; })
      .sort(function (x, y) { return x.m.length - y.m.length || taille(x.r) - taille(y.r) || x.r.temps - y.r.temps; });
  }

  /* ---------- Mon sac ---------- */
  // Un rayon à la fois, ce qu'on a déjà, ou ce que trouve la recherche.
  $('rayons').innerHTML = '<button type="button" data-rayon="mien" hidden><span>Mon sac</span><i></i></button>' + RAYONS.map(function (r) { return '<button type="button" data-rayon="' + r.id + '">' + dessin(r.ing[0][0]) + '<span>' + r.nom + '</span></button>'; }).join('');
  $('tuiles').innerHTML = RAYONS.map(function (r) {
    return r.ing.map(function (i) { return '<button class="tuile" type="button" data-de="' + r.id + '" data-ing="' + i[0] + '"><svg class="dessin" viewBox="4 4 56 56" aria-hidden="true"></svg><span>' + i[1] + '</span></button>'; }).join('');
  }).join('');
  function majRayon() {
    var q = nu($('trouve').value.trim()), n = 0;
    document.querySelectorAll('.tuile').forEach(function (t) {
      t.hidden = q ? nu(NOMS[t.dataset.ing]).indexOf(q) < 0 : rayon === 'mien' ? !ai(t.dataset.ing) : t.dataset.de !== rayon;
      if (t.hidden) return;
      n++;
      // Le dessin n'est posé qu'au moment où il s'affiche : l'ouverture reste légère.
      var s = t.firstChild; if (!s.firstChild) s.innerHTML = window.POPOTE_DESSINS[t.dataset.ing];
    });
    document.querySelectorAll('#rayons button').forEach(function (b) {
      if (!q && b.dataset.rayon === rayon) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    $('rien').hidden = n > 0;
    $('rien').textContent = q ? 'Pas dans la liste. Essaie un autre mot.' : 'Ton sac est vide.';
    $('vider').hidden = !!q || rayon !== 'mien';
    $('vider').textContent = jai.length ? 'Tout vider' : 'Remettre ce que j’avais';
  }
  function basculer(id, depuis) {
    var i = jai.indexOf(id);
    if (i >= 0) jai.splice(i, 1); else jai.push(id);
    garder('popote-sac', jai);
    majSac();
    if (i < 0 && depuis) lancerDans(depuis, id); // après majSac : la casserole n'apparaît qu'au premier ingrédient
  }
  // L'ingrédient touché saute dans la casserole.
  function lancerDans(el, id) {
    if (calme.matches || large.matches || !el.animate) return;
    var d = el.getBoundingClientRect(), c = $('casserole').getBoundingClientRect();
    if (!c.width) return;
    var v = document.createElement('div');
    v.className = 'vole'; v.innerHTML = dessin(id);
    v.style.left = d.left + 'px'; v.style.top = d.top + 'px';
    document.body.appendChild(v);
    var x = c.left + 12 - d.left, y = c.top + 2 - d.top;
    v.animate([
      { transform: 'none' },
      { transform: 'translate(' + x * .55 + 'px,' + (Math.min(0, y) - 46) + 'px) rotate(-80deg)', offset: .45, easing: 'ease-in' },
      { transform: 'translate(' + x + 'px,' + y + 'px) rotate(-190deg) scale(.45)' }
    ], { duration: 430, easing: 'ease-out' }).onfinish = function () { v.remove(); };
  }

  function casserole(liste, feu) {
    var dedans = liste.slice(-3), places = [[16, 9, -12], [34, 3, 6], [51, 10, 16]];
    return '<svg viewBox="0 0 96 96"><g class="vapeur"><path d="M30 6c-5-6 5-9 0-16"/><path d="M46 2c-5-6 5-9 0-16"/><path d="M62 6c-5-6 5-9 0-16"/></g>' + dedans.map(function (id, i) {
      var p = places[dedans.length === 1 ? 1 : i];
      return '<g transform="translate(' + p[0] + ' ' + p[1] + ') rotate(' + p[2] + ' 14 14) scale(.44)">' + window.POPOTE_DESSINS[id] + '</g>';
    }).join('') +
      '<path d="M78 40h15c3 0 3 7 0 7H78z" class="pot-manche"/><path d="M12 34h68v27c0 9-6 14-14 14H26c-8 0-14-5-14-14z" class="pot"/>' +
      '<path d="M68 34h12v27c0 9-6 14-14 14h-9c9-9 12-24 11-41z" class="pot-ombre"/><path d="M8 30h76c2 0 2 7 0 7H8c-2 0-2-7 0-7z" class="pot-bord"/>' +
      '<path d="M21 44c0 9 1 15 4 20" class="pot-reflet"/>' + (feu ? '<path d="M30 91c-7-6 2-9 1-14 6 4 8 10 3 14zM45 92c-9-7 3-10 3-16 7 4 11 11 5 16zM62 91c-7-6 2-9 1-14 6 4 8 10 3 14z" class="flamme"/><path d="M18 94h58" class="grille"/>' : '') + '</svg>';
  }

  function majSac() {
    document.querySelectorAll('.tuile').forEach(function (t) { t.setAttribute('aria-pressed', ai(t.dataset.ing)); });
    var mien = $('rayons').firstChild;
    mien.hidden = !jai.length && !precedent; mien.querySelector('i').textContent = jai.length;
    $('casserole').innerHTML = casserole(jai);
    var n = RECETTES.filter(function (r) { return !manque(r).length; }).length;
    var txt = !jai.length ? 'Remplir avec un sac de base' : !n ? 'Ajoute encore un ingrédient' : n > 1 ? 'Voir mes ' + n + ' recettes' : 'Voir ma recette';
    $('voir').textContent = txt; $('voir').classList.toggle('fantome', !jai.length);
    $('annonce').textContent = jai.length ? txt : '';
    if (jai.length) precedent = null;
    combien = PAR; proposition = null; // la liste se refait quand on l'ouvre
  }
  // Vient d'un calcul : parmi ce qui se garde sans frigo, 10 ingrédients qui ouvrent beaucoup de recettes. À refaire si les recettes changent.
  var SAC = 'pates riz pdt pain oeufs fromage tomatesboite oignon ail bouillon'.split(' ');

  /* ---------- À manger ---------- */
  var PAR = 8;
  $('tris').innerHTML = TRIS.map(function (g) { return '<a href="#' + (g[0] ? 'c=' + g[0] : 'recettes') + '" data-tri="' + g[0] + '">' + g[1] + '</a>'; }).join('');
  function colle(t) { return t.replace(/(\d) (g|ml|l|min)\b/g, '$1\u00a0$2'); } // jamais « 200 » d'un côté et « g » de l'autre
  function duree(n) { return n < 60 ? n + '\u00a0min' : Math.floor(n / 60) + ' h ' + (n % 60 || ''); }
  function minuscule(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function liste(l) { return l.map(function (i) { return minuscule(NOMS[i.id]); }).join(', '); }
  // Le dessin d'un plat : son ingrédient le moins courant, sinon toutes les pâtes auraient la même image.
  var FREQ = {};
  RECETTES.forEach(function (r) { r.ing.forEach(function (i) { if (!i.fac) FREQ[i.id] = (FREQ[i.id] || 0) + 1; }); });
  function vedette(r) { return r.ing.filter(function (i) { return !i.fac; }).sort(function (x, y) { return FREQ[x.id] - FREQ[y.id]; })[0].id; }
  function ligne(x) {
    var r = x.r, info = fois(r.id) ? 'cuisinée ' + fois(r.id) + ' fois' : r.origine;
    if (x.m.length) info = 'il manque ' + (x.m.length > 3 ? x.m.length + ' choses' : liste(x.m));
    return '<li><a class="ligne" href="#r=' + r.id + '">' + rond(vedette(r)) + '<span><b>' + r.nom + '</b><small>' + duree(r.temps) + ' · ' + info + '</small></span></a></li>';
  }
  function rond(id) { return '<span class="medaillon">' + (id ? dessin(id) : G.trait('casserole')) + '</span>'; }
  // Une idée à la fois : ce qu'on peut faire tout de suite, ou un plat selon l'heure.
  var proposition = null, vues = [];
  function proposer() {
    var h = new Date().getHours();
    var m = h >= 5 && h < 11 ? ['matin'] : h >= 11 && h < 15 ? ['pain', 'froid', 'oeufs'] : h >= 15 && h < 18 ? ['sucre'] : ['pates', 'riz', 'patates', 'soupes', 'secs', 'viande', 'oeufs'];
    var l = RECETTES, ok = RECETTES.filter(function (r) { return !manque(r).length; });
    if (jai.length && ok.length) l = ok;
    var heure = l.filter(function (r) { return m.indexOf(r.genre) >= 0 && window.POPOTE_LEGERS.indexOf(r.id) < 0; });
    if (heure.length > 2) l = heure;
    var neuf = l.filter(function (r) { return vues.indexOf(r.id) < 0; });
    if (!neuf.length) { neuf = l.length > 1 ? l.filter(function (r) { return r !== proposition; }) : l; vues = []; } // tout est passé : on recommence
    proposition = neuf[Math.floor(Math.random() * neuf.length)]; vues.push(proposition.id);
  }
  function image(r) {
    var l = r.ing.filter(function (i) { return !i.fac; }).map(function (i) { return i.id; });
    return r.feu ? casserole(l.slice(0, 3), true) : dessin(l[0]);
  }
  var DE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01"/></svg>';
  // Les montagnes et les sapins du hub, derrière la casserole.
  var MONTS = '<div class="monts horizon" aria-hidden="true"><svg viewBox="0 0 520 120" preserveAspectRatio="xMidYMax slice"><path class="h-loin" d="M0 84 70 46l44 26 62-50 58 46 40-20 66 34 60-52 54 40 66-36v86H0z"/><path class="h-milieu" d="M0 100l54-20 60 14 70-28 66 26 60-14 74 20 66-26 70 22v26H0z"/><path class="h-pres" d="M0 120v-10l16-14 8 6 11-20 11 20 8-5 14 12 40 3 14-12 7 5 9-17 9 17 7-4 12 10 170 2 13-12 7 5 11-20 11 20 8-5 13 12 44 2 11-10 6 4 9-16 9 16 7-4 10 9v12z"/></svg></div>';
  function idee() {
    if (!proposition) proposer();
    var r = proposition, m = jai.length ? manque(r) : [];
    return '<div class="idee panneau"><span class="coins"></span>' + MONTS + '<a href="#r=' + r.id + '"><span aria-hidden="true">' + image(r) + '</span><b>' + r.nom + '</b><small>' + duree(r.temps) + (!jai.length ? '' : m.length ? ' · il manque ' + liste(m) : ' · tu as tout') + '</small></a>' +
      '<div><button type="button" class="btn fantome" id="autre">' + DE + 'Au hasard</button><a class="btn" href="#r=' + r.id + '">Voir le plat</a></div></div>';
  }
  // Improviser : on touche une base, la recette se compose avec le sac.
  function majBases() {
    $('t-liste').textContent = 'Improviser';
    $('outils').hidden = true; $('idee').innerHTML = '';
    var l = BASES.map(function (b) { return { b: b, m: jai.length ? manque(b) : [] }; }).sort(function (x, y) { return !!x.m.length - !!y.m.length; });
    $('resultats').innerHTML = '<p class="intro">Touche une base : ta recette se fait toute seule avec ' + (jai.length ? 'ce que tu as.' : 'ce qui va bien dedans.') + '</p><ul class="bases">' + l.map(function (x) {
      return '<li><a class="tuile panneau" href="#b=' + x.b.id + '"' + (x.m.length ? ' data-sans' : '') + '><span class="coins"></span>' + dessin(x.b.socle[0][0].id) + '<span>' + x.b.nom + (x.m.length ? '<small>sans ' + liste(x.m) + '</small>' : '') + '</span></a></li>';
    }).join('') + '</ul>';
  }
  function majListe() {
    var fav = rubrique === 'aime', l = classer(RECETTES.filter(garde)), h = '';
    if (rubrique === 'bases') return majBases();
    if (rubrique === 'partagees') return majPartagees();
    $('t-liste').textContent = fav ? 'À moi' : 'Je mange quoi ?';
    $('outils').hidden = fav;
    document.querySelectorAll('#tris a').forEach(function (b) { if (b.dataset.tri === tri) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $('idee').innerHTML = fav ? '<a class="btn ecrire" href="#ecrire">Écrire une recette</a>' : tri || cherche.trim() ? '' : idee();
    if (fav) l.sort(function (x, y) { return (aime.indexOf(y.r.id) >= 0) - (aime.indexOf(x.r.id) >= 0); });
    if (fav) {
      M.relier();
      var mie = M.toutes();
      if (mie.length) h = '<h3>Mes recettes</h3><ul class="lignes">' + mie.map(function (x) { return lignePerso(x, '#m='); }).join('') + '</ul>' +
        (M.connecte() ? '' : '<p class="sous"><a class="lien" href="../espace/">Connecte-toi</a> pour les retrouver sur tous tes appareils.</p>');
      h += '<h3>Mes plats</h3>';
    }
    if (!l.length) h += '<p class="vide">' + (fav ? 'Les plats que tu aimes ou que tu as cuisinés arrivent ici.' : 'Rien trouvé. <button type="button" class="lien" id="sans-filtre">Tout revoir</button>') + '</p>';
    var groupe = -1;
    l.slice(0, combien).forEach(function (x) {
      var g = Math.min(x.m.length, 2);
      if (jai.length && !fav && g !== groupe) { h += (groupe < 0 ? '' : '</ul>') + '<h3>' + ['Tu as tout', 'Il te manque une chose', 'Avec quelques courses'][g] + '</h3><ul class="lignes">'; groupe = g; }
      else if (groupe < 0) { h += '<ul class="lignes">'; groupe = 9; }
      h += ligne(x);
    });
    if (l.length) h += '</ul>';
    if (fav) h += '<a class="lien vers" href="#partagees">Voir les recettes partagées par les autres</a>';
    if (l.length > combien) h += '<button type="button" id="encore">Voir plus</button>';
    $('resultats').innerHTML = h;
  }

  /* ---------- Les recettes de chacun ----------
     La sienne (#m=), reçue par un lien (#p=), partagée avec tout le monde (#v=). Même fiche que les autres. */
  function propreHTML(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function lignePerso(x, vers) {
    return '<li><a class="ligne" href="' + vers + x.id + '">' + rond(x.ing.map(G.reconnait).filter(Boolean)[0]) + '<span><b>' + propreHTML(x.nom) + '</b><small>' + duree(x.temps) + ' · pour ' + x.pers + (vers === '#v=' ? ' · ' + propreHTML(x.pseudo || 'un membre') : x.pub ? ' · partagée' : '') + '</small></span></a></li>';
  }
  function majPartagees() {
    $('t-liste').textContent = 'Recettes partagées'; $('outils').hidden = true; $('idee').innerHTML = '';
    var pose = function (mot) {
      if (vue === 'fiche' || rubrique !== 'partagees') return;
      var l = M.partagees();
      $('resultats').innerHTML = '<p class="intro">Écrites par des membres de Lost but Free. Je ne les ai pas vérifiées.</p>' + (l.length ? '<ul class="lignes">' + l.map(function (x) { return lignePerso(x, '#v='); }).join('') + '</ul>' : '<p class="vide">' + mot + '</p>') + '<a class="lien vers" href="#aime">Retour à mes recettes</a>';
    };
    vue = 'liste'; pose('Je cherche…');
    M.charger().then(function () { pose('Aucune pour l’instant. La première peut être la tienne.'); }, function () { pose('Impossible de les charger pour l’instant. Réessaie plus tard.'); });
  }
  // Ce que dit l'adresse : la recette, et d'où elle vient.
  function persoIci() {
    var m = location.hash.match(/^#([mpv])=(.+)$/); if (!m) return null;
    var x = m[1] === 'm' ? M.trouver(m[2]) : m[1] === 'p' ? M.duLien(m[2]) : M.partagee(m[2]);
    return x ? { sorte: m[1], x: x, cle: m[1] + '=' + m[2] } : null;
  }
  function platPerso(x) {
    return {
      feu: /casserole|feu|rechaud|bou(s|t|illir)\b|bouillante|cui[st]|cuire|dore|frire|mijot|chauff|grill|poele|revenir|saut/.test(G.nu(x.etapes.join(' '))) ? 1 : 0,
      etapes: x.etapes.map(function (t) { var m = t.match(/(\d+)(?:\s*(?:à|-|ou)\s*\d+)?\s*min/i); return { t: propreHTML(t), m: m && +m[1] <= 180 ? +m[1] : 0 }; }),
      ing: x.ing.map(function (t) { return { id: G.reconnait(t), t: propreHTML(t) }; })
    };
  }
  function majPerso(p) {
    var x = p.x, o = platPerso(x);
    fiche({
      r: { nom: propreHTML(x.nom), origine: p.sorte === 'm' ? 'ma recette' : p.sorte === 'v' ? 'par ' + propreHTML(x.pseudo || 'un membre') : 'reçue par un lien' },
      perso: p, temps: x.temps, feu: o.feu, eau: 0, etapes: o.etapes, ing: o.ing, apres: '', de: p.cle,
      notes: p.sorte === 'm' ? '' : '<p class="note">Je n’ai pas vérifié cette recette. Viande, poisson et œufs : toujours bien cuits.</p>'
    });
  }
  // Le mélange du moment, écrit comme une recette à soi.
  function mixEnRecette(b) {
    var m = mixDe(b), p = platOuvert(), net = function (t) { return t.replace(/<[^>]*>/g, ' ').replace(/\u00a0/g, ' ').replace(/ +/g, ' ').trim(); };
    return Object.assign(M.propre({
      nom: b.nom + (m.pris.length ? ', ' + m.pris.map(function (id) { return minuscule(NOMS[id]); }).join(', ') : ''), temps: p.temps, pers: pers,
      ing: p.ing.map(function (i) { return NOMS[i.id] + ' : ' + net(qt(i.q)); }),
      etapes: p.etapes.map(function (e) { var t = net(tx(e.t, p.feu)); return t + (e.m && !/\d\s*min/.test(t) ? ' (' + e.m + ' min)' : ''); })
    }), { de: 'b=' + b.id + '|' + m.socle.concat(m.pris.slice().sort()).join() + '|' + pers });
  }
  function dejaGardee(de) { return M.toutes().filter(function (x) { return x.de === de; })[0]; }
  // Le cœur d'une recette qui n'est pas du site : il en fait une copie dans « À moi ».
  function garderCopie(x, b) {
    var y = dejaGardee(x.de);
    if (y) M.retirer(y.id); else M.garder(x);
    b.setAttribute('aria-pressed', !y); $('annonce').textContent = y ? 'Retirée de tes recettes' : 'Gardée dans tes recettes';
  }
  function partager(nom, lien, b) {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: nom, text: nom, url: lien }).catch(function () { /* fermé sans envoyer */ }); return; }
    var dire = function (m) { $('annonce').textContent = m; b.dataset.dit = m; setTimeout(function () { delete b.dataset.dit; }, 2200); };
    if (navigator.clipboard) navigator.clipboard.writeText(lien).then(function () { dire('Lien copié'); }, function () { dire('Copie impossible'); }); else dire('Copie impossible');
  }

  /* ---------- Écrire une recette ---------- */
  var BROUILLON = 'popote-brouillon';
  function champs() { return { nom: $('e-nom').value, temps: $('e-temps').value, pers: +$('fiche').querySelector('[data-epers][aria-pressed=true]').dataset.epers, ing: $('e-ing').value, etapes: $('e-etapes').value }; }
  function majEcrire(id) {
    var x = id && M.trouver(id), L = M.LIMITES, v = x || {};
    if (!x) try { v = JSON.parse(localStorage.getItem(BROUILLON)) || {}; } catch (e) { /* page blanche */ }
    var texte = function (t) { return propreHTML(Array.isArray(t) ? t.join('\n') : t || ''); };
    $('fiche').innerHTML = '<div class="haut"><button type="button" class="retour" id="retour">‹ Retour</button></div>' +
      '<h2 tabindex="-1">' + (x ? 'Modifier ma recette' : 'Ma recette') + '</h2><div class="ecrit">' +
      '<label for="e-nom">Son nom</label><input id="e-nom" class="champ" maxlength="' + L.nom + '" autocomplete="off" value="' + texte(v.nom) + '">' +
      '<div class="e-duo"><label for="e-temps">Prête en</label><input id="e-temps" class="champ" type="number" inputmode="numeric" min="1" max="600" value="' + (+v.temps || 15) + '"><span>min</span>' +
      '<div class="pour" role="group" aria-label="Pour combien de personnes">' + [1, 2].map(function (n) { return '<button type="button" data-epers="' + n + '" aria-pressed="' + ((+v.pers || pers) === n) + '">Pour ' + n + '</button>'; }).join('') + '</div></div>' +
      '<label for="e-ing">Ce qu’il faut <small>une chose par ligne</small></label><textarea id="e-ing" class="champ" rows="5" maxlength="1700" placeholder="130 g de pâtes&#10;1 boîte de thon (140 g)">' + texte(v.ing) + '</textarea><div id="e-vus" aria-hidden="true"></div>' +
      '<label for="e-etapes">La recette <small>une étape par ligne</small></label><textarea id="e-etapes" class="champ" rows="6" maxlength="4600" placeholder="Cuis les pâtes 10 min.&#10;Ajoute le thon et mélange.">' + texte(v.etapes) + '</textarea><p class="sous">Écris « 10 min » dans une étape et le minuteur sera prêt.</p>' +
      (M.connecte() ? '<label class="e-pub"><input type="checkbox" id="e-pub"' + (v.pub ? ' checked' : '') + '><span>La partager avec tout le monde<small>' + (M.pseudo() ? 'Signée ' + propreHTML(M.pseudo()) : 'Sans nom') + '. Tu peux la retirer quand tu veux.</small></span></label>' : '') +
      '<p id="e-mot" role="alert"></p>' + (x ? '<button type="button" class="lien" id="e-jeter">Supprimer cette recette</button>' : '') + '</div>' +
      '<div id="lance"><button type="button" class="btn" id="e-garder">Enregistrer</button></div>';
    majVus();
  }
  // Les ingrédients reconnus se dessinent pendant qu'on écrit.
  function majVus() { var vus = {}; $('e-vus').innerHTML = $('e-ing').value.split('\n').map(G.reconnait).filter(function (id) { return id && !vus[id] && (vus[id] = 1); }).slice(0, 12).map(rond).join(''); }
  function enregistrer() {
    var id = (location.hash.match(/^#ecrire=(.+)$/) || [])[1], avant = id && M.trouver(id), v = champs(), x = M.propre(v), mot = $('e-mot');
    if (!x) {
      var c = v.nom.trim().length < 2 ? ['e-nom', 'Il manque son nom.'] : !v.ing.trim() ? ['e-ing', 'Il manque ce qu’il faut dedans.'] : ['e-etapes', 'Il manque les étapes.'];
      mot.textContent = c[1]; $(c[0]).focus(); return;
    }
    var etait = !!(avant && avant.pub), pub = $('e-pub') ? $('e-pub').checked : etait;
    x = M.garder(Object.assign({}, avant, x, { pub: etait }));
    try { if (!avant) localStorage.removeItem(BROUILLON); } catch (e) { /* rien à effacer */ }
    var finir = function () { history.replaceState(null, '', '#m=' + x.id); route(false); };
    if (!$('e-pub') || (!pub && !etait)) return finir();
    $('e-garder').disabled = true; mot.textContent = pub ? 'Je la partage…' : 'Je la retire…';
    (pub ? M.montrer(x) : M.cacher(x)).then(function () { x = M.garder(Object.assign({}, x, { pub: pub })); finir(); }, function () {
      history.replaceState(null, '', '#ecrire=' + x.id);
      if (!$('e-garder')) return;
      $('e-garder').disabled = false; mot.textContent = 'Ta recette est enregistrée, mais ' + (pub ? 'le partage' : 'le retrait') + ' n’a pas marché. Réessaie plus tard, avec du réseau.';
    });
  }

  /* ---------- La fiche ---------- */
  function litres(ml) { return ml < 1000 ? ml + '\u00a0ml' : (ml / 1000).toFixed(1).replace('.', ',') + '\u00a0l'; }
  // Les recettes sont écrites pour 1 ; pour 2, portions.js calcule.
  function lequel(r, i) { var l = window.popoteLequel(r, i); return l ? '<i>' + l.replace(' :', '\u00a0:') + '</i>' : ''; } // quel produit prendre
  function qt(q) { return colle(pers === 2 ? window.popotePourDeux.quantite(q) : q); }
  function tx(t, feu) { return colle(pers === 2 ? window.popotePourDeux.texte(t, feu) : t); }
  // Ce qu'il manque, prêt à envoyer ou à coller dans ses notes.
  function courses(r) {
    return r.nom + ', pour ' + pers + '\n' + manque(r).map(function (i) { var l = window.popoteLequel(r, i); return '- ' + NOMS[i.id] + ' : ' + qt(i.q) + (l ? ' (' + l + ')' : ''); }).join('\n');
  }
  function donnerCourses(r, b) {
    var t = courses(r), dire = function (m) { b.textContent = m; $('annonce').textContent = m; };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ text: t }).catch(function () { /* fermé sans envoyer */ }); return; }
    if (!navigator.clipboard) { dire('Impossible de copier ici'); return; }
    navigator.clipboard.writeText(t).then(function () { dire('Liste copiée'); }, function () { dire('Impossible de copier ici'); });
  }
  var ouverts = {}; // les volets que tu as dépliés
  function volet(id, nom, h) { return '<details class="volet" data-volet="' + id + '"' + (ouverts[id] ? ' open' : '') + '><summary>' + nom + '</summary>' + h + '</details>'; }
  // Ce qu'il faut sortir d'autre, en petits dessins : lu dans les étapes.
  function outils(etapes, feu, n) {
    var l = G.ustensiles(etapes, feu, n);
    return l.length ? '<ul class="outils" aria-label="Ustensiles">' + l.map(function (u) { return '<li><span class="medaillon">' + G.trait(u[0]) + '</span>' + colle(u[1]) + '</li>'; }).join('') + '</ul>' : '';
  }
  // Le même dessin pour toutes les fiches : ce qu'il faut, la recette, un seul gros bouton.
  // o : r (le plat), ing [{ id, q, l, on }], perso (une recette de quelqu'un, ing [{ id, t }]), de (sa marque quand on la garde), apres (sous les ingrédients), temps, feu, eau, etapes, notes, fin
  function fiche(o) {
    var r = o.r, p = o.perso, n = p ? p.x.pers : pers, plus = !p && pers === 2 ? Math.round(o.feu * .2) : 0, eau = !p && pers === 2 ? window.popotePourDeux.eau(o.eau, o.feu) : o.eau; // deux fois plus d'eau met plus longtemps à bouillir
    $('fiche').innerHTML =
      '<div class="haut"><button type="button" class="retour" id="retour">‹ Retour</button>' +
      '<button type="button" class="coeur" id="partager" aria-label="Partager cette recette"><svg viewBox="0 0 24 24"><path d="M12 15V3.500M7.500 7.500 12 3.500l4.500 4M5 12v7.500h14V12" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      (p && p.sorte === 'm' ? '<a class="coeur" href="#ecrire=' + p.x.id + '" aria-label="Modifier ma recette"><svg viewBox="0 0 24 24"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500" stroke-linecap="round" stroke-linejoin="round"/></svg></a>' :
        '<button type="button" class="coeur" id="coeur" aria-pressed="' + (o.de ? !!dejaGardee(o.de) : aime.indexOf(r.id) >= 0) + '" aria-label="Garder dans À moi"><svg viewBox="0 0 24 24"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.500a4.800 4.800 0 0 1 9.500-1.500 4.800 4.800 0 0 1 9.500 1.500c0 3.500-2.500 7-9.500 12z" stroke-linejoin="round"/></svg></button>') + '</div>' +
      '<div class="entete">' + rond(p ? o.ing.map(function (i) { return i.id; }).filter(Boolean)[0] : r.socle ? o.ing[0].id : vedette(r)) + '<div><h2 tabindex="-1">' + r.nom + '</h2><p class="origine">' + duree(o.temps + plus) + (o.feu ? '' : ' · sans gaz') + (eau ? ' · ' + litres(eau) + ' d’eau' : '') + (r.socle ? '' : ' · ' + r.origine) + '</p></div></div>' +
      '<div class="deux"><section><div class="tete"><h3>Ce qu’il te faut</h3>' + (p ? '<span class="pour-n">Pour ' + n + '</span>' : '<div class="pour" role="group" aria-label="Pour combien de personnes">' + [1, 2].map(function (n) { return '<button type="button" data-pers="' + n + '" aria-pressed="' + (pers === n) + '">Pour ' + n + '</button>'; }).join('') + '</div>') + '</div>' +
      '<ul class="besoin">' + o.ing.map(function (i) {
        if (p) return '<li><div>' + (i.id ? dessin(i.id) : '<i class="point"></i>') + '<span><b>' + i.t + '</b></span></div></li>';
        var dedans = dessin(i.id) + '<span><b>' + NOMS[i.id] + '</b>' + qt(i.q) + i.l + (FRAIS[i.id] ? '<i>à cuire le jour de l’achat</i>' : '') + '</span>';
        return '<li>' + (r.socle ? '<div>' + dedans + '</div>' : '<button type="button" data-ing="' + i.id + '" aria-pressed="' + i.on + '">' + dedans + '</button>') + '</li>';
      }).join('') + '</ul>' + o.apres + outils(o.etapes, o.feu, n) + '</section>' +
      '<section><h3>La recette</h3><ol class="etapes">' + o.etapes.map(function (e) { return '<li>' + (p ? colle(e.t) : tx(e.t, o.feu)) + (e.m && !/\d\s*min/.test(e.t) ? ' <b>' + e.m + '\u00a0min</b>' : '') + '</li>'; }).join('') + '</ol>' + o.notes +
      volet('savoir', 'Bon à savoir', (o.feu ? '<p>' + (n === 2 ? 'Pour 2, prends une casserole d’environ 2 litres. Avec une petite d’un litre, ça risque de déborder : fais plutôt deux fois la recette pour 1.' : 'Prévu pour une casserole d’environ 1 litre.') + '</p><p>Le réchaud, c’est toujours dehors. Jamais dans la tente : le gaz brûlé ne se sent pas et peut tuer.</p>' : '') +
        '<p>Une fois prêt, mange-le dans les 2 heures. Sans frigo, ne garde pas de restes : les réchauffer ne suffit pas.</p><p>Cuillère sans précision : une cuillère à soupe. À peu près suffit.</p>') + (o.fin || '') + '</section></div>' +
      '<div id="lance"><button type="button" class="btn" id="cuisiner">Cuisiner</button></div>';
  }
  function majFiche(r) {
    var base = r.ing.filter(function (i) { return !i.fac || a(r, i.id); }), plus = r.ing.filter(function (i) { return i.fac && !a(r, i.id); });
    var c = carnet[r.id] || { n: '', f: 0 };
    fiche({
      r: r, temps: r.temps, feu: r.feu, eau: r.eau, etapes: r.etapes,
      ing: base.map(function (i) { return { id: i.id, q: i.q, l: lequel(r, i), on: a(r, i.id) }; }),
      apres: (jai.length && manque(r).length ? '<button type="button" class="lien" id="courses">Envoyer ma liste de courses</button>' : '') +
        base.map(function (i) { return remplacant(r, i.id); }).filter(Boolean).map(function (x) { return '<p class="note">' + x[1] + '</p>'; }).join('') +
        (plus.length ? '<p class="sous">Encore meilleur avec : ' + plus.map(function (i) { return minuscule(NOMS[i.id]) + ' (' + qt(i.q) + ')'; }).join(', ') + '. Sinon, saute-les dans la recette.</p>' : ''),
      notes: (r.astuce ? '<p class="note">' + tx(r.astuce, r.feu) + '</p>' : '') +
        (window.POPOTE_LEGERS.indexOf(r.id) >= 0 ? '<p class="note">C’est un plat léger. Grosse faim ? Ajoute du pain, un œuf, ou un dessert.</p>' : ''),
      fin: volet('note', c.n ? 'Ma note' : 'Ajouter une note', (c.f ? '<p id="fois">Cuisinée ' + c.f + ' fois, la dernière le ' + new Date(c.d).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' }) + '.</p>' : '') +
        '<textarea id="note" rows="2" maxlength="400" aria-label="Ma note" placeholder="Moins d’eau, plus d’ail…">' + c.n.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</textarea>')
    });
    if (c.n) $('fiche').querySelector('[data-volet=note]').open = true;
  }

  /* ---------- Improviser ----------
     La recette arrive toute faite, avec ce qu'il y a dans le sac. On peut en demander une autre, ou choisir soi-même. */
  function mixDe(b) {
    var m = mix[b.id];
    if (!m || !Array.isArray(m.pris)) m = mix[b.id] = { pris: [], socle: [] };
    m.pris = m.pris.filter(function (id) { return b.choix.some(function (c) { return c.ing.some(function (i) { return i.id === id; }); }); });
    // le choix du socle : ce qu'il a déjà pris, sinon ce qu'il a, sinon le premier
    m.socle = b.socle.map(function (g, n) {
      var x = m.socle && m.socle[n], ids = g.map(function (i) { return i.id; });
      return ids.indexOf(x) >= 0 ? x : ids.filter(ai)[0] || ids[0];
    });
    return m;
  }
  function garderMix(b) { faites['b=' + b.id] = {}; try { localStorage.setItem('popote-mix', JSON.stringify(mix)); } catch (e) { /* navigation privée */ } }
  function prendre(b, id) {
    var m = mixDe(b), i = m.pris.indexOf(id);
    if (i >= 0) m.pris.splice(i, 1);
    else {
      var c = b.choix.filter(function (x) { return x.ing.some(function (y) { return y.id === id; }); })[0];
      var deja = m.pris.filter(function (p) { return c.ing.some(function (y) { return y.id === p; }); });
      if (deja.length >= c.max) m.pris.splice(m.pris.indexOf(deja[0]), 1); // le plus ancien laisse sa place
      m.pris.push(id);
    }
    garderMix(b);
  }
  function composer(b) {
    var m = mixDe(b), avant = m.pris.slice().sort().join();
    var aMoi = b.choix.some(function (c) { return c.ing.some(function (i) { return ai(i.id); }); });
    if (jai.length) m.socle = b.socle.map(function (g, n) { var l = g.map(function (i) { return i.id; }); return ai(m.socle[n]) ? m.socle[n] : l.filter(ai)[0] || m.socle[n]; });
    for (var essai = 0; essai < 12; essai++) {
      var pris = [];
      if (!aMoi) pris = b.classiques[Math.floor(Math.random() * b.classiques.length)].ing.slice(); // rien à lui dedans : un mélange connu
      else b.choix.forEach(function (c) {
        if (pris.length && Math.random() < .35) return; // peu de choses, c'est mieux
        var l = c.ing.map(function (i) { return i.id; }).filter(ai);
        var n = 1 + Math.floor(Math.random() * Math.min(c.max, 2));
        while (n && l.length) {
          var id = l.splice(Math.floor(Math.random() * l.length), 1)[0];
          if (pris.concat(m.socle).some(function (p) { return window.popoteFaches(p, id); })) continue;
          pris.push(id); n--;
        }
      });
      m.pris = pris;
      if (pris.slice().sort().join() !== avant) break;
    }
    garderMix(b);
  }
  // En arrivant : une recette prête, sans rien qu'il n'ait pas si son sac est rempli.
  function preparer(b) {
    var m = mixDe(b), aMoi = b.choix.some(function (c) { return c.ing.some(function (i) { return ai(i.id); }); });
    if (!m.pris.length || (aMoi && !m.pris.every(ai))) composer(b);
  }
  function majBase(b) {
    var m = mixDe(b), x = window.popoteComposer(b, m.pris, m.socle), tous = [].concat.apply([], b.socle.concat(b.choix.map(function (c) { return c.ing; })));
    var puce = function (i, on, attr) { return '<button type="button" ' + attr + '="' + i.id + '" aria-pressed="' + on + '">' + NOMS[i.id] + '</button>'; };
    var choix = b.socle.map(function (g, n) { return g.length < 2 ? '' : '<h4>La base</h4><div class="puces">' + g.map(function (i) { return puce(i, m.socle[n] === i.id, 'data-socle="' + n + '" data-id'); }).join('') + '</div>'; }).join('') +
      b.choix.map(function (c) {
        var l = c.ing.filter(function (i) { return !jai.length || ai(i.id) || m.pris.indexOf(i.id) >= 0; });
        return l.length ? '<h4>' + c.nom + (c.max > 1 ? ', ' + c.max + ' au plus' : '') + '</h4><div class="puces">' + l.map(function (i) { return puce(i, m.pris.indexOf(i.id) >= 0, 'data-mix'); }).join('') + '</div>' : '';
      }).join('');
    fiche({
      r: b, temps: x.temps, feu: x.feu, eau: x.eau, etapes: x.etapes, notes: '', de: mixEnRecette(b).de,
      ing: m.socle.concat(m.pris).map(function (id) { var i = tous.filter(function (t) { return t.id === id; })[0]; return { id: id, q: i.q, l: lequel(null, i) }; }),
      apres: '<button type="button" class="btn fantome" id="compose">' + DE + 'Autre mélange</button>' + volet('choix', 'Choisir moi-même', choix)
    });
  }

  /* ---------- Le minuteur ---------- */
  var fin = 0, tic = 0, son = null, verrou = null, sonne = 0;
  function bip() {
    if (navigator.vibrate) navigator.vibrate([300, 150, 300]);
    if (!son) return;
    [0, .28, .56].forEach(function (d) {
      var o = son.createOscillator(), g = son.createGain(), t = son.currentTime + d;
      o.frequency.value = 1050; o.connect(g); g.connect(son.destination);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
      o.start(t); o.stop(t + .24);
    });
  }
  // L'écran reste allumé pendant le minuteur, sinon le téléphone l'endort et rien ne sonne.
  function eveille() {
    if (!navigator.wakeLock || (!fin && !ouvert()) || document.hidden || (verrou && !verrou.released)) return;
    navigator.wakeLock.request('screen').then(function (v) { if (fin || ouvert()) verrou = v; else v.release(); }).catch(function () { /* batterie faible */ });
  }
  function battre() {
    var s = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
    $('min-temps').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
    if (s) return;
    if (!sonne) { $('minuteur').classList.add('fini'); $('min-nom').textContent = 'C’est prêt, regarde ta casserole !'; $('min-stop').textContent = 'OK'; $('annonce').textContent = 'Minuteur terminé'; }
    if (sonne % 3 === 0 && sonne < 60) bip();
    sonne++;
  }
  function noter(nom) { try { if (fin) localStorage.setItem('popote-minuteur', JSON.stringify({ fin: fin, nom: nom })); else localStorage.removeItem('popote-minuteur'); } catch (e) { /* navigation privée */ } }
  function lancer(min, nom) {
    try { son = son || new (window.AudioContext || window.webkitAudioContext)(); if (son.state === 'suspended') son.resume(); } catch (e) { son = null; }
    clearInterval(tic); sonne = 0; fin = Date.now() + min * 60000; noter(nom);
    montrer(nom); eveille();
  }
  function montrer(nom) {
    $('minuteur').classList.remove('fini'); $('min-nom').textContent = nom; $('min-stop').textContent = 'Arrêter';
    $('minuteur').hidden = false; document.body.classList.add('minute');
    battre(); tic = setInterval(battre, 1000);
  }
  $('min-stop').onclick = function () {
    clearInterval(tic); fin = 0; noter(); $('minuteur').hidden = true; document.body.classList.remove('minute');
    if (verrou && !ouvert()) { verrou.release(); verrou = null; }
  };
  document.addEventListener('visibilitychange', function () { if (!document.hidden && ouvert()) eveille(); if (!document.hidden && fin) { battre(); eveille(); } });

  // La page a été rechargée pendant que ça cuisait : le minuteur reprend où il en était.
  try { var reste = JSON.parse(localStorage.getItem('popote-minuteur')); if (reste && Date.now() - reste.fin < 600000) { fin = reste.fin; montrer(reste.nom); eveille(); } } catch (e) { /* rien à reprendre */ }

  /* ---------- Le mode cuisine ----------
     Une étape à la fois, en grand. Le bouton retour du téléphone le ferme, une page rechargée le rouvre. */
  var plat = null, pas = 0;
  function ouvert() { return $('cuisine').open; }
  function platOuvert() {
    var h = location.hash, r = PAR_ID[(h.match(/^#r=(.+)$/) || [])[1]], b = PAR_BASE[(h.match(/^#b=(.+)$/) || [])[1]];
    if (r) return { cle: r.id, id: r.id, nom: r.nom, feu: r.feu, etapes: r.etapes, ing: r.ing.filter(function (i) { return !i.fac || a(r, i.id); }).map(function (i) { return { id: i.id, q: i.q, l: lequel(r, i) }; }) };
    var p = !b && persoIci();
    if (p) { var o = platPerso(p.x); return { cle: p.cle, nom: propreHTML(p.x.nom), pers: p.x.pers, perso: true, feu: o.feu, etapes: o.etapes, ing: o.ing }; }
    if (!b) return null;
    var m = mixDe(b), x = window.popoteComposer(b, m.pris, m.socle), tous = [].concat.apply([], b.socle.concat(b.choix.map(function (c) { return c.ing; })));
    return { cle: 'b=' + b.id, nom: b.nom, temps: x.temps, feu: x.feu, etapes: x.etapes, ing: m.socle.concat(m.pris).map(function (id) { var i = tous.filter(function (t) { return t.id === id; })[0]; return { id: id, q: i.q, l: lequel(null, i) }; }) };
  }
  // Les ingrédients qui entrent en jeu à cette étape, la première fois qu'elle les nomme.
  function entrent(k) {
    return plat.ing.filter(function (i) { return i.id && G.voit(i.id, plat.etapes[k].t) && !plat.etapes.slice(0, k).some(function (e) { return G.voit(i.id, e.t); }); });
  }
  // pas : 0 = tout sortir, 1 à n = les étapes, n + 1 = à table
  function montrerPas() {
    var n = plat.etapes.length, e = plat.etapes[pas - 1], f = e && plat.feu && G.feu(e.t), l = e ? entrent(pas - 1) : [], h;
    $('c-nom').innerHTML = plat.nom + ', pour ' + (plat.pers || pers);
    $('c-traits').innerHTML = plat.etapes.map(function (x, k) { return '<i class="' + (k < pas - 1 ? 'fait' : k === pas - 1 ? 'ici' : '') + '"></i>'; }).join('');
    if (!pas) h = '<p class="c-n">D’abord</p><p class="c-t">Sors tout ce qu’il te faut.</p><ul class="c-ing">' + plat.ing.map(function (i) { return '<li>' + (i.id ? dessin(i.id) : '<i class="point"></i>') + '<span><b>' + (plat.perso ? i.t + '</b>' : NOMS[i.id] + '</b>' + qt(i.q) + i.l) + '</span></li>'; }).join('') + '</ul>' + outils(plat.etapes, plat.feu, plat.pers || pers) + (plat.feu ? '<p class="c-mot">Le réchaud dehors, jamais dans la tente.</p>' : '');
    else if (e) h = '<p class="c-n">Étape ' + pas + ' sur ' + n + (f ? '<span class="c-feu ' + f[0] + '">' + G.trait('feu') + f[1] + '</span>' : '') + '</p><p class="c-t">' + (plat.perso ? colle(e.t) : tx(e.t, plat.feu)) + '</p>' +
      (l.length ? '<ul class="c-avec">' + l.map(function (i) { return '<li>' + dessin(i.id) + '<span>' + (plat.perso ? i.t : '<b>' + NOMS[i.id] + '</b> ' + qt(i.q)) + '</span></li>'; }).join('') + '</ul>' : '') + (e.m ? '<button type="button" class="btn" data-min="' + e.m + '" data-n="' + (pas - 1) + '">Lancer ' + e.m + ' min</button>' : '');
    else h = '<div class="c-fin"><span aria-hidden="true">' + casserole(plat.ing.map(function (i) { return i.id; }).filter(Boolean).slice(0, 3)) + '</span><p class="c-t">C’est prêt, bon appétit !</p><p>' + (plat.feu ? 'Ferme le gaz. ' : '') + 'Mange-le dans les 2 heures, sans garder de restes.</p></div>';
    $('c-etape').innerHTML = h; $('c-etape').scrollTop = 0;
    $('c-avant').disabled = !pas;
    $('c-apres').textContent = !pas ? 'C’est parti' : pas < n ? 'Fait, la suite ›' : pas === n ? 'Fait, à table !' : 'Terminer';
  }
  function cuisiner() {
    plat = platOuvert(); if (!plat) return;
    var f = coches(plat.cle), k = 0;
    while (k < plat.etapes.length && f[k]) k++;
    pas = !k ? 0 : k >= plat.etapes.length ? 0 : k + 1; // on reprend à la première étape pas encore faite
    $('cuisine').insertBefore($('minuteur'), $('cuisine').querySelector('.c-bas'));
    montrerPas(); $('cuisine').showModal(); $('c-etape').focus(); eveille();
  }
  function quitter() {
    if (!ouvert()) return;
    $('cuisine').close(); document.body.insertBefore($('minuteur'), $('barre'));
    if (!fin && verrou) { verrou.release(); verrou = null; }
    route(true);
    var b = $('fiche').querySelector('#cuisiner'); if (b) b.focus({ preventScroll: true });
  }
  $('cuisine').addEventListener('cancel', function (e) { e.preventDefault(); history.back(); });
  $('c-fermer').onclick = function () { history.back(); };
  $('c-avant').onclick = function () { if (pas) { pas--; montrerPas(); $('c-etape').focus(); } };
  $('c-apres').onclick = function () {
    var n = plat.etapes.length;
    if (pas > n) { if (plat.id) { cuisinee(plat.id); $('annonce').textContent = 'Ajouté à tes plats'; } delete faites[plat.cle]; majListe(); history.back(); return; }
    if (pas && !coches(plat.cle)[pas - 1]) cocher(plat.cle, pas - 1);
    pas++; montrerPas(); $('c-etape').focus();
  };
  window.addEventListener('popstate', function (e) { if (e.state && e.state.cuisine) { if (!ouvert()) cuisiner(); } else quitter(); });

  /* ---------- Où on est ---------- */
  var defile = { sac: 0, recettes: 0, bases: 0, aime: 0, partagees: 0 }, vue = 'sac', vientDeListe = false, demandee = false;
  function cadre() { return document.scrollingElement; }
  function route(premier) {
    var h = location.hash.slice(1), m = h.match(/^r=(.+)$/), r = m && PAR_ID[m[1]];
    var mb = h.match(/^b=(.+)$/), ba = mb && PAR_BASE[mb[1]];
    var mc = h.match(/^c=(.+)$/), g = mc && TRIS.some(function (x) { return x[0] === mc[1]; }) ? mc[1] : '';
    if (mc) h = 'recettes';
    var p = persoIci(), ecrit = h.match(/^ecrire(?:=(.+))?$/);
    if (!p && /^v=/.test(h) && !demandee) { // une adresse partagée ouverte directement : on la cherche d'abord
      demandee = true; M.charger().then(function () { route(premier); }, function () { route(premier); }); return;
    }
    if (!p && /^[mpv]=/.test(h)) { $('annonce').textContent = 'Recette introuvable'; h = h[0] === 'v' ? 'partagees' : 'aime'; }
    if (p || ecrit) rubrique = p && p.sorte === 'v' ? 'partagees' : 'aime';
    var nv = r || ba || p || ecrit ? 'fiche' : /^(recettes|bases|aime|partagees)$/.test(h) ? 'liste' : 'sac';
    if (vue !== 'fiche') defile[vue === 'liste' ? rubrique : 'sac'] = cadre().scrollTop;
    var avant = rubrique + tri;
    if (nv === 'liste') rubrique = h; else if (ba) rubrique = 'bases'; else if (r && /bases|partagees/.test(rubrique)) rubrique = 'recettes';
    if (nv === 'liste' && h === 'recettes') tri = g;
    if (rubrique + tri !== avant) { combien = PAR; if (nv === 'liste') defile[rubrique] = 0; }
    if (nv === 'liste') majListe();
    if (ba && !(premier === true && mix[ba.id])) preparer(ba); // page rechargée ou cuisine fermée : on garde la recette en cours
    vientDeListe = nv === 'fiche' && !premier;
    if (r) majFiche(r); else if (ba) majBase(ba); else if (p) majPerso(p); else if (ecrit) majEcrire(ecrit[1]);
    if (r || ba || p) document.title = (r || ba || p.x).nom + ' · Lost in Sauce'; else document.title = 'Lost in Sauce · Lost but Free';
    if (nv === 'sac') majRayon();
    vue = nv; document.body.dataset.vue = nv;
    cadre().scrollTop = nv === 'fiche' ? 0 : defile[nv === 'sac' ? 'sac' : rubrique];
    document.querySelectorAll('#onglets a').forEach(function (o) { if (o.dataset.onglet === (nv === 'sac' ? 'sac' : rubrique === 'partagees' ? 'aime' : rubrique)) o.setAttribute('aria-current', 'page'); else o.removeAttribute('aria-current'); });
    if (premier === true) return;
    var t = nv === 'fiche' ? $('fiche').querySelector('h2') : nv === 'liste' ? $('t-liste') : null;
    if (t) t.focus({ preventScroll: true });
    voirPuce('tris');
  }
  window.addEventListener('hashchange', function () { route(false); });

  function choisirPers(n) {
    pers = n;
    try { localStorage.setItem('popote-pers', n); } catch (e) { /* navigation privée */ }
    var h = location.hash.match(/^#([rb])=(.+)$/);
    if (h && h[1] === 'r' && PAR_ID[h[2]]) majFiche(PAR_ID[h[2]]); else if (h && h[1] === 'b' && PAR_BASE[h[2]]) majBase(PAR_BASE[h[2]]);
  }

  /* ---------- Le menu ----------
     Le même que sur le hub : tous les espaces et tous les boutons, au même endroit. */
  (function () {
    var menu = $('menu'), burger = $('burger'), voile = $('voile');
    function trait(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
    var SOLEIL = trait('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M2.500 12h2M19.500 12h2M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>');
    var LUNE = trait('<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>');
    function case_(nom, dedans, o) {
      var e = document.createElement(o.href ? 'a' : 'button');
      if (o.href) e.href = o.href; else e.type = 'button';
      if (o.dehors) { e.target = '_blank'; e.rel = 'noopener'; }
      e.innerHTML = dedans + '<span>' + nom + '</span>';
      if (o.clic) e.onclick = function () { o.clic(e); };
      menu.appendChild(e);
      return e;
    }
    var espaces = [].slice.call(LBFTheme.espaces().children).map(function (a) { // Lost but Free, Lost in Frames, Lost in Waves : mêmes adresses que le bas de page
      var i = a.querySelector('img'); i.width = i.height = 30; return a;
    });
    menu.appendChild(espaces[0]);
    case_('Bivouac88', '<img src="../images/logo-entete.webp" alt="" width="30" height="30">', { href: '../bivouac88/resume.html' });
    menu.appendChild(espaces[1]); menu.appendChild(espaces[2]);
    case_('Mon espace', trait('<circle cx="12" cy="8.500" r="3.600"/><path d="M4.800 20c1.200-3.600 4-5.400 7.200-5.400s6 1.800 7.200 5.400"/>'), { href: '../espace/' });
    case_('Réglages', LBFTheme.roue, { clic: function () { ouvrir(false); LBFTheme.ouvrir(); } });
    case_('Soutenir', trait('<path d="M12 19.500C7 16 4 13 4 9.300A4.200 4.200 0 0 1 12 7.500a4.200 4.200 0 0 1 8 1.800C20 13 17 16 12 19.500z"/>'), { href: document.querySelector('.pied-liens a').href, dehors: true });
    case_('Partager', trait('<path d="M13.500 5.500 20.500 12l-7 6.500v-4C8.500 14.500 5.500 16 3.500 19c.5-5.500 4-9 10-9.500z"/>'), { clic: function (e) {
      var t = e.querySelector('span'), dire = function (m) { t.textContent = m; $('annonce').textContent = m; setTimeout(function () { t.textContent = 'Partager'; }, 2000); };
      if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(function () { /* fermé sans envoyer */ });
      else if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { dire('Lien copié'); }, function () { dire('Copie impossible'); });
      else dire('Copie impossible');
    } });
    var ton = case_('', '', { clic: LBFTheme.basculer });
    function majTon() { var nuit = document.documentElement.dataset.theme !== 'light'; ton.innerHTML = (nuit ? SOLEIL : LUNE) + '<span>' + (nuit ? 'Mode jour' : 'Mode nuit') + '</span>'; }
    majTon(); window.addEventListener('lbf:theme', majTon);

    function ouvrir(oui) {
      menu.hidden = voile.hidden = !oui;
      if (oui) voile.style.top = Math.max(0, $('tete').getBoundingClientRect().bottom) + 'px';
      document.body.classList.toggle('menu-ouvert', oui);
      burger.setAttribute('aria-expanded', oui); burger.setAttribute('aria-label', oui ? 'Fermer le menu' : 'Ouvrir le menu');
    }
    burger.onclick = function () { ouvrir(menu.hidden); };
    voile.onclick = function () { ouvrir(false); };
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) ouvrir(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { ouvrir(false); burger.focus(); } });
    document.addEventListener('focusin', function (e) { if (!menu.hidden && !$('tete').contains(e.target)) ouvrir(false); });
    window.addEventListener('hashchange', function () { ouvrir(false); });
  })();

  /* ---------- Les gestes ---------- */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button, a'); if (!b) return;
    var r = PAR_ID[(location.hash.match(/^#r=(.+)$/) || [])[1]];
    var ba = PAR_BASE[(location.hash.match(/^#b=(.+)$/) || [])[1]];
    if (b.dataset.ing && b.classList.contains('tuile')) basculer(b.dataset.ing, b);
    else if (b.id === 'voir' && !jai.length) { ev.preventDefault(); jai = SAC.slice(); garder('popote-sac', jai); rayon = 'mien'; $('trouve').value = ''; majSac(); majRayon(); voirPuce('rayons'); cadre().scrollTop = 0; $('annonce').textContent = 'Sac rempli. ' + $('voir').textContent; }
    else if (b.dataset.rayon) { $('trouve').value = ''; rayon = b.dataset.rayon; majRayon(); voirPuce('rayons'); if ($('tuiles').getBoundingClientRect().top < 0) $('rayons').scrollIntoView({ block: 'start' }); }
    else if (b.id === 'autre') { proposer(); $('idee').innerHTML = idee(); $('autre').focus({ preventScroll: true }); $('annonce').textContent = proposition.nom; }
    else if (b.id === 'encore') { var der = combien; combien += PAR; majListe(); var sv = $('resultats').querySelectorAll('.ligne')[der]; if (sv) sv.focus({ preventScroll: true }); }
    else if (b.dataset.pers) {
      choisirPers(+b.dataset.pers);
      $('fiche').querySelector('[data-pers="' + pers + '"]').focus({ preventScroll: true });
      $('annonce').textContent = 'Quantités pour ' + pers;
    }
    else if (b.id === 'sans-filtre') { cherche = $('cherche').value = ''; if (tri) location.hash = 'recettes'; else majListe(); }
    else if (b.id === 'cuisiner') { history.pushState({ cuisine: 1 }, ''); cuisiner(); }
    else if (b.id === 'courses' && r) donnerCourses(r, b);
    else if (b.id === 'retour') { if (vientDeListe) history.back(); else location.hash = rubrique === 'recettes' && tri ? 'c=' + tri : rubrique; }
    else if (b.id === 'partager') { var pp = persoIci(), base = location.href.split('#')[0], lien = r ? 'r=' + r.id : pp && pp.sorte === 'v' ? 'v=' + pp.x.id : 'p=' + M.enLien(ba ? mixEnRecette(ba) : pp.x); partager((r || (ba ? mixEnRecette(ba) : pp.x)).nom, base + '#' + lien, b); }
    else if (b.dataset.epers) { $('fiche').querySelectorAll('[data-epers]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); brouillon(); }
    else if (b.id === 'e-garder') enregistrer();
    else if (b.id === 'e-jeter') { if (b.dataset.sur) { M.retirer(location.hash.slice(8)); location.hash = 'aime'; } else { b.dataset.sur = 1; b.textContent = 'Toucher encore pour supprimer'; } }
    else if (b.id === 'coeur' && !r) { var q = persoIci(); garderCopie(ba ? mixEnRecette(ba) : Object.assign(M.propre(q.x), { de: q.cle }), b); }
    else if (b.id === 'coeur' && r) {
      var i = aime.indexOf(r.id); if (i >= 0) aime.splice(i, 1); else aime.push(r.id);
      garder('popote-aime', aime); b.setAttribute('aria-pressed', i < 0); majListe();
    } else if (b.dataset.min) lancer(+b.dataset.min, (r || ba || persoIci().x).nom + ', étape ' + (+b.dataset.n + 1));
    else if (ba && (b.dataset.mix || b.dataset.socle || b.id === 'compose')) {
      var haut = b.getBoundingClientRect().top, cle = b.id ? '#' + b.id : b.dataset.mix ? '[data-mix=' + b.dataset.mix + ']' : '[data-id=' + b.dataset.id + ']';
      if (b.dataset.mix) prendre(ba, b.dataset.mix);
      else if (b.dataset.socle) { mixDe(ba).socle[b.dataset.socle] = b.dataset.id; garderMix(ba); }
      else composer(ba);
      majBase(ba);
      var ici = $('fiche').querySelector(cle); // le bouton touché reste sous le doigt
      if (ici) { ici.focus({ preventScroll: true }); cadre().scrollTop += ici.getBoundingClientRect().top - haut; }
      $('annonce').textContent = [].map.call($('fiche').querySelectorAll('.besoin b'), function (x) { return x.textContent; }).join(', ');
    }
    else if (b.dataset.ing && r) {
      var id = b.dataset.ing; basculer(id); majFiche(r);
      var n = $('fiche').querySelector('[data-ing="' + id + '"]'); if (n) n.focus({ preventScroll: true });
    }
  });
  function brouillon() { if (location.hash === '#ecrire') try { localStorage.setItem(BROUILLON, JSON.stringify(champs())); } catch (e) { /* navigation privée */ } }
  $('fiche').addEventListener('input', function (e) {
    if (/^e-/.test(e.target.id)) { $('e-mot').textContent = ''; if (e.target.id === 'e-ing') majVus(); return brouillon(); }
    var r = e.target.id === 'note' && PAR_ID[location.hash.slice(3)]; if (!r) return;
    var t = e.target.value; ecrireCarnet(r.id, function (c) { c.n = t.trim() ? t : ''; });
  });
  $('trouve').oninput = majRayon;
  $('cherche').oninput = function () { cherche = this.value; combien = PAR; majListe(); };
  document.addEventListener('toggle', function (e) { // les volets se rappellent, la fiche étant réécrite à chaque choix
    var v = e.target.dataset && e.target.dataset.volet; if (!v || !e.target.isConnected) return;
    ouverts[v] = e.target.open;
  }, true);
  $('vider').onclick = function () {
    if (jai.length) { precedent = jai; jai = []; } else { jai = precedent || []; }
    garder('popote-sac', jai); majSac(); majRayon();
  };

  // Le bouton choisi reste visible dans une rangée qui défile.
  function voirPuce(id) {
    var p = $(id), b = p.querySelector('[aria-current]');
    if (b) p.scrollTo({ left: b.offsetLeft - (p.clientWidth - b.offsetWidth) / 2, behavior: calme.matches ? 'auto' : 'smooth' });
  }

  M.ecouter(function () { if (vue === 'liste' && rubrique === 'aime') majListe(); });
  majSac(); majRayon(); route(true); voirPuce('tris');
  if (history.state && history.state.cuisine) cuisiner(); // rechargée en pleine cuisine
  // Une nouvelle version vient d'arriver : on la montre tout de suite, sauf si on a déjà commencé à toucher la page.
  var touche = false;
  ['pointerdown', 'keydown'].forEach(function (n) { addEventListener(n, function () { touche = true; }, { once: true, passive: true }); });
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', function () { if (!touche) location.reload(); });
  if ('serviceWorker' in navigator && /^https:|localhost/.test(location.href)) navigator.serviceWorker.register('sw.js').catch(function () { /* sans réseau la prochaine fois */ });
})();
