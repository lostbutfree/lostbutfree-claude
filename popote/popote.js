/* Lost in Sauce : ce que j'ai -> ce que je peux manger. Tout reste sur l'appareil. */
(function () {
  'use strict';
  var RAYONS = window.POPOTE_RAYONS, RECETTES = window.POPOTE_RECETTES, GENRES = window.POPOTE_GENRES, BASES = window.POPOTE_BASES;
  var dessin = window.popoteDessin;
  var $ = function (id) { return document.getElementById(id); };
  var calme = matchMedia('(prefers-reduced-motion: reduce)');
  var large = matchMedia('(min-width: 1000px)');
  function nu(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, "'"); }

  var NOMS = {}, FRAIS = {}, PAR_ID = {}, PAR_BASE = {};
  RAYONS.forEach(function (r) { r.ing.forEach(function (i) { NOMS[i[0]] = i[1]; if (i[2]) FRAIS[i[0]] = true; }); });
  RECETTES.forEach(function (r) { PAR_ID[r.id] = r; });
  BASES.forEach(function (b) { PAR_BASE[b.id] = b; });

  // Ce qui peut en remplacer un autre sans changer la recette.
  var REMPLACE = {
    tomatesboite: [['tomate', 'Pas de tomates en boîte ? Deux ou trois tomates fraîches en dés feront l’affaire.']],
    tomate: [['tomatesboite', 'Pas de tomates fraîches ? Prends celles en boîte.']],
    concentre: [['tomatesboite', 'Pas de concentré ? Mets quelques cuillères de tomates en boîte et un peu moins d’eau.']],
    persil: [['coriandre', 'Pas de persil ? La coriandre fait l’affaire, avec un autre goût.']],
    coriandre: [['persil', 'Pas de coriandre ? Le persil fait l’affaire, avec un autre goût.']],
    herbes: [['thym', 'Pas d’herbes de Provence ? Le thym suffit.'], ['origan', 'Pas d’herbes de Provence ? L’origan suffit.']],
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
  var rubrique = 'recettes', filtres = {}, genre = '', avec = '', cherche = '', precedent = null, faites = {},  pers = 1, rayon = RAYONS[0].id, etat = '', page = 0, perso = 'aime';
  try { pers = localStorage.getItem('popote-pers') === '2' ? 2 : 1; } catch (e) { /* 1 personne */ }
  var mix = {}, pourTout = {};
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
    for (var i = 0; i < l.length; i++) {
      var autre = l[i][0];
      // pas de remplacement par un ingrédient que la recette utilise déjà
      if (jai.indexOf(autre) >= 0 && !r.ing.some(function (x) { return x.id === autre; })) return l[i];
    }
    return null;
  }
  function a(r, id) { return jai.indexOf(id) >= 0 || !!remplacant(r, id); }
  function manque(r) { return r.ing.filter(function (i) { return !i.fac && !a(r, i.id); }); }
  function taille(r) { return r.ing.filter(function (i) { return !i.fac; }).length; }
  RECETTES.forEach(function (r) { r.mots = nu([r.nom, r.origine].concat(r.ing.map(function (i) { return NOMS[i.id]; })).join(' ')); });
  function contient(r, id) { return r.ing.some(function (i) { return i.id === id && !i.fac; }); }
  function dans(r, g) { return g === 'sac' ? r.fond : r.genre === g; } // « Fond de sacoche » reprend des plats des autres catégories
  var ANIMAL = 'thon sardines poisson lardons saucisse jambon poulet hache chorizo crevettes maquereau anchois raviolis'.split(' ');
  function garde(r) {
    if (rubrique === 'aime') return perso === 'aime' ? aime.indexOf(r.id) >= 0 : !!carnet[r.id];
    return (!filtres.peu || taille(r) <= 3) && (!filtres.vite || r.temps <= 15) && (!filtres.gaz || !r.feu) && (!genre || dans(r, genre)) && (!filtres.vege || !r.ing.some(function (i) { return !i.fac && ANIMAL.indexOf(i.id) >= 0; })) && (!avec || contient(r, avec)) &&
      nu(cherche).split(/\s+/).every(function (m) { return r.mots.indexOf(m) >= 0; });
  }
  function filtre() { return !!(genre || avec || cherche.trim() || filtres.peu || filtres.vite || filtres.gaz || filtres.vege); }
  function classer(l) {
    // le moins à acheter d'abord, puis le plus simple, puis le plus rapide
    return l.map(function (r) { return { r: r, m: manque(r) }; })
      .sort(function (x, y) { return x.m.length - y.m.length || taille(x.r) - taille(y.r) || x.r.temps - y.r.temps; });
  }

  /* ---------- Les sacoches ---------- */
  // Un seul rayon à la fois, ou les ingrédients trouvés par la recherche.
  $('rayons').innerHTML = RAYONS.map(function (r) { return '<button type="button" data-rayon="' + r.id + '">' + dessin(r.ing[0][0]) + '<span>' + r.nom + '</span><i></i></button>'; }).join('');
  $('tuiles').innerHTML = RAYONS.map(function (r) {
    return '<section class="rayon" data-de="' + r.id + '" aria-label="' + r.nom + '"><div class="grille">' +
      r.ing.map(function (i) { return '<button class="tuile" type="button" data-ing="' + i[0] + '"><svg class="dessin" viewBox="4 4 56 56" aria-hidden="true"></svg><span>' + i[1] + '</span></button>'; }).join('') + '</div></section>';
  }).join('');
  // Le dessin n'est posé qu'au moment où son rayon s'affiche : l'ouverture reste légère.
  function peindre() {
    document.querySelectorAll('.rayon:not([hidden]) .tuile:not([hidden]) > .dessin:empty').forEach(function (s) { s.innerHTML = window.POPOTE_DESSINS[s.parentNode.dataset.ing]; });
  }
  function majRayon() {
    var q = nu($('trouve').value.trim()), n = 0, i = RAYONS.findIndex(function (r) { return r.id === rayon; }), suite = RAYONS[i + 1];
    document.querySelectorAll('.tuile').forEach(function (t) { t.hidden = !!q && nu(NOMS[t.dataset.ing]).indexOf(q) < 0; if (q && !t.hidden) n++; });
    document.querySelectorAll('.rayon').forEach(function (s) { s.hidden = q ? !s.querySelector('.tuile:not([hidden])') : s.dataset.de !== rayon; });
    document.querySelectorAll('#rayons button').forEach(function (b) {
      if (!q && b.dataset.rayon === rayon) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    peindre();
    $('rien').hidden = !q || n > 0;
    $('suite').hidden = !!q || !suite;
    if (suite) { $('suite').textContent = suite.nom + ' ›'; $('suite').dataset.rayon = suite.id; }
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

  function casserole(liste) {
    var dedans = liste.slice(-3), places = [[16, 9, -12], [34, 3, 6], [51, 10, 16]];
    return '<svg viewBox="0 0 96 96"><g class="vapeur"><path d="M30 6c-5-6 5-9 0-16"/><path d="M46 2c-5-6 5-9 0-16"/><path d="M62 6c-5-6 5-9 0-16"/></g>' + dedans.map(function (id, i) {
      var p = places[dedans.length === 1 ? 1 : i];
      return '<g transform="translate(' + p[0] + ' ' + p[1] + ') rotate(' + p[2] + ' 14 14) scale(.44)">' + window.POPOTE_DESSINS[id] + '</g>';
    }).join('') +
      '<path d="M78 40h15c3 0 3 7 0 7H78z" class="pot-manche"/><path d="M12 34h68v27c0 9-6 14-14 14H26c-8 0-14-5-14-14z" class="pot"/>' +
      '<path d="M68 34h12v27c0 9-6 14-14 14h-9c9-9 12-24 11-41z" class="pot-ombre"/><path d="M8 30h76c2 0 2 7 0 7H8c-2 0-2-7 0-7z" fill="#fff"/><path d="M8 34h76c1.500 0 1.500 3 0 3H8c-1.500 0-1.500-3 0-3z" fill="#c2cfd4"/>' +
      '<g fill="#fff" opacity=".75"><circle cx="24" cy="48" r="1.500"/><circle cx="39" cy="61" r="1.200"/><circle cx="33" cy="44" r="1"/><circle cx="52" cy="50" r="1.600"/><circle cx="25" cy="64" r="1"/><circle cx="60" cy="65" r="1.200"/></g></svg>';
  }

  // L'image d'une recette : ses ingrédients dans la casserole, ou le premier tout seul si rien ne cuit.
  function image(r) {
    var l = r.ing.filter(function (i) { return !i.fac; }).map(function (i) { return i.id; });
    return r.feu ? casserole(l.slice(0, 3)) : dessin(l[0]);
  }

  function majSac() {
    document.querySelectorAll('.tuile').forEach(function (t) { t.setAttribute('aria-pressed', jai.indexOf(t.dataset.ing) >= 0); });
    document.querySelectorAll('#rayons button').forEach(function (b, k) {
      var c = RAYONS[k].ing.filter(function (i) { return jai.indexOf(i[0]) >= 0; }).length, i = b.querySelector('i');
      i.textContent = c || ''; i.hidden = !c;
    });
    $('mien').hidden = !jai.length && !precedent;
    $('mien-n').textContent = jai.length ? 'Dans tes sacoches : ' + jai.length : 'Sacoches vidées';
    $('mien-l').innerHTML = jai.map(function (id) { return '<button type="button" data-oter="' + id + '" aria-label="Enlever : ' + NOMS[id] + '">' + NOMS[id] + ' ×</button>'; }).join('');
    $('casserole').innerHTML = casserole(jai);
    var n = RECETTES.filter(function (r) { return !manque(r).length; }).length;
    var un = RECETTES.filter(function (r) { return manque(r).length === 1; }).length;
    $('barre').hidden = !jai.length;
    var txt = !jai.length ? 'Voir les ' + RECETTES.length + ' recettes'
      : n ? n + (n > 1 ? ' recettes possibles' : ' recette possible')
        : un ? un + (un > 1 ? ' recettes' : ' recette') + ', à un ingrédient près' : BASES.some(baseOk) ? 'Improvise avec ce que tu as' : 'Encore un ou deux ingrédients';
    $('voir').textContent = txt;
    $('annonce').textContent = jai.length ? txt : '';
    $('vider').hidden = !jai.length && !precedent;
    $('vider').textContent = jai.length ? 'Tout vider' : 'Remettre ce que j’avais';
    if (jai.length) precedent = null;
    etat = ''; page = 0;
    majListe();
  }

  /* ---------- Les sacs tout prêts ----------
     Le sac de base vient d'un calcul : parmi ce qui se garde sans frigo, 10 ingrédients qui ouvrent beaucoup de recettes (seules des chips à la place des pâtes feraient un peu mieux).
     À refaire si les recettes changent. Affichés seulement en arrivant les sacoches vides : jamais retirés sous le doigt. */
  var SACS = [['Le sac léger', 'pates nouilles pain oeufs fromage bouillon'.split(' ')], ['Le sac de base', 'pates riz pdt pain oeufs fromage tomatesboite oignon ail bouillon'.split(' ')]];
  $('sacs').innerHTML = '<p>Pas envie de tout cocher ? Pars d’un sac tout prêt :</p>' + SACS.map(function (s, n) {
    var garde = jai; jai = s[1]; var nb = RECETTES.filter(function (r) { return !manque(r).length; }).length; jai = garde;
    return '<button type="button" class="sac" data-sac="' + n + '"><b>' + s[0] + '</b><small>' + nb + ' recettes</small><span class="bande">' + s[1].map(function (id) { return dessin(id); }).join('') + '</span></button>';
  }).join('');

  /* ---------- La liste ---------- */
  $('genre').innerHTML = '<option value="">Toutes les catégories</option>' + GENRES.map(function (g) { return '<option value="' + g[0] + '">' + g[1] + '</option>'; }).join('');
  function colle(t) { return t.replace(/(\d) (g|ml|l|min)\b/g, '$1\u00a0$2'); } // jamais « 200 » d'un côté et « g » de l'autre
  function duree(n) { return n < 60 ? n + ' min' : Math.floor(n / 60) + ' h ' + (n % 60 || ''); }
  function minuscule(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function carte(x) {
    var r = x.r;
    return '<li><a class="carte" href="#r=' + r.id + '"><h3>' + r.nom + '</h3><span class="infos">' + r.origine + ' · ' + duree(r.temps) + ' · ' + taille(r) + (taille(r) > 1 ? ' ingrédients' : ' ingrédient') + (r.feu ? '' : ' · sans gaz') + (fois(r.id) ? ' · <b>déjà cuisinée</b>' : '') + '</span>' +
      '<span class="bande" aria-hidden="true">' + r.ing.filter(function (i) { return !i.fac || a(r, i.id); }).map(function (i) { return dessin(i.id, 'dessin ' + (!jai.length ? 'neutre' : a(r, i.id) ? 'oui' : 'non')); }).join('') + '</span>' +
      (jai.length && x.m.length ? '<span class="manque">Il manque : ' + x.m.map(function (i) { return minuscule(NOMS[i.id]); }).join(', ') + '</span>' : '') + '</a></li>';
  }
  // Une page courte, et des boutons pour tourner.
  function pages(l, cl) {
    var par = large.matches ? 12 : 6, n = Math.ceil(l.length / par);
    page = Math.max(0, Math.min(page, n - 1));
    return '<ul class="recettes ' + (cl || '') + '">' + l.slice(page * par, page * par + par).map(carte).join('') + '</ul>' +
      (n < 2 ? '' : '<nav class="pages" aria-label="Pages"><button type="button" data-page="-1"' + (page ? '' : ' disabled') + '>‹ Avant</button><span>' + (page + 1) + ' sur ' + n + '</span><button type="button" data-page="1"' + (page < n - 1 ? '' : ' disabled') + '>Après ›</button></nav>');
  }
  function categories() {
    var une = { sac: 'fromage', matin: 'avoine', pain: 'pain', pates: 'pates', riz: 'riz', patates: 'pdt', soupes: 'soupe', secs: 'lentilles', oeufs: 'oeufs', viande: 'poulet', froid: 'salade', sucre: 'chocolat' };
    return '<ul class="cases">' + GENRES.map(function (g) {
      return '<li><a class="case" href="#c=' + g[0] + '">' + dessin(une[g[0]]) + '<b>' + g[1] + '</b><small>' + RECETTES.filter(function (r) { return dans(r, g[0]); }).length + ' recettes</small></a></li>';
    }).join('') + '</ul>';
  }
  // Une idée selon l'heure : la même jusqu'au moment suivant, puis une autre.
  function idee() {
    var d = new Date(), h = d.getHours();
    var m = h >= 5 && h < 11 ? ['Ce matin', ['matin']] : h >= 11 && h < 15 ? ['Ce midi', ['pain', 'froid', 'oeufs']] : h >= 15 && h < 18 ? ['Au goûter', ['sucre']] : ['Ce soir', ['pates', 'riz', 'patates', 'soupes', 'secs', 'viande']];
    var l = RECETTES.filter(function (r) { return m[1].indexOf(r.genre) >= 0 && window.POPOTE_LEGERS.indexOf(r.id) < 0; });
    var r = l[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) * 7919 % l.length];
    return '<a class="idee panneau" href="#r=' + r.id + '"><span aria-hidden="true">' + image(r) + '</span><span><small>' + m[0] + '</small><b>' + r.nom + '</b>' + r.origine + ' · ' + duree(r.temps) + '</span><span class="coins" aria-hidden="true"></span></a>';
  }
  function achats() {
    var n = {};
    RECETTES.forEach(function (r) { var m = manque(r); if (m.length === 1) n[m[0].id] = (n[m[0].id] || 0) + 1; });
    var l = Object.keys(n).sort(function (x, y) { return n[y] - n[x]; }).slice(0, 3);
    if (l.length < 2) return '';
    return '<details class="achats"><summary>Si tu passes devant un magasin</summary><p>Ce qui t’ouvrirait le plus de recettes :</p><ul>' + l.map(function (id) {
      return '<li>' + dessin(id) + NOMS[id] + '<small>' + n[id] + (n[id] > 1 ? ' recettes' : ' recette') + ' de plus</small></li>';
    }).join('') + '</ul></details>';
  }
  function baseOk(b) { return b.socle.every(function (g) { return g.some(function (i) { return jai.indexOf(i.id) >= 0; }); }); }
  function carteBase(b) {
    var ok = baseOk(b), n = b.choix.reduce(function (t, c) { return t + c.ing.filter(function (i) { return jai.indexOf(i.id) >= 0; }).length; }, 0);
    var info = !jai.length ? b.accroche : !ok ? 'Il manque : ' + b.socle.filter(function (g) { return !g.some(function (i) { return jai.indexOf(i.id) >= 0; }); }).map(function (g) { return g.map(function (i) { return minuscule(NOMS[i.id]); }).join(' ou '); }).join(', ')
      : n ? n + (n > 1 ? ' choses à toi vont dedans' : ' chose à toi va dedans') : 'Tu as de quoi commencer';
    return '<li><a class="base' + (ok && jai.length ? ' oui' : '') + '" href="#b=' + b.id + '">' + dessin(b.socle[0][0].id) + '<span><b>' + b.nom + '</b>' + info + '</span></a></li>';
  }
  function bases(l) { return '<ul class="bases">' + l.map(carteBase).join('') + '</ul>'; }
  function majBases() {
    var ok = BASES.filter(baseOk), non = BASES.filter(function (b) { return !baseOk(b); });
    var intro = '<p class="vide">Une base, une méthode, et tu mets dedans ce que tu as.</p>';
    $('resultats').innerHTML = intro + (!jai.length ? bases(BASES)
      : (ok.length ? '<h3 class="groupe">Tu as la base</h3>' + bases(ok) : '') + (non.length ? '<h3 class="groupe">Il te manque la base</h3>' + bases(non) : ''));
  }
  // « Avec… » : les ingrédients qui reviennent dans la catégorie ouverte, du plus courant au plus rare.
  function majAvec() {
    var n = {};
    RECETTES.forEach(function (r) { if (!genre || dans(r, genre)) r.ing.forEach(function (i) { if (!i.fac) n[i.id] = (n[i.id] || 0) + 1; }); });
    if (!n[avec]) avec = '';
    var l = Object.keys(n).filter(function (id) { return n[id] >= (genre ? 2 : 8) || id === avec; }).sort(function (x, y) { return n[y] - n[x]; });
    $('avec').innerHTML = '<option value="">Avec…</option>' + l.map(function (id) { return '<option value="' + id + '">' + NOMS[id] + ' (' + n[id] + ')</option>'; }).join('');
    $('avec').value = avec; $('avec').classList.toggle('actif', !!avec);
  }
  function majListe() {
    majAvec();
    document.querySelectorAll('#filtres [data-filtre]').forEach(function (b) { b.setAttribute('aria-pressed', !!filtres[b.dataset.filtre]); });
    var actifs = Object.keys(filtres).filter(function (k) { return filtres[k]; }).length + (avec ? 1 : 0), pastille = $('plus-filtres').querySelector('i');
    pastille.textContent = actifs || ''; pastille.hidden = !actifs;
    $('genre').classList.toggle('actif', !!genre); $('genre').value = genre;
    $('t-liste').dataset.genre = genre;
    $('outils').hidden = rubrique !== 'recettes';
    $('t-liste').textContent = rubrique === 'bases' ? 'À toutes les sauces' : rubrique === 'aime' ? 'Mes recettes' : genre ? GENRES.filter(function (g) { return g[0] === genre; })[0][1] : 'Je mange quoi ?';
    $('categories').hidden = rubrique !== 'recettes' || !genre;
    $('hasard').hidden = rubrique === 'aime' && RECETTES.filter(garde).length < 2;
    $('idee').innerHTML = rubrique === 'recettes' && !jai.length && !filtre() ? idee() : '';
    if (rubrique === 'bases') return majBases();
    var l = classer(RECETTES.filter(garde)), h = '';
    if (rubrique === 'aime') h = '<div class="pour perso" role="group" aria-label="Quelles recettes">' + [['aime', 'Préférées'], ['carnet', 'Mon carnet']].map(function (x) { return '<button type="button" data-perso="' + x[0] + '" aria-pressed="' + (perso === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      (l.length ? pages(l) : '<p class="vide">' + (perso === 'aime' ? 'Rien pour l’instant. Touche le cœur d’une recette pour la garder ici.' : 'Les recettes que tu as cuisinées ou notées arrivent ici.') + '</p>');
    else if (!l.length) h = '<p class="vide">Aucune recette ne correspond. <button type="button" class="lien" id="sans-filtre">Effacer les filtres</button></p>';
    else if (!jai.length) h = filtre() ? '<p class="compte">' + l.length + (l.length > 1 ? ' recettes' : ' recette') + '</p>' + pages(l) : categories();
    else {
      // Trié par ce qu'il manque : un bouton par groupe, un seul groupe affiché.
      var G = [['ok', 'Tu as tout', function (n) { return !n; }], ['un', 'Manque 1', function (n) { return n === 1; }], ['deux', 'Manque 2', function (n) { return n === 2; }], ['plus', 'Le reste', function (n) { return n > 2; }]]
        .map(function (g) { return { id: g[0], nom: g[1], l: l.filter(function (x) { return g[2](x.m.length); }) }; });
      var g = G.filter(function (x) { return x.id === etat && x.l.length; })[0] || G.filter(function (x) { return x.l.length; })[0];
      h = '<div class="etats" role="group" aria-label="Ce qu’il te manque">' + G.map(function (x) {
        return '<button type="button" data-etat="' + x.id + '" aria-pressed="' + (x === g) + '"' + (x.l.length ? '' : ' disabled') + '>' + x.nom + '<b>' + x.l.length + '</b></button>';
      }).join('') + '</div>' + pages(g.l, g.id === 'ok' ? 'complet' : '') + (filtre() ? '' : achats());
    }
    var ailleurs = genre && cherche.trim() ? RECETTES.filter(function (r) { var g = genre; genre = ''; var ok = garde(r); genre = g; return ok && !dans(r, g); }).length : 0;
    if (ailleurs) h += '<p class="vide"><a class="lien" href="#recettes">Chercher dans toutes les catégories (' + ailleurs + ' de plus)</a></p>';
    $('resultats').innerHTML = h;
  }

  // Au hasard : parmi ce qui est faisable tout de suite, sinon parmi tout ce qui est affiché.
  function piocher() {
    if (rubrique === 'bases') {
      var lb = BASES.filter(baseOk); if (!lb.length) lb = BASES;
      var b = lb[Math.floor(Math.random() * lb.length)]; auHasard(b); location.hash = 'b=' + b.id; return;
    }
    var l = RECETTES.filter(garde), ok = l.filter(function (r) { return !manque(r).length; });
    if (jai.length && ok.length) l = ok;
    if (l.length) location.hash = 'r=' + l[Math.floor(Math.random() * l.length)].id;
  }

  /* ---------- La fiche ---------- */
  function litres(ml) { return !ml ? 'aucune' : ml < 1000 ? ml + ' ml' : (ml / 1000).toFixed(1).replace('.', ',') + ' l'; }
  // Les recettes sont écrites pour 1 ; pour 2, portions.js calcule.
  function lequel(r, i) { var l = window.popoteLequel(r, i); return l ? '<i>' + l.replace(' :', '\u00a0:') + '</i>' : ''; } // quel produit prendre
  function qt(q) { return colle(pers === 2 ? window.popotePourDeux.quantite(q) : q); }
  function tx(t, feu) { return colle(pers === 2 ? window.popotePourDeux.texte(t, feu) : t); }
  function pour() {
    return '<div class="pour" role="group" aria-label="Pour combien de personnes">' + [1, 2].map(function (n) { return '<button type="button" data-pers="' + n + '" aria-pressed="' + (pers === n) + '">Pour ' + n + '</button>'; }).join('') + '</div>';
  }
  function mesures(temps, feu, eau) {
    var plus = pers === 2 ? Math.round(feu * .2) : 0; // deux fois plus d'eau met plus longtemps à bouillir
    return '<dl class="mesures"><div><dt>En tout</dt><dd>' + duree(temps + plus) + '</dd></div><div><dt>Réchaud</dt><dd>' + (feu ? duree(feu + plus) : 'éteint') + '</dd></div><div><dt>Eau</dt><dd>' + litres(pers === 2 ? window.popotePourDeux.eau(eau, feu) : eau) + '</dd></div></dl>' +
      (!feu ? '' : pers === 2 ? '<p class="note">Pour 2, prends une casserole d’environ 2 litres. Avec une petite d’un litre, ça risque de déborder : fais plutôt deux fois la recette pour 1.</p>'
        : '<p class="sous materiel">Prévu pour un réchaud à gaz et une casserole d’environ 1 litre.</p>');
  }
  function etapes(l, f, feu) {
    return l.map(function (e, n) {
      return '<li><button type="button" class="etape" data-etape="' + n + '" aria-pressed="' + !!f[n] + '"><span>' + tx(e.t, feu) + '</span></button>' +
        (e.m ? '<button type="button" class="btn lancer" data-min="' + e.m + '" data-n="' + n + '">Lancer ' + e.m + ' min</button>' : '') + '</li>';
    }).join('');
  }
  function bas(feu) {
    return '<p class="petit">Une fois cuit, mange-le dans les 2 heures. Sans frigo, ne garde pas de restes, surtout de riz, de pâtes ou de viande : les réchauffer ne suffit pas.</p>' +
      '<p class="petit">Cuillère sans précision : une cuillère à soupe. Les grammes sont là pour t’aider, à peu près suffit.</p>' +
      (feu ? '<p class="petit">Le réchaud, c’est toujours dehors. Jamais dans la tente : le gaz brûlé ne se sent pas et peut tuer.</p>' : '');
  }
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
  var CUISINER = '<button type="button" class="btn" id="cuisiner">Cuisiner, étape par étape</button>';
  var ouverts = {}; // les volets que tu as dépliés
  function majFiche(r) {
    var f = coches(r.id);
    var bloc = function (i) {
      return '<li><button type="button" data-ing="' + i.id + '" aria-pressed="' + a(r, i.id) + '">' + dessin(i.id) + '<span><b>' + NOMS[i.id] + '</b>' + qt(i.q) + lequel(r, i) + '</span></button></li>';
    };
    var base = r.ing.filter(function (i) { return !i.fac; }), plus = r.ing.filter(function (i) { return i.fac; });
    var notes = base.map(function (i) { return remplacant(r, i.id); }).filter(Boolean).map(function (x) { return '<p class="note">' + x[1] + '</p>'; }).join('');
    var frais = r.ing.filter(function (i) { return FRAIS[i.id] && (!i.fac || a(r, i.id)); });
    $('fiche').innerHTML =
      '<div class="haut"><button type="button" class="retour" id="retour">‹ ' + (rubrique === 'aime' ? 'Mes recettes' : 'Les recettes') + '</button>' +
      '<button type="button" class="coeur" id="coeur" aria-pressed="' + (aime.indexOf(r.id) >= 0) + '" aria-label="Garder dans mes préférées"><svg viewBox="0 0 24 24"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.500a4.800 4.800 0 0 1 9.500-1.500 4.800 4.800 0 0 1 9.500 1.500c0 3.500-2.500 7-9.500 12z" stroke-linejoin="round"/></svg></button></div>' +
      '<div class="enseigne"><div><h2 tabindex="-1">' + r.nom + '</h2><p class="origine">' + r.origine + '</p></div><span aria-hidden="true">' + image(r) + '</span></div>' + pour() +
      mesures(r.temps, r.feu, r.eau) +
      CUISINER +
      '<div class="deux"><div><h3>Ce qu’il te faut</h3><ul class="besoin">' + base.map(bloc).join('') + '</ul>' + (manque(r).length ? '<button type="button" class="lien" id="courses">Ma liste de courses</button>' : '') + notes +
      (plus.length ? '<details class="volet" data-volet="plus"' + (ouverts.plus || large.matches ? ' open' : '') + '><summary>En plus, si tu as<small>' + plus.length + '</small></summary><p class="sous">Ce que tu n’as pas ici, saute-le dans la recette.</p><ul class="besoin">' + plus.map(bloc).join('') + '</ul></details>' : '') +
      '</div><div><h3>La recette</h3><ol class="etapes">' + etapes(r.etapes, f, r.feu) + '</ol>' +
      (window.POPOTE_LEGERS.indexOf(r.id) >= 0 ? '<p class="note">C’est un plat léger. Grosse faim ? Ajoute du pain, un œuf, ou un dessert.</p>' : '') +
      (r.astuce ? '<p class="note">' + tx(r.astuce, r.feu) + '</p>' : '') +
      (frais.length ? '<p class="note">' + frais.map(function (i, n) { return n ? minuscule(NOMS[i.id]) : NOMS[i.id]; }).join(', ') + ' : à cuire le jour de l’achat, tu n’as pas de frigo.</p>' : '') +
      monCarnet(r) + bas(r.feu) + '</div></div>' + voisines(r);
  }
  function monCarnet(r) {
    var c = carnet[r.id] || { n: '', f: 0 };
    return '<h3>Mon carnet</h3><div class="carnet"><p><span id="fois">' + (c.f ? 'Cuisinée ' + c.f + ' fois, la dernière le ' + new Date(c.d).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' }) : 'Pas encore cuisinée') + '</span>' +
      (c.f ? '<button type="button" class="lien" id="moins">Enlever une fois</button>' : '') + '</p><button type="button" class="btn fantome" id="plus">Je l’ai cuisinée</button>' +
      '<label for="note">Ma note</label><textarea id="note" rows="2" maxlength="400" placeholder="Moins d’eau, plus d’ail…">' + c.n.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</textarea></div>';
  }
  // Trois plats qui ressemblent : même catégorie d'abord, puis le plus d'ingrédients en commun.
  function voisines(r) {
    var ids = r.ing.filter(function (i) { return !i.fac; }).map(function (i) { return i.id; });
    var l = RECETTES.filter(function (x) { return x !== r; }).map(function (x) {
      var n = x.ing.filter(function (i) { return !i.fac && ids.indexOf(i.id) >= 0; }).length;
      return { r: x, m: manque(x), n: n / Math.sqrt(taille(x)) + (x.genre === r.genre ? .8 : 0) - (jai.length ? manque(x).length * .15 : 0) };
    }).sort(function (x, y) { return y.n - x.n; }).slice(0, 3);
    return '<section class="voisines"><h3>Dans le même genre</h3><ul class="recettes">' + l.map(carte).join('') + '</ul></section>';
  }

  /* ---------- La fiche d'une base : on choisit, la recette s'écrit ---------- */
  function mixDe(b) {
    var m = mix[b.id];
    if (!m || !Array.isArray(m.pris)) m = mix[b.id] = { pris: [], socle: [] };
    m.pris = m.pris.filter(function (id) { return b.choix.some(function (c) { return c.ing.some(function (i) { return i.id === id; }); }); });
    // le choix du socle : ce qu'il a déjà pris, sinon ce qu'il a, sinon le premier
    m.socle = b.socle.map(function (g, n) {
      var x = m.socle && m.socle[n], ids = g.map(function (i) { return i.id; });
      return ids.indexOf(x) >= 0 ? x : ids.filter(function (id) { return jai.indexOf(id) >= 0; })[0] || ids[0];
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
  function auHasard(b) {
    var m = mixDe(b), avant = m.pris.slice().sort().join(), aMoi = b.choix.some(function (c) { return c.ing.some(function (i) { return jai.indexOf(i.id) >= 0; }); });
    for (var essai = 0; essai < 12; essai++) {
      var pris = [];
      b.choix.forEach(function (c) {
        if (pris.length && Math.random() < .35) return; // peu de choses, c'est mieux
        var l = c.ing.map(function (i) { return i.id; }).filter(function (id) { return !aMoi || jai.indexOf(id) >= 0; });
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
  function majBase(b) {
    var m = mixDe(b), f = coches('b=' + b.id), r = window.popoteComposer(b, m.pris, m.socle);
    var aMoi = function (id) { return jai.indexOf(id) >= 0; };
    var qte = function (i, on, attr) { return '<li><button type="button" ' + attr + '="' + i.id + '" aria-pressed="' + on + '">' + dessin(i.id) + '<span><b>' + NOMS[i.id] + '</b>' + qt(i.q) + lequel(null, i) + '</span></button></li>'; };
    var filtre = jai.length && !pourTout[b.id], caches = 0;
    var choix = b.choix.map(function (c) {
      var l = c.ing.filter(function (i) { var ok = !filtre || aMoi(i.id) || m.pris.indexOf(i.id) >= 0; if (!ok) caches++; return ok; });
      var pris = c.ing.filter(function (i) { return m.pris.indexOf(i.id) >= 0; }).map(function (i) { return NOMS[i.id]; }).join(', ');
      return l.length ? '<details class="volet" name="choix" data-volet="' + c.nom + '"' + (ouverts.choix === c.nom ? ' open' : '') + '><summary>' + c.nom + '<small>' + (pris || (c.max > 1 ? 'jusqu’à ' + c.max : 'un au choix')) + '</small></summary><ul class="besoin">' + l.map(function (i) { return qte(i, m.pris.indexOf(i.id) >= 0, 'data-mix'); }).join('') + '</ul></details>' : '';
    }).join('');
    var tout = m.socle.concat(m.pris), frais = m.pris.filter(function (id) { return FRAIS[id]; });
    $('fiche').innerHTML =
      '<div class="haut"><button type="button" class="retour" id="retour">‹ À toutes les sauces</button></div>' +
      '<h2 tabindex="-1">' + b.nom + '</h2><p class="origine">' + b.accroche + '</p>' + pour() +
      '<div class="deux"><div class="choisir"><h3>La base</h3>' + b.socle.map(function (g, n) { return '<ul class="besoin">' + g.map(function (i) { return qte(i, m.socle[n] === i.id, g.length > 1 ? 'data-socle="' + n + '" data-id' : 'disabled data-id'); }).join('') + '</ul>'; }).join('') +
      '<h3>Mets dedans ce que tu veux</h3><p class="sous">' + (filtre ? 'Voici ce que tu as et qui va avec.' : 'Rien n’est obligatoire.') + '</p>' +
      '<button type="button" class="btn fantome" id="compose">Compose pour moi</button>' + choix +
      (jai.length && (caches || pourTout[b.id]) ? '<button type="button" class="lien" id="pourtout">' + (pourTout[b.id] ? 'Montrer seulement ce que j’ai' : 'Montrer aussi ce que je n’ai pas') + '</button>' : '') +
      '<h3>Des mélanges qui marchent</h3><div class="classiques">' + b.classiques.map(function (c, n) {
        var on = c.ing.slice().sort().join() === m.pris.slice().sort().join(), il = c.ing.filter(function (id) { return !aMoi(id); }).length;
        return '<button type="button" data-classique="' + n + '" aria-pressed="' + on + '">' + c.nom + (jai.length && !il ? ' ✓' : '') + '</button>';
      }).join('') + '</div>' +
      '<button type="button" class="btn" id="a-la-recette">Voir la recette</button></div><div>' +
      '<div class="plat" id="plat" tabindex="-1"><span aria-hidden="true">' + casserole(tout) + '</span><div><h3>Ta recette</h3><p>' + tout.map(function (id, n) { return n ? minuscule(NOMS[id]) : NOMS[id]; }).join(', ') + '</p></div></div>' +
      mesures(r.temps, r.feu, r.eau) +
      CUISINER + '<ol class="etapes libre">' + etapes(r.etapes, f, r.feu) + '</ol>' +
      (frais.length ? '<p class="note">' + frais.map(function (id, n) { return n ? minuscule(NOMS[id]) : NOMS[id]; }).join(', ') + ' : à cuire le jour de l’achat, tu n’as pas de frigo.</p>' : '') + bas(r.feu) + '</div></div>';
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
    var h = decodeURIComponent(location.hash), r = PAR_ID[(h.match(/^#r=(.+)$/) || [])[1]], b = PAR_BASE[(h.match(/^#b=(.+)$/) || [])[1]];
    if (r) return { cle: r.id, id: r.id, nom: r.nom, feu: r.feu, etapes: r.etapes, ing: r.ing.filter(function (i) { return !i.fac || a(r, i.id); }).map(function (i) { return { id: i.id, q: i.q, l: lequel(r, i) }; }) };
    if (!b) return null;
    var m = mixDe(b), x = window.popoteComposer(b, m.pris, m.socle), tous = [].concat.apply([], b.socle.concat(b.choix.map(function (c) { return c.ing; })));
    return { cle: 'b=' + b.id, nom: b.nom, feu: x.feu, etapes: x.etapes, ing: m.socle.concat(m.pris).map(function (id) { var i = tous.filter(function (t) { return t.id === id; })[0]; return { id: id, q: i.q, l: lequel(null, i) }; }) };
  }
  // pas : 0 = tout sortir, 1 à n = les étapes, n + 1 = à table
  function montrerPas() {
    var n = plat.etapes.length, e = plat.etapes[pas - 1], h;
    $('c-nom').textContent = plat.nom + ', pour ' + pers;
    $('c-traits').innerHTML = plat.etapes.map(function (x, k) { return '<i class="' + (k < pas - 1 ? 'fait' : k === pas - 1 ? 'ici' : '') + '"></i>'; }).join('');
    if (!pas) h = '<p class="c-n">D’abord</p><p class="c-t">Sors tout ce qu’il te faut.</p><ul class="c-ing">' + plat.ing.map(function (i) { return '<li>' + dessin(i.id) + '<span><b>' + NOMS[i.id] + '</b>' + qt(i.q) + i.l + '</span></li>'; }).join('') + '</ul>';
    else if (e) h = '<p class="c-n">Étape ' + pas + ' sur ' + n + '</p><p class="c-t">' + tx(e.t, plat.feu) + '</p>' + (e.m ? '<button type="button" class="btn" data-min="' + e.m + '" data-n="' + (pas - 1) + '">Lancer ' + e.m + ' min</button>' : '');
    else h = '<div class="c-fin"><span aria-hidden="true">' + casserole(plat.ing.slice(0, 3).map(function (i) { return i.id; })) + '</span><p class="c-t">C’est prêt, bon appétit !</p><p>' + (plat.feu ? 'Ferme le gaz. ' : '') + 'Mange-le dans les 2 heures, sans garder de restes.</p></div>';
    $('c-etape').innerHTML = h; $('c-etape').scrollTop = 0;
    $('c-avant').disabled = !pas;
    $('c-apres').textContent = !pas ? 'C’est parti' : pas < n ? 'Fait, la suite ›' : pas === n ? 'Fait, à table !' : plat.id ? 'Dans mon carnet' : 'Fermer';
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
    if (pas > n) { if (plat.id) { cuisinee(plat.id); $('annonce').textContent = 'Noté dans ton carnet'; } delete faites[plat.cle]; majListe(); history.back(); return; }
    if (pas && !coches(plat.cle)[pas - 1]) cocher(plat.cle, pas - 1);
    pas++; montrerPas(); $('c-etape').focus();
  };
  window.addEventListener('popstate', function (e) { if (e.state && e.state.cuisine) { if (!ouvert()) cuisiner(); } else quitter(); });

  /* ---------- Où on est ---------- */
  var defile = { sac: 0, recettes: 0, bases: 0, aime: 0 }, vue = 'sac', vientDeListe = false;
  function cadre() { return document.scrollingElement; }
  function route(premier) {
    var h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^r=(.+)$/), r = m && PAR_ID[m[1]];
    var mb = h.match(/^b=(.+)$/), ba = mb && PAR_BASE[mb[1]];
    var mc = h.match(/^c=(.+)$/), g = mc && GENRES.some(function (x) { return x[0] === mc[1]; }) ? mc[1] : '';
    if (mc) h = 'recettes';
    var nv = r || ba ? 'fiche' : /^(recettes|bases|aime)$/.test(h) ? 'liste' : 'sac';
    if (vue !== 'fiche') defile[vue === 'liste' ? rubrique : 'sac'] = cadre().scrollTop;
    var avant = rubrique + genre;
    if (nv === 'liste') rubrique = h; else if (ba) rubrique = 'bases'; else if (r && rubrique === 'bases') rubrique = 'recettes';
    if (nv === 'liste' && h === 'recettes') genre = g;
    if (rubrique + genre !== avant) { page = 0; if (nv === 'liste') defile[rubrique] = 0; majListe(); }
    vientDeListe = nv === 'fiche' && !premier;
    if (r) majFiche(r); else if (ba) majBase(ba);
    if (r || ba) document.title = (r || ba).nom + ' · Lost in Sauce'; else document.title = 'Lost in Sauce · Lost but Free';
    if (nv === 'sac') { $('sacs').hidden = !!jai.length; majRayon(); }
    vue = nv; document.body.dataset.vue = nv;
    cadre().scrollTop = nv === 'fiche' ? 0 : defile[nv === 'sac' ? 'sac' : rubrique];
    document.querySelectorAll('#onglets a').forEach(function (o) { if (o.dataset.onglet === (nv === 'sac' ? 'sac' : rubrique)) o.setAttribute('aria-current', 'page'); else o.removeAttribute('aria-current'); });
    if (premier === true) return;
    var t = r || ba ? $('fiche').querySelector('h2') : nv === 'liste' ? $('t-liste') : null;
    if (t) t.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', function () { route(false); });

  function choisirPers(n) {
    pers = n;
    try { localStorage.setItem('popote-pers', n); } catch (e) { /* navigation privée */ }
    if (lignePers) lignePers.setAttribute('aria-checked', n === 2);
    var h = location.hash.match(/^#([rb])=(.+)$/);
    if (h && h[1] === 'r' && PAR_ID[h[2]]) majFiche(PAR_ID[h[2]]); else if (h && h[1] === 'b' && PAR_BASE[h[2]]) majBase(PAR_BASE[h[2]]);
  }
  var lignePers = null;
  LBFTheme.section('Lost in Sauce', function () {
    lignePers = LBFTheme.ligne('Quantités pour 2', 'Sinon, pour 1 personne qui a faim.', { actif: pers === 2, clic: function () { choisirPers(pers === 2 ? 1 : 2); } });
    return [lignePers];
  });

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
    if (b.classList.contains('tuile')) { basculer(b.dataset.ing, b); if (r) majFiche(r); else if (ba) majBase(ba); }
    else if (b.dataset.sac) { jai = SACS[b.dataset.sac][1].slice(); garder('popote-sac', jai); $('sacs').hidden = true; cadre().scrollTop = 0; majSac(); $('annonce').textContent = 'Sac rempli. ' + $('voir').textContent; }
    else if (b.dataset.rayon) { $('trouve').value = ''; rayon = b.dataset.rayon; majRayon(); voirRayon(); }
    else if (b.dataset.oter) { basculer(b.dataset.oter); $('mien-n').focus(); }
    else if (b.dataset.etat) { etat = b.dataset.etat; page = 0; majListe(); $('resultats').querySelector('[data-etat="' + etat + '"]').focus({ preventScroll: true }); }
    else if (b.dataset.page) { page += +b.dataset.page; majListe(); $('t-liste').focus({ preventScroll: true }); $('t-liste').scrollIntoView({ block: 'start' }); }
    else if (b.dataset.pers) {
      choisirPers(+b.dataset.pers);
      $('fiche').querySelector('[data-pers="' + pers + '"]').focus({ preventScroll: true });
      $('annonce').textContent = 'Quantités pour ' + pers;
    }
    else if (b.dataset.filtre) { filtres[b.dataset.filtre] = !filtres[b.dataset.filtre]; page = 0; majListe(); }
    else if (b.id === 'sans-filtre') { filtres = {}; avec = ''; cherche = $('cherche').value = ''; if (genre) location.hash = 'recettes'; else majListe(); $('cherche').focus(); }
    else if (b.id === 'hasard') piocher();
    else if (b.id === 'cuisiner') { history.pushState({ cuisine: 1 }, ''); cuisiner(); }
    else if (b.id === 'plus-filtres') { var o = $('outils').classList.toggle('ouverts'); b.setAttribute('aria-expanded', o); }
    else if (b.dataset.perso) { perso = b.dataset.perso; page = 0; majListe(); $('resultats').querySelector('[data-perso=' + perso + ']').focus({ preventScroll: true }); }
    else if ((b.id === 'plus' || b.id === 'moins') && r) {
      if (b.id === 'plus') cuisinee(r.id); else ecrireCarnet(r.id, function (c) { c.f--; });
      majFiche(r); majListe(); $('annonce').textContent = $('fois').textContent; $('plus').focus({ preventScroll: true });
    }
    else if (b.id === 'courses' && r) donnerCourses(r, b);
    else if (b.id === 'a-la-recette') { $('plat').focus({ preventScroll: true }); $('plat').scrollIntoView({ behavior: calme.matches ? 'auto' : 'smooth', block: 'start' }); }
    else if (b.id === 'retour') { if (vientDeListe) history.back(); else location.hash = rubrique === 'recettes' && genre ? 'c=' + genre : rubrique; }
    else if (b.id === 'coeur' && r) {
      var i = aime.indexOf(r.id); if (i >= 0) aime.splice(i, 1); else aime.push(r.id);
      garder('popote-aime', aime); b.setAttribute('aria-pressed', i < 0); majListe();
    } else if (b.dataset.min) lancer(+b.dataset.min, r || ba ? (r || ba).nom + ', étape ' + (+b.dataset.n + 1) : '');
    else if (b.dataset.etape && (r || ba)) b.setAttribute('aria-pressed', cocher(r ? r.id : 'b=' + ba.id, b.dataset.etape));
    else if (ba && (b.dataset.mix || b.dataset.socle || b.dataset.classique || b.id === 'compose' || b.id === 'pourtout')) {
      var haut = b.getBoundingClientRect().top, cle = b.id ? '#' + b.id : b.dataset.mix ? '[data-mix=' + b.dataset.mix + ']' : b.dataset.socle ? '[data-id=' + b.dataset.id + ']' : '[data-classique="' + b.dataset.classique + '"]';
      if (b.dataset.mix) prendre(ba, b.dataset.mix);
      else if (b.dataset.socle) { mixDe(ba).socle[b.dataset.socle] = b.dataset.id; garderMix(ba); }
      else if (b.dataset.classique) { mixDe(ba).pris = ba.classiques[b.dataset.classique].ing.slice(); garderMix(ba); }
      else if (b.id === 'compose') auHasard(ba);
      else pourTout[ba.id] = !pourTout[ba.id];
      majBase(ba);
      var ici = $('fiche').querySelector(cle); // le bouton touché reste sous le doigt
      if (ici) { ici.focus({ preventScroll: true }); cadre().scrollTop += ici.getBoundingClientRect().top - haut; }
      if (b.id !== 'pourtout') $('annonce').textContent = $('fiche').querySelector('.plat p').textContent;
    }
    else if (b.dataset.ing && r) {
      var id = b.dataset.ing; basculer(id); majFiche(r);
      var n = $('fiche').querySelector('[data-ing="' + id + '"]'); if (n) n.focus({ preventScroll: true });
    }
  });
  $('fiche').addEventListener('input', function (e) {
    var r = e.target.id === 'note' && PAR_ID[location.hash.slice(3)]; if (!r) return;
    var t = e.target.value; ecrireCarnet(r.id, function (c) { c.n = t.trim() ? t : ''; });
  });
  $('fiche').addEventListener('change', function (e) { if (e.target.id === 'note') majListe(); });
  $('avec').onchange = function () { avec = this.value; page = 0; majListe(); };
  $('genre').onchange = function () { location.hash = this.value ? 'c=' + this.value : 'recettes'; };
  $('trouve').oninput = majRayon;
  $('cherche').oninput = function () { cherche = this.value; page = 0; majListe(); };
  document.addEventListener('toggle', function (e) { // les volets se rappellent, la fiche étant réécrite à chaque choix
    var v = e.target.dataset && e.target.dataset.volet; if (!v || !e.target.isConnected) return;
    if (v === 'plus') ouverts.plus = e.target.open; else if (e.target.open) ouverts.choix = v; else if (ouverts.choix === v) ouverts.choix = '';
  }, true);
  large.addEventListener('change', function () { majListe(); });
  $('vider').onclick = function () {
    if (jai.length) { precedent = jai; jai = []; } else { jai = precedent || []; }
    garder('popote-sac', jai); $('sacs').hidden = !!jai.length; majSac();
  };

  // Le bouton du rayon choisi reste visible dans la barre qui défile, et la grille remonte sous elle.
  function voirRayon() {
    var p = $('rayons'), b = p.querySelector('[aria-current]');
    if (b) p.scrollTo({ left: b.offsetLeft - (p.clientWidth - b.offsetWidth) / 2, behavior: calme.matches ? 'auto' : 'smooth' });
    if ($('tuiles').getBoundingClientRect().top < 0) p.scrollIntoView({ block: 'start' });
  }

  majSac(); majRayon(); route(true);
  if (history.state && history.state.cuisine) cuisiner(); // rechargée en pleine cuisine
  // Une nouvelle version vient d'arriver : on la montre tout de suite, sauf si on a déjà commencé à toucher la page.
  var touche = false;
  ['pointerdown', 'keydown'].forEach(function (n) { addEventListener(n, function () { touche = true; }, { once: true, passive: true }); });
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', function () { if (!touche) location.reload(); });
  if ('serviceWorker' in navigator && /^https:|localhost/.test(location.href)) navigator.serviceWorker.register('sw.js').catch(function () { /* sans réseau la prochaine fois */ });
})();
