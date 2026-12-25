/* Lost in Sauce : les plats « à toutes les sauces ». Une méthode, et on met dedans ce qu'on a.
   B(id, nom, accroche, minutes en tout, minutes de feu, eau en ml, socle, choix, classiques, méthode)
   Socle : « id quantité », « / » = l'un ou l'autre, « ; » = et.
   Choix : « Titre |combien au plus| ingrédients ». Après « : », le moment où ça part dans la casserole :
     A doré au début, B juste saisi, C avec l'eau, D à la fin, O œufs cassés dessus, E vers la fin de la cuisson, S semoule versée hors du feu, F étalé ou mélangé à la sauce, G pour la cuisson. */
(function () {
  'use strict';
  var liste = [];

  // quantité pour une personne, comment on le dit dans la recette, minutes pour le dorer
  var MOTS = {
    oignon: ['1 petit', 'l’oignon en lamelles', 4], ail: ['1 gousse', 'l’ail haché', 1], carotte: ['1', 'la carotte en rondelles très fines', 7],
    tomate: ['1 ou 2', 'la tomate en dés', 3], poivron: ['un demi', 'le poivron en lanières', 6], courgette: ['1 petite', 'la courgette en petits dés', 6],
    aubergine: ['1 petite', 'l’aubergine en petits dés', 9], champignons: ['1 poignée (100 g)', 'les champignons émincés', 5], poireau: ['un demi', 'le poireau en rondelles fines', 6],
    chou: ['quelques feuilles (150 g)', 'le chou en fines lanières', 8], epinards: ['1 grosse poignée (80 g)', 'les épinards', 2], concombre: ['un quart', 'le concombre en rondelles', 0],
    tomatesboite: ['1 petite boîte (200 g)', 'les tomates en boîte', 0], concentre: ['2 cuillères', 'le concentré de tomate', 0], mais: ['1 poignée (50 g)', 'le maïs', 1],
    petitspois: ['1 poignée (50 g)', 'les petits pois', 1], coco: ['150 ml', 'le lait de coco', 0], olives: ['1 poignée (30 g)', 'les olives', 1],
    corail: ['50 g', 'les lentilles corail', 0], poischiches: ['1 petite boîte (200 g)', 'les pois chiches égouttés', 2], haricotsrouges: ['1 petite boîte (200 g)', 'les haricots rouges égouttés', 2],
    haricotsblancs: ['1 petite boîte (200 g)', 'les haricots blancs égouttés', 2],
    fromage: ['1 morceau (40 g)', 'le fromage en petits bouts', 0], feta: ['50 g', 'la feta émiettée', 0], beurre: ['1 noix (10 g)', 'le beurre', 0], creme: ['3 cuillères', 'la crème', 0], lait: ['200 ml', 'le lait', 0],
    oeufs: ['1 ou 2', 'les œufs', 0],
    thon: ['1 boîte (140 g)', 'le thon égoutté', 0], sardines: ['1 boîte (125 g)', 'les sardines', 0], poisson: ['150 g', 'le poisson en gros morceaux', 0], lardons: ['1 poignée (75 g)', 'les lardons', 5],
    saucisse: ['1 (120 g)', 'la saucisse en rondelles', 8], jambon: ['1 tranche (40 g)', 'le jambon en lanières', 1], poulet: ['120 g', 'le poulet en petits dés', 8], hache: ['120 g', 'la viande hachée', 7],
    pates: ['50 g', 'les pâtes', 0], riz: ['50 g', 'le riz', 0], semoule: ['60 g', 'la semoule', 0], pdt: ['1 moyenne (120 g)', 'la pomme de terre en petits dés', 12], pain: ['1 morceau (60 g)', 'le pain en morceaux', 0],
    chips: ['1 bonne poignée (25 g)', 'les chips écrasées', 0],
    bouillon: ['1 cube', 'le bouillon', 0], ketchup: ['2 cuillères', 'le ketchup', 0], mayonnaise: ['1 cuillère', 'la mayonnaise', 0], soja: ['1 cuillère', 'la sauce soja', 0], moutarde: ['1 cuillère à café', 'la moutarde', 0],
    vinaigre: ['1 cuillère', 'le vinaigre', 0], citron: ['un demi', 'le jus du citron', 0], curry: ['1 cuillère à café', 'le curry', 0], cumin: ['1 pincée', 'le cumin', 0], paprika: ['1 pincée', 'le paprika', 0],
    piment: ['1 pincée', 'le piment', 0], herbes: ['1 pincée', 'les herbes', 0], cannelle: ['1 pincée', 'la cannelle', 0],
    banane: ['1', 'la banane en rondelles', 0], pomme: ['1', 'la pomme en petits dés', 0], raisins: ['1 poignée (30 g)', 'les raisins secs', 0], noix: ['1 poignée (30 g)', 'les noix', 0],
    chocolat: ['3 carrés (15 g)', 'le chocolat en morceaux', 0], sucre: ['1 cuillère', 'le sucre', 0], miel: ['1 cuillère', 'le miel', 0], cacahuete: ['1 belle cuillère', 'le beurre de cacahuète', 0],
    boulgour: ['40 g', 'le boulgour', 0], quinoa: ['40 g', 'le quinoa rincé', 0],
    haricotsverts: ['1 poignée (80 g)', 'les haricots verts en tronçons', 9], brocoli: ['1 poignée (80 g)', 'le brocoli en petits bouquets', 7], choufleur: ['1 poignée (100 g)', 'le chou-fleur en petits bouquets', 9],
    courge: ['1 tranche (150 g)', 'le potiron en petits dés', 9], patatedouce: ['1 petite (150 g)', 'la patate douce en petits dés', 12], betterave: ['1 petite (80 g)', 'la betterave en dés', 0], celeri: ['1 branche (50 g)', 'le céleri en petits morceaux', 5],
    radis: ['quelques-uns (50 g)', 'les radis en rondelles', 0], salade: ['quelques feuilles', 'la salade', 0], avocat: ['un demi', 'l’avocat en tranches', 0],
    persil: ['1 poignée (15 g)', 'le persil haché', 0], coriandre: ['quelques feuilles', 'la coriandre', 0], basilic: ['quelques feuilles', 'le basilic', 0], menthe: ['quelques feuilles', 'la menthe', 0], gingembre: ['un petit bout (5 g)', 'le gingembre râpé', 1],
    pesto: ['1 cuillère (20 g)', 'le pesto', 0], tomatessechees: ['4 morceaux (25 g)', 'les tomates séchées en lanières', 0], cornichons: ['2 ou 3 (20 g)', 'les cornichons en rondelles', 0], capres: ['1 cuillère (10 g)', 'les câpres', 0],
    yaourt: ['2 cuillères', 'le yaourt', 0], mozzarella: ['une demi-boule (60 g)', 'la mozzarella en morceaux', 0], tofu: ['120 g', 'le tofu en dés', 7],
    chorizo: ['50 g', 'le chorizo en rondelles', 3], crevettes: ['120 g', 'les crevettes', 5], maquereau: ['1 petite boîte (110 g)', 'le maquereau en morceaux', 0], anchois: ['3 filets (10 g)', 'les anchois', 1],
    orange: ['1', 'l’orange en morceaux', 0], dattes: ['3 (30 g)', 'les dattes en morceaux', 0], confiture: ['1 cuillère (20 g)', 'la confiture', 0], cacao: ['1 cuillère (8 g)', 'le cacao', 0],
    harissa: ['une demi-cuillère à café', 'la harissa', 0], curcuma: ['1 pincée', 'le curcuma', 0], raselhanout: ['1 cuillère à café', 'le ras el hanout', 0], muscade: ['1 pincée', 'la muscade', 0], thym: ['1 brin', 'le thym', 0],
    dinde: ['120 g', 'la dinde en petits dés', 8], boeuf: ['1 petit steak (120 g)', 'le bœuf en fines lanières', 4], porc: ['120 g', 'le porc en petits dés', 8], merguez: ['2 (110 g)', 'les merguez en rondelles', 9],
    saumon: ['120 g', 'le saumon en dés', 0], saucisson: ['50 g', 'le saucisson en petits dés', 2], knacks: ['2 (100 g)', 'les saucisses en bocal en rondelles', 3], corned: ['1 petite boîte (200 g)', 'le corned-beef émietté', 2],
    pate: ['1 petite boîte (80 g)', 'le pâté', 0], chevre: ['50 g', 'le chèvre en morceaux', 0], tartiner: ['2 cuillères (40 g)', 'le fromage à tartiner', 0], poire: ['1', 'la poire en petits dés', 0],
    romarin: ['1 brin', 'le romarin', 0], ailpoudre: ['1 pincée', 'l’ail en poudre', 0], fume: ['1 pincée', 'le paprika fumé', 0], garam: ['une demi-cuillère à café', 'le garam masala', 0], cinq: ['1 pincée', 'les cinq épices', 0],
    vanille: ['1 cuillère à café', 'le sucre vanillé', 0],
    origan: ['1 pincée', 'l’origan', 0], laurier: ['1 feuille', 'le laurier', 0], sesame: ['1 cuillère à café', 'le sésame', 0]
  };
  var CRUS = { dinde: 1, porc: 1, merguez: 1, saucisse: 1, poulet: 1, hache: 1, lardons: 1, crevettes: 1 };
  var CRU_DIT = { carotte: 'la carotte en copeaux', courgette: 'la courgette en fines lamelles' };
  // ce qui apporte ou boit de l'eau
  var EAU = { tomatesboite: -120, coco: -140, tomate: -40, lait: -200, corail: 130, courge: -30 };

  function joindre(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1]; }
  function B(id, nom, accroche, temps, feu, eau, socle, choix, classiques, methode) {
    liste.push({
      id: id, nom: nom, accroche: accroche, temps: temps, feu: feu, eau: eau, methode: methode,
      socle: socle.split(';').map(function (g) { return g.trim().split('/').map(function (x) { x = x.trim(); var i = x.indexOf(' '); return { id: x.slice(0, i), q: x.slice(i + 1) }; }); }),
      choix: choix.trim().split('\n').map(function (l) {
        var p = l.split('|');
        return { nom: p[0].trim(), max: +p[1], ing: p[2].trim().split(/\s+/).map(function (x) { x = x.split(':'); return { id: x[0], q: MOTS[x[0]][0], quand: x[1] }; }) };
      }),
      classiques: classiques.trim().split('\n').map(function (l) { var p = l.split(':'); return { nom: p[0].trim(), ing: p[1].trim().split(/\s+/) }; })
    });
  }

  /* ---------- Ce que donne un choix : les étapes, l'eau, le temps ---------- */
  function composer(b, pris, socle) {
    var par = {}, eau = b.eau, e = [], sup = 0;
    b.choix.forEach(function (c) { c.ing.forEach(function (i) { if (pris.indexOf(i.id) >= 0) { (par[i.quand] = par[i.quand] || []).push(i.id); if (i.quand === 'C' && eau) eau += EAU[i.id] || 0; } }); });
    var x = {
      a: function (q) { return !!par[q]; },
      dit: function (q, sauf) { return joindre((par[q] || []).filter(function (i) { return i !== sauf; }).map(function (i) { return b.cru && CRU_DIT[i] || MOTS[i][1]; })); },
      pris: function (i) { return pris.indexOf(i) >= 0; },
      socle: socle,
      // du bouillon ou de la sauce soja : c'est déjà salé
      eau: function () { return eau + ' ml d’eau' + (pris.concat(socle).indexOf('bouillon') >= 0 || pris.indexOf('soja') >= 0 || b.sucre ? '' : ' salée'); },
      dorer: function (avec) {
        if (par.A) {
          var m = Math.max.apply(null, par.A.map(function (i) { return MOTS[i][2]; })), cru = par.A.some(function (i) { return CRUS[i]; });
          sup += m; x.etape((avec ? 'Enlève le couvercle, ajoute ' + x.dit('A') + ' et fais dorer' : 'Fais dorer ' + x.dit('A') + ' dans un peu d’huile') + ', en remuant' + (cru ? ', jusqu’à ce que tout soit cuit à cœur' : '') + '.', m);
        }
        if (par.B) { sup += 2; x.etape((par.A || avec ? 'Ajoute ' : 'Fais revenir ') + x.dit('B') + (par.A || avec ? '' : ' dans un peu d’huile') + ', une minute ou deux.'); }
      },
      etape: function (t, m) { e.push({ t: t, m: m || 0 }); },
      plus: function (m) { sup += m; }
    };
    b.methode(x);
    return { etapes: e, eau: eau, temps: b.temps + sup, feu: b.feu ? b.feu + sup : 0 };
  }

  /* ---------- Les bases ---------- */
  B('onepot', 'One pot pasta', 'Tout cuit ensemble, pâtes comprises. L’eau devient la sauce.', 13, 11, 420, 'pates 130 g',
    `La sauce |1| tomatesboite:C concentre:C coco:C creme:D pesto:D
    Les légumes |2| oignon:A ail:C tomate:C champignons:A courgette:C poivron:A epinards:C poireau:A carotte:C aubergine:A petitspois:C brocoli:C haricotsverts:C courge:C tomatessechees:C
    Pour caler |1| thon:D sardines:D lardons:A saucisse:A merguez:A knacks:A poulet:A dinde:A jambon:D hache:A poischiches:C haricotsblancs:C chorizo:A saucisson:A crevettes:A tofu:A maquereau:D anchois:B
    Le goût |2| bouillon:C herbes:C romarin:C piment:C olives:C curry:C paprika:C fume:C moutarde:D citron:D thym:C origan:C laurier:C harissa:C capres:D muscade:D persil:D basilic:D
    Pour finir |1| fromage:D feta:D chevre:D beurre:D mozzarella:D`,
    `La vraie, tomate et ail : tomatesboite ail herbes fromage
    Thon tomate : concentre thon oignon olives
    Carbonara de sacoche : creme lardons oignon fromage
    Champignons crème : creme champignons ail bouillon
    Coco curry : coco curry carotte poulet
    Grecque : tomate olives feta herbes
    Pesto haricots verts : pesto haricotsverts fromage
    Tomates séchées : tomatessechees ail basilic mozzarella`,
    function (x) {
      x.dorer();
      x.etape((x.a('A') || x.a('B') ? 'Ajoute' : 'Mets dans la casserole') + ' les pâtes et ' + x.eau() + ', à froid' + (x.a('C') ? ', avec ' + x.dit('C') : '') + '.');
      x.etape('Porte à ébullition, puis cuis en remuant souvent, jusqu’à ce que l’eau soit devenue une sauce.', 10);
      x.etape(x.a('D') ? 'Coupe le feu, puis mélange avec ' + x.dit('D') + '. Poivre.' : 'Coupe le feu, ajoute un filet d’huile et du poivre.');
    });

  B('omelette', 'Omelette', 'Des œufs, et n’importe quoi dedans.', 8, 5, 0, 'oeufs 3',
    `Les légumes |2| oignon:A ail:B tomate:A champignons:A courgette:A poivron:A epinards:B poireau:A pdt:A aubergine:A petitspois:B mais:B haricotsverts:A brocoli:A tomatessechees:F
    Pour caler |1| jambon:B lardons:A saucisse:A merguez:A knacks:A thon:F chips:F haricotsrouges:B chorizo:A saucisson:A crevettes:A anchois:F
    Le fromage |1| fromage:D feta:D chevre:D mozzarella:D
    Le goût |2| herbes:F piment:F paprika:F curry:F moutarde:F creme:F persil:F basilic:F menthe:F coriandre:F thym:F origan:F harissa:F curcuma:F muscade:F`,
    `Paysanne : pdt lardons oignon
    Forestière : champignons ail fromage
    Jambon fromage : jambon fromage
    Espagnole : pdt oignon
    Épinards feta : epinards feta
    Mexicaine : haricotsrouges mais piment fromage
    Fines herbes : persil basilic`,
    function (x) {
      x.dorer();
      x.etape('Bats 3 œufs avec du sel et du poivre' + (x.a('F') ? ', puis ajoute ' + x.dit('F') : '') + '.');
      x.etape((x.a('A') || x.a('B') ? 'Verse les œufs dessus' : 'Fais chauffer un peu d’huile ou de beurre et verse les œufs') + '. Laisse prendre à feu doux, en ramenant les bords vers le milieu.', 4);
      x.etape((x.a('D') ? 'Ajoute ' + x.dit('D') + ' et plie' : 'Plie') + ' l’omelette en deux. Si ça casse, ce sont des œufs brouillés.');
    });

  B('riz', 'Riz tout-en-un', 'Le riz cuit avec le reste et prend tout le goût.', 19, 13, 280, 'riz 130 g',
    `La sauce |1| tomatesboite:C concentre:C coco:C
    Les légumes |2| oignon:A ail:B carotte:A poivron:A courgette:A champignons:A petitspois:C mais:C poireau:A chou:A tomate:C epinards:C brocoli:C haricotsverts:C choufleur:C courge:C patatedouce:C celeri:A
    Pour caler |2| oeufs:O poulet:A dinde:A porc:A saucisse:A merguez:A knacks:A lardons:A jambon:D thon:D hache:A haricotsrouges:C poischiches:C chorizo:A saucisson:A crevettes:A tofu:A maquereau:D
    Le goût |2| bouillon:C ailpoudre:C curry:C cinq:C cumin:C paprika:C fume:C piment:C soja:D citron:D herbes:C romarin:C raisins:C curcuma:C raselhanout:C gingembre:B harissa:C thym:C laurier:C coriandre:D persil:D sesame:D
    Pour finir |1| beurre:D fromage:D`,
    `Cantonais : oeufs petitspois jambon soja
    Façon paella : poulet poivron paprika bouillon
    Curry coco : coco curry carotte poischiches
    Mexicain : haricotsrouges mais cumin tomate
    Tomate saucisse : concentre saucisse oignon paprika
    Façon risotto : champignons oignon bouillon fromage
    Chorizo petits pois : chorizo petitspois oignon curcuma`,
    function (x) {
      x.dorer();
      x.etape((x.a('A') || x.a('B') ? 'Ajoute le riz et remue' : 'Fais chauffer le riz dans un peu d’huile') + ' une minute.');
      x.etape('Verse ' + x.eau() + (x.a('C') ? ', avec ' + x.dit('C') : '') + '. À ébullition, couvre et baisse au minimum.', 12);
      if (x.a('O')) { x.plus(1); x.etape('Casse les œufs dessus, à feu doux, couvre, puis remue tout quand ils sont pris.', 4); }
      else x.etape('Coupe le feu et laisse reposer sans ouvrir.', 3);
      x.etape(x.a('D') ? 'Mélange avec ' + x.dit('D') + '. Goûte, poivre.' : 'Goûte, sale et poivre.');
    });

  B('nouilles', 'Bol de nouilles', 'Un bouillon, des nouilles, et tout ce qui traîne.', 10, 8, 450, 'nouilles 1 sachet (85 g)',
    `Les légumes |2| carotte:C chou:C champignons:C epinards:C poireau:C ail:C oignon:A poivron:C petitspois:C mais:C courgette:C brocoli:C
    Pour caler |1| oeufs:O poulet:A dinde:A porc:A jambon:D sardines:D thon:D saucisse:A merguez:A knacks:A lardons:A hache:A crevettes:A tofu:A
    Le goût |3| bouillon:C soja:D curry:C cinq:C piment:C citron:D cacahuete:D coco:C gingembre:C coriandre:D menthe:D sesame:D
    Pour finir |1| fromage:D beurre:D`,
    `Ramen du bivouac : oeufs epinards bouillon soja
    Cacahuète : cacahuete soja carotte piment
    Coco curry : coco curry poulet champignons
    Coréennes : oeufs fromage piment
    Chou et lardons : lardons chou soja
    Tofu gingembre : tofu gingembre soja brocoli`,
    function (x) {
      x.dorer();
      x.etape('Verse ' + x.eau() + (x.a('C') ? ', avec ' + x.dit('C') + ',' : '') + ' et porte à ébullition.' + (x.pris('bouillon') ? '' : ' S’il y a une poudre dans le sachet, mets-la et ne sale pas.'), x.a('C') ? 3 : 0);
      x.etape('Ajoute les nouilles et cuis-les le temps écrit sur le sachet.', 3);
      if (x.a('O')) { x.plus(2); x.etape('Casse les œufs dedans, couvre et attends que le blanc soit pris.', 3); }
      x.etape(x.a('D') ? 'Coupe le feu et ajoute ' + x.dit('D') + '. Goûte.' : 'Goûte, poivre, mange chaud.');
    });

  B('semoule', 'Semoule express', 'Presque pas de gaz : la semoule gonfle toute seule.', 8, 2, 170, 'semoule 130 g',
    `Les légumes |2| oignon:A courgette:A poivron:A carotte:A tomate:D aubergine:A ail:B epinards:B mais:C concombre:D petitspois:C haricotsverts:A brocoli:A betterave:D radis:D tomatessechees:C avocat:D
    Pour caler |1| poischiches:C thon:D sardines:D saucisse:A merguez:A knacks:A poulet:A dinde:A porc:A hache:A feta:D chevre:D jambon:D crevettes:A chorizo:A saucisson:A maquereau:D
    Le goût |3| bouillon:C ailpoudre:C cumin:C curry:C paprika:C fume:C piment:C raisins:C olives:D citron:D herbes:C romarin:C raselhanout:C curcuma:C harissa:C persil:D coriandre:D menthe:D dattes:D orange:D
    Pour finir |1| beurre:D noix:D`,
    `Façon couscous : poischiches carotte courgette bouillon raisins
    Façon taboulé : tomate concombre citron
    Thon citron : thon citron olives
    Merguez du pauvre : saucisse poivron cumin piment
    Grecque : feta tomate olives herbes
    Marocaine : poulet raselhanout raisins oignon`,
    function (x) {
      x.dorer();
      x.etape('Verse ' + x.eau() + (x.a('C') ? ', avec ' + x.dit('C') + ',' : '') + ' et porte à ébullition.');
      x.etape('Coupe le feu, verse la semoule en pluie, remue une fois et couvre.', 5);
      x.etape('Égrène à la fourchette avec un filet d’huile' + (x.a('D') ? ', puis ajoute ' + x.dit('D') : '') + '.');
    });

  B('patates', 'Poêlée de patates', 'Des patates dorées, et le reste par-dessus.', 18, 14, 0, 'pdt 3 moyennes (350 g)',
    `Les légumes |2| oignon:A ail:B poivron:A champignons:A poireau:A courgette:A chou:A tomate:A epinards:B haricotsverts:A brocoli:A
    Pour caler |1| oeufs:O lardons:A saucisse:A merguez:A knacks:A jambon:B sardines:D thon:D hache:A chorizo:A saucisson:A maquereau:D
    Le goût |2| paprika:D fume:D herbes:D cumin:D piment:D moutarde:D ketchup:D curry:D thym:D origan:D persil:D coriandre:D muscade:D harissa:D curcuma:D cornichons:D
    Pour finir |2| fromage:D feta:D chevre:D beurre:D creme:D yaourt:D`,
    `Façon tartiflette : lardons oignon creme fromage
    Œufs patates : oeufs oignon paprika
    Saucisse moutarde : saucisse oignon moutarde
    Forestière : champignons ail herbes beurre
    Bravas : tomate ail piment paprika`,
    function (x) {
      x.etape('Coupe les patates en dés d’un centimètre, sans les peler. Mets-les avec 2 cuillères d’huile, 3 cuillères d’eau et du sel, puis couvre et remue de temps en temps.', 12);
      if (!x.a('A')) x.etape('Enlève le couvercle et laisse dorer sans trop toucher.', 3);
      x.dorer(true);
      if (x.a('O')) { x.plus(4); x.etape('Casse les œufs dessus et couvre jusqu’à ce que le blanc soit pris.', 4); }
      x.etape(x.a('D') ? 'Mélange avec ' + x.dit('D') + '. Poivre.' : 'Poivre et mange dans la casserole.');
    });

  B('soupe', 'Soupe de fond de sacoche', 'Les légumes fatigués font les meilleures soupes.', 26, 23, 600, 'bouillon 1 cube',
    `Les légumes |3| carotte:C poireau:A oignon:A pdt:C chou:C courgette:C tomate:C champignons:A epinards:C ail:C petitspois:C mais:C concentre:C courge:C brocoli:C choufleur:C patatedouce:C haricotsverts:C celeri:A
    Pour caler |1| pates:E riz:C corail:C haricotsblancs:C poischiches:C boulgour:E quinoa:C
    La viande ou l’œuf |1| lardons:A saucisse:A merguez:A knacks:A poulet:A dinde:A porc:A oeufs:O poisson:E saumon:E chorizo:A saucisson:A crevettes:E tofu:E
    Le goût |2| herbes:C romarin:C curry:C cumin:C paprika:C fume:C piment:C citron:D coco:C gingembre:C curcuma:C thym:C laurier:C harissa:C raselhanout:C muscade:D persil:D coriandre:D menthe:D
    Pour finir |1| fromage:D creme:D beurre:D pain:D`,
    `Façon minestrone : carotte courgette concentre pates herbes
    Poireau patate : poireau pdt creme
    Corail coco : corail coco carotte curry
    Chou lardons : chou carotte lardons pain
    À l’ail et à l’œuf : ail oeufs paprika pain
    Du pêcheur : poisson pdt tomate ail
    Potiron muscade : courge oignon creme muscade
    Thaï : crevettes champignons gingembre coco`,
    function (x) {
      x.dorer();
      x.etape('Ajoute ' + x.eau() + ' et le bouillon' + (x.a('C') ? ', avec ' + x.dit('C') : '') + '. Porte à ébullition, puis laisse cuire à couvert.', x.a('E') ? 10 : 20);
      if (x.a('E')) x.etape('Ajoute ' + x.dit('E') + ' et remue de temps en temps.', 10);
      if (x.a('O')) { x.plus(3); x.etape('Casse les œufs dedans, sans remuer, et couvre.', 3); }
      x.etape(x.a('D') ? 'Coupe le feu et ajoute ' + x.dit('D') + '. Goûte avant de saler.' : 'Goûte avant de saler, poivre.');
    });

  B('curry', 'Curry de ce que tu as', 'Le curry pardonne tout. Même la courgette molle.', 19, 17, 100, 'curry 1 cuillère; coco 200 ml / tomatesboite 1 petite boîte (200 g)',
    `Les légumes |3| oignon:A ail:B carotte:C courgette:C aubergine:A poivron:A champignons:A epinards:C chou:C pdt:C petitspois:C choufleur:C brocoli:C patatedouce:C courge:C haricotsverts:C
    Pour caler |1| poischiches:C poulet:A dinde:A porc:A corail:C oeufs:O poisson:E saumon:E haricotsblancs:C hache:A crevettes:A tofu:A
    Le goût |2| cumin:C piment:C citron:D raisins:C cacahuete:D gingembre:B curcuma:C coriandre:D menthe:D yaourt:D
    À manger avec |1| semoule:S pain:D`,
    `Pois chiches épinards : poischiches epinards ail semoule
    Poulet : poulet oignon poivron pain
    Lentilles corail : corail oignon carotte pain
    Poisson citron : poisson poivron citron semoule
    Aux œufs : oeufs oignon petitspois pain
    Patate douce : patatedouce poischiches coriandre semoule`,
    function (x) {
      x.dorer();
      x.etape((x.a('A') || x.a('B') ? 'Ajoute le curry et remue' : 'Fais chauffer le curry dans un peu d’huile') + ' trente secondes.');
      x.etape('Verse ' + (x.socle[1] === 'coco' ? 'le lait de coco' : 'les tomates en boîte') + ' et ' + x.eau() + (x.a('C') ? ', avec ' + x.dit('C') : '') + '. Laisse mijoter à couvert, en remuant.', x.a('E') ? 7 : 15);
      if (x.a('E')) x.etape('Pose ' + x.dit('E') + ' dans la sauce et couvre.', 8);
      if (x.a('O')) { x.plus(4); x.etape('Casse les œufs dedans et couvre jusqu’à ce que le blanc soit pris.', 4); }
      if (x.a('S')) x.etape('Coupe le feu, verse la semoule et couvre : elle boit la sauce.', 5);
      x.etape(x.a('D') ? 'Termine avec ' + x.dit('D') + '. Goûte et sale.' : 'Goûte et sale.');
    });

  B('puree', 'Purée garnie', 'Trois minutes de gaz, et ça tient au ventre.', 6, 3, 470, 'puree 80 g',
    `Les légumes |2| oignon:A ail:B champignons:A poireau:A epinards:B petitspois:C mais:C carotte:A brocoli:A courge:A
    Pour caler |1| saucisse:A merguez:A knacks:A lardons:A jambon:D thon:D hache:A corned:A sardines:D chorizo:A saucisson:A maquereau:D
    Pour finir |2| fromage:D beurre:D creme:D moutarde:D feta:D chevre:D mozzarella:D
    Le goût |1| herbes:C romarin:C paprika:D fume:D cumin:D curry:C muscade:D thym:C persil:D`,
    `Façon hachis : hache oignon fromage
    Saucisse moutarde : saucisse oignon moutarde
    Façon aligot : ail fromage creme
    Poireau lardons : poireau lardons creme
    Thon : thon ail herbes`,
    function (x) {
      x.dorer();
      x.etape('Verse ' + x.eau() + (x.a('C') ? ', avec ' + x.dit('C') : '') + '. Dès que ça frémit, coupe le feu.');
      x.etape('Verse la purée en flocons, mélange et attends une minute.', 1);
      x.etape(x.a('D') ? 'Ajoute ' + x.dit('D') + ', puis poivre.' : 'Ajoute un filet d’huile et du poivre.');
    });

  B('croque', 'Croque à la casserole', 'Du pain, du fromage qui fond, et ce que tu veux entre les deux.', 9, 6, 0, 'pain 4 tranches (160 g) / wraps 2; fromage 60 g',
    `Dedans |2| jambon:D thon:D tomate:D oignon:D epinards:D poivron:D haricotsrouges:D mais:D olives:D pomme:D chips:D chorizo:D saucisson:D tomatessechees:D anchois:D cornichons:D avocat:D
    Le goût |2| moutarde:F ketchup:F mayonnaise:F herbes:D piment:D miel:F pesto:F confiture:F harissa:F basilic:D origan:D
    Pour dorer |1| beurre:G`,
    `Le vrai : jambon moutarde beurre
    Thon fondant : thon mayonnaise oignon
    Quesadilla : haricotsrouges mais piment
    Pizza : ketchup olives herbes
    Miel pomme : miel pomme beurre`,
    function (x) {
      var p = x.socle[0] === 'wraps';
      x.etape((x.a('F') ? 'Étale ' + x.dit('F') + ' sur ' + (p ? 'les wraps' : 'le pain') + '. Garnis' : 'Garnis ' + (p ? 'les wraps' : 'le pain')) + ' avec ' + (x.a('D') ? x.dit('D') + ', mets le fromage' : 'le fromage') + ', puis ' + (p ? 'plie.' : 'referme.'));
      x.etape('Coupe à la taille de ta casserole. Fais chauffer ' + (x.a('G') ? 'le beurre' : 'un fond d’huile') + ' à feu doux, pose et couvre.', 3);
      x.etape('Retourne, appuie un peu et laisse dorer l’autre côté.', 3);
    });

  B('cassecroute', 'Casse-croûte', 'Zéro gaz, zéro vaisselle. Le midi au bord de la route.', 5, 0, 0, 'pain 1 beau morceau (100 g) / wraps 2',
    `À étaler |1| mayonnaise:F moutarde:F tartiner:F pate:F beurre:F ketchup:F cacahuete:F pesto:F yaourt:F confiture:F harissa:F
    Pour caler |1| thon:D sardines:D jambon:D knacks:D fromage:D feta:D chevre:D poischiches:D chorizo:D saucisson:D maquereau:D mozzarella:D
    Les légumes |3| tomate:D concombre:D oignon:D carotte:D epinards:D poivron:D mais:D olives:D chips:D salade:D radis:D avocat:D cornichons:D betterave:D
    Le goût |2| citron:D herbes:D piment:D miel:D banane:D basilic:D menthe:D capres:D`,
    `Jambon beurre : jambon beurre
    Thon mayo : thon mayonnaise mais
    Sardines citron : sardines citron oignon
    Grec : feta concombre tomate olives
    Cacahuète banane : cacahuete banane
    Fromage chips : fromage chips moutarde
    Italien : pesto mozzarella tomate basilic
    Espagnol : chorizo tomate`,
    function (x) {
      var p = x.socle[0] === 'wraps';
      if (x.a('F')) x.etape('Étale ' + x.dit('F') + ' sur ' + (p ? 'les wraps.' : 'le pain.'));
      x.etape(x.a('D') ? 'Garnis avec ' + x.dit('D') + '.' : 'Garnis avec ce que tu choisis plus haut.');
      x.etape(p ? 'Roule bien serré, en repliant le bas.' : 'Referme et appuie. Meilleur après dix minutes d’attente.');
    });
  liste[liste.length - 1].cru = true;

  B('salade', 'Salade de boîtes', 'On ouvre, on mélange, on mange. Sans gaz.', 6, 0, 0, 'poischiches 1 boîte (400 g) / haricotsblancs 1 boîte (400 g) / haricotsrouges 1 boîte (400 g)',
    `Les légumes |3| tomate:D concombre:D oignon:D poivron:D carotte:D mais:D olives:D epinards:D avocat:D betterave:D radis:D salade:D celeri:D cornichons:D tomatessechees:D
    Pour caler |1| thon:D sardines:D feta:D chevre:D fromage:D jambon:D maquereau:D mozzarella:D chorizo:D saucisson:D anchois:D
    La sauce |2| citron:F vinaigre:F moutarde:F mayonnaise:F soja:F yaourt:F pesto:F harissa:F
    Le goût |2| cumin:F paprika:F piment:F herbes:F ail:F noix:D raisins:D persil:D coriandre:D menthe:D basilic:D capres:D raselhanout:F`,
    `Grecque : feta concombre tomate olives citron
    Thon oignon : thon oignon vinaigre
    Mexicaine : mais poivron piment citron
    Marocaine : carotte raisins cumin citron
    Du placard : thon mais mayonnaise
    Libanaise : persil tomate oignon citron
    Avocat : avocat mais coriandre citron`,
    function (x) {
      x.etape('Égoutte ' + { poischiches: 'les pois chiches', haricotsblancs: 'les haricots blancs', haricotsrouges: 'les haricots rouges' }[x.socle[0]] + ' et rince-les si tu as assez d’eau.');
      x.etape('Mélange 2 cuillères d’huile' + (x.a('F') ? ', ' + x.dit('F') : '') + ', du sel et du poivre.');
      x.etape('Ajoute ' + (x.a('D') ? x.dit('D') + ', puis mélange tout.' : 'les légumes que tu choisis plus haut, puis mélange tout.'));
    });
  liste[liste.length - 1].cru = true;

  B('porridge', 'Porridge à tout', 'Le petit déj qui te tient jusqu’à midi.', 7, 5, 350, 'avoine 80 g',
    `Le fruit |2| banane:C pomme:C poire:C raisins:C orange:D dattes:C
    Le sucré |1| miel:D sucre:D chocolat:D confiture:D cacao:C
    Le gras |2| lait:C beurre:D cacahuete:D noix:D creme:D yaourt:D sesame:D
    Le goût |1| cannelle:C vanille:C citron:D gingembre:C curcuma:C muscade:C`,
    `Banane chocolat : banane chocolat
    Tarte aux pommes : pomme cannelle sucre beurre
    Cacahuète banane : cacahuete banane miel
    Randonneur : raisins noix miel lait
    Dattes orange : dattes orange cannelle
    Chocolat chaud : cacao banane lait`,
    function (x) {
      x.etape('Mets les flocons et ' + x.eau() + ' dans la casserole' + (x.a('C') ? ', avec ' + x.dit('C') : '') + '.');
      x.etape('Chauffe à feu doux en remuant, jusqu’à ce que ce soit crémeux.', 5);
      x.etape(x.a('D') ? 'Coupe le feu et ajoute ' + x.dit('D') + '.' : 'Coupe le feu et attends une minute, ça épaissit encore.');
    });
  liste[liste.length - 1].sucre = true;

  // Ce que « Compose pour moi » ne met jamais ensemble. Toi, tu fais ce que tu veux.
  var FACHES = {
    coco: 'fromage feta moutarde ketchup creme olives herbes beurre paprika sardines jambon saucisse lardons'.split(' '),
    curry: 'ketchup olives feta herbes moutarde fromage sardines paprika jambon'.split(' '),
    soja: 'fromage feta creme olives herbes tomatesboite concentre moutarde cumin paprika mayonnaise ketchup curry'.split(' '),
    cacahuete: 'thon sardines fromage feta jambon mayonnaise tomate olives citron herbes creme concombre oignon epinards poivron mais chips'.split(' '),
    sardines: 'fromage creme feta raisins cumin noix'.split(' '),
    raisins: 'fromage herbes thon jambon olives ketchup oeufs moutarde mayonnaise'.split(' '),
    miel: 'thon sardines tomate ketchup mayonnaise olives oignon haricotsrouges mais poivron jambon concombre poischiches piment herbes epinards'.split(' '),
    banane: 'thon sardines tomate mayonnaise moutarde ketchup jambon fromage feta oignon concombre poivron olives mais carotte epinards chips poischiches herbes piment citron'.split(' '),
    pomme: 'thon tomate ketchup mayonnaise olives haricotsrouges mais poivron chips piment herbes epinards'.split(' '),
    noix: 'thon mayonnaise mais saucisse'.split(' '),
    ketchup: 'creme feta citron epinards champignons thon'.split(' '),
    mayonnaise: 'feta haricotsrouges raisins cumin vinaigre epinards'.split(' '),
    citron: 'creme fromage saucisse lardons hache jambon vinaigre raisins lait cacahuete'.split(' '),
    thon: 'cumin beurre noix chips curry'.split(' '),
    chips: 'champignons epinards curry creme pdt'.split(' '),
    pesto: 'curry soja coco cumin paprika moutarde ketchup raselhanout harissa curcuma cacahuete piment miel muscade sardines maquereau chorizo raisins mais tomatesboite concentre creme vinaigre banane cannelle'.split(' '),
    yaourt: 'soja fromage mozzarella pesto creme lait mayonnaise ketchup chorizo sardines thon anchois vinaigre banane moutarde beurre chocolat cacao cacahuete'.split(' '),
    confiture: 'thon sardines tomate oignon concombre jambon maquereau chorizo mozzarella carotte epinards poivron mais olives chips haricotsrouges cornichons radis avocat betterave salade anchois tomatessechees capres basilic origan menthe herbes piment feta poischiches citron moutarde ketchup mayonnaise'.split(' '),
    gingembre: 'fromage feta mozzarella olives herbes thym origan pesto basilic creme capres jambon lardons muscade cacao yaourt'.split(' '),
    sesame: 'fromage feta mozzarella chorizo thym laurier concentre jambon'.split(' '),
    coriandre: 'fromage thym origan muscade basilic herbes pesto capres moutarde jambon lardons creme cornichons'.split(' '),
    menthe: 'fromage thym muscade jambon lardons saucisse chorizo moutarde basilic pesto capres sardines maquereau anchois cornichons pdt'.split(' '),
    basilic: 'curry coco soja cumin raselhanout curcuma moutarde cornichons mayonnaise raisins betterave cacahuete miel banane chips'.split(' '),
    muscade: 'coco curry piment harissa soja sardines thon maquereau crevettes anchois citron olives tomatesboite concentre capres cumin cacao orange'.split(' '),
    raselhanout: 'curry soja coco fromage creme herbes thym origan moutarde ketchup jambon chorizo mozzarella sardines maquereau cornichons'.split(' '),
    curcuma: 'ketchup moutarde pesto soja jambon sardines maquereau origan herbes cornichons cacao chocolat confiture orange mozzarella'.split(' '),
    harissa: 'curry coco soja creme fromage moutarde ketchup jambon miel banane cacahuete mozzarella cornichons'.split(' '),
    chorizo: 'curry coco soja cacahuete miel raisins banane anchois maquereau saucisse lardons cornichons moutarde betterave creme'.split(' '),
    crevettes: 'fromage feta mozzarella moutarde ketchup raisins lardons saucisse jambon poulet hache thon maquereau oeufs haricotsrouges muscade'.split(' '),
    maquereau: 'fromage feta mozzarella raisins curry cumin coco miel banane creme thon poulet saucisse courge sesame avocat'.split(' '),
    anchois: 'curry coco soja raisins miel banane cumin haricotsrouges mais ketchup feta creme betterave avocat'.split(' '),
    tofu: 'fromage feta mozzarella creme olives herbes thym origan laurier harissa moutarde pesto tomatesboite'.split(' '),
    orange: 'thon sardines maquereau feta jambon tomate tomatessechees chorizo citron olives concombre mais chocolat lait yaourt harissa saucisse bouillon'.split(' '),
    dattes: 'thon sardines maquereau feta tomate tomatessechees chorizo citron olives concombre mais crevettes jambon raisins harissa'.split(' '),
    cacao: 'orange citron pomme confiture'.split(' '),
    tomatessechees: 'curry coco soja raisins courge ketchup raselhanout tomate'.split(' '),
    capres: 'curry coco soja raisins courge cumin miel banane cannelle beurre cacahuete'.split(' '),
    cornichons: 'curry raisins cumin feta miel banane olives curcuma cacahuete tomatessechees avocat'.split(' '),
    betterave: 'tomate sardines thon mais chorizo olives poivron cacahuete banane'.split(' '),
    avocat: 'raisins courgette aubergine jambon cacahuete banane betterave carotte'.split(' '),
    courge: 'olives citron thon sardines coriandre concombre'.split(' '),
    radis: 'raisins cacahuete banane miel ketchup dattes orange'.split(' '),
    saucisson: 'curry coco soja cacahuete miel raisins banane creme lardons saucisse merguez knacks chorizo'.split(' '), merguez: 'soja coco creme curry cacahuete lardons saucisse chorizo miel banane moutarde cinq pesto'.split(' '),
    knacks: 'coco curry soja raisins cacahuete harissa saucisse lardons cinq raselhanout'.split(' '), corned: 'coco curry fromage feta soja pesto cinq raisins'.split(' '), pate: 'fromage feta chevre thon sardines maquereau banane miel menthe jambon chorizo poischiches'.split(' '),
    saumon: 'fromage feta mozzarella chorizo raisins saucisse lardons cumin raselhanout haricotsrouges'.split(' '), porc: 'feta chevre olives'.split(' '), chevre: 'curry coco soja ketchup cacahuete chorizo thon sardines maquereau anchois cinq mayonnaise'.split(' '),
    tartiner: 'banane miel cacahuete fromage feta mozzarella chevre'.split(' '), cinq: 'fromage feta chevre creme olives herbes thym origan romarin curry tomatesboite cumin raselhanout harissa moutarde ketchup paprika fume basilic pesto mozzarella'.split(' '),
    fume: 'coco soja curry paprika cinq'.split(' '), romarin: 'curry coco soja cinq coriandre menthe cumin raselhanout herbes thym gingembre sesame cacahuete'.split(' '), ailpoudre: 'ail'.split(' '), vanille: 'citron curcuma'.split(' '), poire: 'orange citron confiture'.split(' '),
    mozzarella: 'curry coco soja cumin raisins ketchup cacahuete miel banane piment moutarde'.split(' ')
  };
  function faches(a, b) { return (FACHES[a] || []).indexOf(b) >= 0 || (FACHES[b] || []).indexOf(a) >= 0; }

  window.POPOTE_BASES = liste;
  window.popoteComposer = composer;
  window.popoteFaches = faches;
})();
