/* Les courses au-delà des quatre premières, rangées par chapitres. D'abord les saisons et des lieux qui pourraient exister,
   ensuite plus rien n'est raisonnable. Mêmes morceaux et même vélo que parcours.js ; les pièges en plus (effets, ressorts, canons,
   dangers) sont décrits dans physique.js et dessinés dans delires.js. Un `point()` avant chaque gros piège : on y repart avec un boost.
   edition : à augmenter quand une route change vraiment (voir parcours.js). */
export const OUVRE = 3;      // routes finies dans un chapitre pour ouvrir le suivant
export const CHAPITRES = [
  { nom: 'Prendre la route', sous: 'De la terre, de l’eau, du soleil. Pour l’instant.', routes: ['foret', 'pre', 'marais', 'cote', 'bles'] },
  { nom: 'Les saisons mordent', sous: 'L’orage, les feuilles mouillées, la neige, la glace', routes: ['orage', 'ravin', 'canyon', 'col', 'lac'] },
  { nom: 'Ça dérape', sous: 'Le dragon n’était que le portier', routes: ['volcan', 'champi', 'mine', 'nuages', 'horloge'] },
  { nom: 'N’importe quoi', sous: 'Niamh jure qu’elle n’y est pour rien', routes: ['lune', 'gouter', 'cirque', 'envers', 'fin'] },
  { nom: 'Le cauchemar', sous: 'Personne ne t’a obligé à venir', routes: ['forge', 'banquise', 'cyclone', 'trounoir', 'neant'] }
];
const saute = (c, L, H, trou, arr, desc, n = 7) => c.arc(n, L, trou + 3, H + .9, Math.max(1, trou * .14)).saut(L, H, trou, arr, desc);

export const COURSES = [
  { id: 'pre', edition: 1, nom: 'Le pré inondé', sous: 'Printemps : de la boue, des flaques et des ponts pas très droits', niveau: 'Facile', duree: 80, graine: 23, decor: 'pre', eau: 'foret',
    faire: c => c.plat(20).rang(5, -3).pente(18, -2).plat(6).arc(5, -.5, 5, 1.1, .8).ruisseau(3).plat(12).boue(7).plat(9).copain(-2).bosse(11, 1.1).plat(6).tronc(.17).plat(10).pont(13).plat(7).rang(5, -6)
      .boue(6).plat(5).pente(24, 4).plat(7).pente(24, -5).arc(6, 5, 7, 1.5, .9).tremplin(6, 1.2, 3, .6).plat(11).copain(-3).ruisseau(3.2).plat(9).ruisseau(3.2).plat(13).boue(9).plat(8).rang(6, -5)
      .vagues(4, 8, .9).plat(9).tronc(.18).plat(11).pont(17).copain(3).plat(8).pente(26, 5).plat(7).rocher(.9, .28).plat(10).pente(28, -5.5).rang(6, 1).plat(8).arc(6, 5, 7, 1.6, 1).tremplin(6.5, 1.3, 3.4, .8).plat(12)
      .boue(6).plat(9).boue(6).plat(9).copain(-2).ruisseau(3.4).plat(12).bosse(11, 1.2).rang(6, -4).pont(12).plat(18) },
  { id: 'marais', edition: 1, nom: 'Le marais des brumes', sous: 'Des pontons, des mares, et un concert de grenouilles', niveau: 'Moyen', duree: 92, graine: 29, decor: 'marais', eau: 'foret', ciel: 'brouillard',
    faire: c => c.plat(18).rang(5, -3).pont(14).plat(7).ruisseau(3.2).plat(10).pont(11).plat(6).boue(6).plat(8).copain(-2).vagues(3, 8.5, 1).plat(7).arc(6, 4, 7, 1.5, 1).tremplin(6.5, 1.3, 3.2, .7).plat(11).rang(5, -6)
      .ruisseau(3.4).plat(11).ruisseau(3.4).plat(12).copain(-3).pente(22, 4.5).plat(6).tronc(.17).plat(8).pente(30, -7).arc(7, 5, 9, 1.7, 1.3).tremplin(7, 1.5, 4.2, 1).plat(12).pont(18).plat(6).pont(10).copain(2).plat(8).boue(7).plat(8).rang(6, -5)
      .bosse(12, 1.4).plat(7).tronc(.18).plat(9).tronc(.18).plat(10).ruisseau(3.8).plat(12).pente(26, 6).plat(6).copain(-3).pente(34, -9).arc(8, 5, 11, 2, 1.6).tremplin(7.5, 1.8, 5, 1.4).plat(13).vagues(5, 8, 1.1).plat(8).rang(6, -6)
      .pont(20).plat(7).ruisseau(3.6).plat(11).boue(6).plat(9).copain(-3).bosse(11, 1.2).plat(20) },
  { id: 'bles', edition: 1, nom: 'Les blés d’août', sous: 'Été : vent dans le dos, bottes de paille, et pas une ombre', niveau: 'Moyen', duree: 95, graine: 31, decor: 'bles', eau: 'foret',
    faire: c => c.plat(16).rang(5, -3).vagues(3, 10, 1.3).plat(8).botte().plat(10).botte().plat(9).copain(-3).brise(c => c.plat(18).arc(8, 6, 10, 1.7, 1.4).tremplin(7, 1.7, 5, 1).plat(8)).pente(28, 6).plat(7).rang(5, -4)
      .pente(34, -9).arc(8, 5, 11, 2, 1.7).tremplin(7.5, 1.9, 5.4, 1.5).plat(13).copain(-2).botte().plat(7).botte().plat(7).botte(.46).plat(10).vagues(5, 8.5, 1.35).rang(6, -6).plat(10).ruisseau(4).plat(11)
      .pente(26, 6.5).plat(5).tronc(.2).plat(9).pente(20, -3).brise(c => c.plat(14).arc(8, 7, 11, 2.2, 1.6).tremplin(7.5, 2, 6, 1.2).plat(7).vagues(3, 11, 1.7)).copain(6).plat(12).botte(.46).plat(9).botte(.46).plat(11)
      .pente(30, 7).plat(6).rang(6, -4).pente(40, -11).arc(9, 5, 14, 2.3, 2.1).copain(12, 4.6).tremplin(8, 2.1, 6.2, 1.9).plat(14).tronc(.2).plat(8).botte().plat(10).vagues(3, 8, 1.1).copain(0).plat(18) },

  { id: 'orage', edition: 1, nom: 'La crête aux orages', sous: 'Rafales de face, pierres qui dégringolent, et ça glisse', niveau: 'Costaud', duree: 105, graine: 37, decor: 'orage', eau: 'col', ciel: 'orage',
    faire: c => c.plat(18).rang(4, -3).pente(28, 7).plat(8).rocher(1, .34).plat(9).marches(4, 2.7, .25).plat(8).copain(-3).eboulis(3.1).plat(12).pente(26, 7).plat(7).pente(20, -4).arc(6, 5, 9, 1.8, 1.3).tremplin(7, 1.7, 4.6, 1).plat(12)
      .ruisseau(4).plat(10).eboulis(2.7).plat(8).eboulis(3.3, .4).plat(11).rang(5, -6).pente(32, 9).plat(8).copain(-2).rocher(1, .36).plat(8).rocher(1, .36).plat(9).pont(16).plat(8).pente(36, -12).arc(8, 5, 13, 2.2, 2).tremplin(8, 2.1, 6, 2).plat(13)
      .boue(7).plat(8).copain(-2).pente(28, 7).marches(5, 2.5, .27).plat(8).eboulis(2.5).plat(7).eboulis(2.5, .5).plat(11).rang(6, -6).tronc(.22).plat(9).pente(38, -13).arc(9, 5, 14, 2.3, 2.2).copain(12, 4.9).tremplin(8, 2.2, 6.2, 2.2).plat(12)
      .vagues(4, 8, 1.3).plat(8).ruisseau(4.2).plat(10).eboulis(2.4).plat(9).pente(22, 4).plat(6).pente(24, -5).copain(3).plat(20) },
  { id: 'ravin', edition: 1, nom: 'Le ravin roux', sous: 'Automne : des feuilles mouillées, et de vrais trous entre les rives', niveau: 'Costaud', duree: 108, graine: 53, decor: 'ravin', eau: 'foret', gouffre: 'eau', ciel: 'pluie',
    faire: c => { const f = g => c.nappe('feuilles', g); c.plat(18).rang(5, -3).pente(18, 3).plat(5).copain(-1).point(); f(c => c.pente(22, -6)); saute(c, 7, 1.6, 5, .1, 3).plat(9).tronc(.2).plat(9); f(c => c.vagues(3, 8, 1.2)); c.plat(8).pente(26, 7).plat(6).rang(5, -5).copain(-2).point();
      f(c => c.pente(26, -8)); saute(c, 7.5, 1.8, 6.4, -.2, 4).plat(10).rocher(1, .34).plat(9).ruisseau(4).plat(10).pont(18).plat(8).copain(-2).tronc(.22).plat(7).tronc(.22).plat(10).pente(30, 9).plat(6).point().rang(5, -5);
      f(c => c.pente(28, -9)); saute(c, 7.5, 1.9, 6.8, 0, 2.5).plat(13).point(); f(c => c.pente(20, -4)); saute(c, 7, 1.8, 6, 0, 4).copain(0).plat(8); f(c => c.plat(16)); c.marches(4, 2.6, .25).plat(8).boue(7).plat(8).pente(30, 9).plat(6).rang(6, -5).point();
      f(c => c.pente(32, -12)); saute(c, 8, 2.1, 8, -.5, 5).plat(10).copain(-2).vagues(4, 8, 1.3).plat(8).tronc(.22).plat(10).pont(13).plat(18); } },
  { id: 'canyon', edition: 1, nom: 'Le canyon rouge', sous: 'Une seule direction : en bas. Des marches, des sauts, la poussière', niveau: 'Costaud', duree: 114, graine: 59, decor: 'canyon', eau: null, gouffre: 'vide',
    faire: c => { c.plat(16).rang(5, -3).pente(28, 9).plat(7).copain(-3).point().pente(34, -11).vagues(4, 8, 1.35).plat(7).rocher(1, .34).plat(9).rang(5, -6).point().pente(24, -7); saute(c, 7.5, 1.9, 7, -.2, 4).plat(10).arc(6, 5, 9, 1.8, 1.3).tremplin(7.5, 1.9, 5, 2).plat(12).copain(-3)
      .eboulis(2.8).plat(9).eboulis(2.8, .5).plat(10).point().pente(44, -18).arc(9, 5, 14, 2.3, 2.2).tremplin(8, 2.2, 6.4, 2.6).plat(8).vagues(3, 9, 1.5).plat(9).copain(-3).brise(c => { c.plat(8).pente(26, -8); saute(c, 8, 2.2, 9.5, -.4, 5); }).plat(11).point().rang(5, -6)
      .pente(26, 7).plat(6).marches(4, 2.6, .25).plat(8).tronc(.2).plat(9).copain(-4).point().pente(52, -23).arc(9, 5, 15, 2.4, 2.4).tremplin(8.5, 2.4, 7, 3).plat(9).vagues(6, 8, 1.3).plat(8).rocher(1, .36).plat(8).rocher(1, .36).plat(10).point().rang(6, -6)
      .pente(28, -10); saute(c, 8, 2.3, 10, -.8, 7).copain(0).plat(12).botte().plat(8).vagues(3, 10, 1.7).plat(22); } },
  { id: 'lac', edition: 1, nom: 'Le lac gelé', sous: 'Hiver : les freins ne servent plus à rien, et la glace craque', niveau: 'Très dur', duree: 112, graine: 61, decor: 'lac', eau: 'col', gouffre: 'eau',
    faire: c => { const g = f => c.nappe('glace', f); c.plat(16).rang(4, -3).pente(24, 6).plat(6).pente(30, -8).copain(0).point(); g(c => c.plat(26).rang(6, -18).tronc(.16).plat(12)); c.plat(6).pente(20, 4).plat(5).point(); g(c => c.pente(22, -6)); saute(c, 6.5, 1.4, 5, 0, 2); g(c => c.plat(18)); c.plat(6).copain(-2)
      .rocher(1, .34).plat(8).pente(26, 8).plat(6).point().rang(5, -4); g(c => c.pente(28, -9).plat(4)); saute(c, 7, 1.7, 6.6, -.1, 3); g(c => c.plat(12).rocher(.9, .28).plat(13).rocher(.9, .28).plat(12)); c.plat(6).copain(-2).point().boule(2.2, 5).plat(12).pente(28, 9).plat(7).rang(5, -5).point();
      g(c => c.pente(30, -11).plat(3)); saute(c, 7.5, 1.9, 7.6, -.2, 1.5); g(c => c.plat(22)); c.point().plat(4).pente(16, -3); saute(c, 6.5, 1.5, 5, 0, 2).copain(0).plat(8).pente(30, 9).plat(5).eboulis(2.6).plat(7).eboulis(2.6, .5).plat(8).point().rang(6, -4);
      g(c => c.pente(36, -14).plat(3)); saute(c, 8, 2.2, 9.4, -.6, 5); g(c => c.plat(20).vagues(3, 10, .9).plat(10)); c.copain(-2).plat(20); } },

  { id: 'champi', edition: 2, nom: 'La forêt qui rebondit', sous: 'Des champignons géants. Saute juste en touchant le chapeau : tu pars plus haut', niveau: 'Dingue', duree: 115, graine: 71, decor: 'champi', gouffre: 'spores', eau: null,
    faire: c => { c.plat(18).rang(5, -4).champi(6.5).plat(14).champi(7.5).plat(18).copain(-4).tronc(.2).plat(9).point().plat(7).relais(1, 8, 6).plat(12).pente(22, 5).plat(5).pente(24, -7).boucle(2.7).plat(8).point().rang(5, -6)
      .plat(8).relais(2, 8, 6).copain(1).plat(10).vagues(3, 8, 1.3).plat(6).point().pente(20, 5).plat(4).pente(26, -8); saute(c, 8, 2.1, 8, 0, 4).plat(8).champi(7).plat(12).champi(8.5).copain(5, 4.1).plat(18).point()
      .plat(8).relais(3, 8.2, 6.2).plat(12).copain(-4).boule(2, 4).plat(12).pente(28, 9).plat(5).point().rang(5, -5).pente(30, -12).boucle(3.1).plat(6); saute(c, 8, 2, 8.4, 0, 2).plat(9).point()
      .plat(8).relais(4, 8.4, 6.2).copain(2).plat(12).champi(10).plat(24); } },
  { id: 'mine', edition: 1, nom: 'La mine oubliée', sous: 'Des rails, des wagonnets fous, et quelqu’un a laissé la lumière allumée', niveau: 'Dingue', duree: 102, graine: 73, decor: 'mine', gouffre: 'vide', eau: null,
    faire: c => { c.plat(18).rang(5, -5).pente(30, -10).pont(12).plat(8).copain(-3).point().eboulis(2.5).plat(8).eboulis(2.5, .5).plat(10).tapis(12).boucle(2.7).plat(8); saute(c, 7.5, 1.9, 8, 0, 3).plat(10).point().rang(5, -6)
      .plat(4).boule(2.1, 4).plat(10).pente(34, -12).vagues(4, 8, 1.3).plat(9).copain(-3).point().plat(4).monte(36, 18).plat(7).rang(5, -5).pente(56, -28).anneau(7).plat(14).copain(-4).point()
      .plat(5).presse(2.6).plat(12).tronc(.2).plat(9).tapis(14).plat(2); saute(c, 8, 2.3, 12, -.5, 4).plat(10).point().pendule(4, 1, 1.8).plat(12).copain(-3).rang(5, -6).point()
      .pente(40, -17).boucle(3.2).plat(5).boucle(2.7).plat(8).eboulis(2.2).plat(7).eboulis(2.2, .5).plat(12).point().tapis(14); saute(c, 8.5, 2.5, 14, -.6, 6).copain(0).plat(12).vagues(4, 9, 1.5).plat(24); } },
  { id: 'nuages', edition: 1, nom: 'La route des nuages', sous: 'Des îles, des courants d’air, et beaucoup de vide entre les deux', niveau: 'Dingue', duree: 135, graine: 79, decor: 'nuages', gouffre: 'vide', eau: null, gravite: .62,
    faire: c => { c.plat(18).rang(5, -4).pente(18, -3).plat(3).point(); saute(c, 7, 1.7, 9, 0, 3).plat(10).copain(-2).souffle(13, 2).plat(13).rang(5, -6).pente(20, 5).plat(5).point().pente(22, -7); saute(c, 7.5, 2, 13, -.3, 4).plat(12).rocher(1, .36).plat(10)
      .point().plat(6).souffle(18, 5).plat(12).copain(-3).point().pente(20, -5).boucle(2.8).plat(8); saute(c, 7, 1.8, 10, 0, 2).plat(6).tronc(.22).plat(12).rang(5, -6).point().pente(24, -8); saute(c, 8, 2.3, 17, -.5, 2).copain(0).plat(14)
      .point().plat(7).souffle(26, 8).plat(15).rang(5, -6).pendule(4.2, .9, 1.7).plat(12).copain(-3).point().pente(18, -4).plat(2); saute(c, 7, 1.9, 11, .3, .5).plat(9).point(); saute(c, 7, 1.9, 10, .2, .5).plat(12).copain(-3).point()
      .pente(30, 9).plat(5).pente(38, -12).tapis(8); saute(c, 9, 2.7, 21, -1, 7).plat(26); } },
  { id: 'horloge', edition: 1, nom: 'L’horloge des géants', sous: 'Ça balance, ça roule, ça tombe. Regarde, attends, fonce', niveau: 'Dingue', duree: 95, graine: 83, decor: 'horloge', gouffre: 'vide', eau: null,
    faire: c => { c.plat(20).rang(5, -6).pendule(4, .8, 1.5).plat(14).pendule(4, .9, 1.8).plat(13).copain(-3).marches(5, 2.4, .27).plat(8).point().plat(6).boule(2.4, 4).plat(12).tapis(12).plat(2); saute(c, 7.5, 1.9, 9, 0, 3).plat(10).rang(5, -6).point()
      .plat(5).pendule(4, 1, 1.9).plat(8).pendule(4, 1, 1.9, 1.6).plat(12).copain(-2).pente(26, 8).plat(6).point().pente(28, -11).boucle(3).plat(7).eboulis(2.2).plat(7).eboulis(2.2, .5).plat(10).point().tapis(14).plat(2); saute(c, 8, 2.3, 12, 0, 2).copain(0).plat(12).marches(6, 2.2, .28).plat(8).point()
      .plat(4).boule(2.1, 4).plat(7).boule(2.1, 4, 2).plat(12).rang(5, -6).pente(20, -4).plat(4).pendule(4.4, 1.1, 2.1).plat(10).copain(-4).point().tapis(14).boucle(3.6).plat(6).boucle(2.7).plat(10).point()
      .plat(4).plat(4).pendule(4, 1, 1.9).plat(9).pendule(4, 1, 1.9, 1.2).plat(9).pendule(4, 1, 1.9, 2.4).plat(14).copain(-4).point().tapis(16).plat(2); saute(c, 8.5, 2.7, 16, -.4, 6).plat(24); } },

  { id: 'lune', edition: 2, nom: 'La face cachée', sous: 'Trois fois moins lourd, dix fois plus loin, et des étoiles qui tombent', niveau: 'Absurde', duree: 170, graine: 97, decor: 'lune', gouffre: 'vide', eau: null, gravite: .32,
    faire: c => { c.plat(18).rang(5, -4).bosse(14, 1.6).plat(12).copain(-3, 1.1).point().pente(20, -4); saute(c, 7, 1.5, 15, 0, 2).plat(16).vagues(3, 14, 1.8).plat(12).eboulis(2.8).plat(10).eboulis(2.8, .5).plat(14).copain(-4).point().rang(5, -4)
      .pente(24, -6); saute(c, 7.5, 1.9, 24, -.5, 4).plat(18).champi(6).plat(34).copain(-4).point().plat(4).pente(44, -16).anneau(7).plat(12).point()
      .plat(8).canon(13, 8, .32).copain(3).plat(14).eboulis(2.2, 0, 1).plat(9).eboulis(2.2, .4, 1).plat(16).copain(-4).rang(5, -6).point().plat(6).geant(16, 12, 4, 2, 10).plat(24).point()
      .monte(40, 18).plat(8).copain(-3).nappe('gravite', c => c.pente(60, -26).anneau(9.5), 1.1).plat(12).point().plat(4).geant(21, 15, 5.4, -4, 20, 20).plat(40); } },
  { id: 'gouter', edition: 1, nom: 'Le goûter du géant', sous: 'Il est parti se laver les mains. Traverse la table avant qu’il revienne', niveau: 'Absurde', duree: 124, graine: 107, decor: 'gouter', gouffre: 'chocolat', eau: null,
    faire: c => { c.plat(18).rang(5, -5).champi(7).plat(14).champi(8.5).plat(16).copain(-4).point().pente(24, -7); saute(c, 7.5, 2, 9, 0, 3).plat(10).botte(.46).plat(8).botte(.46).plat(10).rang(5, -6).point().plat(5).relais(3, 8.2, 6.2).plat(12).copain(-3).point()
      .plat(4).canon(14, 11).plat(10).vagues(5, 8, 1.4).plat(8).point().tapis(12).boucle(2.8).plat(4).boucle(3.3).plat(12).copain(-3).rang(5, -6).point().plat(4).geant(22, 14, 4.8, 0, 12).plat(18).point()
      .plat(4).boule(2, 4).plat(10).champi(11, 2.6, 8).plat(22).copain(-4).point().monte(38, 18).plat(7).rang(5, -5).pente(58, -28).anneau(9).plat(12).point().plat(5).relais(4, 8.4, 6.2).plat(12).copain(-3).point()
      .plat(4).canon(19, 16).plat(10).champi(13, 4, 9).plat(34); } },
  { id: 'cirque', edition: 2, nom: 'Le cirque du dragon', sous: 'Des canons, des loopings à la chaîne. Tu entres dans le tube, et tu verras', niveau: 'Absurde', duree: 135, graine: 101, decor: 'cirque', gouffre: 'lave', eau: null,
    faire: c => { c.plat(18).rang(5, -6).canon(11, 8).plat(12).copain(-3).point().tapis(12).boucle(2.6).plat(4).boucle(2.9).plat(4).boucle(3.2).plat(10).point().rang(5, -6).plat(5).relais(2, 8.2, 6.2).plat(12).copain(-3).point().plat(6).canon(14, 10).plat(12)
      .pendule(6, 1, 1.7, 0, 1.1).plat(14).lave(3).plat(10).lave(3.2).plat(12).copain(-5).point().plat(4).geant(24, 14, 4.8, 0, 10).plat(14).champi(13, 4, 9).plat(26).point().rang(5, -6).plat(4).anneau(5).anneau(7.5).anneau(10.5).plat(16).copain(-4).point()
      .plat(4).canon(17, 17).plat(8).copain(-2).point().plat(5).relais(3, 8.4, 6.2).plat(12).point().monte(34, 15).plat(6).rang(5, -5).pente(64, -32).geant(30, 18, 7, -4, 20, 16).plat(14).point().plat(5).canon(24, 19).plat(30); } },
  { id: 'envers', edition: 2, nom: 'Le monde à l’envers', sous: 'Le ciel passe dessous, ton poids change d’avis. Ne regarde pas tes pieds', niveau: 'Absurde', duree: 150, graine: 103, decor: 'envers', gouffre: 'vide', eau: null,
    faire: c => { const R = (a, f) => c.nappe('roulis', f, a), G = (k, f) => { const g = c.g; c.g = k; c.nappe('gravite', f, k); c.g = g; }; c.plat(20).rang(5, -6); R(.35, c => c.plat(14).tronc(.2).plat(12).vagues(3, 8, 1.2).plat(8)); c.copain(-3).point(); R(Math.PI, c => { c.plat(16).tronc(.2).plat(12).pente(20, 4).plat(5).pente(22, -5).plat(8); }); c.plat(10).point();
      G(.35, c => { c.plat(4).pente(18, -4); saute(c, 7, 1.7, 18, 0, 2).plat(18).copain(-4); }); G(1.5, c => c.plat(12).tronc(.16).plat(10).pente(18, 3).plat(6)); c.point().rang(5, -6); R(-.6, c => { c.pente(48, -20).anneau(8).plat(10).pendule(6, .9, 1.6, 0, 1.1).plat(14); }); c.copain(-3).point();
      R(Math.PI, c => { c.plat(8).relais(2, 8, 6).plat(12).eboulis(2.6).plat(12); }); c.copain(-2).point(); G(.35, c => R(Math.PI, c => { c.plat(6).geant(17, 14, 4.6, 0, 12, 14).plat(24); })); c.plat(6).point().rang(5, -6); R(.8, c => c.nappe('glace', c => c.plat(26))); c.plat(8).point();
      c.monte(40, 20).plat(7); R(Math.PI, c => { c.pente(70, -36).anneau(11).plat(10); }); c.copain(-3).plat(6).point(); R(-Math.PI, c => { c.plat(4).geant(28, 16, 6.2, -2, 18, 14).plat(14); }); c.plat(26); } },
  { id: 'fin', edition: 2, nom: 'La fin du monde', sous: 'Tout ce qui précède. En même temps', niveau: 'Cauchemar', duree: 185, graine: 127, decor: 'fin', gouffre: 'lave', eau: null,
    faire: c => { const R = (a, f) => c.nappe('roulis', f, a), G = (k, f) => { const g = c.g; c.g = k; c.nappe('gravite', f, k); c.g = g; }; c.plat(18).rang(5, -6).eboulis(2).plat(6).eboulis(2, .5).plat(8).copain(-2).point().plat(4).canon(14, 9).plat(10).pendule(4, 1.1, 2).plat(8.5).pendule(4, 1.1, 2, 1.3).plat(12).point().rang(5, -6)
      .plat(4).anneau(6).anneau(9).plat(14).point(); G(.35, c => { c.plat(4).geant(18, 15, 5, -2, 15, 16).plat(24).copain(-5); }); c.plat(6).point().plat(4).relais(4, 8.4, 6.2).plat(12).point().rang(5, -6); R(Math.PI, c => { c.plat(8).boule(2, 4).plat(10).eboulis(2.1, 0, 1).plat(12); }); c.copain(-2).point()
      .monte(38, 20).plat(6).rang(5, -5); c.pente(74, -40).geant(30, 18, 7.2, -2, 20, 16).plat(14).point().plat(5).canon(20, 18).plat(8).copain(-2).lave(3).plat(9).lave(3.4).plat(12).point()
      .plat(4).pendule(7, 1.1, 1.8, 0, 1.2).plat(7).champi(14, 4, 9).plat(28).pendule(7, 1.1, 1.8, 1.4, 1.2).plat(14).copain(-3).point().plat(5).monte(46, 24, 20).pente(60, -34).anneau(13).plat(12).point()
      .monte(40, 24).plat(7); R(.4, c => { c.pente(84, -48).geant(36, 20, 9, -4, 28, 20).plat(10); }); c.plat(34); } },

  { id: 'forge', edition: 1, nom: 'La forge', sous: 'Des presses, des boulets, et la lave qui remonte le couloir', niveau: 'Cauchemar', duree: 170, graine: 131, decor: 'forge', gouffre: 'lave', eau: null,
    faire: c => { c.plat(20).rang(5, -6).presse(2.8).plat(13).presse(2.6, .4).plat(12).copain(-3).lave(3.2).plat(9).lave(3.4).plat(11).point().plat(5).pendule(4, 1.2, 1.9).plat(10).presse(2.5).plat(12).pente(24, 7).plat(6).pente(26, -9); saute(c, 8, 2.2, 10, 0, 2).plat(12).point().rang(5, -6)
      .plat(4).fuite('lave', 7.2, c => { c.plat(22).tronc(.2).plat(12).lave(3).plat(12).pente(20, 4).plat(5).pente(22, -7); saute(c, 7.5, 2, 8.5, 0, 2).plat(10).copain(-2).rocher(1, .36).plat(12).tapis(12).boucle(3.2).plat(18); }).point()
      .plat(6).presse(2.3).plat(5).presse(2.3, .75).plat(13).boule(2.2, 4).plat(9).pendule(4, 1.2, 2).plat(12).copain(-4).point().plat(4).monte(36, 18).plat(7).pente(56, -28).anneau(9).plat(4).geant(27, 15, 5.5, 0, 12, 12, .8).plat(16).point().rang(5, -6)
      .plat(4).fuite('lave', 8, c => { c.plat(24).lave(3.2).plat(11).vagues(3, 8, 1.3).plat(9).copain(-3); saute(c, 7, 1.8, 7.5, 0, 2).plat(13).rocher(1, .36).plat(9).lave(3.4).plat(12).tapis(14).boucle(3.6).plat(20); }).point()
      .plat(6).presse(2.2).plat(4.5).presse(2.2, .8).plat(4.5).presse(2.2, .6).plat(14).copain(-4).canon(16, 14).plat(28); } },
  { id: 'banquise', edition: 1, nom: 'La banquise qui lâche', sous: 'De la glace, du vide, et l’avalanche dans le dos', niveau: 'Cauchemar', duree: 180, graine: 137, decor: 'banquise', gouffre: 'eau', eau: 'col',
    faire: c => { const g = f => c.nappe('glace', f); c.plat(18).rang(5, -4).pente(26, 7).plat(6).point().pente(30, -11); g(c => c.plat(7)); saute(c, 7.5, 1.9, 8.5, 0, 2); g(c => c.plat(16).rocher(.9, .28).plat(14)); c.copain(-3).plat(6).point()
      .plat(4).fuite('neige', 7.6, c => { c.plat(16).pente(40, -18); g(c => c.plat(5)); saute(c, 8, 2.2, 11, 0, 3); g(c => c.plat(18)); c.tronc(.2).plat(13).pente(24, -7); saute(c, 7.5, 1.9, 9, 0, 2).copain(0).plat(20); }).point().rang(5, -6)
      .plat(5).eboulis(2.2).plat(6).eboulis(2.2, .5).plat(12).monte(40, 22).plat(7).copain(-2); g(c => c.pente(60, -32)); c.geant(28, 16, 6, 0, 14, 12, .8).plat(16).point(); g(c => c.plat(10).boule(2.1, 4).plat(14)); c.copain(-3).plat(6).point()
      .pente(24, 7).plat(5); g(c => c.pente(26, -9).plat(3)); saute(c, 7, 1.7, 8, 0, 0); g(c => c.plat(13)); saute(c, 7, 1.7, 6.5, 0, 1).plat(12).point().rang(5, -6)
      .plat(4).fuite('neige', 8.6, c => { c.plat(14).pente(64, -34).anneau(10).plat(5); g(c => c.pente(30, -9).plat(4)); saute(c, 8, 2.2, 12, -.4, 5).copain(0).plat(12).vagues(3, 10, 1.4).plat(20); }).plat(24); } },
  { id: 'cyclone', edition: 1, nom: 'L’œil du cyclone', sous: 'Des miettes d’îles, du vent, et la tempête qui avale tout', niveau: 'Cauchemar', duree: 195, graine: 139, decor: 'cyclone', gouffre: 'vide', eau: null, gravite: .62,
    faire: c => { c.plat(18).rang(5, -4).pente(20, -4); saute(c, 7, 1.8, 13, 0, 2).plat(9).point(); saute(c, 7, 1.8, 11, .2, 1).plat(8).copain(-2).point().plat(5).relais(3, 6.6, 7).plat(8).point().plat(5).souffle(22, 7).plat(13).pendule(4.2, 1.2, 1.8).plat(12).point().rang(5, -6)
      .plat(4).fuite('orage', 7.4, c => { c.plat(18).rocher(1, .36).plat(10).pente(20, -6); saute(c, 7.5, 2, 15, 0, 2).plat(11).tronc(.22).plat(10).souffle(16, 4).plat(14).copain(-3); saute(c, 7, 1.8, 10, 0, 2).plat(22); }).point()
      .plat(4).canon(15, 11, .62).plat(6).point().plat(4).geant(20, 14, 4.6, 0, 9, 12, .8).plat(18).copain(-4).point().presse(2.5).plat(6).presse(2.5, .7).plat(13).point().plat(5).relais(5, 6.8, 7.4).plat(10).copain(-2).point().rang(5, -6)
      .plat(4).fuite('orage', 8.4, c => { c.plat(16).pente(50, -24).nappe('gravite', c => c.anneau(8.5), 1).plat(8); saute(c, 8, 2.3, 18, 0, 4).plat(12).copain(0).vagues(3, 11, 1.5).plat(20); }).point().plat(4).geant(25, 16, 6, -3, 18, 16, .8).plat(34); } },
  { id: 'trounoir', edition: 1, nom: 'Le trou noir', sous: 'Ton poids ne sait plus ce qu’il veut, et l’ombre, elle, sait très bien', niveau: 'Cauchemar', duree: 178, graine: 151, decor: 'trounoir', gouffre: 'vide', eau: null,
    faire: c => { const G = (k, f) => { const g = c.g; c.g = k; c.nappe('gravite', f, k); c.g = g; }; c.plat(18).rang(5, -5).point(); G(.4, c => { c.plat(4).pente(20, -5); saute(c, 7, 1.7, 15, 0, 2).plat(16); }); c.copain(-3).plat(8).presse(2.5).plat(13).point().rang(5, -6)
      .plat(4).fuite('ombre', 7.6, c => { c.plat(20).pente(24, -8); saute(c, 7.5, 2, 9, 0, 2).plat(11).tronc(.2).plat(12).tapis(12).boucle(3).plat(20); }).copain(-4).point(); G(1.35, c => c.plat(10).tronc(.16).plat(10).pente(20, 3).plat(7)); c.point()
      .plat(4).monte(42, 24).plat(7).rang(5, -5).pente(66, -36).anneau(9).plat(2).anneau(12).plat(14).copain(-4).point(); G(.3, c => { c.plat(4).geant(19, 15, 5, 0, 12, 16).plat(24); }); c.point().rang(5, -6).plat(5).pendule(4, 1.2, 1.9).plat(9).presse(2.3).plat(13).copain(-3).point()
      .plat(4).fuite('ombre', 8.4, c => { c.plat(18).pente(50, -24); saute(c, 8, 2.3, 12, 0, 3).plat(11).vagues(3, 9, 1.4).plat(9).pente(30, -11).boucle(3.1).plat(20); }).copain(-4).point()
      .plat(4).canon(21, 17).plat(12).point().monte(44, 28, 15).plat(8).pente(84, -50).anneau(13).plat(6).geant(35, 19, 8.4, -2, 26, 20, .78).plat(38); } },
  { id: 'neant', edition: 1, nom: 'Plus rien après', sous: 'La toute dernière. Si tu la finis, raconte-nous comment', niveau: 'Impossible, ou presque', duree: 215, graine: 149, decor: 'neant', gouffre: 'vide', eau: null,
    faire: c => { const g = f => c.nappe('glace', f); c.plat(18).rang(5, -6).presse(2.4).plat(5).presse(2.4, .75).plat(12).point().plat(4).fuite('ombre', 7.8, c => { c.plat(22).lave(3.2).plat(10).lave(3.4).plat(11).tapis(14).boucle(3.4).plat(5).boucle(2.8).plat(7); saute(c, 7.5, 2, 9, 0, 2).plat(12).copain(-2).rocher(1, .36).plat(16); }).point()
      .plat(4).monte(40, 24).plat(7); g(c => c.pente(66, -36)); c.anneau(8).plat(2).anneau(11).plat(5).geant(31, 18, 7.2, 0, 18, 14, .82).plat(14).copain(-4).point().rang(5, -6).plat(5).relais(5, 8.4, 6.4).plat(11).point()
      .plat(4).pendule(4, 1.2, 2).plat(8).pendule(4, 1.2, 2, 1.2).plat(9).presse(2.2).plat(12).copain(-3).point().plat(4).canon(20, 16).plat(6).champi(14, 4, 9).plat(28).point().rang(5, -6)
      .plat(4).fuite('ombre', 8.6, c => { c.plat(18).pente(50, -24); g(c => c.plat(4)); saute(c, 8, 2.3, 13, 0, 3).plat(10).vagues(3, 8.5, 1.35).plat(8).copain(-2).lave(3.4).plat(10).pente(30, -10).boucle(3.8).plat(7); saute(c, 7.5, 2, 9.5, 0, 2).plat(22); }).point()
      .plat(4).boule(2.1, 4).plat(7).boule(2.1, 4, 2).plat(10).eboulis(2, 0, .8).plat(7).eboulis(2, .5, .8).plat(12).copain(-3).point().monte(46, 30, 15).plat(8); g(c => c.pente(90, -54)); c.anneau(14).plat(6).geant(38, 21, 10, -4, 32, 22, .78).plat(40); } }
];
