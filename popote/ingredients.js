/* La popote : ce qu'on peut avoir dans ses sacoches.
   Eau, sel, poivre et huile sont comptés d'office.
   frais: true = viande ou poisson à manger le jour même (pas de frigo). */
window.POPOTE_RAYONS = [
  { id: 'feculents', nom: 'Pâtes, riz, pain', ing: [
    ['pates', 'Pâtes'], ['riz', 'Riz'], ['semoule', 'Semoule'], ['nouilles', 'Nouilles'],
    ['pdt', 'Pommes de terre'], ['gnocchis', 'Gnocchis'], ['polenta', 'Polenta'], ['puree', 'Purée en flocons'],
    ['avoine', 'Flocons d’avoine'], ['pain', 'Pain'], ['wraps', 'Wraps'], ['chips', 'Chips'],
    ['boulgour', 'Boulgour'], ['quinoa', 'Quinoa'], ['farine', 'Farine']
  ] },
  { id: 'legumes', nom: 'Légumes', ing: [
    ['oignon', 'Oignon'], ['ail', 'Ail'], ['carotte', 'Carotte'], ['tomate', 'Tomate'],
    ['poivron', 'Poivron'], ['courgette', 'Courgette'], ['aubergine', 'Aubergine'], ['champignons', 'Champignons'],
    ['poireau', 'Poireau'], ['chou', 'Chou'], ['epinards', 'Épinards'], ['concombre', 'Concombre'],
    ['haricotsverts', 'Haricots verts'], ['brocoli', 'Brocoli'], ['choufleur', 'Chou-fleur'], ['courge', 'Potiron'],
    ['patatedouce', 'Patate douce'], ['betterave', 'Betterave cuite'], ['celeri', 'Céleri'], ['radis', 'Radis'],
    ['salade', 'Salade'], ['avocat', 'Avocat']
  ] },
  { id: 'herbes', nom: 'Herbes fraîches', ing: [
    ['persil', 'Persil'], ['coriandre', 'Coriandre'], ['basilic', 'Basilic'], ['menthe', 'Menthe'], ['gingembre', 'Gingembre']
  ] },
  { id: 'conserves', nom: 'Conserves et bocaux', ing: [
    ['tomatesboite', 'Tomates en boîte'], ['concentre', 'Concentré de tomate'], ['mais', 'Maïs'],
    ['petitspois', 'Petits pois'], ['coco', 'Lait de coco'], ['olives', 'Olives'],
    ['raviolis', 'Raviolis en boîte'], ['soupe', 'Soupe en sachet'],
    ['pesto', 'Pesto'], ['tomatessechees', 'Tomates séchées'], ['cornichons', 'Cornichons'], ['capres', 'Câpres'], ['choucroute', 'Choucroute']
  ] },
  { id: 'secs', nom: 'Lentilles, pois, haricots', ing: [
    ['lentilles', 'Lentilles vertes'], ['corail', 'Lentilles corail'], ['poischiches', 'Pois chiches'],
    ['haricotsrouges', 'Haricots rouges'], ['haricotsblancs', 'Haricots blancs']
  ] },
  { id: 'cremerie', nom: 'Œufs, lait, fromage', ing: [
    ['oeufs', 'Œufs'], ['fromage', 'Fromage'], ['feta', 'Feta'],
    ['beurre', 'Beurre'], ['lait', 'Lait'], ['creme', 'Crème'],
    ['yaourt', 'Yaourt nature'], ['mozzarella', 'Mozzarella'], ['tofu', 'Tofu']
  ] },
  { id: 'viande', nom: 'Viande et poisson', ing: [
    ['thon', 'Thon en boîte'], ['sardines', 'Sardines en boîte'], ['poisson', 'Poisson frais', true], ['lardons', 'Lardons', true],
    ['saucisse', 'Saucisse', true], ['jambon', 'Jambon', true], ['poulet', 'Poulet', true], ['hache', 'Viande hachée', true],
    ['chorizo', 'Chorizo sec'], ['crevettes', 'Crevettes', true], ['maquereau', 'Maquereau en boîte'], ['anchois', 'Anchois']
  ] },
  { id: 'sucre', nom: 'Fruits et sucré', ing: [
    ['banane', 'Banane'], ['pomme', 'Pomme'], ['citron', 'Citron'], ['raisins', 'Raisins secs'],
    ['noix', 'Noix, amandes'], ['chocolat', 'Chocolat'], ['sucre', 'Sucre'], ['miel', 'Miel'],
    ['cacahuete', 'Beurre de cacahuète'], ['orange', 'Orange'], ['dattes', 'Dattes'], ['confiture', 'Confiture'], ['cacao', 'Cacao']
  ] },
  { id: 'sauces', nom: 'Sauces', ing: [
    ['bouillon', 'Bouillon cube'], ['ketchup', 'Ketchup'], ['mayonnaise', 'Mayonnaise'], ['soja', 'Sauce soja'], ['moutarde', 'Moutarde'], ['vinaigre', 'Vinaigre'], ['harissa', 'Harissa']
  ] },
  { id: 'epices', nom: 'Épices', ing: [
    ['curry', 'Curry'], ['cumin', 'Cumin'], ['paprika', 'Paprika'], ['piment', 'Piment'],
    ['herbes', 'Herbes de Provence'], ['cannelle', 'Cannelle'], ['curcuma', 'Curcuma'], ['raselhanout', 'Ras el hanout'],
    ['muscade', 'Muscade'], ['thym', 'Thym'], ['origan', 'Origan'], ['laurier', 'Laurier'], ['sesame', 'Sésame']
  ] }
];
