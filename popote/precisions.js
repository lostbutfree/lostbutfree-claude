/* Lost in Sauce : quel produit prendre, affiché sous chaque ingrédient d'une recette.
   Ordre : la précision écrite dans la recette (« @ »), puis FROMAGES et CAS, puis SUCRE si le plat est sucré, puis DEFAUT. */
(function () {
  'use strict';
  var DEFAUT = {
    pates: 'sèches, courtes : penne, coudes', riz: 'long ou basmati, cru', semoule: 'à couscous, moyenne', nouilles: 'chinoises ou instantanées',
    gnocchis: 'de pommes de terre', polenta: 'précuite, prête en 5 min', puree: 'en sachet, nature', avoine: 'petits flocons, sans sucre',
    pain: 'nature, de campagne ou baguette', wraps: 'de blé, nature', chips: 'nature, salées', boulgour: 'moyen, cru', quinoa: 'cru', farine: 'de blé, ordinaire',
    oignon: 'jaune ou rouge', chou: 'blanc, vert ou frisé', epinards: 'frais, en feuilles', champignons: 'de Paris, frais', betterave: 'déjà cuite, sous vide',
    celeri: 'en branches', courge: 'épluché, ou potimarron', haricotsverts: 'frais ou en boîte', avocat: 'mûr, un peu mou', poivron: 'rouge, jaune ou vert', salade: 'lavée',
    persil: 'frais', coriandre: 'fraîche', basilic: 'frais', menthe: 'fraîche', gingembre: 'frais, épluché',
    tomatesboite: 'pelées ou concassées', concentre: 'en tube, il se referme', mais: 'en boîte, égoutté', petitspois: 'en boîte, égouttés', coco: 'en boîte, sans sucre',
    olives: 'dénoyautées', raviolis: 'en sauce tomate', soupe: 'à diluer dans l’eau', pesto: 'vert, en bocal', tomatessechees: 'en bocal, à l’huile', cornichons: 'au vinaigre',
    capres: 'au vinaigre, égouttées', choucroute: 'déjà cuite, nature',
    lentilles: 'sèches, à trier et rincer', corail: 'sèches, à rincer', poischiches: 'en boîte, déjà cuits', haricotsrouges: 'en boîte, déjà cuits', haricotsblancs: 'en boîte, nature, déjà cuits',
    fromage: 'qui fond : emmental, gruyère', feta: 'en bloc', beurre: 'doux ou demi-sel', lait: 'demi-écrémé ou entier', creme: 'liquide, entière', yaourt: 'nature, sans sucre',
    mozzarella: 'en boule, égouttée', tofu: 'ferme, nature',
    thon: 'au naturel ou à l’huile', sardines: 'à l’huile', maquereau: 'au naturel ou à l’huile', anchois: 'à l’huile', poisson: 'filet blanc, sans arêtes',
    lardons: 'nature ou fumés, à cuire', saucisse: 'de porc, à bien cuire', jambon: 'blanc, cuit', poulet: 'blanc ou cuisse sans os, cru', hache: 'crue, bœuf ou bœuf et porc',
    chorizo: 'sec, à trancher', crevettes: 'décortiquées',
    citron: 'jaune ou vert, le jus', noix: 'nature, pas salées', chocolat: 'noir, en tablette', sucre: 'blanc ou roux', miel: 'liquide', cacahuete: 'nature si possible, peu sucré',
    dattes: 'sans noyau, ou à dénoyauter', cacao: 'en poudre, sans sucre',
    bouillon: 'légumes ou volaille', mayonnaise: 'en tube, à garder au frais', soja: 'salée, pas la sucrée', moutarde: 'forte, de Dijon', vinaigre: 'de vin ou de cidre', harissa: 'en tube, ça pique',
    curry: 'en poudre', cumin: 'moulu', paprika: 'doux, en poudre', piment: 'en poudre ou en flocons', herbes: 'séchées', cannelle: 'moulue', curcuma: 'en poudre', raselhanout: 'en poudre',
    muscade: 'moulue', thym: 'séché ou frais', origan: 'séché', laurier: 'à retirer avant de manger', sesame: 'en graines',
    corned: 'en boîte, bœuf salé déjà cuit', pate: 'de campagne ou de foie, en boîte', knacks: 'en bocal ou en boîte, déjà cuites', saucisson: 'pur porc, entier', merguez: 'crues, à bien cuire',
    dinde: 'escalope, crue', boeuf: 'steak ou rumsteck, tendre', porc: 'côte ou filet, sans os, cru', saumon: 'pavé frais, sans arêtes',
    chevre: 'en bûche', tartiner: 'nature', poire: 'mûre mais ferme', ratatouilleboite: 'nature, déjà cuite',
    romarin: 'séché ou frais', ailpoudre: 'sans sel', fume: 'doux, fumé, en poudre', garam: 'en poudre', cinq: 'en poudre, chinois', vanille: 'en sachet'
  };
  // Plat sucré : rien d'épicé, d'aux herbes ou de salé.
  var SUCRE = {
    wraps: 'de blé, nature : ni épicé ni aux herbes', pain: 'nature ou brioché, sans olives ni herbes', beurre: 'doux', noix: 'nature, surtout pas salées',
    citron: 'jaune, le jus', riz: 'rond', semoule: 'fine'
  };
  var DUR = 'parmesan, ou un fromage dur', PECORINO = 'pecorino ou parmesan', CHEDDAR = 'cheddar, ou qui fond';
  var FROMAGES = {
    'aligot': 'tomme fraîche ou mozzarella', 'tartiflette': 'reblochon', 'truffade': 'tomme fraîche ou cantal jeune', 'polenta-concia': 'fontina, tomme ou gruyère',
    'polenta-champignons': DUR, 'risotto-champignons': DUR, 'risi-bisi': DUR, 'risotto-courge': DUR, 'minestrone': DUR,
    'aglio-olio': DUR, 'pomodoro': DUR, 'arrabbiata': PECORINO, 'carbonara': PECORINO, 'amatriciana': PECORINO, 'cacio-pepe': 'pecorino, râpé très fin', 'pasta-patate': 'qui fond : provola, scamorza',
    'bolognaise': DUR, 'norma': 'ricotta salée ou parmesan', 'pates-champignons': DUR, 'nerano': 'provolone ou parmesan', 'pasta-piselli': DUR, 'pasta-limone': DUR,
    'gnocchis-sorrentina': 'mozzarella, ou qui fond', 'gnocchis-beurre': DUR, 'pates-pesto': DUR, 'pates-genovese': DUR, 'pates-brocoli': PECORINO, 'pates-courge': DUR, 'pates-tomates-sechees': DUR,
    'mac-cheese': CHEDDAR, 'grilled-cheese': CHEDDAR, 'chili-pie': CHEDDAR, 'beans-toast': CHEDDAR, 'soupe-brocoli': CHEDDAR, 'choufleur-fromage': CHEDDAR,
    'quesadilla': CHEDDAR, 'huevos-rancheros': CHEDDAR, 'tartine-fromage-confiture': 'de brebis, type ossau-iraty', 'rosti': 'gruyère ou raclette'
  };
  var ROND = { riz: 'rond, à risotto si possible' };
  var CAS = {
    'risotto-champignons': ROND, 'risotto-courge': ROND, 'risi-bisi': ROND, 'congee': { riz: 'rond ou parfumé' },
    'pates-sarde': { noix: 'pignons ou amandes, pas salés' }, 'pad-thai': { cacahuete: 'nature, sans sucre' }, 'nouilles-cacahuete': { cacahuete: 'nature, sans sucre' }, 'dan-dan': { cacahuete: 'nature, sans sucre' },
    'houmous': { cacahuete: 'nature, sans sucre' }, 'mafe': { cacahuete: 'nature, sans sucre' }, 'mafe-poulet': { cacahuete: 'nature, sans sucre' }, 'soupe-cacahuete': { cacahuete: 'nature, sans sucre' },
    'chili-pie': { chips: 'de maïs, type tortilla' }, 'guacamole': { chips: 'de maïs, type tortilla' }, 'beans-toast': { haricotsblancs: 'à la tomate, en boîte, ou nature' },
    'huevos-rancheros': { wraps: 'de maïs ou de blé, nature' }, 'mapo-tofu': { tofu: 'tendre ou ferme, nature' }
  };
  var SUCRES = ['banane', 'confiture', 'chocolat', 'cacao', 'miel', 'sucre', 'dattes'];
  var SALES = ['oignon', 'ail', 'soja', 'vinaigre', 'moutarde', 'concentre', 'tomate', 'tomatesboite', 'curry', 'cumin', 'ketchup', 'fromage', 'feta', 'piment', 'bouillon', 'mayonnaise', 'salade', 'poischiches',
    'boeuf', 'porc', 'dinde', 'saumon', 'chevre', 'betterave', 'carotte', 'poulet', 'hache', 'lardons', 'saucisse', 'raselhanout'];
  function sucree(r) {
    if (r.genre === 'sucre') return true;
    var dans = function (l) { return r.ing.some(function (i) { return l.indexOf(i.id) >= 0; }); };
    return dans(SUCRES) && !dans(SALES);
  }
  // r : la recette, i : un de ses ingrédients. Sans recette (plats à improviser), la précision générale.
  window.popoteLequel = function (r, i) {
    if (!r) return DEFAUT[i.id] || '';
    return i.lequel || (i.id === 'fromage' && FROMAGES[r.id]) || (CAS[r.id] || {})[i.id] || (sucree(r) && SUCRE[i.id]) || DEFAUT[i.id] || '';
  };
})();
