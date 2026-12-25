/* Lost in Sauce : ce que disent les étapes. Les ustensiles, le feu et les ingrédients se lisent dans le texte,
   pour les recettes du site comme pour celles que chacun écrit. */
(function () {
  'use strict';
  function nu(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/’/g, "'"); }

  /* ---------- Reconnaître un ingrédient dans une phrase ---------- */
  var MOTS = {
    pdt: 'pommes? de terre|patates?(?! douce)', puree: 'puree|flocons(?! d)', avoine: "flocons?( d'avoine)?|avoine", oignon: 'oignons?', ail: 'ails?', chou: 'chou(?!-| ?fleur|croute)', choufleur: 'chou-? ?fleur',
    haricotsverts: 'haricots? verts?', courge: 'potiron|courge(?!tte)|potimarron', tomatesboite: 'tomates?(?! sechee)', tomate: 'tomates?(?! sechee)', concentre: 'concentre', tomatessechees: 'tomates? sechees?',
    petitspois: 'petits? pois', coco: '(lait de )?coco', raviolis: 'raviolis?', lentilles: 'lentilles?(?! corail)', corail: 'lentilles? corail|corail', ratatouilleboite: 'ratatouille', chevre: 'chevre', tartiner: 'fromages? (a tartiner|frais|ail)|fromage', poischiches: 'pois chiches?', haricotsrouges: 'haricots? rouges?|haricots?(?! verts?| blancs?)', haricotsblancs: 'haricots? blancs?|haricots?(?! verts?| rouges?)',
    oeufs: 'oeufs?|jaunes?', fromage: 'fromages?|parmesan|gruyere|emmental|cheddar|pecorino|comte|raclette', beurre: 'beurre(?! de cacahuete)', lait: 'lait(?! de coco)', hache: 'viande|boeuf|hachis', soja: '(sauce )?soja', noix: 'noix(?! de (muscade|coco))|amandes?', cacahuete: 'cacahuetes?',
    pomme: 'pommes?(?! de terre)', herbes: "herbes?", raselhanout: 'ras el hanout', piment: 'piment', pates: 'pates|spaghettis?|penne|coudes|vermicelles?', riz: 'riz', pain: 'pains?|tranches de pain', wraps: 'wraps?|tortillas?', mais: 'mais', bouillon: 'bouillon', olives: 'olives?', betterave: 'betteraves?',
    dinde: 'dinde|escalopes?', boeuf: 'boeuf|steak', knacks: 'knacks?|saucisses?', pate: 'pate', corned: 'corned.?beef', ailpoudre: 'ail en poudre|ail', fume: 'paprika fume|paprika', garam: 'garam( masala)?', cinq: 'cinq.epices', vanille: '(sucre )?vanille',
    orange: 'oranges?', citron: 'citrons?', soupe: 'sachet|soupe'
  }, REGLES = {};
  window.POPOTE_RAYONS.forEach(function (r) { r.ing.forEach(function (i) {
    var m = MOTS[i[0]] || nu(i[1]).split(/[ ,]/)[0].replace(/s$/, '') + 's?';
    REGLES[i[0]] = new RegExp("(^|[^a-z])(" + m + ')(?![a-z])');
  }); });
  // « mais » (la conjonction) n'est pas du maïs : on regarde le tréma avant de l'enlever.
  function voit(id, t) { return id === 'mais' ? /maïs/i.test(t) : id === 'pate' ? /pâtés?(?![a-zé])/i.test(t) : REGLES[id].test(nu(t)); }
  function trouve(id, t) { var m = id === 'mais' || id === 'pate' ? voit(id, t) && ['', '', id] : nu(t).match(REGLES[id]); return m ? m[2].length : 0; }
  // L'ingrédient dont parle une ligne : le mot reconnu le plus long.
  function reconnait(t) {
    var id = null, n = 0;
    Object.keys(REGLES).forEach(function (k) { var l = trouve(k, t); if (l > n) { n = l; id = k; } });
    if (id === 'knacks' && !/knack|bocal|strasbourg|francfort/.test(nu(t))) id = 'saucisse';
    if (id === 'ailpoudre' && !/poudre/.test(nu(t))) id = 'ail';
    if (id === 'fume' && !/fume/.test(nu(t))) id = 'paprika';
    if (id === 'tartiner' && !/tartiner|frais|ail/.test(nu(t))) id = 'fromage';
    if (id === 'tomate' || id === 'tomatesboite') id = /boite|conserve|pelee|concasse/.test(nu(t)) ? 'tomatesboite' : 'tomate';
    return id;
  }

  /* ---------- Les ustensiles ---------- */
  var OUTILS = [
    ['couvercle', 'Couvercle', /(^|[^e])couvre|couvert(?!s)|couvercle|egoutte(?!e)/],
    ['couteau', 'Couteau', /couteau|coupe(?! le feu)|(^|[^e] )hache|(oignon|ail|noix|persil|coriandre|menthe|basilic|epinards|amandes|cacahuetes)s? hache|emince|cisele|en (petits? |gros(ses)? |fines? |fins? |tres )*(des|rondelles|lamelles|lanieres|tranches|batonnets|cubes|quartiers|morceaux|copeaux|troncons|bouquets)/],
    ['rape', 'Râpe', /rape-verbe|(gingembre|carotte|muscade|concombre|courgette|pommes? de terre|patates?|betterave|pomme|celeri) rape/],
    ['bol', 'Bol', /\bbol\b|(^|[^a-z])bats|delaye|de cote|a part|assiette/],
    ['fourchette', 'Fourchette', /fourchette|ecrase-verbe|(^|[^a-z])bats|egrene/]
  ];
  function ustensiles(etapes, feu, pers) {
    // « râpe » et « écrase » (le geste) ne sont pas « râpé » et « écrasé » : on les marque avant d'enlever les accents.
    var t = nu(etapes.map(function (e) { return e.t; }).join(' ').replace(/(râpe|écrase)(?![a-zé])/gi, '$1-verbe'));
    return (feu ? [['casserole', 'Casserole ' + (pers === 2 ? '2 litres' : '1 litre')]] : []).concat(OUTILS.filter(function (o) { return o[2].test(t); }).map(function (o) { return [o[0], o[1]]; }));
  }
  // Le feu de l'étape, quand elle le dit.
  function feu(t) {
    t = nu(t);
    return /(coupe|eteins) le (feu|gaz)|hors du feu/.test(t) ? ['coupe', 'Feu coupé'] : /feu (tres |le plus )?(doux|bas)|doucement/.test(t) ? ['doux', 'Feu doux'] : /feu (vif|fort)|bouillir|ebullition/.test(t) ? ['vif', 'Feu fort'] : /feu moyen/.test(t) ? ['moyen', 'Feu moyen'] : null;
  }
  var TRAITS = {
    casserole: '<path d="M4 10h13v6a3.500 3.500 0 0 1-3.500 3.500h-6A3.500 3.500 0 0 1 4 16zM17 12h4.500M8 7c-1-1.200 1-1.800 0-3M13 7c-1-1.200 1-1.800 0-3"/>',
    couvercle: '<path d="M3.500 16.500h17M5 16.500c0-4.500 3-7 7-7s7 2.500 7 7M12 9.500V7M10.300 7h3.400"/>',
    couteau: '<path d="M4 20 14.500 9.500M14.500 9.500 19 4c2 4 .5 8-3.500 11l-3-3"/>',
    rape: '<path d="M8 8h8l2 12H6zM10 8V5.500a2 2 0 0 1 4 0V8M10 12h.01M14 12h.01M12 14.500h.01M9.500 17h.01M14.500 17h.01"/>',
    bol: '<path d="M3.500 11h17c0 5-3 8.500-8.500 8.500S3.500 16 3.500 11zM9 19.500h6"/>',
    fourchette: '<path d="M12 21v-9M8 3.500V8c0 2.500 1.500 4 4 4s4-1.500 4-4V3.500M12 3.500V8"/>',
    feu: '<path d="M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2.500 1.500-4 2.500-5 .2 1.600.8 2.400 1.600 2.800C10.300 8.500 10.500 5.500 12 3z"/>'
  };
  function trait(id) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TRAITS[id] + '</svg>'; }

  window.popoteGestes = { voit: voit, reconnait: reconnait, ustensiles: ustensiles, feu: feu, trait: trait, nu: nu };
})();
