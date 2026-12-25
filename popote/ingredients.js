/* La popote : ce qu'on peut avoir dans ses sacoches.
   Eau, sel, poivre et huile sont comptés d'office.
   frais: true = viande ou poisson à manger le jour même (pas de frigo). */
window.POPOTE_RAYONS = [
  { id: 'feculents', nom: 'Pâtes, riz, pain', ing: [
    ['pates', 'Pâtes'], ['riz', 'Riz'], ['semoule', 'Semoule'], ['nouilles', 'Nouilles'],
    ['pdt', 'Pommes de terre'], ['gnocchis', 'Gnocchis'], ['puree', 'Purée en flocons'], ['polenta', 'Polenta'],
    ['boulgour', 'Boulgour'], ['quinoa', 'Quinoa'], ['pain', 'Pain'], ['wraps', 'Wraps'],
    ['avoine', 'Flocons d’avoine'], ['farine', 'Farine'], ['chips', 'Chips']
  ] },
  { id: 'legumes', nom: 'Légumes', ing: [
    ['oignon', 'Oignon'], ['ail', 'Ail'], ['carotte', 'Carotte'], ['tomate', 'Tomate'],
    ['poivron', 'Poivron'], ['courgette', 'Courgette'], ['aubergine', 'Aubergine'], ['champignons', 'Champignons'],
    ['poireau', 'Poireau'], ['brocoli', 'Brocoli'], ['choufleur', 'Chou-fleur'], ['chou', 'Chou'],
    ['haricotsverts', 'Haricots verts'], ['epinards', 'Épinards'], ['salade', 'Salade'], ['concombre', 'Concombre'],
    ['avocat', 'Avocat'], ['radis', 'Radis'], ['betterave', 'Betterave cuite'], ['celeri', 'Céleri'],
    ['courge', 'Potiron'], ['patatedouce', 'Patate douce']
  ] },
  { id: 'herbes', nom: 'Herbes fraîches', ing: [
    ['persil', 'Persil'], ['coriandre', 'Coriandre'], ['basilic', 'Basilic'], ['menthe', 'Menthe'], ['gingembre', 'Gingembre']
  ] },
  { id: 'conserves', nom: 'Conserves et bocaux', ing: [
    ['tomatesboite', 'Tomates en boîte'], ['concentre', 'Concentré de tomate'], ['tomatessechees', 'Tomates séchées'], ['pesto', 'Pesto'],
    ['mais', 'Maïs'], ['petitspois', 'Petits pois'], ['coco', 'Lait de coco'], ['raviolis', 'Raviolis en boîte'],
    ['soupe', 'Soupe en sachet'], ['olives', 'Olives'], ['cornichons', 'Cornichons'], ['capres', 'Câpres'],
    ['choucroute', 'Choucroute'], ['ratatouilleboite', 'Ratatouille en boîte']
  ] },
  { id: 'secs', nom: 'Lentilles, pois, haricots', ing: [
    ['lentilles', 'Lentilles vertes'], ['corail', 'Lentilles corail'], ['poischiches', 'Pois chiches'],
    ['haricotsrouges', 'Haricots rouges'], ['haricotsblancs', 'Haricots blancs']
  ] },
  { id: 'cremerie', nom: 'Œufs, lait, fromage', ing: [
    ['oeufs', 'Œufs'], ['fromage', 'Fromage'], ['feta', 'Feta'],
    ['beurre', 'Beurre'], ['lait', 'Lait'], ['creme', 'Crème'],
    ['yaourt', 'Yaourt nature'], ['mozzarella', 'Mozzarella'], ['tofu', 'Tofu'],
    ['chevre', 'Fromage de chèvre'], ['tartiner', 'Fromage à tartiner']
  ] },
  { id: 'viande', nom: 'Viande et poisson', ing: [
    ['thon', 'Thon en boîte'], ['sardines', 'Sardines en boîte'], ['maquereau', 'Maquereau en boîte'], ['anchois', 'Anchois'],
    ['corned', 'Corned-beef'], ['pate', 'Pâté en boîte'], ['knacks', 'Saucisses en bocal'],
    ['saucisson', 'Saucisson sec'], ['chorizo', 'Chorizo sec'], ['jambon', 'Jambon', true], ['lardons', 'Lardons', true],
    ['saucisse', 'Saucisse', true], ['merguez', 'Merguez', true], ['poulet', 'Poulet', true], ['dinde', 'Dinde', true],
    ['boeuf', 'Bœuf', true], ['hache', 'Viande hachée', true], ['porc', 'Porc', true],
    ['poisson', 'Poisson frais', true], ['saumon', 'Saumon', true], ['crevettes', 'Crevettes', true]
  ] },
  { id: 'sucre', nom: 'Fruits et sucré', ing: [
    ['banane', 'Banane'], ['pomme', 'Pomme'], ['orange', 'Orange'], ['citron', 'Citron'],
    ['raisins', 'Raisins secs'], ['dattes', 'Dattes'], ['noix', 'Noix, amandes'], ['cacahuete', 'Beurre de cacahuète'],
    ['chocolat', 'Chocolat'], ['cacao', 'Cacao'], ['sucre', 'Sucre'], ['miel', 'Miel'],
    ['confiture', 'Confiture'], ['poire', 'Poire']
  ] },
  { id: 'sauces', nom: 'Sauces', ing: [
    ['bouillon', 'Bouillon cube'], ['moutarde', 'Moutarde'], ['ketchup', 'Ketchup'], ['mayonnaise', 'Mayonnaise'],
    ['soja', 'Sauce soja'], ['vinaigre', 'Vinaigre'], ['harissa', 'Harissa']
  ] },
  { id: 'epices', nom: 'Épices', ing: [
    ['herbes', 'Herbes de Provence'], ['thym', 'Thym'], ['origan', 'Origan'], ['laurier', 'Laurier'],
    ['curry', 'Curry'], ['cumin', 'Cumin'], ['paprika', 'Paprika'], ['curcuma', 'Curcuma'],
    ['raselhanout', 'Ras el hanout'], ['piment', 'Piment'], ['cannelle', 'Cannelle'], ['muscade', 'Muscade'],
    ['sesame', 'Sésame'], ['romarin', 'Romarin'], ['ailpoudre', 'Ail en poudre'], ['fume', 'Paprika fumé'],
    ['garam', 'Garam masala'], ['cinq', 'Cinq épices'], ['vanille', 'Sucre vanillé']
  ] }
];
