/* La popote : les recettes, pour une personne qui a faim, une petite casserole
   d'environ 1 litre et un réchaud. Plats connus de tous, textes écrits pour cet outil.

   R(id, nom, genre, origine, minutes en tout, minutes de feu, eau en ml, ingrédients, étapes, astuce)
   Ingrédients : « id quantité ; id quantité », « ? » devant = facultatif.
   Étapes : une par ligne, « |8 » à la fin = minuteur de 8 minutes. */
(function () {
  'use strict';
  var liste = [];
  function R(id, nom, genre, origine, temps, feu, eau, ing, etapes, astuce) {
    liste.push({
      id: id, nom: nom, genre: genre, origine: origine, temps: temps, feu: feu, eau: eau,
      ing: ing.split(';').map(function (x) {
        x = x.trim();
        var fac = x.charAt(0) === '?';
        if (fac) x = x.slice(1).trim();
        var i = x.indexOf(' ');
        return { id: i < 0 ? x : x.slice(0, i), q: i < 0 ? '' : x.slice(i + 1), fac: fac };
      }),
      etapes: etapes.trim().split('\n').map(function (l) {
        var m = l.trim().match(/^(.*?)(?:\|(\d+))?$/);
        return { t: m[1].trim(), m: m[2] ? +m[2] : 0 };
      }),
      astuce: astuce || ''
    });
  }

  /* ---------- Fond de sacoche : 1 à 3 ingrédients ---------- */
  R('pates-beurre', 'Pâtes au beurre', 'sac', 'Partout', 13, 11, 420,
    'pates 150 g; beurre 1 belle noix (20 g); ?fromage un peu (30 g)',
    `Porte 420 ml d’eau salée à ébullition et ajoute les pâtes.
    Cuis en remuant, jusqu’à ce qu’il reste 2 cuillères d’eau.|10
    Coupe le feu, ajoute le beurre et beaucoup de poivre, puis le fromage.`,
    'Le petit fond d’eau et le beurre font une vraie sauce si tu remues fort.');
  R('pates-ketchup', 'Pâtes au ketchup', 'sac', 'Partout', 13, 11, 420,
    'pates 150 g; ketchup 3 cuillères; ?fromage un peu (30 g); ?saucisse 1 (120 g)',
    `Fais bien cuire la saucisse en rondelles, puis mets-la de côté.|7
    Porte 420 ml d’eau salée à ébullition et cuis les pâtes en remuant, jusqu’à ce que l’eau soit presque partie.|10
    Ajoute le ketchup, laisse chauffer une minute, puis remets la saucisse et le fromage.`,
    'Les Italiens ne regardent pas, c’est bon.');
  R('pates-sucre', 'Pâtes au beurre et au sucre', 'sac', 'Belgique', 13, 11, 420,
    'pates 130 g; beurre 1 belle noix (20 g); sucre 2 cuillères; ?cannelle 1 pincée',
    `Porte 420 ml d’eau à ébullition et cuis les pâtes, jusqu’à ce que l’eau soit partie.|10
    Ajoute le beurre, puis le sucre et la cannelle.`,
    'À la cassonade, c’est encore mieux. Un repas de grand-mère.');
  R('pates-thon', 'Pâtes au thon', 'sac', 'Partout', 13, 11, 420,
    'pates 130 g; thon 1 boîte (140 g); ?mayonnaise 1 cuillère; ?citron un trait; ?mais 1 poignée (50 g)',
    `Porte 420 ml d’eau salée à ébullition et cuis les pâtes en remuant, jusqu’à ce que l’eau soit presque partie.|10
    Coupe le feu et ajoute le thon égoutté.
    Mélange avec la mayonnaise, le citron et le maïs, ou juste un filet d’huile.`,
    'Bon aussi froid le lendemain midi, si la nuit a été fraîche.');
  R('pates-sardines', 'Pâtes et boîte de sardines', 'sac', 'Partout', 13, 11, 420,
    'pates 130 g; sardines 1 boîte (125 g); ?piment 1 pincée; ?ail 1 gousse; ?citron un trait',
    `Porte 420 ml d’eau salée à ébullition et cuis les pâtes avec l’ail écrasé, jusqu’à ce que l’eau soit presque partie.|10
    Verse la boîte de sardines avec son huile, écrase et mélange.
    Ajoute le piment et le citron.`,
    'L’huile de la boîte, c’est la sauce. Ne la jette pas.');
  R('pates-creme', 'Pâtes à la crème', 'sac', 'France', 14, 12, 400,
    'pates 130 g; creme 100 ml; ?lardons une poignée (75 g); ?fromage un peu (30 g)',
    `Fais dorer les lardons, puis mets-les de côté.|4
    Porte 400 ml d’eau salée à ébullition et cuis les pâtes, jusqu’à ce que l’eau soit presque partie.|10
    Ajoute la crème et du poivre, chauffe une minute, puis remets les lardons et le fromage.`,
    '');
  R('pates-bouillon', 'Bouillon de pâtes', 'sac', 'Partout', 13, 12, 600,
    'pates 100 g; bouillon 1 cube; ?oeufs 1; ?fromage un peu (30 g)',
    `Porte 600 ml d’eau à ébullition avec le bouillon.
    Ajoute les pâtes et cuis.|10
    Casse l’œuf dedans et remue, puis râpe le fromage.|1`,
    'Pour les soirs où il pleut et où tu ne veux plus parler à personne.');
  R('pates-soupe', 'Pâtes cuites dans la soupe', 'sac', 'Partout', 14, 13, 550,
    'soupe 1 sachet (pour 500 ml); pates 100 g; ?fromage un peu (30 g)',
    `Mélange le sachet de soupe avec 550 ml d’eau froide, puis porte à ébullition en remuant.
    Ajoute les pâtes et cuis en remuant souvent : ça accroche vite.|11
    Râpe le fromage dessus.`,
    'La soupe à la tomate ou aux légumes marche le mieux.');
  R('haluski', 'Pâtes au chou', 'sac', 'Pologne', 22, 20, 350,
    'pates 100 g; chou un quart (200 g); beurre 1 belle noix (20 g); ?oignon 1; ?lardons une poignée (75 g)',
    `Fais dorer le chou en lanières dans le beurre, avec l’oignon et les lardons.|9
    Ajoute 350 ml d’eau salée. À ébullition, ajoute les pâtes.
    Cuis en remuant, jusqu’à ce que l’eau soit partie. Poivre beaucoup.|10`,
    'Un chou coûte presque rien et tient des jours dans une sacoche.');
  R('nouilles-oeuf', 'Nouilles et œuf', 'sac', 'Asie', 7, 6, 450,
    'nouilles 1 sachet (85 g); oeufs 2',
    `Porte 450 ml d’eau à ébullition, avec la poudre du sachet s’il y en a une.
    Ajoute les nouilles.|2
    Casse les œufs dedans, couvre et attends que le blanc soit pris.|3`,
    'Deux euros à tout casser, et ça tient au ventre.');
  R('nouilles-fromage', 'Nouilles au fromage', 'sac', 'Corée', 6, 5, 350,
    'nouilles 1 sachet (85 g); fromage 1 ou 2 tranches (20 à 40 g); ?oeufs 1; ?piment 1 pincée',
    `Porte 350 ml d’eau à ébullition, avec la poudre du sachet et le piment.
    Cuis les nouilles et casse l’œuf dedans.|4
    Pose le fromage dessus et couvre une minute hors du feu.|1`,
    'En Corée, c’est un classique des nuits sans sommeil.');
  R('nouilles-beurre-soja', 'Nouilles beurre soja', 'sac', 'Japon', 7, 5, 400,
    'nouilles 125 g; beurre 1 noix (10 g); soja 2 cuillères; ?ail 1 gousse',
    `Cuis les nouilles dans 400 ml d’eau, le temps écrit sur le paquet, puis égoutte-les.|4
    Remets la casserole sur le feu avec le beurre, l’ail haché et la sauce soja. Mélange trente secondes.`,
    '');
  R('riz-beurre-soja', 'Riz beurre soja', 'sac', 'Japon', 16, 13, 280,
    'riz 130 g; beurre 1 noix (10 g); soja 1 cuillère',
    `Mets le riz et 280 ml d’eau dans la casserole. À ébullition, couvre et baisse au minimum.|12
    Coupe le feu et laisse reposer sans ouvrir.|3
    Ajoute le beurre et la sauce soja.`,
    'Trois choses. Et on en reprend.');
  R('riz-oeuf', 'Riz et œufs au plat', 'sac', 'Partout', 20, 16, 280,
    'riz 130 g; oeufs 2; ?soja 1 cuillère; ?piment 1 pincée',
    `Cuis le riz à couvert et à feu très doux dans 280 ml d’eau salée, puis mets-le dans ton bol.|12
    Fais chauffer un peu d’huile et casse les œufs dedans.|3
    Pose-les sur le riz avec la sauce soja et le piment.`,
    'Garde le jaune coulant, c’est lui la sauce.');
  R('riz-thon', 'Riz au thon', 'sac', 'Japon', 16, 13, 280,
    'riz 130 g; thon 1 boîte (140 g); ?mayonnaise 1 cuillère; ?soja un trait',
    `Cuis le riz à couvert et à feu très doux dans 280 ml d’eau salée.|12
    Coupe le feu, laisse reposer, puis ajoute le thon égoutté.|3
    Mélange avec la mayonnaise et la sauce soja.`,
    'La garniture préférée des boulettes de riz japonaises.');
  R('riz-haricots', 'Riz et haricots rouges', 'sac', 'Amérique latine', 18, 16, 280,
    'riz 120 g; haricotsrouges 1 petite boîte (200 g); ?piment 1 pincée; ?cumin 1 pincée; ?ail 1 gousse',
    `Mets le riz, l’ail écrasé, le cumin, le piment, du sel et 280 ml d’eau dans la casserole. Couvre, feu doux.|13
    Ajoute les haricots égouttés et une cuillère d’huile, puis réchauffe.|3`,
    'Des millions de gens mangent ça tous les jours, et c’est complet.');
  R('omurice', 'Riz ketchup à l’omelette', 'sac', 'Japon', 21, 18, 280,
    'riz 120 g; ketchup 3 cuillères; oeufs 2; ?jambon 1 tranche (40 g); ?petitspois 1 poignée (50 g)',
    `Cuis le riz à couvert et à feu très doux dans 280 ml d’eau salée.|12
    Ajoute le ketchup, le jambon et les petits pois, chauffe une minute, puis mets tout dans ton bol.|1
    Bats les œufs, cuis-les en omelette molle dans un peu d’huile et pose-la sur le riz.|3`,
    'L’omurice, plat star des cafés japonais.');
  R('congee', 'Riz en bouillie', 'sac', 'Chine', 33, 32, 700,
    'riz 70 g; bouillon 1 cube; ?oeufs 1; ?soja un trait',
    `Mets le riz, le bouillon et 700 ml d’eau dans la casserole. Porte à ébullition.
    Cuis à tout petit feu, à moitié couvert, en remuant de temps en temps.|28
    Casse l’œuf dedans, remue et ajoute la sauce soja.|2`,
    'Le congee remplit le ventre avec une seule poignée de riz. Il demande par contre plus de gaz.');
  R('semoule-bouillon', 'Semoule au bouillon', 'sac', 'Maghreb', 8, 2, 150,
    'semoule 130 g; bouillon 1 cube; ?raisins 1 poignée (30 g); ?beurre 1 noix (10 g)',
    `Fais bouillir 150 ml d’eau avec le bouillon et les raisins.
    Coupe le feu, verse la semoule, couvre et laisse gonfler.|5
    Égrène à la fourchette avec le beurre ou un filet d’huile.`,
    'Deux minutes de gaz. Le plat chaud le moins cher de la liste.');
  R('semoule-thon', 'Semoule au thon', 'sac', 'Partout', 15, 0, 130,
    'semoule 120 g; thon 1 boîte (140 g); ?citron un demi; ?tomate 1; ?mais 1 poignée (50 g)',
    `Mélange la semoule avec 130 ml d’eau froide, le citron, une cuillère d’huile et du sel.
    Laisse gonfler.|12
    Ajoute le thon, la tomate en dés et le maïs.`,
    'Rien à cuire.');
  R('semoule-chiches', 'Semoule et pois chiches', 'sac', 'Maghreb', 10, 4, 150,
    'semoule 100 g; poischiches 1 petite boîte (200 g); ?cumin 1 pincée; ?bouillon un demi cube',
    `Fais bouillir 150 ml d’eau avec les pois chiches égouttés, le bouillon et le cumin.|3
    Coupe le feu, verse la semoule, couvre et laisse gonfler.|5
    Égrène avec un bon filet d’huile et du sel.`,
    '');
  R('puree-saucisse', 'Saucisse purée', 'sac', 'France, Belgique', 14, 12, 350,
    'puree 80 g; saucisse 1 ou 2 (120 à 240 g); ?moutarde 1 cuillère à café; ?beurre 1 noix (10 g)',
    `Cuis bien la saucisse à feu moyen en la retournant, puis mets-la de côté.|10
    Verse 350 ml d’eau dans la casserole, sale et fais frémir. Coupe le feu et ajoute la purée en flocons.
    Remue avec le beurre, puis mange avec la saucisse et la moutarde.`,
    'La purée récupère le goût de la saucisse au fond de la casserole.');
  R('puree-fromage', 'Purée au fromage', 'sac', 'Partout', 6, 4, 380,
    'puree 90 g; fromage 60 g; ?jambon 1 tranche (40 g)',
    `Fais frémir 380 ml d’eau avec du sel, puis coupe le feu.
    Verse la purée en flocons et remue.
    Ajoute le fromage en morceaux et le jambon. Couvre deux minutes.|2`,
    '');
  R('brandade', 'Purée au thon', 'sac', 'France', 8, 5, 380,
    'puree 80 g; thon 1 boîte (140 g); ?ail 1 gousse; ?citron un trait',
    `Fais frémir 380 ml d’eau avec du sel et l’ail écrasé, puis coupe le feu.
    Verse la purée en flocons et remue.
    Ajoute le thon émietté, 2 cuillères d’huile, du poivre et le citron.`,
    'La brandade du pauvre : la vraie se fait à la morue.');
  R('patates-beurre', 'Patates au beurre', 'sac', 'Partout', 22, 20, 450,
    'pdt 4 moyennes (500 g); beurre 1 belle noix (20 g); ?fromage un peu (30 g)',
    `Coupe les pommes de terre en morceaux, sans les peler. Couvre-les avec 450 ml d’eau salée.
    Cuis à couvert, jusqu’à ce que la pointe du couteau rentre toute seule.|16
    Égoutte, écrase un peu et ajoute le beurre, du sel et le fromage.`,
    'Des morceaux de la taille d’une noix cuisent deux fois plus vite qu’une patate entière.');
  R('patates-oeufs', 'Patates sautées et œufs', 'sac', 'Partout', 25, 24, 0,
    'pdt 3 moyennes (350 g); oeufs 2; ?oignon un demi',
    `Coupe les pommes de terre en petits dés. Cuis-les dans 3 cuillères d’huile avec l’oignon, à couvert, en remuant parfois.|19
    Pousse-les sur le côté et casse les œufs dans la place libre.|4
    Sale et mange dans la casserole.`,
    '');
  R('raviolis-boite', 'Raviolis en boîte, améliorés', 'sac', 'France', 8, 7, 0,
    'raviolis 1 boîte (400 g); ?fromage un peu (30 g); ?herbes 1 pincée; ?piment 1 pincée',
    `Verse les raviolis dans la casserole. Ne chauffe jamais une boîte fermée.
    Chauffe à feu doux en remuant délicatement, avec les herbes et le piment.|6
    Pose le fromage dessus et couvre une minute.|1`,
    'Les grandes boîtes font 800 g : la moitié ce soir, ou tout si l’étape était longue.');
  R('franks-beans', 'Haricots saucisse', 'sac', 'États-Unis', 14, 13, 50,
    'haricotsblancs 1 boîte (400 g); saucisse 1 (120 g); ?ketchup 2 cuillères; ?moutarde 1 cuillère à café',
    `Fais bien cuire la saucisse en rondelles.|7
    Ajoute les haricots égouttés, 50 ml d’eau, le ketchup et la moutarde.
    Laisse mijoter.|5`,
    'Le dîner des vagabonds du rail en Amérique. Tu es dans la bonne tradition.');
  R('corail-bouillon', 'Lentilles corail au bouillon', 'sac', 'Partout', 17, 16, 500,
    'corail 120 g; bouillon 1 cube; ?curry 1 pincée; ?citron un trait',
    `Mets les lentilles corail, le bouillon, le curry et 500 ml d’eau dans la casserole.
    Cuis à feu doux en remuant de temps en temps.|14
    Ajoute un filet d’huile et le citron.`,
    'Un sachet et un cube : un repas complet qui pèse moins de 150 g dans la sacoche.');
  R('chiches-poeles', 'Pois chiches grillés', 'sac', 'Partout', 11, 10, 0,
    'poischiches 1 boîte (400 g); paprika 1 cuillère à café; ?ail 1 gousse; ?pain 1 morceau (60 g)',
    `Égoutte les pois chiches et sèche-les un peu.
    Fais-les dorer dans 3 cuillères d’huile, sans trop remuer, pour qu’ils croustillent.|9
    Hors du feu, ajoute le paprika, l’ail haché et du sel. Mange avec le pain.`,
    '');
  R('chou-lardons', 'Chou aux lardons', 'sac', 'France', 18, 17, 50,
    'chou un tiers (250 g); lardons 100 g; ?vinaigre un trait; ?pain 1 morceau (60 g)',
    `Fais dorer les lardons.|4
    Ajoute le chou en lanières et 50 ml d’eau. Couvre et remue parfois.|12
    Ajoute le vinaigre, poivre, et mange avec le pain.`,
    '');
  R('mais-beurre', 'Maïs au beurre', 'sac', 'États-Unis', 6, 5, 0,
    'mais 1 boîte (150 g); beurre 1 belle noix (20 g); ?piment 1 pincée; ?fromage un peu (30 g)',
    `Égoutte le maïs et fais-le dorer dans le beurre.|5
    Sale, ajoute le piment et le fromage.`,
    '');
  R('panade', 'Soupe au pain', 'sac', 'France, Belgique', 14, 12, 500,
    'pain 3 tranches rassises (120 g); bouillon 1 cube; ?beurre 1 noix (10 g); ?oeufs 1; ?ail 1 gousse',
    `Porte 500 ml d’eau à ébullition avec le bouillon et l’ail écrasé.
    Ajoute le pain en morceaux et laisse-le se défaire à feu doux.|9
    Remue fort avec le beurre et l’œuf battu.|1`,
    'La panade : on n’a rien inventé de mieux pour le pain dur comme du bois.');
  R('soupe-pain', 'Soupe en sachet et pain au fromage', 'sac', 'Partout', 10, 9, 500,
    'soupe 1 sachet (pour 500 ml); pain 2 tranches (80 g); ?fromage 40 g',
    `Mélange le sachet de soupe avec 500 ml d’eau froide.
    Porte à ébullition en remuant, puis laisse cuire le temps écrit sur le sachet.|6
    Pose le pain et le fromage dessus et laisse tremper.`,
    'Le pain transforme une entrée en repas.');
  R('grilled-cheese', 'Pain grillé au fromage', 'sac', 'États-Unis', 8, 7, 0,
    'pain 2 tranches (80 g); fromage 60 g; ?beurre 1 noix (10 g); ?jambon 1 tranche (40 g)',
    `Mets le fromage et le jambon entre les tranches de pain.
    Dore un côté à feu doux dans le beurre ou un peu d’huile, en appuyant dessus.|3
    Retourne et attends que ça fonde.|3`,
    'Feu doux et couvercle : le fromage fond avant que le pain brûle.');
  R('oeuf-trou', 'Œuf dans le pain', 'sac', 'Royaume-Uni', 6, 5, 0,
    'pain 2 tranches (80 g); oeufs 2; ?beurre 1 noix (10 g)',
    `Fais un trou au milieu de chaque tranche de pain.
    Fais chauffer le beurre ou un peu d’huile, pose une tranche et casse un œuf dans le trou.|2
    Retourne une minute, sale, et recommence avec l’autre.|1`,
    'Mange aussi le rond de pain, doré à côté.');
  R('omelette-chips', 'Omelette aux chips', 'sac', 'Espagne', 8, 5, 0,
    'oeufs 3; chips 2 poignées (40 g)',
    `Bats les œufs et écrase les chips dedans. Laisse ramollir quelques minutes.|3
    Verse dans la casserole huilée et cuis à feu doux.|3
    Retourne ou plie, et compte encore une minute.|1`,
    'Une vraie tortilla sans éplucher de patates. Des grands chefs espagnols la font aussi.');
  R('jambon-beurre', 'Jambon-beurre', 'sac', 'Paris', 3, 0, 0,
    'pain 1 beau morceau (100 g); jambon 2 tranches (80 g); beurre 1 belle noix (20 g); ?moutarde 1 cuillère à café',
    `Ouvre le pain et beurre-le largement.
    Ajoute le jambon et la moutarde.`,
    'Le sandwich le plus vendu de France pendant longtemps, et il y a une raison.');
  R('pain-sardines', 'Sardines sur du pain', 'sac', 'Portugal', 2, 0, 0,
    'sardines 1 boîte (125 g); pain 1 beau morceau (100 g); ?citron un trait; ?tomate 1',
    `Ouvre la boîte et pose les sardines sur le pain, avec la tomate en tranches.
    Arrose avec l’huile de la boîte et le citron.`,
    '');
  R('thon-mayo', 'Sandwich thon mayo', 'sac', 'Partout', 4, 0, 0,
    'pain 1 beau morceau (100 g); thon 1 boîte (140 g); mayonnaise 2 cuillères; ?mais 1 poignée (50 g); ?tomate 1',
    `Égoutte le thon et écrase-le avec la mayonnaise et le maïs.
    Remplis le pain et ajoute la tomate en tranches.`,
    'Une fois ouverte, la mayo n’aime pas la chaleur : préfère les sachets individuels.');
  R('chip-butty', 'Sandwich aux chips', 'sac', 'Royaume-Uni', 2, 0, 0,
    'pain 2 tranches (80 g); chips 1 bonne poignée (25 g); ?beurre 1 noix (10 g); ?mayonnaise 1 cuillère; ?ketchup 1 cuillère',
    `Tartine le pain de beurre, de mayonnaise ou de ketchup.
    Ajoute les chips, referme et écrase jusqu’à ce que ça craque.`,
    'Parfaitement assumé par tout un pays.');
  R('chili-pie', 'Chips aux haricots', 'sac', 'Texas', 7, 6, 0,
    'chips 1 petit sachet (45 g); haricotsrouges 1 petite boîte (200 g); ?fromage un peu (30 g); ?ketchup 1 cuillère; ?piment 1 pincée',
    `Chauffe les haricots avec un peu de leur jus, le ketchup et le piment.|5
    Ouvre le sachet de chips, verse les haricots dedans et ajoute le fromage.
    Mange directement dans le sachet.`,
    'Zéro vaisselle, ou presque.');
  R('wrap-cacahuete', 'Wrap cacahuète banane', 'sac', 'États-Unis', 2, 0, 0,
    'wraps 1 ou 2; cacahuete 2 cuillères; banane 1; ?miel 1 cuillère',
    `Tartine le wrap de beurre de cacahuète, avec le miel.
    Pose la banane entière au bord et roule.`,
    'Le carburant du midi sans descendre du vélo longtemps.');
  R('tartine-cacahuete', 'Tartines cacahuète', 'sac', 'États-Unis', 2, 0, 0,
    'pain 3 tranches (120 g); cacahuete 2 belles cuillères; ?miel 1 cuillère; ?banane 1',
    `Tartine le pain de beurre de cacahuète.
    Ajoute le miel ou la banane en rondelles.`,
    '');
  R('pizza-wrap', 'Pizza de wrap', 'sac', 'Partout', 8, 6, 0,
    'wraps 1; concentre 1 cuillère; fromage 60 g; ?herbes 1 pincée; ?olives quelques-unes (15 g); ?jambon 1 tranche (40 g)',
    `Dore une face du wrap dans la casserole légèrement huilée, puis retourne-le.|1
    Étale le concentré, ajoute le fromage, les herbes, les olives et le jambon.
    Couvre à feu très doux, jusqu’à ce que le fromage fonde.|4`,
    'Si le wrap est trop grand, plie-le en deux avec la garniture dedans.');
  R('oeufs-mayo', 'Œufs mayonnaise', 'sac', 'France', 14, 12, 400,
    'oeufs 3; mayonnaise 2 cuillères; ?pain 1 morceau (60 g); ?moutarde 1 cuillère à café',
    `Fais bouillir 400 ml d’eau et cuis les œufs.|9
    Passe-les à l’eau froide, écale-les et coupe-les en deux.
    Mélange la mayonnaise avec la moutarde et mange avec le pain.`,
    'Cuis-en deux de plus pour le lendemain matin.');
  R('gruau', 'Avoine à l’eau', 'sac', 'Écosse', 7, 6, 400,
    'avoine 90 g; sucre 1 cuillère; ?raisins 1 poignée (30 g)',
    `Mets les flocons d’avoine, 400 ml d’eau, les raisins et une pincée de sel dans la casserole.
    Remue à feu doux jusqu’à ce que ça épaississe, puis sucre.|5`,
    'Le petit-déjeuner le moins cher du monde.');
  R('avoine-choco', 'Avoine au chocolat', 'sac', 'Partout', 7, 6, 380,
    'avoine 80 g; chocolat 3 carrés (15 g); ?banane 1; ?cacahuete 1 cuillère',
    `Mets les flocons d’avoine, 380 ml d’eau et une pincée de sel dans la casserole.
    Remue à feu doux jusqu’à ce que ça épaississe.|5
    Fais fondre le chocolat dedans, avec le beurre de cacahuète et la banane en rondelles.`,
    '');
  R('boules-avoine', 'Boules d’avoine à la cacahuète', 'sac', 'Partout', 8, 0, 0,
    'avoine 60 g; cacahuete 2 cuillères; miel 1 cuillère; ?chocolat 2 carrés (10 g); ?raisins 1 poignée (30 g)',
    `Mélange bien les flocons d’avoine, le beurre de cacahuète et le miel.
    Ajoute le chocolat en éclats et les raisins.
    Roule des petites boules dans tes mains.`,
    'Trop sec : un peu de miel. Trop collant : un peu d’avoine. À garder dans la sacoche de guidon.');
  R('banane-choco', 'Banane fondue au chocolat', 'sac', 'Partout', 6, 4, 30,
    'banane 2; chocolat 4 carrés (20 g)',
    `Fais fondre le chocolat à feu très doux avec 30 ml d’eau, en remuant.|2
    Ajoute les bananes en rondelles et réchauffe une minute.|1`,
    '');

  /* ---------- Matin ---------- */
  R('porridge', 'Porridge', 'matin', 'Écosse', 8, 6, 200,
    'avoine 80 g; lait 200 ml; ?miel 1 cuillère; ?banane 1',
    `Mets les flocons d’avoine, le lait, 200 ml d’eau et une pincée de sel dans la casserole.
    Chauffe à feu doux en remuant, jusqu’à ce que ça épaississe.|5
    Verse le miel et la banane en rondelles par-dessus.`,
    'Sans lait, ça marche aussi avec 400 ml d’eau.');
  R('porridge-pomme', 'Porridge pomme cannelle', 'matin', 'Royaume-Uni', 12, 10, 200,
    'avoine 80 g; pomme 1; cannelle 1 pincée; lait 200 ml; ?sucre 1 cuillère; ?raisins 1 poignée (30 g)',
    `Coupe la pomme en petits dés. Fais-la fondre à feu doux avec 3 cuillères d’eau et la cannelle.|4
    Ajoute l’avoine, le lait, les raisins et le reste des 200 ml d’eau.
    Remue à feu doux jusqu’à ce que ce soit crémeux, puis sucre à ton goût.|5`,
    'Laisse la peau de la pomme : moins de déchets et elle tient mieux.');
  R('bircher', 'Bircher muesli', 'matin', 'Suisse', 10, 0, 0,
    'avoine 80 g; lait 200 ml; pomme 1; citron un demi; ?noix 1 poignée (30 g); ?raisins 1 poignée (30 g); ?miel 1 cuillère',
    `Coupe la pomme en tout petits morceaux et arrose-la avec le jus du citron.
    Mélange avec les flocons d’avoine, le lait, les noix, les raisins et le miel.
    Laisse gonfler au moins 10 minutes, puis mange froid.|10`,
    'Rien à cuire. Parfait quand il ne reste plus de gaz.');
  R('pain-perdu', 'Pain perdu', 'matin', 'France, Belgique', 12, 8, 0,
    'pain 3 tranches (120 g); oeufs 2; lait 100 ml; sucre 1 cuillère; beurre 1 noix (10 g); ?cannelle 1 pincée',
    `Bats les œufs avec le lait, le sucre et la cannelle.
    Trempe le pain des deux côtés, sans le laisser se défaire.
    Fais fondre le beurre et dore le pain 2 minutes par face, une tranche à la fois.|8`,
    'Fait exprès pour le pain dur de l’avant-veille.');
  R('oeufs-brouilles', 'Œufs brouillés', 'matin', 'Partout', 7, 5, 0,
    'oeufs 3; beurre 1 noix (10 g); ?pain 2 tranches (80 g); ?creme 1 cuillère',
    `Bats les œufs avec du sel et du poivre.
    Fais fondre le beurre à feu très doux et verse les œufs.
    Remue sans arrêt. Coupe le feu quand c’est encore un peu coulant, puis ajoute la crème.|4
    Mange tout de suite sur le pain.`,
    'Le secret, c’est le feu doux. Si ça accroche, soulève la casserole quelques secondes.');
  R('oeufs-coque', 'Œufs à la coque', 'matin', 'France', 9, 7, 400,
    'oeufs 3; pain 3 tranches (120 g); ?beurre 1 noix (10 g)',
    `Fais bouillir 400 ml d’eau, assez pour couvrir les œufs.
    Pose les œufs doucement dans l’eau et règle le minuteur.|3
    Coupe le pain en bâtonnets, beurre-les, ouvre les œufs et trempe.`,
    'Garde l’eau chaude pour un thé ou pour la vaisselle. 9 minutes au lieu de 3 donnent des œufs durs.');
  R('beans-toast', 'Beans on toast', 'matin', 'Royaume-Uni', 9, 7, 50,
    'haricotsblancs 1 petite boîte (200 g); concentre 2 cuillères; pain 3 tranches (120 g); ?sucre 1 pincée; ?paprika 1 pincée; ?fromage un peu (30 g)',
    `Égoutte les haricots. Mets-les dans la casserole avec le concentré, 50 ml d’eau, le sucre et le paprika.
    Laisse mijoter jusqu’à ce que la sauce nappe les haricots.|6
    Verse sur le pain et râpe le fromage dessus.`,
    'Le petit-déjeuner anglais qui tient jusqu’au soir.');
  R('pan-tomate', 'Pan con tomate', 'matin', 'Espagne', 5, 0, 0,
    'pain 4 tranches (160 g); tomate 2; ail 1 gousse; ?jambon 2 tranches (80 g)',
    `Frotte le pain avec la gousse d’ail coupée en deux.
    Coupe les tomates en deux et écrase-les sur le pain, en gardant la peau dans la main.
    Ajoute un filet d’huile, du sel, et le jambon si tu en as.`,
    'Choisis la tomate la plus mûre, même abîmée.');

  /* ---------- Pâtes ---------- */
  R('aglio-olio', 'Pâtes aglio e olio', 'pates', 'Naples', 16, 14, 450,
    'pates 130 g; ail 3 gousses; piment 1 pincée; ?fromage un peu (30 g)',
    `Fais dorer l’ail en lamelles à feu doux dans 3 cuillères d’huile, avec le piment. Mets-le de côté avec son huile.|2
    Verse 450 ml d’eau salée, porte à ébullition et ajoute les pâtes.
    Cuis en remuant souvent, jusqu’à ce qu’il reste juste un fond d’eau.|10
    Remets l’ail et son huile, mélange fort et râpe le fromage.`,
    'Retire l’ail dès qu’il blondit : brun, il devient amer.');
  R('pomodoro', 'Pâtes à la tomate', 'pates', 'Italie', 17, 15, 350,
    'pates 130 g; tomatesboite 1 petite boîte (200 g); ail 1 gousse; ?herbes 1 pincée; ?fromage un peu (30 g)',
    `Fais revenir l’ail haché dans 2 cuillères d’huile.|1
    Ajoute les tomates, 350 ml d’eau, les herbes et du sel. Porte à ébullition.
    Ajoute les pâtes et cuis en remuant : elles boivent la sauce.|12
    Râpe le fromage dessus.`,
    'Une pincée de sucre calme une tomate trop acide.');
  R('arrabbiata', 'Pâtes all’arrabbiata', 'pates', 'Rome', 17, 15, 350,
    'pates 130 g; tomatesboite 1 petite boîte (200 g); ail 2 gousses; piment 2 pincées; ?fromage un peu (30 g)',
    `Fais revenir l’ail haché et le piment dans 2 cuillères d’huile.|1
    Ajoute les tomates, 350 ml d’eau et du sel. Porte à ébullition.
    Ajoute les pâtes et cuis en remuant souvent.|12
    Goûte, rajoute du piment si tu oses, et le fromage pour calmer.`,
    '« Arrabbiata » veut dire « en colère ». Commence doucement.');
  R('carbonara', 'Carbonara', 'pates', 'Rome', 18, 16, 450,
    'pates 130 g; oeufs 2; fromage 40 g; lardons 100 g',
    `Fais dorer les lardons, puis mets-les de côté dans ton bol.|4
    Verse 450 ml d’eau, porte à ébullition et cuis les pâtes, jusqu’à ce qu’il reste un fond d’eau.|10
    Pendant ce temps, bats les œufs avec le fromage râpé et beaucoup de poivre.
    Coupe le feu, attends une minute, puis verse les œufs et les lardons en remuant vite.`,
    'Feu éteint obligatoire, sinon ça fait des œufs brouillés. Jamais de crème dans la vraie.');
  R('amatriciana', 'Pâtes à l’amatriciana', 'pates', 'Latium', 20, 18, 350,
    'pates 130 g; lardons 100 g; tomatesboite 1 petite boîte (200 g); piment 1 pincée; fromage 30 g; ?oignon un demi',
    `Fais dorer les lardons avec l’oignon émincé.|5
    Ajoute les tomates, le piment et 350 ml d’eau. Porte à ébullition.
    Ajoute les pâtes et cuis en remuant.|12
    Râpe le fromage et mélange hors du feu.`,
    'Goûte avant de saler : les lardons s’en chargent.');
  R('cacio-pepe', 'Cacio e pepe', 'pates', 'Rome', 14, 12, 400,
    'pates 130 g; fromage 60 g',
    `Porte 400 ml d’eau à ébullition, sale très peu et ajoute les pâtes.
    Cuis en remuant souvent. Il doit rester un petit fond d’eau trouble.|10
    Coupe le feu et attends une minute. Ajoute le fromage râpé très fin et beaucoup de poivre.
    Remue vite jusqu’à ce que ça devienne une crème.`,
    'Trois fois rien dans les sacoches, et c’est un grand plat.');
  R('puttanesca', 'Pâtes puttanesca au thon', 'pates', 'Naples', 18, 16, 350,
    'pates 130 g; tomatesboite 1 petite boîte (200 g); olives 1 poignée (30 g); thon 1 boîte (140 g); ail 2 gousses; ?piment 1 pincée',
    `Fais revenir l’ail haché et le piment dans 2 cuillères d’huile.|1
    Ajoute les tomates, les olives et 350 ml d’eau. Porte à ébullition.
    Ajoute les pâtes et cuis en remuant.|12
    Ajoute le thon égoutté à la fin, juste pour le réchauffer.`,
    'La version de Naples se fait souvent avec des anchois et des câpres. Mets-en si tu en trouves.');
  R('pates-sarde', 'Pâtes aux sardines', 'pates', 'Sicile', 17, 15, 420,
    'pates 130 g; sardines 1 boîte (125 g); oignon 1; raisins 1 poignée (30 g); ?noix 1 poignée (30 g); ?citron un demi',
    `Fais fondre l’oignon émincé dans l’huile des sardines.|4
    Ajoute les raisins et 420 ml d’eau. Porte à ébullition, sale, puis ajoute les pâtes.
    Cuis en remuant, jusqu’à ce qu’il ne reste presque plus d’eau.|10
    Écrase les sardines dedans, ajoute les noix et un trait de citron.`,
    'Le sucré-salé surprend. En Sicile, on y met aussi du fenouil sauvage.');
  R('pasta-fagioli', 'Pasta e fagioli', 'pates', 'Italie', 22, 20, 500,
    'pates 80 g; haricotsblancs 1 petite boîte (200 g); oignon un demi; carotte 1; concentre 1 cuillère; ?bouillon un demi cube; ?herbes 1 pincée',
    `Fais revenir l’oignon et la carotte en petits dés dans un peu d’huile.|4
    Ajoute le concentré, les haricots égouttés, 500 ml d’eau, le bouillon et les herbes.
    À ébullition, écrase quelques haricots contre le bord pour épaissir, puis ajoute les pâtes.
    Cuis en remuant : ça doit rester entre la soupe et le plat.|11`,
    'Les petites pâtes sont les meilleures ici. Casse tes spaghettis en morceaux si tu n’as que ça.');
  R('pasta-ceci', 'Pasta e ceci', 'pates', 'Rome', 18, 16, 500,
    'pates 80 g; poischiches 1 petite boîte (200 g); ail 2 gousses; concentre 2 cuillères; ?herbes 1 pincée; ?piment 1 pincée',
    `Fais dorer l’ail écrasé dans 2 cuillères d’huile, puis ajoute le concentré et remue une minute.|2
    Ajoute les pois chiches égouttés, les herbes, le piment et 500 ml d’eau. Porte à ébullition.
    Ajoute les pâtes et cuis en remuant, jusqu’à une sauce épaisse.|11`,
    'Un repas complet sans viande, avec seulement des choses qui se gardent.');
  R('pasta-patate', 'Pasta e patate', 'pates', 'Naples', 28, 26, 550,
    'pates 80 g; pdt 1 moyenne (120 g); oignon un demi; concentre 1 cuillère; fromage 40 g; ?lardons une poignée (75 g)',
    `Fais revenir l’oignon émincé et les lardons dans un peu d’huile.|4
    Ajoute la pomme de terre en petits dés, le concentré et 550 ml d’eau. Couvre et laisse cuire.|9
    Ajoute les pâtes et cuis en remuant.|11
    Hors du feu, mélange avec le fromage en petits morceaux.`,
    'Des pâtes avec des patates : à Naples personne ne trouve ça bizarre, et après 60 km non plus.');
  R('bolognaise', 'Pâtes bolognaise', 'pates', 'Italie', 26, 24, 350,
    'pates 120 g; hache 125 g; tomatesboite 1 petite boîte (200 g); oignon un demi; ?carotte 1 petite; ?herbes 1 pincée; ?fromage un peu (30 g)',
    `Fais revenir l’oignon et la carotte en tout petits dés dans un peu d’huile.|4
    Ajoute la viande et émiette-la jusqu’à ce qu’elle ne soit plus rose du tout.|5
    Ajoute les tomates, les herbes et 350 ml d’eau. Porte à ébullition.
    Ajoute les pâtes, cuis en remuant, et râpe le fromage dessus.|12`,
    'La sauce d’origine mijote des heures. Celle-ci pense à ta bouteille de gaz.');
  R('norma', 'Pâtes alla Norma', 'pates', 'Sicile', 28, 26, 350,
    'pates 120 g; aubergine 1 petite; tomatesboite 1 petite boîte (200 g); ail 1 gousse; fromage 30 g; ?herbes 1 pincée',
    `Coupe l’aubergine en petits dés et fais-les bien dorer dans 3 cuillères d’huile.|9
    Ajoute l’ail haché, les tomates, les herbes et 350 ml d’eau. Porte à ébullition.
    Ajoute les pâtes et cuis en remuant.|12
    Râpe le fromage dessus.`,
    'L’aubergine doit être fondante avant d’ajouter la tomate. Après, elle ne dore plus.');
  R('mac-cheese', 'Mac and cheese', 'pates', 'États-Unis', 15, 13, 250,
    'pates 130 g; lait 200 ml; fromage 70 g; ?beurre 1 noix (10 g); ?moutarde 1 cuillère à café',
    `Mets les pâtes, le lait, 250 ml d’eau et un peu de sel dans la casserole. Chauffe doucement.
    Cuis à petit feu en remuant tout le temps : le lait déborde vite.|11
    Hors du feu, ajoute le fromage, le beurre et la moutarde. Remue jusqu’à ce que ça file.`,
    'Cheddar, gouda, comté : tout fromage qui fond fait l’affaire.');
  R('coquillettes', 'Coquillettes jambon', 'pates', 'France', 13, 11, 420,
    'pates 130 g; jambon 2 tranches (80 g); beurre 1 belle noix (20 g); fromage 40 g',
    `Porte 420 ml d’eau salée à ébullition et ajoute les pâtes.
    Cuis en remuant, jusqu’à ce qu’il reste 2 cuillères d’eau.|9
    Ajoute le beurre, le jambon en morceaux et le fromage râpé, puis mélange.`,
    'Le repas d’enfance. Aucune honte.');
  R('pates-champignons', 'Pâtes crème champignons', 'pates', 'France, Italie', 22, 20, 400,
    'pates 120 g; champignons 200 g; creme 100 ml; ail 1 gousse; ?fromage un peu (30 g); ?herbes 1 pincée',
    `Fais dorer les champignons émincés dans 2 cuillères d’huile, sans trop remuer.|6
    Ajoute l’ail haché, les herbes et 400 ml d’eau salée. Porte à ébullition, puis ajoute les pâtes.
    Cuis en remuant, jusqu’à ce que l’eau soit presque partie.|11
    Verse la crème, chauffe une minute, et râpe le fromage.`,
    'Champignons du magasin seulement. En forêt, on ne ramasse que ce qu’un connaisseur a vérifié.');
  R('nerano', 'Pâtes aux courgettes de Nerano', 'pates', 'Côte amalfitaine', 24, 22, 420,
    'pates 130 g; courgette 1; fromage 50 g; ?ail 1 gousse',
    `Coupe la courgette en fines rondelles. Fais-les dorer dans 3 cuillères d’huile avec l’ail, puis mets-les dans ton bol.|9
    Verse 420 ml d’eau salée, porte à ébullition et cuis les pâtes en remuant.|10
    Coupe le feu, remets les courgettes, ajoute le fromage râpé et remue jusqu’à ce que ça devienne crémeux.`,
    'Bien dorées, les courgettes font tout le goût du plat.');
  R('pasta-piselli', 'Pasta e piselli', 'pates', 'Naples', 18, 16, 420,
    'pates 110 g; petitspois 1 petite boîte (200 g); oignon un demi; ?lardons une poignée (75 g); ?fromage un peu (30 g)',
    `Fais revenir l’oignon émincé et les lardons dans un peu d’huile.|4
    Verse 420 ml d’eau, sale un peu, porte à ébullition et ajoute les pâtes.
    Cuis en remuant. Ajoute les petits pois égouttés sur la fin.|10
    Râpe le fromage dessus.`,
    'Les petites pâtes et les petits pois se mangent à la cuillère. Un seul couvert à laver.');
  R('pasta-limone', 'Pâtes au citron', 'pates', 'Sud de l’Italie', 14, 12, 420,
    'pates 130 g; citron 1; beurre 1 belle noix (20 g); fromage 40 g',
    `Porte 420 ml d’eau salée à ébullition et cuis les pâtes, jusqu’à ce qu’il reste un petit fond d’eau.|10
    Coupe le feu. Ajoute le beurre et le jus d’un demi-citron, puis goûte.
    Ajoute le fromage râpé, du poivre, et remue vite. Remets du citron si tu aimes.`,
    'Si ton citron n’est pas traité, un peu de peau râpée change tout.');
  R('gnocchis-sorrentina', 'Gnocchis à la sorrentina', 'pates', 'Sorrente', 12, 10, 100,
    'gnocchis 300 g; tomatesboite 1 petite boîte (200 g); fromage 60 g; ail 1 gousse; ?herbes 1 pincée',
    `Fais revenir l’ail haché dans un peu d’huile, puis ajoute les tomates, les herbes et 100 ml d’eau.
    Quand ça bout, ajoute les gnocchis et cuis à feu doux en remuant.|5
    Pose le fromage en morceaux dessus, coupe le feu et couvre jusqu’à ce qu’il fonde.|2`,
    'On la fait d’habitude à la mozzarella. Si tu en trouves, c’est le moment.');
  R('gnocchis-beurre', 'Gnocchis dorés au beurre', 'pates', 'Italie', 10, 9, 0,
    'gnocchis 300 g; beurre 1 belle noix (20 g); ail 1 gousse; ?herbes 1 pincée; ?fromage un peu (30 g)',
    `Fais chauffer le beurre avec un peu d’huile.
    Ajoute les gnocchis sans les cuire avant. Laisse-les dorer, en les retournant de temps en temps.|7
    Ajoute l’ail haché et les herbes pour la dernière minute, puis le fromage.|1`,
    'Pas une goutte d’eau, et ça croustille dehors.');

  /* ---------- Nouilles ---------- */
  R('chow-mein', 'Nouilles sautées aux légumes', 'pates', 'Chine', 15, 12, 350,
    'nouilles 125 g; chou un quart (200 g); carotte 1; soja 2 cuillères; ?oeufs 1; ?ail 1 gousse',
    `Cuis les nouilles dans 350 ml d’eau, le temps écrit sur le paquet. Égoutte-les et mets-les dans ton bol.|4
    Fais sauter la carotte et le chou en fines lamelles à feu vif, avec un peu d’huile et l’ail.|5
    Pousse les légumes, casse l’œuf et brouille-le.
    Remets les nouilles, ajoute la sauce soja et fais sauter.|2`,
    'Presque tous les légumes qui traînent peuvent passer dedans.');
  R('ramen', 'Bouillon de nouilles à l’œuf', 'pates', 'Japon', 12, 10, 600,
    'nouilles 125 g; bouillon 1 cube; oeufs 2; soja 1 cuillère; ?epinards 1 poignée (50 g); ?champignons quelques-uns (60 g); ?ail 1 gousse',
    `Porte 600 ml d’eau à ébullition avec le bouillon, l’ail écrasé et les champignons émincés.
    Ajoute les nouilles et casse les œufs dans le bouillon, sans remuer.|4
    Ajoute les épinards et la sauce soja, attends une minute et mange dans la casserole.|1`,
    'Façon ramen, en version réchaud. Le sachet de nouilles instantanées convient très bien.');
  R('nouilles-cacahuete', 'Nouilles sauce cacahuète', 'pates', 'Asie du Sud-Est', 10, 6, 400,
    'nouilles 125 g; cacahuete 2 belles cuillères; soja 2 cuillères; ?citron un demi; ?piment 1 pincée; ?carotte 1',
    `Cuis les nouilles dans 400 ml d’eau, le temps écrit sur le paquet.|4
    Égoutte en gardant 4 cuillères d’eau dans la casserole.
    Hors du feu, mélange cette eau avec le beurre de cacahuète, la sauce soja, le jus de citron et le piment.
    Remets les nouilles, ajoute la carotte en fines lamelles et mélange.`,
    'Très nourrissant pour très peu de gaz.');
  R('nouilles-coco', 'Soupe de nouilles coco curry', 'pates', 'Malaisie, Thaïlande', 14, 12, 350,
    'nouilles 100 g; coco 200 ml; curry 1 cuillère; bouillon un demi cube; ?ail 1 gousse; ?poulet 100 g; ?citron un demi; ?epinards 1 poignée (50 g)',
    `Fais revenir le curry et l’ail haché dans un peu d’huile, 30 secondes. Ajoute le poulet en fines lamelles et fais-le blanchir.|3
    Verse le lait de coco, 350 ml d’eau et le bouillon. Laisse frémir : le poulet ne doit plus être rose.|5
    Ajoute les nouilles et les épinards.|4
    Termine avec le jus de citron.`,
    'Dans l’esprit du laksa et du khao soi, sans leur longue liste d’épices.');

  /* ---------- Riz, semoule, polenta ---------- */
  R('risotto-champignons', 'Risotto aux champignons', 'riz', 'Italie du Nord', 32, 30, 500,
    'riz 120 g; champignons 200 g; oignon un demi; bouillon 1 cube; fromage 40 g; ?beurre 1 noix (10 g)',
    `Fais dorer l’oignon et les champignons émincés dans un peu d’huile.|7
    Ajoute le riz et remue une minute, jusqu’à ce qu’il devienne brillant.|1
    Émiette le bouillon. Ajoute 500 ml d’eau en 4 ou 5 fois, en remuant, chaque fois que le riz a bu.|19
    Hors du feu, ajoute le beurre et le fromage râpé, puis remue fort.`,
    'Avec du riz rond, c’est crémeux. Avec du riz long, c’est bon aussi, juste moins coulant.');
  R('arroz-cubana', 'Riz à la cubaine', 'riz', 'Espagne', 28, 26, 280,
    'riz 120 g; tomatesboite 1 petite boîte (200 g); oeufs 2; ail 1 gousse; ?banane 1',
    `Fais revenir l’ail haché et le riz dans un peu d’huile.|1
    Ajoute 280 ml d’eau salée, couvre et cuis à feu doux. Mets le riz dans ton bol.|13
    Chauffe les tomates dans la casserole avec du sel, puis casse les œufs dedans et couvre.|6
    Verse sur le riz. Dore la banane coupée en deux dans un peu d’huile et pose-la à côté.|3`,
    'Oui, avec la banane. C’est elle qui fait le plat.');
  R('gallo-pinto', 'Gallo pinto', 'riz', 'Costa Rica, Nicaragua', 26, 24, 280,
    'riz 120 g; haricotsrouges 1 petite boîte (200 g); oignon un demi; poivron un demi; ?ail 1 gousse; ?oeufs 1; ?cumin 1 pincée',
    `Fais revenir l’oignon, le poivron et l’ail en petits dés dans un peu d’huile.|5
    Ajoute le riz, le cumin, 280 ml d’eau et du sel. Couvre, feu doux.|13
    Ajoute les haricots égouttés et mélange pendant qu’ils chauffent.|3
    Pousse le riz sur le côté et cuis l’œuf dans la place libre.|3`,
    'Là-bas, c’est le petit-déjeuner. Avec un reste de riz bien froid du matin, c’est encore mieux.');
  R('rice-peas', 'Rice and peas', 'riz', 'Jamaïque', 24, 22, 150,
    'riz 120 g; haricotsrouges 1 petite boîte (200 g); coco 200 ml; ail 1 gousse; ?oignon un demi; ?piment 1 pincée; ?herbes 1 pincée',
    `Fais revenir l’oignon et l’ail hachés dans un peu d’huile.|3
    Ajoute les haricots égouttés, le lait de coco, 150 ml d’eau, le piment, les herbes et du sel.
    À ébullition, ajoute le riz, couvre et cuis à feu très doux.|15
    Coupe le feu et laisse reposer sans ouvrir.|5`,
    'Les « peas » de la Jamaïque sont des haricots rouges.');
  R('riz-cantonais', 'Riz cantonais', 'riz', 'Chine', 26, 23, 280,
    'riz 120 g; oeufs 2; petitspois 1 petite boîte (200 g); soja 2 cuillères; ?jambon 1 tranche (40 g); ?oignon un demi',
    `Cuis le riz à couvert et à feu doux dans 280 ml d’eau, puis mets-le dans ton bol.|13
    Fais revenir l’oignon et le jambon en petits dés dans un peu d’huile.|3
    Casse les œufs et brouille-les, puis ajoute les petits pois égouttés.|2
    Remets le riz, monte le feu et fais sauter avec la sauce soja.|3`,
    'Laisse le riz refroidir quelques minutes avant de le sauter, il collera moins.');
  R('jollof', 'Riz jollof', 'riz', 'Afrique de l’Ouest', 32, 30, 200,
    'riz 120 g; tomatesboite 1 petite boîte (200 g); concentre 1 cuillère; oignon 1; poivron un demi; curry 1 pincée; ?piment 1 pincée; ?bouillon un demi cube',
    `Fais bien revenir l’oignon et le poivron en dés dans 2 cuillères d’huile.|6
    Ajoute le concentré, le curry et le piment, puis remue deux minutes.|2
    Ajoute les tomates, le bouillon et 200 ml d’eau. À ébullition, ajoute le riz.
    Couvre et cuis à feu très doux, en remuant une ou deux fois.|18`,
    'Le fond un peu grillé est la part que tout le monde se dispute.');
  R('mujaddara', 'Mujaddara', 'riz', 'Liban, Syrie', 45, 42, 550,
    'lentilles 80 g; riz 70 g; oignon 2; cumin 1 cuillère à café; ?citron un demi',
    `Fais dorer longuement les oignons émincés dans 3 cuillères d’huile. Mets-en la moitié de côté.|10
    Ajoute les lentilles, le cumin et 550 ml d’eau. Couvre et cuis.|15
    Ajoute le riz et du sel. Couvre et cuis à feu doux, en ajoutant un peu d’eau si ça sèche.|15
    Remets les oignons dessus et arrose de citron.`,
    'Fais tremper les lentilles dans une gourde pendant l’étape : tu gagnes 5 à 10 minutes de gaz.');
  R('arroz-pollo', 'Riz au poulet', 'riz', 'Espagne, Amérique latine', 34, 32, 300,
    'riz 120 g; poulet 150 g; poivron un demi; oignon un demi; paprika 1 cuillère à café; ?ail 1 gousse; ?petitspois 1 poignée (50 g); ?bouillon un demi cube',
    `Coupe le poulet en morceaux et fais-le dorer dans un peu d’huile.|6
    Ajoute l’oignon, le poivron et l’ail en dés.|5
    Ajoute le paprika, le riz, le bouillon et 300 ml d’eau. Couvre, feu doux.|15
    Ajoute les petits pois, couvre et laisse reposer feu éteint. Vérifie que le poulet n’est plus rose.|4`,
    '');
  R('pilaf', 'Riz pilaf', 'riz', 'Turquie, Moyen-Orient', 20, 17, 260,
    'riz 130 g; oignon un demi; beurre 1 noix (10 g); bouillon un demi cube; ?raisins 1 poignée (30 g); ?noix 1 poignée (30 g)',
    `Fais fondre l’oignon haché dans le beurre.|3
    Ajoute le riz et remue jusqu’à ce qu’il devienne transparent.|2
    Ajoute le bouillon, les raisins et 260 ml d’eau. À ébullition, couvre et baisse au minimum.|12
    Coupe le feu, laisse reposer, puis ajoute les noix.|5`,
    'Ne remue jamais pendant la cuisson. C’est tout le secret.');
  R('jambalaya', 'Jambalaya', 'riz', 'Louisiane', 34, 32, 250,
    'riz 120 g; saucisse 1 (120 g); poivron un demi; oignon un demi; tomatesboite 1 petite boîte (200 g); paprika 1 cuillère à café; ?piment 1 pincée; ?ail 1 gousse; ?poulet un petit morceau (80 g)',
    `Fais bien dorer la saucisse en rondelles et le poulet en dés.|7
    Ajoute l’oignon, le poivron et l’ail en dés.|5
    Ajoute le paprika, le piment, les tomates, le riz et 250 ml d’eau. Porte à ébullition.
    Couvre et cuis à feu doux, en remuant une fois. Le poulet ne doit plus être rose.|17`,
    'Une saucisse fumée ou du chorizo, et tu y es.');
  R('kedgeree', 'Kedgeree', 'riz', 'Royaume-Uni', 32, 28, 330,
    'riz 120 g; poisson 150 g; oeufs 2; curry 1 cuillère à café; oignon un demi; ?beurre 1 noix (10 g); ?citron un demi',
    `Cuis les œufs dans l’eau du riz : 330 ml d’eau, le riz, les œufs lavés posés dessus. Couvre, feu doux.|12
    Mets le tout de côté et passe les œufs à l’eau froide.
    Fais fondre l’oignon émincé dans le beurre avec le curry.|5
    Ajoute le poisson en morceaux, couvre et cuis jusqu’à ce qu’il s’effeuille.|6
    Remets le riz, les œufs écalés en quartiers et le jus de citron.`,
    'Traditionnellement au poisson fumé. Très bon aussi avec ta pêche du jour.');
  R('khichdi', 'Khichdi', 'riz', 'Inde', 27, 25, 600,
    'riz 70 g; corail 70 g; curry 1 cuillère à café; ?oignon un demi; ?beurre 1 noix (10 g); ?cumin 1 pincée',
    `Fais revenir l’oignon émincé, le cumin et le curry dans le beurre ou un peu d’huile.|4
    Ajoute le riz, les lentilles corail, 600 ml d’eau et du sel.
    Cuis à feu doux en remuant de temps en temps, jusqu’à une bouillie bien douce.|20`,
    'Le plat qu’on mange en Inde quand on est fatigué ou barbouillé.');
  R('risi-bisi', 'Risi e bisi', 'riz', 'Venise', 25, 23, 450,
    'riz 120 g; petitspois 1 boîte (400 g); oignon un demi; bouillon 1 cube; fromage 30 g; ?lardons une poignée (75 g); ?beurre 1 noix (10 g)',
    `Fais revenir l’oignon haché et les lardons dans un peu d’huile.|4
    Ajoute le riz, le bouillon et 450 ml d’eau. Cuis à petit feu en remuant.|16
    Ajoute les petits pois égouttés et chauffe.|2
    Termine avec le beurre et le fromage. Ça doit rester assez liquide.`,
    '');
  R('arroz-tomate', 'Riz à la tomate', 'riz', 'Portugal', 25, 23, 300,
    'riz 120 g; tomatesboite 1 petite boîte (200 g); oignon un demi; ail 1 gousse; ?poivron un demi; ?sardines 1 boîte (125 g)',
    `Fais revenir l’oignon, l’ail et le poivron hachés dans un peu d’huile.|5
    Ajoute les tomates et 300 ml d’eau salée. Porte à ébullition.
    Ajoute le riz et cuis à feu doux, à moitié couvert. Il doit rester mouillé.|15
    Mange avec les sardines.`,
    'Au Portugal, on le sert « malandrinho », presque comme une soupe épaisse.');
  R('spanakorizo', 'Spanakorizo', 'riz', 'Grèce', 25, 23, 300,
    'riz 110 g; epinards 200 g; oignon un demi; citron un demi; ?feta 50 g',
    `Fais fondre l’oignon émincé dans 2 cuillères d’huile.|4
    Ajoute les épinards par poignées, ils tombent très vite.|3
    Ajoute le riz, 300 ml d’eau et du sel. Couvre, feu doux.|15
    Arrose de citron et émiette la feta dessus.`,
    'Les épinards remplissent la casserole au début. Tasse, attends, ça réduit.');
  R('rougail', 'Rougail saucisse', 'riz', 'La Réunion', 42, 40, 330,
    'saucisse 2 (240 g); tomatesboite 1 petite boîte (200 g); oignon 1; riz 100 g; ?ail 1 gousse; ?curry 1 pincée; ?piment 1 pincée',
    `Cuis le riz à couvert et à feu doux dans 230 ml d’eau, puis mets-le dans ton bol.|12
    Fais bien dorer les saucisses en grosses rondelles.|8
    Ajoute l’oignon et l’ail émincés, le curry et le piment.|4
    Ajoute les tomates et 100 ml d’eau. Laisse mijoter à feu doux.|14`,
    'Saucisse fumée si possible. À La Réunion, on y met du curcuma : le curry en contient.');
  R('taboule', 'Taboulé à la semoule', 'riz', 'France, Maghreb', 25, 0, 100,
    'semoule 120 g; tomate 2; concombre un demi; citron 1; ?oignon un demi; ?raisins 1 poignée (30 g); ?poischiches 1 poignée (40 g)',
    `Mélange la semoule avec 100 ml d’eau froide, le jus du citron, 2 cuillères d’huile et du sel.
    Ajoute les tomates et le concombre en tout petits dés avec leur jus, l’oignon, les raisins et les pois chiches.
    Laisse gonfler à l’ombre, puis égrène à la fourchette.|20`,
    'Aucun gaz. Prépare-le à la pause, il gonfle pendant que tu roules.');
  R('couscous-legumes', 'Couscous de légumes', 'riz', 'Maghreb', 28, 24, 450,
    'semoule 100 g; carotte 1; courgette 1 petite; poischiches 1 petite boîte (200 g); concentre 1 cuillère; cumin 1 cuillère à café; ?oignon un demi; ?bouillon un demi cube; ?raisins 1 poignée (30 g)',
    `Fais revenir l’oignon et la carotte en morceaux avec le cumin et un peu d’huile.|4
    Ajoute le concentré, le bouillon et 450 ml d’eau. Couvre.|10
    Ajoute la courgette et les pois chiches égouttés.|9
    Mets la semoule et les raisins dans ton bol, verse du bouillon juste à hauteur et couvre.|5
    Égrène la semoule et sers les légumes dessus.`,
    'La semoule gonfle toute seule. Le feu ne sert qu’aux légumes.');
  R('seffa', 'Semoule sucrée à la cannelle', 'riz', 'Maroc', 10, 3, 120,
    'semoule 120 g; beurre 1 belle noix (20 g); cannelle 1 cuillère à café; sucre 1 cuillère; ?raisins 1 poignée (30 g); ?noix 1 poignée (30 g)',
    `Fais bouillir 120 ml d’eau avec une pincée de sel et les raisins.
    Coupe le feu, verse la semoule, couvre et laisse gonfler.|5
    Ajoute le beurre et égrène à la fourchette.
    Parsème de sucre, de cannelle et de noix.`,
    'La seffa. Trois minutes de feu pour un vrai repas chaud.');
  R('polenta-concia', 'Polenta au fromage', 'riz', 'Alpes italiennes', 10, 8, 450,
    'polenta 100 g; fromage 70 g; beurre 1 noix (10 g)',
    `Fais bouillir 450 ml d’eau salée.
    Verse la polenta en pluie en remuant sans arrêt. Attention, ça crache.
    Remue à feu doux jusqu’à ce qu’elle se détache du bord.|5
    Hors du feu, ajoute le beurre et le fromage en morceaux.`,
    'Prends de la polenta précuite, dite « instantanée ». L’autre demande 40 minutes.');
  R('polenta-champignons', 'Polenta aux champignons', 'riz', 'Italie du Nord', 18, 16, 400,
    'polenta 90 g; champignons 200 g; ail 1 gousse; ?beurre 1 noix (10 g); ?herbes 1 pincée; ?fromage un peu (30 g)',
    `Fais dorer les champignons émincés avec l’ail et les herbes dans 2 cuillères d’huile. Mets-les de côté.|7
    Fais bouillir 400 ml d’eau salée et verse la polenta en pluie en remuant.
    Remue à feu doux.|5
    Ajoute le beurre et le fromage, puis pose les champignons dessus.`,
    '');

  /* ---------- Patates ---------- */
  R('truffade', 'Truffade', 'patates', 'Auvergne', 28, 26, 0,
    'pdt 3 moyennes (350 g); fromage 100 g; ail 1 gousse; ?lardons une poignée (75 g)',
    `Coupe les pommes de terre en rondelles très fines. Fais dorer les lardons si tu en as.|3
    Cuis les patates dans 3 cuillères d’huile à feu moyen. Couvre et retourne-les de temps en temps.|20
    Ajoute l’ail haché et le fromage en lamelles. Mélange jusqu’à ce que ça file.|2`,
    'La vraie se fait à la tome fraîche de Cantal. Cherche-la si tu passes par là.');
  R('tartiflette', 'Tartiflette à la casserole', 'patates', 'Savoie', 34, 32, 150,
    'pdt 3 moyennes (350 g); lardons 100 g; oignon 1; fromage 100 g; ?creme 3 cuillères',
    `Fais dorer les lardons avec l’oignon émincé.|6
    Ajoute les pommes de terre en petits dés et 150 ml d’eau. Couvre et cuis à feu doux.|20
    Quand l’eau est partie, ajoute la crème et laisse dorer un peu.|3
    Pose le fromage en tranches dessus, couvre et laisse fondre.|3`,
    'Au reblochon, c’est la vraie. Un autre fromage qui fond dépanne très bien.');
  R('bravas', 'Patatas bravas', 'patates', 'Espagne', 28, 26, 100,
    'pdt 3 moyennes (350 g); concentre 2 cuillères; paprika 1 cuillère à café; piment 1 pincée; ?ail 1 gousse; ?vinaigre un trait',
    `Fais dorer les pommes de terre en petits cubes dans 4 cuillères d’huile. Couvre au début.|20
    Mets-les dans ton bol et sale-les.
    Dans la casserole, mélange l’ail haché, le paprika, le piment, le concentré et 100 ml d’eau.|4
    Ajoute le vinaigre et verse la sauce sur les patates.`,
    'Plus les cubes sont petits, moins tu brûles de gaz.');
  R('tortilla', 'Tortilla de patatas', 'patates', 'Espagne', 32, 29, 0,
    'pdt 2 moyennes (250 g); oeufs 3; oignon un demi',
    `Coupe les pommes de terre et l’oignon en fines lamelles. Cuis-les à feu doux dans 4 cuillères d’huile, à couvert.|18
    Bats les œufs avec du sel, puis mélange-les aux patates.
    Remets dans la casserole huilée, à feu doux.|6
    Retourne à l’aide d’une assiette et finis l’autre côté.|4`,
    'Froide dans du pain, c’est le casse-croûte du lendemain matin. Ne la garde pas une journée au soleil.');
  R('aligot', 'Aligot express', 'patates', 'Aubrac', 9, 6, 300,
    'puree 80 g; fromage 100 g; creme 3 cuillères; ail 1 gousse; ?beurre 1 noix (10 g)',
    `Chauffe 300 ml d’eau avec l’ail écrasé et du sel. Coupe le feu quand ça frémit.
    Verse la purée en flocons et mélange, puis ajoute la crème et le beurre.
    Remets à feu doux avec le fromage en morceaux. Remue fort en soulevant, jusqu’à ce que ça file.|4`,
    'Le vrai se fait avec de la tome fraîche et de la vraie purée. Celui-ci se fait en neuf minutes.');
  R('stoemp', 'Stoemp aux carottes', 'patates', 'Belgique', 30, 28, 350,
    'pdt 3 moyennes (350 g); carotte 2; beurre 1 belle noix (20 g); ?saucisse 1 (120 g); ?oignon un demi; ?lait un trait',
    `Fais bien cuire la saucisse avec l’oignon émincé, puis mets-les de côté.|10
    Coupe les pommes de terre et les carottes en petits dés. Cuis-les dans 350 ml d’eau salée, à couvert.|16
    Égoutte et écrase grossièrement à la fourchette avec le beurre et le lait.
    Pose la saucisse dessus.`,
    'Le goût du pays. Ça marche aussi avec du poireau, du chou ou des épinards.');
  R('boulangere', 'Pommes boulangère', 'patates', 'France', 32, 30, 250,
    'pdt 3 moyennes (350 g); oignon 1; bouillon 1 cube; ?herbes 1 pincée; ?beurre 1 noix (10 g); ?lardons une poignée (75 g)',
    `Fais dorer l’oignon émincé et les lardons dans le beurre ou un peu d’huile.|6
    Ajoute les pommes de terre en rondelles fines, le bouillon, les herbes et 250 ml d’eau.
    Couvre et cuis à feu doux.|18
    Découvre et laisse le jus réduire.|5`,
    '');
  R('aloo-matar', 'Aloo matar', 'patates', 'Inde du Nord', 28, 26, 250,
    'pdt 2 moyennes (250 g); petitspois 1 petite boîte (200 g); tomatesboite 1 petite boîte (200 g); curry 1 cuillère; oignon un demi; ?ail 1 gousse; ?cumin 1 pincée; ?pain 1 morceau (60 g)',
    `Fais revenir l’oignon, l’ail, le cumin et le curry dans 2 cuillères d’huile.|4
    Ajoute les tomates, les pommes de terre en petits dés, 250 ml d’eau et du sel. Couvre.|18
    Ajoute les petits pois égouttés et laisse épaissir.|4
    Mange avec le pain.`,
    '');
  R('kartoffelsalat', 'Salade de patates tiède', 'patates', 'Allemagne', 24, 20, 400,
    'pdt 4 moyennes (500 g); oignon un demi; moutarde 1 cuillère; vinaigre 2 cuillères; bouillon un demi cube; ?saucisse 1 (120 g); ?lardons une poignée (75 g)',
    `Cuis les pommes de terre en rondelles dans 400 ml d’eau avec le bouillon. Ajoute la saucisse en même temps.|15
    Garde 4 cuillères de bouillon et jette le reste. Fais dorer les lardons à part si tu en as.|4
    Mélange la moutarde, le vinaigre, le bouillon gardé et 2 cuillères d’huile.
    Verse sur les patates chaudes avec l’oignon haché, et attends un peu avant de manger.|5`,
    'Sans mayonnaise, à la façon du sud de l’Allemagne. Elle supporte bien le voyage.');
  R('bauernfruhstuck', 'Poêlée du fermier', 'patates', 'Allemagne', 28, 26, 0,
    'pdt 2 moyennes (250 g); lardons 100 g; oeufs 2; oignon un demi; ?fromage un peu (30 g)',
    `Fais dorer les lardons, puis garde leur gras dans la casserole.|4
    Ajoute les pommes de terre en petits dés et l’oignon. Couvre et retourne de temps en temps.|17
    Bats les œufs, verse-les dessus et laisse prendre à feu doux.|4
    Râpe un peu de fromage.`,
    'Là-bas, on l’appelle Bauernfrühstück, le « petit-déjeuner du paysan ».');
  R('colcannon', 'Colcannon', 'patates', 'Irlande', 26, 24, 350,
    'pdt 3 moyennes (350 g); chou un quart (200 g); beurre 1 belle noix (20 g); lait 50 ml; ?lardons une poignée (75 g)',
    `Fais dorer les lardons et mets-les de côté.|4
    Cuis les pommes de terre en petits dés dans 350 ml d’eau salée, à couvert.|8
    Ajoute le chou en fines lanières et continue.|9
    Égoutte, écrase avec le beurre et le lait, puis remets les lardons.`,
    'Fais un puits au milieu et mets-y une noix de beurre. C’est la tradition.');
  R('parmentier', 'Parmentier à la casserole', 'patates', 'France', 20, 17, 320,
    'hache 150 g; puree 80 g; oignon 1; ?lait 100 ml; ?concentre 1 cuillère; ?fromage un peu (30 g); ?herbes 1 pincée',
    `Fais dorer l’oignon émincé dans un peu d’huile.|4
    Ajoute la viande, les herbes et le concentré. Cuis jusqu’à ce que rien ne soit rose, puis mets de côté.|7
    Chauffe 320 ml d’eau avec le lait et du sel. Coupe le feu, puis verse la purée en flocons.
    Pose la viande sur la purée et râpe le fromage dessus.`,
    'Un hachis parmentier sans four.');
  R('kartoffelgulasch', 'Goulasch de patates', 'patates', 'Autriche', 32, 30, 400,
    'pdt 3 moyennes (350 g); oignon 1; saucisse 1 (120 g); paprika 1 cuillère; concentre 1 cuillère; ?ail 1 gousse; ?cumin 1 pincée; ?vinaigre un trait',
    `Fais dorer l’oignon émincé dans 2 cuillères d’huile.|6
    Hors du feu, ajoute le paprika, l’ail, le cumin et le concentré. Mélange.
    Ajoute les pommes de terre en dés, la saucisse en rondelles et 400 ml d’eau. Couvre.|20
    Écrase quelques patates pour épaissir et ajoute un trait de vinaigre.`,
    'Le paprika brûle vite et devient amer, d’où le « hors du feu ».');

  /* ---------- Soupes ---------- */
  R('soupe-oignon', 'Soupe à l’oignon', 'soupes', 'Paris', 30, 28, 500,
    'oignon 3; bouillon 1 cube; pain 2 tranches (80 g); fromage 50 g; beurre 1 noix (10 g)',
    `Fais fondre les oignons émincés dans le beurre et un peu d’huile, jusqu’à ce qu’ils soient bien bruns.|17
    Ajoute le bouillon et 500 ml d’eau. Laisse mijoter.|10
    Pose le pain et le fromage sur la soupe, couvre et laisse fondre.|2`,
    'Une pincée de sucre aide les oignons à brunir plus vite.');
  R('minestrone', 'Minestrone', 'soupes', 'Italie', 30, 28, 600,
    'carotte 1; courgette 1 petite; haricotsblancs 1 petite boîte (200 g); pates 50 g; concentre 2 cuillères; ?oignon un demi; ?bouillon 1 cube; ?fromage un peu (30 g)',
    `Fais revenir l’oignon et la carotte en petits dés dans un peu d’huile.|4
    Ajoute le concentré, le bouillon et 600 ml d’eau. Couvre.|8
    Ajoute la courgette en dés, les haricots égouttés et les pâtes.|11
    Râpe le fromage dessus.`,
    'Il n’y a pas une seule recette : mets le légume que tu as.');
  R('poireau-pdt', 'Soupe poireau pommes de terre', 'soupes', 'France', 28, 26, 600,
    'poireau 1; pdt 2 moyennes (250 g); ?bouillon 1 cube; ?beurre 1 noix (10 g); ?creme 2 cuillères; ?pain 1 morceau (60 g)',
    `Fais fondre le poireau émincé et bien lavé dans le beurre ou un peu d’huile.|5
    Ajoute les pommes de terre en petits dés, le bouillon et 600 ml d’eau. Couvre.|18
    Écrase à la fourchette, ajoute la crème et trempe le pain.`,
    'Fends le poireau en deux pour le laver : le sable se cache dedans.');
  R('mercimek', 'Soupe turque de lentilles corail', 'soupes', 'Turquie', 24, 22, 600,
    'corail 100 g; oignon 1; concentre 1 cuillère; cumin 1 cuillère à café; ?paprika 1 pincée; ?citron un demi; ?bouillon un demi cube; ?pain 1 morceau (60 g)',
    `Fais revenir l’oignon haché dans 2 cuillères d’huile.|4
    Ajoute le concentré, le cumin et le paprika, puis remue une minute.|1
    Ajoute les lentilles corail, le bouillon et 600 ml d’eau. Laisse cuire en remuant parfois.|16
    Écrase à la fourchette, arrose de citron et mange avec le pain.`,
    'Les lentilles corail se défont seules. Pas besoin de mixeur.');
  R('harira', 'Harira', 'soupes', 'Maroc', 38, 36, 600,
    'lentilles 60 g; poischiches 1 petite boîte (200 g); tomatesboite 1 petite boîte (200 g); oignon 1; cumin 1 cuillère à café; ?cannelle 1 pincée; ?citron un demi; ?pates une petite poignée (40 g)',
    `Fais revenir l’oignon haché avec le cumin et la cannelle dans un peu d’huile.|4
    Ajoute les lentilles, les tomates et 600 ml d’eau. Couvre.|22
    Ajoute les pois chiches égouttés, les pâtes et du sel.|9
    Arrose de citron.`,
    'Le sel se met à la fin, sinon les lentilles restent dures.');
  R('caldo-verde', 'Caldo verde', 'soupes', 'Portugal', 28, 26, 600,
    'pdt 2 moyennes (250 g); chou un quart (200 g); saucisse 1 (120 g); oignon un demi; ?ail 1 gousse',
    `Fais bien dorer la saucisse en rondelles, puis mets-la de côté.|6
    Ajoute l’oignon, l’ail, les pommes de terre en petits dés et 600 ml d’eau. Couvre.|13
    Écrase les patates dans le bouillon.
    Ajoute le chou coupé le plus fin possible et la saucisse.|6`,
    'Avec du chorizo, on se rapproche encore du vrai.');
  R('soupe-oeuf', 'Soupe à l’œuf filé', 'soupes', 'Chine', 8, 6, 500,
    'oeufs 2; bouillon 1 cube; soja 1 cuillère; ?mais 1 petite boîte (200 g); ?nouilles une poignée (40 g)',
    `Porte 500 ml d’eau à ébullition avec le bouillon, le maïs et les nouilles.|4
    Bats les œufs. Fais tourner la soupe avec la cuillère.
    Verse les œufs en filet très fin : ils cuisent tout de suite.
    Ajoute la sauce soja.`,
    'Six minutes de feu. L’entrée du restaurant chinois, au bord du canal.');
  R('sopa-ajo', 'Soupe à l’ail', 'soupes', 'Castille', 16, 14, 550,
    'ail 5 gousses; pain 2 tranches (80 g); paprika 1 cuillère à café; oeufs 2; bouillon 1 cube',
    `Fais blondir l’ail en lamelles dans 3 cuillères d’huile, à feu doux.|2
    Ajoute le pain en morceaux et le paprika. Remue une minute.|1
    Ajoute le bouillon et 550 ml d’eau.|7
    Casse les œufs dans la soupe et laisse-les prendre.|3`,
    'La soupe des bergers, pour le pain dur et les soirs froids.');
  R('potee', 'Potée au chou', 'soupes', 'France', 38, 36, 550,
    'chou un quart (200 g); pdt 2 moyennes (250 g); carotte 1; lardons 80 g; ?saucisse 1 (120 g); ?oignon un demi; ?bouillon un demi cube',
    `Fais dorer les lardons avec l’oignon et la saucisse en rondelles.|7
    Ajoute la carotte et les pommes de terre en morceaux, le bouillon et 550 ml d’eau. Couvre.|10
    Ajoute le chou en lanières et cuis jusqu’à ce que tout soit tendre.|18`,
    '');
  R('avgolemono', 'Soupe citron et œuf', 'soupes', 'Grèce', 24, 21, 600,
    'riz 60 g; oeufs 2; citron 1; bouillon 1 cube; ?poulet 100 g',
    `Cuis le riz et le poulet en tout petits morceaux dans 600 ml d’eau avec le bouillon.|17
    Bats les œufs avec le jus du citron dans ton bol.
    Ajoute doucement deux ou trois cuillères de bouillon chaud dans les œufs, en remuant.
    Reverse le tout dans la casserole. Remue à feu très doux, sans laisser bouillir.|3`,
    'L’avgolemono. Si ça bout, l’œuf fait des grumeaux : c’est moins beau, mais toujours bon.');
  R('soupe-tomate', 'Soupe à la tomate', 'soupes', 'Partout', 18, 16, 250,
    'tomatesboite 1 boîte (400 g); oignon un demi; ?ail 1 gousse; ?creme 3 cuillères; ?sucre 1 pincée; ?pain 2 tranches (80 g); ?fromage un peu (30 g)',
    `Fais fondre l’oignon et l’ail hachés dans un peu d’huile.|4
    Ajoute les tomates, le sucre et 250 ml d’eau. Écrase et laisse mijoter.|11
    Ajoute la crème, du poivre, et mange avec le pain et le fromage.`,
    '');

  /* ---------- Lentilles, pois, haricots ---------- */
  R('dal', 'Dal de lentilles corail', 'secs', 'Inde', 24, 22, 450,
    'corail 120 g; oignon un demi; ail 2 gousses; curry 1 cuillère; ?tomate 1; ?cumin 1 pincée; ?coco 100 ml; ?pain 1 morceau (60 g)',
    `Fais dorer l’oignon et l’ail dans 2 cuillères d’huile avec le cumin et le curry.|4
    Ajoute les lentilles corail, la tomate en dés et 450 ml d’eau.
    Cuis à feu doux en remuant, jusqu’à une purée épaisse.|16
    Ajoute le lait de coco, sale et mange avec le pain.`,
    'Sec, léger, nourrissant, pas cher : le meilleur ami du cycliste.');
  R('lentilles-saucisse', 'Saucisse aux lentilles', 'secs', 'France', 40, 38, 500,
    'lentilles 110 g; saucisse 1 (120 g); oignon un demi; carotte 1; ?herbes 1 pincée; ?moutarde 1 cuillère à café; ?bouillon un demi cube',
    `Fais dorer la saucisse, puis mets-la de côté.|7
    Fais revenir l’oignon et la carotte en dés dans le gras.|3
    Ajoute les lentilles, les herbes, le bouillon et 500 ml d’eau. Couvre.|18
    Remets la saucisse et cuis encore. Mange avec la moutarde.|9`,
    'Une boîte de lentilles déjà cuites divise le gaz par deux : saute alors l’étape des 18 minutes et mets 100 ml d’eau.');
  R('chana-masala', 'Chana masala', 'secs', 'Inde', 22, 20, 100,
    'poischiches 1 boîte (400 g); tomatesboite 1 petite boîte (200 g); oignon 1; curry 1 cuillère; ?ail 2 gousses; ?cumin 1 pincée; ?piment 1 pincée; ?pain 1 morceau (60 g)',
    `Fais bien dorer l’oignon et l’ail hachés dans 2 cuillères d’huile.|6
    Ajoute le curry, le cumin et le piment, puis remue une minute.|1
    Ajoute les tomates, les pois chiches égouttés et 100 ml d’eau.
    Laisse mijoter, en écrasant quelques pois chiches. Mange avec le pain.|12`,
    '');
  R('chili-carne', 'Chili con carne', 'secs', 'Texas', 32, 30, 100,
    'hache 150 g; haricotsrouges 1 petite boîte (200 g); tomatesboite 1 petite boîte (200 g); oignon 1; cumin 1 cuillère à café; piment 1 pincée; ?ail 1 gousse; ?paprika 1 pincée; ?chocolat 1 carré (5 g)',
    `Fais revenir l’oignon et l’ail hachés dans un peu d’huile.|4
    Ajoute la viande et émiette-la jusqu’à ce qu’elle soit bien cuite.|6
    Ajoute le cumin, le paprika, le piment, les tomates, les haricots égouttés et 100 ml d’eau.
    Laisse mijoter à feu doux. Ajoute le carré de chocolat à la fin.|18`,
    'Le chocolat ne se sent pas, il arrondit la sauce.');
  R('chili-sin', 'Chili sin carne', 'secs', 'États-Unis', 26, 24, 80,
    'haricotsrouges 1 boîte (400 g); tomatesboite 1 petite boîte (200 g); poivron 1; mais 1 petite boîte (200 g); cumin 1 cuillère à café; ?oignon un demi; ?piment 1 pincée; ?paprika 1 pincée; ?wraps 1 ou 2',
    `Fais revenir l’oignon et le poivron en dés dans un peu d’huile.|6
    Ajoute le cumin, le paprika et le piment.|1
    Ajoute les tomates, les haricots et le maïs égouttés, et 80 ml d’eau. Laisse mijoter.|15
    Roule-le dans les wraps ou mange-le à la cuillère.`,
    '');
  R('houmous', 'Houmous écrasé', 'secs', 'Proche-Orient', 10, 0, 0,
    'poischiches 1 boîte (400 g); citron 1; ail 1 petite gousse; ?cumin 1 pincée; ?paprika 1 pincée; ?pain 1 morceau (60 g); ?cacahuete 1 petite cuillère',
    `Égoutte les pois chiches et garde un peu de leur jus.
    Écrase-les longuement à la fourchette avec l’ail haché très fin.
    Ajoute le jus du citron, le beurre de cacahuète, 2 cuillères d’huile et le cumin. Allonge avec du jus de la boîte.
    Saupoudre de paprika et mange avec le pain.`,
    'Le vrai contient du tahini, une crème de sésame. Le beurre de cacahuète s’en rapproche, à petite dose.');
  R('cassoulet', 'Cassoulet du réchaud', 'secs', 'Languedoc', 30, 28, 100,
    'haricotsblancs 1 boîte (400 g); saucisse 1 (120 g); lardons 80 g; concentre 1 cuillère; ail 2 gousses; ?oignon un demi; ?carotte 1; ?herbes 1 pincée; ?pain 1 morceau (60 g)',
    `Fais bien dorer la saucisse en tronçons avec les lardons.|8
    Ajoute l’oignon, l’ail et la carotte en petits dés.|5
    Ajoute le concentré, les herbes, les haricots égouttés et 100 ml d’eau. Couvre, feu doux.|14
    Émiette un peu de pain dessus.`,
    'Ne le montre pas à quelqu’un de Castelnaudary.');
  R('salade-lentilles', 'Salade de lentilles', 'secs', 'France', 35, 25, 500,
    'lentilles 120 g; moutarde 1 cuillère; vinaigre 2 cuillères; oignon un demi; ?tomate 1; ?feta 50 g; ?oeufs 1',
    `Cuis les lentilles dans 500 ml d’eau, à couvert. Ajoute l’œuf lavé pour les 10 dernières minutes.|24
    Égoutte et sale.
    Mélange la moutarde, le vinaigre et 3 cuillères d’huile, puis verse sur les lentilles encore tièdes.
    Ajoute l’oignon haché, la tomate et la feta en dés, et l’œuf dur.`,
    'Bonne chaude le soir et froide le lendemain matin.');
  R('misir-wot', 'Misir wot', 'secs', 'Éthiopie', 30, 28, 450,
    'corail 120 g; oignon 2; paprika 1 cuillère; piment 1 pincée; ail 2 gousses; ?concentre 1 cuillère; ?cumin 1 pincée; ?wraps 1 ou 2',
    `Fais fondre les oignons hachés très fin dans 3 cuillères d’huile, sans te presser.|9
    Ajoute l’ail, le paprika, le piment, le cumin et le concentré.|2
    Ajoute les lentilles corail et 450 ml d’eau. Cuis en remuant, jusqu’à ce que ce soit épais.|16
    Sale et mange avec les wraps, sans fourchette.`,
    'L’Éthiopie utilise le berbéré, un mélange d’épices. Paprika et piment en donnent une idée.');
  R('garbanzos-espinacas', 'Pois chiches aux épinards', 'secs', 'Séville', 16, 14, 80,
    'poischiches 1 boîte (400 g); epinards 200 g; ail 2 gousses; cumin 1 cuillère à café; paprika 1 cuillère à café; ?concentre 1 cuillère; ?pain 1 tranche (40 g); ?vinaigre un trait',
    `Fais dorer l’ail et le pain en petits morceaux dans 3 cuillères d’huile.|3
    Ajoute le cumin et le paprika, puis les épinards par poignées.|4
    Ajoute les pois chiches égouttés, le concentré et 80 ml d’eau. Laisse épaissir.|7
    Sale et ajoute un trait de vinaigre.`,
    '');
  R('fasolada', 'Fasolada', 'secs', 'Grèce', 26, 24, 350,
    'haricotsblancs 1 boîte (400 g); carotte 1; oignon un demi; concentre 1 cuillère; ?herbes 1 pincée; ?olives 1 poignée (30 g); ?feta 50 g; ?pain 1 morceau (60 g)',
    `Fais revenir l’oignon et la carotte en rondelles dans 3 cuillères d’huile.|5
    Ajoute le concentré, les herbes, les haricots égouttés et 350 ml d’eau.
    Laisse mijoter jusqu’à ce que le bouillon épaississe.|18
    Mange avec les olives, la feta et le pain.`,
    'On dit souvent que c’est le vrai plat national grec, bien avant la moussaka.');
  R('mafe', 'Mafé aux légumes', 'secs', 'Mali, Sénégal', 32, 30, 400,
    'cacahuete 3 belles cuillères; concentre 2 cuillères; oignon 1; carotte 2; ?pdt 1 (120 g); ?poulet 150 g; ?ail 1 gousse; ?bouillon un demi cube; ?piment 1 pincée',
    `Fais dorer l’oignon émincé, l’ail et le poulet en morceaux dans un peu d’huile.|7
    Ajoute le concentré et remue deux minutes.|2
    Délaye le beurre de cacahuète dans 400 ml d’eau, puis verse avec le bouillon et le piment.
    Ajoute les carottes et la pomme de terre en morceaux. Mijote à feu doux en remuant : le poulet ne doit plus être rose.|20`,
    'Prends un beurre de cacahuète sans sucre si tu as le choix. Un bol de riz à côté, et tu es calé.');

  /* ---------- Œufs et légumes ---------- */
  R('chakchouka', 'Chakchouka', 'oeufs', 'Tunisie', 22, 20, 50,
    'oeufs 3; tomatesboite 1 petite boîte (200 g); poivron 1; oignon un demi; cumin 1 cuillère à café; ?paprika 1 pincée; ?piment 1 pincée; ?ail 1 gousse; ?pain 1 morceau (60 g)',
    `Fais fondre l’oignon et le poivron en lamelles dans 2 cuillères d’huile.|7
    Ajoute l’ail, le cumin, le paprika, le piment, les tomates et 50 ml d’eau. Laisse épaissir.|7
    Creuse des trous dans la sauce et casse un œuf dans chacun. Couvre.|5
    Mange dans la casserole avec le pain.`,
    'Coupe le feu quand le blanc est pris et que le jaune tremble encore.');
  R('omelette-fromage', 'Omelette au fromage', 'oeufs', 'France', 8, 5, 0,
    'oeufs 3; fromage 50 g; ?beurre 1 noix (10 g); ?jambon 1 tranche (40 g); ?pain 1 morceau (60 g)',
    `Bats les œufs avec du sel et du poivre, juste assez pour les mélanger.
    Fais mousser le beurre et verse les œufs.
    Ramène les bords vers le centre. Quand c’est presque pris, ajoute le fromage et le jambon.|3
    Plie en deux et mange avec le pain.`,
    '');
  R('omelette-champignons', 'Omelette forestière', 'oeufs', 'France', 15, 12, 0,
    'oeufs 3; champignons 150 g; ?lardons une poignée (75 g); ?ail 1 gousse; ?beurre 1 noix (10 g)',
    `Fais dorer les lardons, les champignons émincés et l’ail dans le beurre ou un peu d’huile.|8
    Bats les œufs avec du sel et du poivre, puis verse-les dessus.
    Laisse prendre à feu doux et plie.|4`,
    '');
  R('piperade', 'Piperade', 'oeufs', 'Pays basque', 25, 23, 0,
    'oeufs 3; poivron 2; tomatesboite 1 petite boîte (200 g); oignon 1; ?ail 1 gousse; ?piment 1 pincée; ?jambon 1 tranche (40 g)',
    `Fais fondre l’oignon et les poivrons en lamelles dans 2 cuillères d’huile, à couvert.|11
    Ajoute les tomates, l’ail et le piment. Laisse réduire.|8
    Bats les œufs et verse-les en remuant. Arrête quand c’est crémeux.|3
    Pose le jambon dessus.`,
    'Piment d’Espelette si tu passes par là-bas.');
  R('menemen', 'Menemen', 'oeufs', 'Turquie', 15, 13, 0,
    'oeufs 3; tomate 2; poivron 1; ?oignon un demi; ?piment 1 pincée; ?feta 40 g; ?pain 1 morceau (60 g)',
    `Fais revenir l’oignon et le poivron en petits morceaux dans 2 cuillères d’huile.|5
    Ajoute les tomates en dés et le piment. Laisse fondre.|5
    Verse les œufs battus et remue doucement.|2
    Émiette la feta et mange avec le pain.`,
    'En Turquie, on se dispute encore pour savoir s’il faut de l’oignon.');
  R('huevos-rancheros', 'Huevos rancheros', 'oeufs', 'Mexique', 18, 15, 50,
    'oeufs 2; wraps 2; tomatesboite 1 petite boîte (200 g); haricotsrouges 1 petite boîte (200 g); ?oignon un demi; ?piment 1 pincée; ?fromage un peu (30 g)',
    `Réchauffe les wraps quelques secondes dans la casserole sèche, puis mets-les de côté.
    Fais revenir l’oignon haché dans un peu d’huile.|3
    Ajoute les tomates, le piment, les haricots égouttés et 50 ml d’eau.|6
    Casse les œufs dans la sauce et couvre.|4
    Pose sur les wraps avec le fromage.`,
    '');
  R('ratatouille', 'Ratatouille', 'oeufs', 'Nice', 38, 36, 0,
    'courgette 1 petite; aubergine 1 petite; poivron un demi; tomatesboite 1 petite boîte (200 g); oignon un demi; ?ail 1 gousse; ?herbes 1 pincée; ?oeufs 1',
    `Fais dorer l’aubergine et le poivron en petits dés dans 3 cuillères d’huile.|9
    Ajoute l’oignon et la courgette en dés.|6
    Ajoute les tomates, l’ail, les herbes et du sel. Couvre, feu doux.|17
    Casse un œuf dessus pour en faire un repas, et couvre.|4`,
    'Meilleure avec de la semoule ou du pain. Elle se mange aussi froide.');
  R('peperonata', 'Peperonata', 'oeufs', 'Italie du Sud', 26, 24, 0,
    'poivron 2; oignon 1; tomate 2; ?vinaigre un trait; ?olives 1 poignée (30 g); ?pain 1 morceau (60 g)',
    `Fais fondre l’oignon et les poivrons en lanières dans 3 cuillères d’huile, à couvert.|13
    Ajoute les tomates en morceaux et du sel. Laisse réduire.|10
    Termine avec le vinaigre et les olives, puis mange avec le pain.`,
    '');

  /* ---------- Viande et poisson ---------- */
  R('curry-poulet', 'Poulet curry coco', 'viande', 'Inde, Thaïlande', 26, 24, 50,
    'poulet 180 g; coco 200 ml; curry 1 cuillère; oignon 1; ?ail 1 gousse; ?tomate 1; ?citron un demi; ?petitspois 1 poignée (50 g)',
    `Fais dorer l’oignon émincé, puis le poulet en morceaux, dans un peu d’huile.|8
    Ajoute le curry et l’ail, puis remue une minute.|1
    Ajoute le lait de coco, la tomate en dés et 50 ml d’eau. Mijote : le poulet ne doit plus être rose.|13
    Ajoute les petits pois et le citron.`,
    'Cuis du riz avant et garde-le au chaud dans ton bol, enroulé dans ta veste.');
  R('basquaise', 'Poulet basquaise', 'viande', 'Pays basque', 36, 34, 50,
    'poulet 180 g; poivron 1; tomatesboite 1 petite boîte (200 g); oignon 1; ?ail 1 gousse; ?paprika 1 pincée; ?jambon 1 tranche (40 g); ?riz 80 g',
    `Fais dorer le poulet en morceaux dans un peu d’huile, puis mets-le de côté.|7
    Fais fondre l’oignon et le poivron en lamelles, puis ajoute l’ail et le jambon.|8
    Ajoute les tomates, le paprika et 50 ml d’eau. Avec le riz, compte 200 ml d’eau de plus.
    Remets le poulet, couvre et mijote jusqu’à ce qu’il ne soit plus rose.|18`,
    '');
  R('yassa', 'Poulet yassa', 'viande', 'Sénégal', 34, 32, 100,
    'poulet 180 g; oignon 3; citron 1; moutarde 1 cuillère; ?ail 1 gousse; ?piment 1 pincée; ?olives 1 poignée (30 g); ?bouillon un demi cube',
    `Fais dorer le poulet en morceaux dans 2 cuillères d’huile, puis mets-le de côté.|7
    Fais fondre les oignons émincés dans la même casserole, avec l’ail.|10
    Ajoute la moutarde, le jus du citron, le bouillon, le piment et 100 ml d’eau.
    Remets le poulet et les olives, couvre et mijote jusqu’à ce qu’il ne soit plus rose.|14`,
    'Les oignons font la sauce. Trois, ce n’est pas trop.');
  R('sloppy-joe', 'Sloppy joe', 'viande', 'États-Unis', 20, 18, 80,
    'hache 150 g; concentre 2 cuillères; oignon un demi; pain 1 beau morceau (100 g); ?poivron un demi; ?moutarde 1 cuillère à café; ?sucre 1 pincée; ?vinaigre un trait',
    `Fais revenir l’oignon et le poivron en petits dés dans un peu d’huile.|5
    Ajoute la viande et émiette-la jusqu’à ce qu’elle soit bien cuite.|6
    Ajoute le concentré, la moutarde, le sucre, le vinaigre et 80 ml d’eau. Laisse épaissir.|6
    Remplis-en le pain.`,
    'Ça coule partout, d’où le nom. Mange penché en avant.');
  R('kefta', 'Kefta aux œufs et à la tomate', 'viande', 'Maroc', 26, 24, 80,
    'hache 150 g; tomatesboite 1 petite boîte (200 g); oeufs 2; cumin 1 cuillère à café; oignon un demi; ?paprika 1 pincée; ?ail 1 gousse; ?pain 1 morceau (60 g)',
    `Mélange la viande avec la moitié du cumin, du sel et l’oignon haché très fin. Forme des petites boulettes.
    Fais-les dorer dans un peu d’huile.|6
    Ajoute les tomates, l’ail, le paprika, le reste du cumin et 80 ml d’eau. Mijote : les boulettes doivent être cuites au centre.|13
    Casse les œufs dessus, couvre, puis mange avec le pain.|4`,
    'Lave-toi les mains avant et après avoir touché la viande crue.');
  R('picadillo', 'Picadillo', 'viande', 'Cuba', 26, 24, 80,
    'hache 150 g; tomatesboite 1 petite boîte (200 g); olives 1 poignée (30 g); raisins 1 poignée (30 g); oignon un demi; cumin 1 pincée; ?poivron un demi; ?ail 1 gousse',
    `Fais revenir l’oignon, le poivron et l’ail en dés dans un peu d’huile.|5
    Ajoute la viande et émiette-la jusqu’à ce qu’elle soit bien cuite.|6
    Ajoute le cumin, les tomates, les olives, les raisins et 80 ml d’eau. Laisse mijoter.|12`,
    'Olives et raisins ensemble : fais confiance à Cuba. Avec du riz ou dans un wrap.');
  R('moqueca', 'Moqueca', 'viande', 'Brésil', 24, 22, 0,
    'poisson 200 g; coco 200 ml; poivron un demi; tomate 1; oignon un demi; citron un demi; ?ail 1 gousse; ?paprika 1 pincée',
    `Arrose le poisson en gros morceaux avec le jus du citron et sale-le.
    Fais fondre l’oignon, le poivron et l’ail émincés dans un peu d’huile, avec le paprika.|7
    Ajoute la tomate en dés et le lait de coco. Laisse frémir.|6
    Pose le poisson dans la sauce, couvre et ne remue plus.|8`,
    'Le poisson est cuit quand il s’effeuille à la fourchette.');
  R('poisson-citron', 'Poisson beurre citron', 'viande', 'France', 12, 9, 0,
    'poisson 200 g; beurre 1 belle noix (20 g); citron un demi; ?ail 1 gousse; ?herbes 1 pincée',
    `Sèche bien le poisson, sale et poivre.
    Fais mousser le beurre avec un peu d’huile et cuis le poisson, côté peau d’abord.|5
    Retourne-le et ajoute l’ail et les herbes. Il est prêt quand il s’effeuille.|3
    Arrose de citron.`,
    'Un petit poisson entier, vidé et écaillé, se cuit pareil : 5 minutes par face.');

  /* ---------- Sans cuisson ---------- */
  R('salade-grecque', 'Salade grecque', 'froid', 'Grèce', 8, 0, 0,
    'tomate 2; concombre un demi; feta 100 g; olives 1 poignée (30 g); ?oignon un demi; ?herbes 1 pincée; ?pain 1 morceau (60 g)',
    `Coupe les tomates et le concombre en gros morceaux, et l’oignon en lamelles.
    Ajoute les olives, un bon filet d’huile, du sel et les herbes.
    Pose la feta dessus et sauce avec le pain.`,
    'Sans salade verte : en Grèce, il n’y en a pas dedans.');
  R('pan-bagnat', 'Pan bagnat', 'froid', 'Nice', 8, 0, 0,
    'pain 1 beau morceau (100 g); thon 1 boîte (140 g); tomate 1; oignon un quart; olives quelques-unes (15 g); ?oeufs 1 dur; ?vinaigre un trait; ?concombre quelques rondelles',
    `Ouvre le pain et arrose-le d’huile et de vinaigre.
    Garnis avec la tomate, le concombre et l’oignon en rondelles, le thon, les olives et l’œuf dur.
    Referme, écrase bien et attends un peu que le pain boive le jus.|10`,
    'Il est meilleur après une heure dans la sacoche.');
  R('rillettes-sardines', 'Rillettes de sardines', 'froid', 'Bretagne', 6, 0, 0,
    'sardines 1 boîte (125 g); citron un demi; moutarde 1 cuillère à café; pain 1 beau morceau (100 g); ?beurre 1 noix (10 g); ?oignon un quart',
    `Égoutte les sardines et écrase-les à la fourchette.
    Ajoute le jus de citron, la moutarde, le beurre mou et l’oignon haché très fin.
    Poivre et tartine sur le pain.`,
    '');
  R('salade-riz-thon', 'Salade thon, maïs, haricots', 'froid', 'Partout', 6, 0, 0,
    'thon 1 boîte (140 g); mais 1 petite boîte (200 g); haricotsrouges 1 petite boîte (200 g); ?tomate 1; ?oignon un quart; ?vinaigre 1 cuillère; ?wraps 1 ou 2',
    `Égoutte le thon, le maïs et les haricots.
    Ajoute la tomate et l’oignon en petits dés, puis le vinaigre, 2 cuillères d’huile, du sel et du poivre.
    Mange tel quel ou roulé dans les wraps.`,
    'Trois boîtes, zéro gaz, prêt en six minutes.');
  R('fattoush', 'Fattoush', 'froid', 'Liban', 10, 0, 0,
    'pain 2 tranches (80 g); tomate 2; concombre un demi; citron un demi; ?oignon un quart; ?olives 1 poignée (30 g); ?vinaigre un trait',
    `Coupe les tomates, le concombre et l’oignon en morceaux.
    Mélange le jus de citron, 2 cuillères d’huile, le vinaigre et du sel.
    Ajoute les olives et le pain sec cassé en morceaux au dernier moment, pour qu’il croque.`,
    'Avec quelques minutes de gaz, fais griller le pain à sec : c’est encore mieux.');
  R('quesadilla', 'Quesadilla', 'oeufs', 'Mexique', 9, 7, 0,
    'wraps 2; fromage 80 g; ?haricotsrouges 1 petite boîte (200 g); ?mais 1 poignée (50 g); ?jambon 1 tranche (40 g); ?piment 1 pincée',
    `Garnis la moitié de chaque wrap avec le fromage, les haricots, le maïs, le jambon et le piment. Plie en deux.
    Pose-en un dans la casserole légèrement huilée et appuie dessus.|2
    Retourne-le, attends que le fromage fonde, puis fais le suivant.|2`,
    'Presque sans cuisson : juste de quoi faire fondre le fromage.');

  /* ---------- Sucré ---------- */
  R('riz-au-lait', 'Riz au lait', 'sucre', 'Partout', 35, 33, 150,
    'riz 80 g; lait 450 ml; sucre 2 cuillères; ?cannelle 1 pincée; ?raisins 1 poignée (30 g)',
    `Fais bouillir le riz dans 150 ml d’eau, jusqu’à ce qu’elle soit absorbée.|4
    Ajoute le lait, la cannelle et les raisins. Cuis à feu très doux en remuant souvent.|28
    Ajoute le sucre à la fin et laisse tiédir.`,
    'Avec du riz rond, il est plus crémeux.');
  R('semoule-lait', 'Semoule au lait', 'sucre', 'France', 10, 8, 0,
    'semoule 60 g; lait 400 ml; sucre 2 cuillères; ?raisins 1 poignée (30 g); ?chocolat 2 carrés (10 g)',
    `Chauffe le lait avec le sucre et les raisins, sans le laisser déborder.
    Verse la semoule en pluie en remuant.
    Remue à feu doux jusqu’à ce que ça épaississe, puis fais fondre le chocolat dessus.|4`,
    'De la semoule fine, sinon elle reste granuleuse.');
  R('bananes', 'Bananes caramélisées', 'sucre', 'Antilles, Louisiane', 8, 6, 0,
    'banane 2; beurre 1 noix (10 g); sucre 2 cuillères; ?cannelle 1 pincée; ?citron un trait',
    `Fais fondre le beurre et le sucre à feu doux.
    Ajoute les bananes coupées en deux dans la longueur, avec la cannelle.|3
    Retourne-les délicatement et arrose de citron.|2`,
    'Attention, le caramel brûle bien plus que l’eau bouillante.');
  R('compote', 'Compote de pommes', 'sucre', 'Partout', 17, 15, 50,
    'pomme 3; ?sucre 1 cuillère; ?cannelle 1 pincée',
    `Coupe les pommes en morceaux et mets-les dans la casserole avec 50 ml d’eau.
    Couvre et laisse fondre à feu doux, en remuant de temps en temps.|14
    Écrase à la fourchette, puis ajoute le sucre et la cannelle.`,
    'Pour les pommes tombées au bord du chemin, demande quand il y a une maison à côté.');
  R('pommes-poelees', 'Pommes au beurre', 'sucre', 'Normandie', 13, 11, 0,
    'pomme 2; beurre 1 belle noix (20 g); sucre 1 cuillère; ?cannelle 1 pincée; ?creme 2 cuillères',
    `Coupe les pommes en quartiers et fais-les dorer dans le beurre.|7
    Ajoute le sucre et la cannelle, et laisse caraméliser.|3
    Verse la crème et mange chaud.`,
    '');
  R('chocolat-chaud', 'Chocolat chaud', 'sucre', 'Partout', 7, 6, 0,
    'lait 300 ml; chocolat 60 g; ?sucre 1 cuillère; ?cannelle 1 pincée',
    `Chauffe le lait à feu doux avec la cannelle.
    Quand il fume, ajoute le chocolat cassé en morceaux et le sucre.
    Remue jusqu’à ce que ce soit lisse, sans laisser bouillir.|3`,
    'Pour les soirs où la toile de tente est mouillée.');
  R('pan-chocolate', 'Pain, chocolat, huile d’olive', 'sucre', 'Catalogne', 3, 0, 0,
    'pain 3 tranches (120 g); chocolat 60 g',
    `Pose le chocolat en morceaux sur le pain.
    Ajoute un filet d’huile d’olive et quelques grains de sel.`,
    'Laisse-le deux minutes au soleil : le chocolat fond tout seul.');

  window.POPOTE_GENRES = [
    ['sac', 'Fond de sacoche'],
        ['matin', 'Matin'], ['pates', 'Pâtes'], ['riz', 'Riz et semoule'], ['patates', 'Patates'], ['soupes', 'Soupes'],
    ['secs', 'Lentilles et haricots'], ['oeufs', 'Œufs, légumes, fromage'], ['viande', 'Viande et poisson'], ['froid', 'Sans cuisson'], ['sucre', 'Sucré']
  ];
  window.POPOTE_RECETTES = liste;
})();
