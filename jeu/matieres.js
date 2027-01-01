/* Tout ce qu'on peut ramasser, fabriquer, construire et améliorer à la clairière : des listes, sans règle (les règles sont dans gestion.js).
   cout et prend : « bois » compte le vert et le sec. palier : à partir de quand on y a droit. pour : la raison de s'y mettre, montrée au joueur. */
export const MATIERES = {
  frais: { nom: 'vivres frais', court: 'Frais', vaut: 1.4 }, conserves: { nom: 'conserves', court: 'Conserves', vaut: 2.4 }, sec: { nom: 'bois sec', court: 'Bois sec', vaut: 2 }, vert: { nom: 'bois vert', court: 'Bois vert', vaut: 1 }, pierre: { nom: 'pierres', court: 'Pierre', vaut: 3, ou: 'Va au col de la lune, ou échange avec Aidan', par: 'route:col' }, graines: { nom: 'graines', court: 'Graines', vaut: 1.6 },
  argile: { nom: 'mottes d’argile', court: 'Argile', vaut: 1.6, ou: 'Creuse au bord de l’étang', par: 'creuser', palier: 1 }, minerai: { nom: 'éclats de minerai', court: 'Minerai', vaut: 4, ou: 'Va au col de la lune, il y en a dans les éboulis', par: 'route:col', palier: 1 }, fibres: { nom: 'fibres', court: 'Fibres', vaut: 1.8, ou: 'Plante du lin, ou envoie quelqu’un à la cueillette', par: 'plante:lin', palier: 1 },
  ble: { nom: 'gerbes de blé', court: 'Blé', vaut: 1.5, ou: 'Plante du blé', par: 'plante:ble', palier: 1 }, herbes: { nom: 'herbes', court: 'Herbes', vaut: 1.8, ou: 'Plante des herbes, ou passe par la forêt du hibou', par: 'plante:herbes', palier: 1 }, laine: { nom: 'pelotes de laine', court: 'Laine', vaut: 3, ou: 'Les moutons en donnent chaque nuit', par: 'bergerie', palier: 2 }, miel: { nom: 'pots de miel', court: 'Miel', vaut: 4, ou: 'Les ruches en donnent, d’avril à l’automne', par: 'ruche', palier: 1 },
  planches: { nom: 'planches', court: 'Planches', vaut: 4, palier: 0 }, corde: { nom: 'cordes', court: 'Corde', vaut: 4.5, palier: 1 }, briques: { nom: 'briques', court: 'Briques', vaut: 4, palier: 1 }, charbon: { nom: 'sacs de charbon', court: 'Charbon', vaut: 3.2, palier: 1 }, farine: { nom: 'sacs de farine', court: 'Farine', vaut: 2.6, palier: 2 }, pain: { nom: 'pains', court: 'Pain', vaut: 2.2, palier: 2 }, fer: { nom: 'lingots de fer', court: 'Fer', vaut: 13, palier: 2 }, tissu: { nom: 'pièces de tissu', court: 'Tissu', vaut: 9, palier: 2 },
  remedes: { nom: 'remèdes', court: 'Remèdes', vaut: 5, palier: 1 }, manteaux: { nom: 'manteaux', court: 'Manteaux', vaut: 12, palier: 2 }
};
/* plafond : l'artisan s'arrête là, pour ne pas vider la réserve */
/* « 3 planches », « 1 planche » ; k : la clé, ou « bois » */
export const compte = (n, k) => { const t = k === 'bois' ? 'bois' : MATIERES[k].nom; return `${n} ${n > 1 || /^bois/.test(t) ? t : t.replace(/^(\S+?)[sx](?= |$)/, '$1')}`; };
export const RECETTES = {
  planches: { nom: 'Planches', lieu: 'atelier', prend: { sec: 3 }, donne: { planches: 2 }, plafond: 14, pour: 'Presque toutes les améliorations en demandent.' },
  corde: { nom: 'Corde', lieu: 'atelier', palier: 1, prend: { fibres: 2 }, donne: { corde: 1 }, plafond: 6, pour: 'Pour le bûcher fermé, la ruche, le filet et les canaux.' },
  remede: { nom: 'Remèdes', lieu: 'cabane', palier: 1, prend: { herbes: 2 }, donne: { remedes: 1 }, plafond: 5, pour: 'La nuit, un remède relève tout seul le copain le plus triste avant qu’il ne parte.' },
  briques: { nom: 'Briques', lieu: 'four', palier: 1, prend: { argile: 3, sec: 1 }, donne: { briques: 2 }, plafond: 12, pour: 'Pour le poêle, la cave voûtée et la forge.' },
  charbon: { nom: 'Charbon', lieu: 'four', palier: 1, prend: { vert: 5 }, donne: { charbon: 3 }, plafond: 30, pour: 'Le bois vert chauffe alors plus que du sec, sans attendre qu’il sèche. La forge en a besoin.' },
  farine: { nom: 'Farine', lieu: 'moulin', palier: 2, prend: { ble: 4 }, donne: { farine: 3 }, plafond: 12, pour: 'Sans elle, pas de pain.' },
  pain: { nom: 'Pain', lieu: 'four', palier: 2, prend: { farine: 2, sec: 1 }, donne: { pain: 7 }, plafond: 60, pour: 'Il ne s’abîme pas, et une table variée remonte le moral de tout le monde.' },
  confiture: { nom: 'Confiture', lieu: 'four', palier: 1, prend: { frais: 5, miel: 1 }, donne: { conserves: 8 }, plafond: 90, pour: 'Aucune perte : tu gardes plus que ce que tu mets.' },
  fer: { nom: 'Fer', lieu: 'forge', palier: 2, prend: { minerai: 2, charbon: 1 }, donne: { fer: 1 }, plafond: 6, pour: 'Pour les outils qui durent et les dernières améliorations.' },
  tissu: { nom: 'Tissu', lieu: 'atelier', niveau: 2, palier: 2, prend: { laine: 2, fibres: 1 }, donne: { tissu: 1 }, plafond: 6, pour: 'Pour de vrais lits, des manteaux et des murs doublés.' },
  manteau: { nom: 'Manteaux', lieu: 'atelier', niveau: 2, palier: 2, prend: { tissu: 1 }, donne: { manteaux: 1 }, plafond: 9, pour: 'Un copain bien habillé demande deux fois moins de feu, tous les hivers.' },
  fete: { nom: 'Une fête', lieu: 'cabane', palier: 1, prend: { frais: 6, miel: 1, herbes: 2 }, donne: {}, plafond: 1, main: true, pour: 'Tout le monde reprend du moral d’un coup. Une seule par saison.' }
};
export const BATIMENTS = {
  cabane: { nom: 'Cabane', cout: { bois: 16, pierre: 4 }, h: 2, texte: 'Le feu demande moitié moins, et la bande peut compter 6 copains', pour: 'C’est le plus gros gain contre le froid. À faire en premier.' },
  bucher: { nom: 'Bûcher', cout: { bois: 8 }, h: 1, texte: 'Le bois sèche deux fois plus vite, même sous la pluie', pour: 'Le bois sec chauffe deux fois plus : c’est comme doubler tes coupes.' },
  fumoir: { nom: 'Fumoir', cout: { bois: 8, pierre: 4 }, h: 1, texte: 'Met jusqu’à 12 vivres frais en conserve d’un coup', pour: 'L’été donne trop, l’hiver rien. Les conserves font le pont.' },
  reserve: { nom: 'Cave', cout: { bois: 10, pierre: 5 }, h: 2, texte: 'Le frais s’abîme trois fois moins vite', pour: 'L’été, près d’un tiers du frais se perd chaque nuit.' },
  puits: { nom: 'Puits', cout: { bois: 4, pierre: 9 }, h: 2, texte: 'Le potager s’arrose tout seul', pour: 'Une heure gagnée chaque jour, et plus de récolte en retard.' },
  palissade: { nom: 'Palissade', cout: { bois: 14 }, h: 2, texte: 'Les sangliers n’entrent plus dans le potager', pour: 'Tu libères le copain de guet pour un vrai métier.' },
  atelier: { nom: 'Atelier', cout: { bois: 8, pierre: 5 }, h: 1, texte: 'Pour les planches, la corde et les outils', pour: 'Tout le reste part d’ici : améliorations, outils, artisan.' },
  serre: { nom: 'Serre', cout: { bois: 12, pierre: 8 }, h: 3, texte: 'Tout pousse en toute saison, même en hiver', pour: 'Huit parcelles qui rendent aussi l’hiver, quand plus rien ne vient.' },
  dortoir: { nom: 'Grand dortoir', cout: { bois: 24, pierre: 10 }, h: 3, apres: 'cabane', texte: 'De la place pour les 9 copains', pour: 'Plus de bras chaque jour. Plus de bouches aussi : prépare l’hiver avant.' },
  four: { nom: 'Four', cout: { argile: 6, pierre: 4 }, h: 2, palier: 1, texte: 'Pour les briques, le charbon, la confiture et le pain', pour: 'Il transforme ce que tu as en trop en ce qui te manque.' },
  poulailler: { nom: 'Poulailler', cout: { planches: 4, bois: 4 }, h: 2, palier: 1, texte: 'Trois œufs par nuit pour 1 blé, un seul sans blé', pour: 'Des vivres chaque jour, même l’hiver, sans prendre une heure.' },
  ruche: { nom: 'Ruches', cout: { planches: 3, corde: 1 }, h: 1, palier: 1, texte: 'Du miel un jour sur deux hors de l’hiver, et 1 de plus par parcelle récoltée', pour: 'Huit parcelles, huit de plus à chaque récolte. Le miel sert aux confitures et aux fêtes.' },
  moulin: { nom: 'Moulin', cout: { planches: 8, pierre: 6, corde: 1 }, h: 3, palier: 2, texte: 'Change le blé en farine', pour: 'Huit blés donnent 21 pains. Aucune culture ne nourrit autant.' },
  bergerie: { nom: 'Bergerie', cout: { planches: 8, bois: 6, corde: 1 }, h: 3, palier: 2, texte: 'Une laine et un compost par nuit. L’hiver, il faut 1 blé', pour: 'La laine devient du tissu, puis des manteaux : du bois économisé tous les hivers.' },
  forge: { nom: 'Forge', cout: { briques: 6, pierre: 6, planches: 4 }, h: 3, palier: 2, texte: 'Change le minerai en fer', pour: 'Le fer ouvre les meilleurs outils et les dernières améliorations.' }
};
export const OUTILS = {
  hache: { nom: 'Bonne hache', cout: { bois: 3, pierre: 5 }, texte: 'Un bois de plus à chaque coupe', pour: 'Le même bois en moins d’heures.' }, arrosoir: { nom: 'Grand arrosoir', cout: { bois: 4, pierre: 3 }, texte: 'Arroser et nourrir la terre ne prennent plus de temps', pour: 'Jusqu’à deux heures gagnées par jour.' },
  nasse: { nom: 'Nasse', cout: { bois: 6, pierre: 1 }, texte: 'Un poisson par nuit, tant que l’étang en a', pour: 'Un repas par jour pendant que tu dors.' }, remorque: { nom: 'Remorque', cout: { bois: 8, pierre: 4 }, texte: 'Les sorties à vélo rapportent moitié plus', pour: 'Chaque sortie coûte une journée : autant revenir chargé.' },
  pioche: { nom: 'Pioche', cout: { bois: 3, pierre: 4 }, palier: 1, texte: 'Une argile de plus à chaque fois, même sur un sol gelé', pour: 'Les briques en demandent beaucoup.' }, scie: { nom: 'Scie', cout: { fer: 1, planches: 2 }, palier: 2, texte: 'Trois planches au lieu de deux', pour: 'Moitié plus de planches pour le même bois.' },
  houe: { nom: 'Houe', cout: { fer: 1, planches: 1 }, palier: 2, texte: 'Une heure suffit pour planter deux parcelles', pour: 'Replanter tout le potager prend 4 heures au lieu de 8.' }, phare: { nom: 'Phare de vélo', cout: { fer: 1 }, palier: 2, texte: 'Rentrer après la nuit ne fait plus rien perdre', pour: 'Tu peux prendre ton temps sur la route et ramasser plus.' },
  sacoches: { nom: 'Sacoches cousues', cout: { tissu: 1, corde: 1 }, palier: 2, texte: 'On peut encore partir à vélo avec 4 heures de jour', pour: 'Le matin au potager, l’après-midi sur la route.' }
};
/* Les niveaux suivants, dans l'ordre. Le premier de la liste est le niveau 2. */
export const AMELIORATIONS = {
  cabane: [{ nom: 'Poêle en briques', cout: { briques: 6, planches: 4 }, h: 2, palier: 1, texte: 'Le feu demande encore un cinquième de moins', pour: 'Chaque année l’hiver est plus dur. C’est ta meilleure réponse.' }, { nom: 'Murs doublés', cout: { planches: 10, tissu: 2, fer: 2 }, h: 3, palier: 3, texte: 'Le feu demande encore un cinquième de moins', pour: 'À partir de la troisième année, le bois seul ne suffit plus.' }],
  bucher: [{ nom: 'Bûcher fermé', cout: { planches: 6, corde: 1 }, h: 1, palier: 1, texte: 'Presque tout le bois vert est sec le lendemain', pour: 'Tu peux couper tard en automne et chauffer quand même.' }], fumoir: [{ nom: 'Grand fumoir', cout: { planches: 4, briques: 4 }, h: 2, palier: 1, texte: '20 vivres d’un coup, et presque rien de perdu', pour: 'Jusqu’ici, un quart des vivres se perdait au fumage.' }],
  reserve: [{ nom: 'Cave voûtée', cout: { briques: 6, pierre: 5 }, h: 2, palier: 1, texte: 'Le frais ne s’abîme presque plus', pour: 'Tu n’as plus besoin de tout mettre en conserve.' }], puits: [{ nom: 'Canaux', cout: { briques: 4, corde: 2 }, h: 2, palier: 1, texte: 'Chaque parcelle rend 1 de plus', pour: 'Ça s’ajoute aux ruches : une petite culture rend presque le double.' }],
  palissade: [{ nom: 'Porte ferrée', cout: { planches: 6, fer: 1 }, h: 1, palier: 2, texte: 'Les sangliers ne touchent plus aux réserves non plus', pour: 'Plus jamais besoin de guet.' }], atelier: [{ nom: 'Grand établi', cout: { planches: 6, corde: 2 }, h: 2, palier: 1, texte: 'Deux fois plus à chaque fabrication, et un métier à tisser', pour: 'Tout ce que tu fabriques ici prend moitié moins de temps.' }],
  serre: [{ nom: 'Serre vitrée', cout: { planches: 6, fer: 2 }, h: 3, palier: 2, texte: 'Tout pousse un jour plus vite', pour: 'Deux récoltes de plus par saison.' }], dortoir: [{ nom: 'De vrais lits', cout: { planches: 8, tissu: 3 }, h: 3, palier: 3, texte: 'Toute la bande reprend un peu de moral chaque nuit', pour: 'Tu peux enfin mettre chacun au poste utile, pas seulement à celui qu’il aime.' }],
  four: [{ nom: 'Four double', cout: { briques: 6, planches: 2 }, h: 2, palier: 1, texte: 'Deux fournées à la fois', pour: 'Pain, briques et charbon dans la même matinée.' }], poulailler: [{ nom: 'Grand poulailler', cout: { planches: 6, corde: 1 }, h: 2, palier: 2, texte: 'Deux fois plus d’œufs, pour deux fois plus de blé', pour: 'De quoi nourrir la moitié de la bande.' }],
  ruche: [{ nom: 'Rucher', cout: { planches: 5, corde: 1 }, h: 1, palier: 2, texte: 'Deux fois plus de miel', pour: 'Le miel vaut cher auprès d’Aidan.' }], bergerie: [{ nom: 'Grande bergerie', cout: { planches: 8, corde: 2 }, h: 3, palier: 3, texte: 'Deux fois plus de laine et de compost', pour: 'Habiller neuf copains avant l’hiver, c’est neuf tissus.' }],
  hache: [{ nom: 'Hache en fer', cout: { fer: 2, planches: 1 }, h: 1, palier: 2, texte: 'Encore un bois de plus à chaque coupe', pour: 'Attention à la forêt : elle se vide aussi plus vite.' }], nasse: [{ nom: 'Grand filet', cout: { corde: 3 }, h: 1, palier: 1, texte: 'Trois poissons par nuit au lieu d’un', pour: 'L’étang se remplit de trois par nuit : tu prends juste ce qu’il rend.' }],
  remorque: [{ nom: 'Remorque bâchée', cout: { tissu: 1, fer: 1 }, h: 1, palier: 2, texte: 'Les sorties rapportent le double', pour: 'Le minerai et la pierre ne viennent que de la route.' }], pioche: [{ nom: 'Pioche en fer', cout: { fer: 1, planches: 1 }, h: 1, palier: 2, texte: 'Encore une argile de plus', pour: 'Tu passes bien moins d’heures au bord de l’étang.' }]
};
/* Un vrai repas par soir, cuisiné à la main. vaut : l'entrain gagné si tout est réussi. Plus le garde-manger est varié, meilleur c'est. */
export const PLATS = {
  soupe: { nom: 'Soupe du jour', prend: { frais: 2 }, vaut: 1 }, poelee: { nom: 'Poêlée au feu de bois', prend: { frais: 3, conserves: 1 }, vaut: 2 },
  herbes: { nom: 'Ragoût aux herbes', prend: { frais: 3, herbes: 1 }, vaut: 2, palier: 1 }, tartines: { nom: 'Tartines au miel', prend: { pain: 3, miel: 1 }, vaut: 3, palier: 2 }, tourte: { nom: 'Tourte du camp', prend: { farine: 1, frais: 4, herbes: 1 }, vaut: 3, palier: 2 }
};
/* L'envie du jour : ce que quelqu'un a envie de faire ou de voir aujourd'hui */
export const ENVIES = { peche: 'rêve de poisson grillé', velo: 'a envie de voir du pays', cuisine: 'voudrait un vrai repas chaud', planter: 'aimerait voir pousser quelque chose' };
/* Le camp grandit : chaque palier demande quelque chose, ouvre des possibilités et donne un avantage qui reste */
export const PALIERS = [
  { nom: 'Bivouac', ouvre: 'De quoi passer un premier hiver' },
  { nom: 'Campement', bat: ['cabane', 'atelier'], bande: 2, plus: 0, ouvre: 'Le four, le poulailler, les ruches, le blé, le lin et les premières améliorations', gain: 'Aidan propose un échange de plus', don: { argile: 4, fibres: 4 } },
  { nom: 'Ferme', bat: ['four'], bande: 4, plus: 1, ouvre: 'Le moulin, la bergerie, la forge et les outils en fer', gain: 'Une heure de jour en plus, tous les jours', don: { minerai: 2, ble: 6 } },
  { nom: 'Hameau', bat: ['forge', 'dortoir'], bande: 6, plus: 4, ouvre: 'Les murs doublés, les vrais lits et la grande bergerie', gain: 'Les nouveaux copains arrivent avec le moral', don: { tissu: 1, miel: 3 } },
  { nom: 'Refuge', bat: ['moulin', 'bergerie'], bande: 8, plus: 10, ouvre: 'Plus rien à ouvrir : tu as tout', gain: 'Un poste qu’on n’aime pas n’use plus le moral', don: { fer: 3, pain: 20 } }
];
