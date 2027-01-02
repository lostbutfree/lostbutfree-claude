# Lost in Games : essais et modèles

- `node jeu/essais/robot.mjs` : deux robots jouent chaque parcours (un débutant qui ne lâche jamais la pédale, un habitué qui saute). À relancer après tout changement de `physique.js` ou `parcours.js` : personne ne doit rester bloqué.
- `elfes.js` : Niamh, Aidan et la bande (`GENS` : peau, cheveux, barbe, veste, coiffe). Plus aucun modèle à télécharger depuis la v0.9 ; les portraits sont photographiés au chargement par `portraits()` dans `jeu.js`. Les anciens avatars (`copains.bin`) sont dans l’historique, avant la v2.4.17.
- `?essai` dans l'adresse : le jeu n'avance plus tout seul, `window.essai` le pilote (captures, tests).
- `node jeu/essais/voyage.mjs` : le voyage sans écran (chaque route sous chaque météo, léger ou chargé, la pêche, la tente, un voyage entier). À relancer après tout changement de `voyage.js`, `peche.js` ou `physique.js`.
- `voyage.js` (bagages, météo, repas, défis), `peche.js` (pêche et tente) et `figures.js` (points) ne contiennent que des règles ; `camp.js`, `meteo.js` et `elfes.js` dessinent. Une course libre n'utilise ni bagages ni météo : sa physique ne doit pas bouger, le classement en dépend (`NORMAL` dans `physique.js`).
- `node jeu/essais/clairiere.mjs` : la clairière jouée 300 fois par des robots, aux trois niveaux et sur trois ans. Ne faire qu'une chose doit valoir nettement moins que combiner, raser la forêt doit coûter cher la troisième année, et une partie des premières règles doit continuer. À relancer après tout changement de `gestion.js` (les règles ; `clairiere.js` dessine).
- Trois robots depuis la v0.2 : le « cascadeur » saute les gouffres et garde ses boosts, lui seul doit finir le volcan.
- Les plans des routes ne sont pas sur le site (ils rendraient le jeu trop facile) : ils se fabriquent à part, dans les fichiers du projet (`jeu-velo/plans/fabriquer.py`). `./?route=volcan&ici=465` démarre à cet endroit, sans rien enregistrer.
- Classement : `jeu/<route>-<edition>/scores/<uid>` dans Firestore (règles : `source-lost-in-frames/firestore.rules`, essai : `tests/jeu.emulator.test.js`). Une route qui change vraiment prend une nouvelle `edition` dans `parcours.js`, à ajouter aussi dans `JEU` (`compte/sync_firebase.js`). Les temps viennent du navigateur : un tricheur motivé peut en inventer un.
- `foret.js` : arbres, fougères et buissons calculés (branches dessinées sur un canevas, posées sur de vrais troncs).
- `brut.js` : grain et relief des matières, neige sur les toits (`GEL`), développement des couleurs.
- `jour.js` : la course de la semaine, tirée de la date du lundi (heure universelle). Le robot vérifie les 200 prochaines semaines ; changer `jour.js` change la course en cours de semaine, donc jamais sans l'avoir prévu : son classement tourne déjà.
- `fantome.js` : la meilleure course de chaque route, dans le navigateur. `exploits.js` : les exploits et les couleurs de vélo.
- Règle : tous les lieux sont inventés, jamais une vraie étape.
- `node jeu/essais/mesures.mjs [parties] [années] [niveau]` : sept bots de styles différents (hasard, curieux, expert, bûcheron…) et tout ce qui se passe : bande par saison, nuits de faim et de froid, chantiers, cultures, chapitres. Pour régler, pas pour valider.
- `matieres.js` : les listes de la clairière (matières, fabrications, bâtiments, outils, améliorations, paliers), chacune avec sa raison d'être (`pour`). `gestion.js` : les règles. `raisons.js` : le conseil du matin, la prochaine étape d'un projet, le gain chiffré d'un chantier.
- `chantiers.mjs` : ce que les robots font pour mener un projet, en suivant la même « prochaine étape » que le joueur. `clairiere.mjs` vérifie ainsi que chaque chantier est faisable en partant de rien.
- `histoire.js` : le fil rouge de la clairière (le carnet, six chapitres de trois objectifs, puis des pages blanches sans fin). `clairiere.mjs` vérifie aussi que l'histoire avance et se finit en quelques années.
- Les fiches des clairières : Firestore `jeu/clairiere-1/scores/<uid>`, règles dans `source-lost-in-frames/firestore.rules`, essai `source-lost-in-frames/tests/jeu.emulator.test.js`. Consentement à part (`memo.montrerClairiere`).
- `lieux.js` (depuis la v1.0) : les fiches qui s'ouvrent quand on clique dans la clairière ; `clairiere.js` dessine, pose les repères et dit quel endroit est sous la souris (`viser`). `icones.js` : un dessin par matière.
- L'entrain (`c.entrain`, plafond `entrainMax`, selon le confort) : des heures en plus, gagnées au vélo, à la pêche, en cuisine et avec l'envie du jour. `geste()` prend d'abord le jour, puis l'entrain. Le robot `repas()` cuisine avec une adresse moyenne.
- `epreuves.js` (depuis la v1.1) : les gestes de la cuisine et des chantiers (couper, tenir, viser, scier, frapper), sans dessin ; `camp.js` les montre (`eprouver`). `node jeu/essais/jeux.mjs` les joue, avec la pêche complète, les espèces et les recettes : faisable pour un joueur adroit, impossible en appuyant au hasard. À relancer après tout changement de `epreuves.js`, `peche.js` ou `PLATS`.
- Wheeling : les seuils sont dans `EQUILIBRE` (`physique.js`), la jauge de `jeu.js` les lit.
- `sculpture.js` : les têtes et les vêtements sont sculptés (volumes fondus, puis une peau). `elfes.js` s'en sert et garde chaque corps en mémoire : ne pas sculpter pendant une course.
- `recolte.js` : couper, casser et creuser à la main, clic maintenu. Aucune heure, seulement de l'énergie. Les heures, l'entrain et l'énergie sont trois choses séparées (demande de Tito) : `temps()` et `dispo()` dans `gestion.js`.
- Le grand voyage (`voyage.js`) : six étapes et le dragon, deux routes au choix chaque matin. Les étapes `etape-<paysage>-<jour>-<graine>` viennent du même chantier que la course de la semaine (`jour.js`). La clairière allège le matériel et donne les provisions ; le voyage rend une malle et des élans d'une semaine (`retour()`, puis `accueillir()` dans `gestion.js`). `memo.retours` attend que la clairière soit ouverte.
- Le marché (depuis la v1.3) : `FRAIS`, `ETAL` et `ARRIVAGES` dans `matieres.js`, `vendre`, `acheter`, `garnir` dans `gestion.js`, la fiche dans `lieux.js`. `c.frais` reste le total qui se mange, `c.panier` dit de quoi il est fait (`caler()` les accorde). Acheter coûte toujours plus que revendre, et chaque vente fait baisser le prix. `clairiere.mjs` joue un marchand, un débutant qui vend et un vendeur de bois : aucun ne doit écraser les autres.
- Les eaux (`EAUX` dans `peche.js`) : chaque espèce a ses étangs, ceux de la clairière et ceux des paysages du voyage. Des eaux inventées, sans aucun lien avec un vrai trajet.
- L'usure (depuis la v1.4), tout dans `gestion.js` : `VELO` (pneus, freins, chaîne ; `userVelo` après chaque route, `usure` dit ce que le vélo sent, `voyage.js` l'ajoute à `conditions`), `LAMES` (le fil de la hache et de la pioche), `EAU`. Une course libre ne connaît rien de tout ça. Réviser est toujours possible : un vélo cassé ne bloque jamais la partie. `entretien()` dans `chantiers.mjs` le fait pour les robots.
- Une malle de voyage par saison (`malleDe`) : un deuxième voyage dans la même saison attend dans `memo.retours`.
- Les gens (depuis la v1.5) : `humain.js` lit `gens/gens.bin` (corps, 19 os, morceaux partagés entre les personnes) et une image par personne, tout avant le premier écran. `poser()` place bassin et dos, et les bras et jambes vont chercher un point (cinématique inverse) : `elfes.js` a les poses (`POSES`), le travail à deux mains (`manier`, k de 0 levé à 1 en bas) et Niamh et Aidan (`animer`) ; `cycliste.js` pose les pieds sur les pédales et les mains sur le guidon. `assis()` ressert les personnes déjà faites.
- Ces fichiers sortent de la fabrique privée `/mnt/project-files/jeu-velo/gens/` : `python3 fabriquer_gens.py <jeu/gens>`, qui lit les données du paquet npm `ara3d-data` (MakeHuman, CC0 ; son outil n'est jamais lancé). Changer quelqu'un : `liste.py`.

## Paliers et savoir-faire (v1.6)
- Tout ce qui s'ouvre porte un `palier` dans `matieres.js`, `peche.js` et `gestion.js` (bâtiments, outils, cultures, métiers, routes, recettes). Sans `palier`, c'est là dès le premier jour. `G.admis(c, X)` répond, et les fiches ne montrent rien d'autre. `MARCHE`, `TROC`, `VOYAGE` et `ARGILE` disent quand ces endroits apparaissent.
- Six paliers : Bivouac, Halte, Campement, Ferme, Hameau, Refuge. Repères (robots, niveau Normal) : Halte vers le jour 4, Campement vers le jour 8, Ferme entre les jours 10 et 16, Hameau vers le jour 20, Refuge les années suivantes.
- Savoir-faire : `SAVOIRS` dans `matieres.js`, trois branches de trois, rang = prix = palier demandé. Un point par palier et par page du carnet.
- Parties d'avant (v3) : `migrer` les monte d'un palier, elles ne perdent rien.


## v1.6.1 : polir l'existant (v2.4.25)

- `humain.js`, `alleger` : hors joueur, un corps est simplifié (points réunis par cases de 14 mm, 6 mm au visage et aux mains, chaque vêtement à part). Les cheveux vus de loin ne font plus d'ombre.
- Chargement : `gens.bin` est préchargé, les images partent en même temps, et les portraits sont des fichiers (`gens/portraits/`). Si un personnage change, il faut les refaire : l'ancien code de prise de vue est rangé hors du site, avec la fabrique des personnages.
- `clairiere.js`, `dessiner` : seules les parcelles changées sont refaites, et la bande n'est replacée que si elle a changé.
- `clairiere.js`, `cadrer` : debout sur un téléphone, la vue est plus proche et se glisse au doigt.
- Progression : le Refuge demande 8 améliorations au lieu de 10. Avec les robots soigneux, il est atteint dans 58 à 91 % des parties en trois ans, contre 25 à 61 % avant.
- Essais refusés : hiver à 12, 14 ou 16 % de froid en plus par an au lieu de 20 % (plus aucun risque à la longue) ; faim plus forte (la bande s'effondre au deuxième hiver). À la place, Aidan conseille de vendre le surplus.
- `index.html` : le zoom de la page n'est plus bloqué (accessibilité).

## v1.7 : le camp vit, et le vélo a son coin (v2.4.26)

- `vie.js` : la bande marche pour de vrai (chemins calculés sur une grille, trajets par métier), et rentre au feu quand il ne reste plus d'heure. Les gestes (`marche`, `remue`, `martele`, `peche`…) sont dans `elfes.js`, `bouger`.
- `epreuves.js` : cuisiner = tenir un feu (`mijoter`), bâtir = empiler des pièces (`empiler`). `camp.js` les montre, `clairiere.js` dessine la marmite et la pile.
- 20 recettes, chacune avec un `pour` et au plus deux effets (`nourrit`, `force`, `moral`, `chaud`, `vif`).
- Faim : 1,5 vivre par personne et par soir, 2,6 l'hiver ; les conserves perdent 3 % par nuit (1,2 % avec la cave, 0,4 % voûtée). Essayé et refusé : 1,6 et plus (troisième année injouable en Rude).
- Paliers : ce qui s'ouvre est étalé jusqu'au Hameau et au Refuge, qui demandent aussi des vivres de côté et un hiver passé.
- `ecole.js` : le terrain d'essai (`TERRAIN` dans `parcours.js`, hors de `LISTE`). Même physique que les courses, pas de chrono, pas de record, pas de classement. `robot.mjs` vérifie que chaque module se réussit.
- `bulles.js` : les infobulles. Un texte par sélecteur (`AIDES`), ou `data-aide` sur l'élément : « Nom|quoi et pourquoi|comment ». Survol après une demi-seconde, touche Tab, ou doigt maintenu. Ne pas remettre de `title` dans les pages : ils sont repris tout seuls.
- L'accueil met la course et le camp à égalité : les courses libres ne dépendent de rien.
- v1.7.1 (v2.4.26.1) : deux `@keyframes monte` se marchaient dessus, les fenêtres s'ouvraient en filant hors de l'écran. Un nom d'animation ou une classe générale (`.ligne`) ne doit servir qu'une fois.

## v1.8 (v2.4.27) : seize courses en quatre chapitres, et un classement pour tous
- `courses.js` : les chapitres (`CHAPITRES`, trois routes finies ouvrent le suivant) et douze courses. Les quatre anciennes n'ont pas changé (`robot.mjs` donne les mêmes chiffres). `?tout` dans l'adresse ouvre tout, pour essayer.
- Nouveaux morceaux dans `parcours.js` : `nappe` (glace, feuilles, boue, brise, souffle, tapis, gravité, roulis), champignons, relais, canons, balanciers, boules, pierres. Ce qui bouge suit le chrono de la course (`ou` dans `physique.js`) : même course pour tous. Dessins dans `delires.js`.
- `node jeu/essais/courses.mjs [id] [n]` : un robot prévoyant (`prevoyant.mjs`) doit finir chaque nouvelle course ; n : autant de parties avec des gestes en retard. À relancer après tout changement de route ou de physique.
- Un nom suffit pour entrer au classement : identité anonyme Firebase, ligne marquée `inv`. Il faut le fournisseur « Anonyme » activé et les règles à jour (`source-lost-in-frames/firestore.rules`) ; sinon le temps reste dans le navigateur et repart plus tard.
- `sauvegarde.js` : avec un compte, la partie entière est sauvegardée, chiffrée (boîte « jeu » de `compte/perso.js`).

## v1.8.1 (v2.4.27.1) : des objets de la bibliothèque de Tito
- `objets.js` lit `objets.bin` avant le premier écran : banc, lanterne, balance, nénuphar, arbre d'automne (route du ravin, drapeau `parasols`). Ils sont allégés, repeints aux couleurs du jeu, et passent par les mêmes matières que le reste.
- Le fichier sort de la fabrique privée `/mnt/project-files/jeu-velo/objets/fabriquer.mjs` (taille, nombre de triangles et teintes par objet dans `LISTE`). Les `.glb` d'origine restent là-bas, jamais dans le dépôt : beaucoup de licences gratuites interdisent de redonner les fichiers tels quels.

## v1.9 (v2.4.28) : la bibliothèque 3D, les saltos en série, les chutes et les circuits géants
- `tresors.js` charge à la demande les modèles de `tresors/` (un `.bin` et un `.webp` chacun), posés par `delires.js` (`TRESORS`, `ILES`). Fabrique privée : `/mnt/project-files/jeu-velo/objets/tresors.py`, puis `tresors.mjs`. Les originaux ne vont jamais dans le dépôt.
- Saltos : tenir la touche fait tourner de plus en plus vite, la lâcher finit le tour et redresse. Un salto compte s'il roule encore une demi-seconde après. `node jeu/essais/figures.mjs` mesure la marge de 1 à 4 tours, et vérifie qu'aucun vélo ne traverse un looping.
- Chutes : `tomber` dans `cycliste.js`, pour l'œil seulement (gestes dans `GESTES`). La durée et l'endroit où l'on repart viennent toujours de `physique.js`.
- Circuits géants (chapitre 4, édition 2) : `fusee`, `anneau`, `geant` et `monte` dans `parcours.js`. La vitesse de la fusée est calculée pour le looping ou le saut qui suit ; au-delà de 4,5 m de rayon, l'anneau freine beaucoup moins. Le relais de champignons vise maintenant le chapeau suivant, d'où `champi` en édition 2.
- v1.9.1 (v2.4.28.1) : un balancier sur deux était impossible à lire, et plus on ralentissait, pire c'était. Il s'attarde maintenant en haut, et sa lampe (`leve` dans `physique.js`) est verte quand on a le temps de passer. `node jeu/essais/balanciers.mjs` vérifie les fenêtres (au moins une seconde à toute allure) et que la lampe ne ment jamais, de 6 à 14 m/s à 4 m du balancier.

## v2.0 (v2.4.29) : chapitre 5, le cauchemar
- Quatre courses (`forge`, `banquise`, `cyclone`, `neant`), sans roulis : Tito trouve que « Le monde à l'envers » suffit.
- `fuite(genre, k, f)` : un front part 9 m derrière et avance à k m/s, jamais à plus de 12,5 m. Il attend pendant les loopings. Toujours un `point()` juste avant, et pas de relais de champignons dedans (ils imposent une allure plus lente que lui).
- `presse(T, f)` : même lampe que les balanciers, vérifiée par `balanciers.mjs`.
- Nouvelles routes : ajouter leur nom dans `firestore.rules` et dans `JEU` (`compte/sync_firebase.js`), sinon le temps reste dans le navigateur.

## v2.1 (v2.4.30 et v2.4.30.1) : les modèles de Tito partout
- `sites.js` : les lieux au bord des routes réalistes (`LIEUX`, `ROUTES`). Ils sont choisis avant les arbres, qui leur laissent la place (`gene`), sans toucher au hasard du décor ni au tracé. Les courses de la semaine et les étapes du voyage en profitent, avec un ordre différent selon leur graine.
- `habiller()` pose un modèle dans une scène déjà prête. Avec `remplace`, la forme calculée s'efface quand il arrive ; si le chargement rate, elle reste.
- Clairière : `HABITS` (moulin, cabane au niveau 3, forge au niveau 2) et `MEUBLES` (selon le palier). Chapitres 3 à 5 : `TRESORS`, par nom de route d'abord, puis par genre.
- Textures qui bavaient : les modèles dont l'image est en mille morceaux (`FIN` dans la fabrique `tresors.mjs`, hors du site) gardent leurs coutures et plus de triangles. Toujours regarder un nouveau modèle de près avant de le poser.
- Clairière allégée : plus de bûches ni de tonneau devant chaque bâtiment, une seule guirlande, bâtiments écartés. Ne rien y ajouter sans enlever autre chose (Tito : « beaucoup trop chargée »).
- `coulee()` : la lave descend avec le talus devant le chemin, elle ne déborde plus.

## v2.2 (v2.4.31) : le téléphone

Demande de Tito après essai sur son téléphone : commandes impossibles d'une main, salto parti tout seul en pédalant, dangers invisibles, clairière à faire glisser.

- `mobile.js` : les deux pouces (droite = Pédaler ou Frein, gauche = Saut, Roue, Boost, sans viser), les panneaux qui annoncent les dangers, le recul de la caméra, le plein écran couché et « Tourne ton téléphone ».
- Le tracé et la vitesse sont les mêmes que sur ordinateur. `cmd.doux` (au doigt) ne change que trois choses dans `physique.js` : un saut demandé un peu tôt compte (0,2 s), Pédaler et Frein ne font jamais tourner en l'air, et le salto a son bouton (Roue, quand on a le temps de faire un tour). Sans `cmd.doux`, robot.mjs et courses.mjs donnent exactement les mêmes sorties qu'avant.
- Clairière couchée (hauteur de 480 px au plus) : bandeau fin, boutons à droite, tout tient sans glisser.
- Classement commun, avec `ap: 't'` ou `'o'` sur chaque temps (règles Firestore à jour dans source-lost-in-frames/firestore.rules). Tant qu'elles ne sont pas publiées, le temps part sans le logo.
- Application à part : `site.webmanifest` et `sw.js` dans ce dossier (réseau d'abord, copie hors ligne). Aucun lien vers le jeu depuis le reste du site.
- `menu.js` : le burger de l'accueil, dans l'esprit de Lost but Free. Les autres espaces y sont nommés, sans lien, exprès.

## v2.3 (v2.4.32) : l'accueil, et une repasse complète

Demande de Tito : « les 4 gros boutons, c'est pas très joli », puis tout revoir avant les bêta-testeurs, sans contenu en plus.

- Accueil (fin de `jeu.css`) : deux portes (`.porte`, la clairière en orange) et une barre de cinq icônes (`.dock`), la même famille que Lost but Free et Lost in Waves. La pastille d'une icône dit ce qui attend (jour du voyage, terrain jamais essayé). Les remises à zéro sont dans le burger. Dans les sous-écrans, le lien du haut ramène à l'accueil.
- Téléphone couché : dans une fiche de chantier, le prix et le bouton se voient sans défiler (`#g-liste.lieu`).
- Mémoire : le squelette des personnages assis garde une texture ; `fermer()` et `aller()` la rendent. Le nombre de textures ne doit pas monter d'une route à l'autre (`essai.rendu.info.memory`).
- Hors ligne dès la première visite : `mobile.js` repasse au gardien les fichiers déjà chargés. Les modèles d'un chapitre jamais ouvert manquent, la route se joue quand même.
- Mesuré au robot : avec `doux`, les 25 courses se finissent dans des temps voisins de ceux du clavier.

## v2.4 (v2.4.33) : les écrans à lire, au téléphone

Demandes de Tito, captures à l'appui : le matin du voyage trop long, des exploits et des couleurs qu'on ne comprend pas, une pause sans sortie, un cycliste qu'on ne voit pas, une image qui pixellise.

- Une seule famille de couleurs : `--fond`, `--case`, `--choix`, `--doux`, `--clair`, `--ambre`, `--vert`, `--alerte` (début de `jeu.css`). Rien de beige, sauf la bulle qui parle et les noms au survol.
- `.pile` : un écran avec un `.haut` et un `.pied-boite` qui ne bougent pas, seul `.corps` défile. Le matin a trois onglets (`camp.js`, `pages`), « En route ! » est toujours visible.
- Exploits (`exploits.js`) : le garage montre le vélo, dit comment le gagner et emmène au bon endroit (`OU`, `essayer` dans `jeu.js`). À l'arrivée : le vélo gagné se prend tout de suite, sinon le prochain à tenter.
- Ton cycliste (`tenue()`, `#m-qui`) : la caméra s'approche, trois rangées de pastilles. `memo.lampe` : la couleur de la lampe, pour le plaisir, sans effet sur la vue de la route.
- `alleger()` : sur un écran posé, l'image est toujours nette ; en course, on coupe les ombres avant la finesse, jamais sous 1. Le bord du feuillage est fondu (`alphaToCoverage`, `foret.js` et `formes.js`).
- Chaque bouton d'un écran doit avoir un texte ou un nom : un `$('.classe')` ne touche que le premier, c'est ce qui laissait un bouton vide dans la pause.

## v2.5 (v2.4.34) : départs, petits jeux et étoiles

Demandes de Tito : ne plus perdre de temps au départ, comprendre chaque petit jeu avant de le jouer, voir ce qu'on vient de construire, savoir à quoi servent les étoiles, et une raison de rejouer les courses.

- Décompte (`compter`, `decompter` dans `jeu.js`) : 3, 2, 1, vélo et chrono arrêtés, on peut déjà tenir Pédaler. Plus court quand on recommence, et au retour d'une pause. Pas au terrain d'essai. Avec `essai.robot`, il est sauté.
- `fenetres.js` : `consigne()` avant chaque petit jeu, `resultat()` après. On n'en sort que par le bouton (ou Entrée), et pas pendant les 0,9 premières secondes : un appui de trop ne valide plus rien. La pêche ne s'explique qu'une fois (`memo.consignes`).
- Étoiles d'un ouvrage : `soin()` (`gestion.js`). Bâtiment : 2 étoiles +1 confort, 3 étoiles +2 confort et +1 entrain. Outil et aménagement : +1 puis +2 entrain. Cuisine : `repas()`. Les fenêtres lisent ces fonctions, rien n'est recopié.
- Outils : `frapper()` (`epreuves.js`), garder appuyé et lâcher à la bonne force. Un appui trop bref ne compte pas.
- Étoiles des courses (`medailles.js`) : bronze avant la nuit, argent, or. Toutes les conditions dans la même course. Gardées dans `records[id].m` ; `e` est l'ancien compte, il ne sert plus. Une course finie avant la v2.5 garde le bronze. L'or est réglé à 15 à 25 % au-dessus du meilleur robot. Là où un robot qui vise les lucioles ne les a jamais toutes eues en une fois, l'or en demande moins. `courses.mjs` vérifie le temps de l'or, `jeux.mjs` la cohérence des paliers.

## v2.6 (v2.4.35)

- La course de la semaine remplace la route du jour. Identifiant `semaine-AAAAMMJJ` (un lundi), classement `semaine-AAAAMMJJ-1`. Les règles Firestore n'acceptent que la semaine en cours ; lire les anciennes reste possible. `LIFSync.semaines()` donne toutes les clés depuis la première, pour pouvoir effacer quelqu'un partout.
- La dédicace (`feter`, `dedicace` dans `jeu.js`) : le premier de la semaine finie, seulement s'ils étaient au moins `ASSEZ` (3, dans `classement.js`). Dans le jeu seulement, rien ailleurs sur le site.
- Les temps partent tout seuls (demande de Tito) : `entrer()` inscrit à la première arrivée, avec le pseudo du compte ou « ??? ». `memo.classement === false` (« Me retirer ») arrête tout. `memo.envoyes` retient ce qui est en ligne ; le reste repart à l'arrivée suivante ou en ouvrant les courses.
- Sur localhost ou avec `?essai`, rien ne part dans le vrai classement (`BANC`), sauf avec `LIF_FIREBASE_EMULATOR`.

### Le grand tour (même version)

- Nom : « Lost in Games ». L'en-tête `#tete` (logo, onglets, son, compte, réglages, menu) et le bas de page sont ceux de Lost but Free ; au téléphone debout, les onglets passent en barre du bas. `theme.js` et `themes.css` sont partagés : `<html data-nuit>` dit qu'une page n'existe que la nuit, les réglages n'y montrent que les cinq palettes sombres.
- Couleurs : plus aucun or écrit en dur dans `jeu.css`, tout passe par les variables du haut du fichier, que les thèmes changent. En ajouter une là, jamais un code couleur dans une règle.
- `decor.js` : `clair` règle la lumière de chaque route ; `libre()` garde l'herbe loin des obstacles. `delires.js` : `nappe()` dessine boue, glace et feuilles avec un bord doux. `brut.js` : les falaises sont projetées sur trois axes, plus de texture étirée.
- Téléphone couché : tout ce qui se lit en roulant va en haut au milieu ou en bas entre les boutons, jamais au-dessus du cycliste.
- Capuches du hibou et de la grenouille : ouvertes sur les tempes (fabrique des personnages, dans les fichiers du projet).

## Les récompenses (v2.4.36)

- `patience.js` (v2.4.37) : accueil visible tout de suite, sur une photo (`accueil-large.webp`, `accueil-haut.webp`, prises dans le jeu) ; un bouton touché avant la fin du chargement part dès que la 3D est là. À reprendre si la scène de l’accueil change.
- Tour du feu (v2.4.38) : `TRONCS` et `PLACES` en haut de `decor.js`. Un siège se donne par son tronc et sa place dessus, la hauteur suit. Reprendre les deux photos d’accueil après un changement.
- `trophees.js` : deux niveaux de 0 à 4 dans la partie (`memo.trophees`), camp et vélo, relevés à chaque enregistrement. Ils ne redescendent jamais (`fondre` garde le plus haut, et « recommencer à zéro » les laisse). Le reste vit dans `parure/` : contours, insignes, pseudos, titres, décors, et leurs conditions, toutes dans `parure/parure.js`.
- Décoratif seulement, aucun avantage en jeu. Mon espace nomme le jeu sans y mener : aucun lien depuis Lost but Free.
- Ce que chacun porte est public dans `parures/<uid>` (règles : `firestore.rules`, essai : `tests/parures.emulator.test.js`). Tant que la règle n'est pas publiée, chacun voit seulement sa propre parure, dans Mon espace.
- L'insigne Discord attend la liaison des comptes. Les images viennent de Blender, hors du dépôt (`jeu-velo/contours/`).

## v2.8 (v2.4.39) : la nature, 25 courses, le bike park, les vélos fous

- Sons : rien à télécharger, tout est calculé. `nature.js` fabrique les voix (oiseaux, grenouilles, vent, pneus…), `voix.js` les calcule dans un fil à part, `sons.js` les place : `LIEUX` dit qui chante où, le jour et la nuit, `PLACE` la force et la distance de chacun. Trois chanteurs au plus. Choix du joueur (`memo.musique`, `memo.muet`) : nature, nature et guitare, silence ; gardé par appareil. Nouveau décor : lui donner une ligne dans `LIEUX`.
- 25 courses : une de plus par chapitre (`marais`, `canyon`, `mine`, `gouter`, `trounoir`). Une nouvelle course touche : `courses.js`, `medailles.js`, `delires.js` (ou `decor.js`), `sons.js`, `exploits.js`, `compte/sync_firebase.js` (`JEU`), `firestore.rules`, `parure/parure.js`.
- Semaine : `melange()` (`jour.js`) pioche dans les spécialités de toutes les courses, à partir du 4 janvier 2027. `node jeu/essais/semaines.mjs 0 12` vérifie que les semaines se finissent.
- Terrain : les bases (6 leçons), puis le bike park (6 modules, 6 défis, `DEFIS` dans `ecole.js`, décor `parc()` dans `delires.js`). Les six défis réussis donnent un vélo.
- Vélos fous : `velos.js`, un cadre et une roue par vélo, même empattement que le vélo normal. Aucun avantage. Les vignettes de `velos/` sont des photos du vélo : à refaire si un vélo change.
- Canon : l'attente est courte (0,3 s) et animée (`canonner`), pour souffler sans casser le rythme.
- « Clément » (`p.clement`, semaine et terrain) : quatre chutes sans passer un nouveau point, et on repart derrière l’obstacle (`derriere`, `physique.js`). Personne ne reste bloqué ; les 25 courses, elles, ne font pas ce cadeau.
