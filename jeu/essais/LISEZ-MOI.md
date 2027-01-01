# Avant la nuit : essais et modèles

- `node jeu/essais/robot.mjs` : deux robots jouent chaque parcours (un débutant qui ne lâche jamais la pédale, un habitué qui saute). À relancer après tout changement de `physique.js` ou `parcours.js` : personne ne doit rester bloqué.
- `copains.bin` : les avatars 3D du site, allégés pour le jeu. Fabriqué avec Blender par `jeu-velo/exporter-copains.py` (fichiers du projet), à partir de `avatars/3d/avatars3d.py`. Changer le `?v=` dans `formes.js` et `index.html` si le fichier change.
- `?essai` dans l'adresse : le jeu n'avance plus tout seul, `window.essai` le pilote (captures, tests).
- `node jeu/essais/voyage.mjs` : le voyage sans écran (chaque route sous chaque météo, léger ou chargé, la pêche, la tente, un voyage entier). À relancer après tout changement de `voyage.js`, `peche.js` ou `physique.js`.
- `voyage.js` (bagages, météo, repas, défis), `peche.js` (pêche et tente) et `figures.js` (points) ne contiennent que des règles ; `camp.js`, `meteo.js` et `elfes.js` dessinent. Une course libre n'utilise ni bagages ni météo : sa physique ne doit pas bouger, le classement en dépend (`NORMAL` dans `physique.js`).
- `node jeu/essais/clairiere.mjs` : la clairière jouée 300 fois par des robots, aux trois niveaux et sur trois ans. Ne faire qu'une chose doit valoir nettement moins que combiner, raser la forêt doit coûter cher la troisième année, et une partie des premières règles doit continuer. À relancer après tout changement de `gestion.js` (les règles ; `clairiere.js` dessine).
- Trois robots depuis la v0.2 : le « cascadeur » saute les gouffres et garde ses boosts, lui seul doit finir le volcan.
- Les plans des routes ne sont pas sur le site (ils rendraient le jeu trop facile) : ils se fabriquent à part, dans les fichiers du projet (`jeu-velo/plans/fabriquer.py`). `./?route=volcan&ici=465` démarre à cet endroit, sans rien enregistrer.
- Classement : `jeu/<route>-<edition>/scores/<uid>` dans Firestore (règles : `source-lost-in-frames/firestore.rules`, essai : `tests/jeu.emulator.test.js`). Une route qui change vraiment prend une nouvelle `edition` dans `parcours.js`, à ajouter aussi dans `JEU` (`compte/sync_firebase.js`). Les temps viennent du navigateur : un tricheur motivé peut en inventer un.
- `nature.bin` et `nature.webp` : arbres, buissons, fleurs et rochers du « Stylized Nature MegaKit » de Quaternius (CC0), allégés par `jeu-velo/exporter-nature.py` (fichiers du projet). Changer le `?v=` dans `formes.js` et `index.html` si les fichiers changent.
- `jour.js` : la route du jour, tirée de la date. Le robot vérifie les 400 premières de 2027 ; changer `jour.js` change la route en cours de journée.
- `fantome.js` : la meilleure course de chaque route, dans le navigateur. `exploits.js` : les exploits et les couleurs de vélo.
- Règle : tous les lieux sont inventés, jamais une vraie étape.
- `node jeu/essais/mesures.mjs [parties] [années] [niveau]` : sept bots de styles différents (hasard, curieux, expert, bûcheron…) et tout ce qui se passe : bande par saison, nuits de faim et de froid, chantiers, cultures, chapitres. Pour régler, pas pour valider.
- `histoire.js` : le fil rouge de la clairière (le carnet, six chapitres de trois objectifs, puis des pages blanches sans fin). `clairiere.mjs` vérifie aussi que l'histoire avance et se finit en quelques années.
- Les fiches des clairières : Firestore `jeu/clairiere-1/scores/<uid>`, règles dans `source-lost-in-frames/firestore.rules`, essai `source-lost-in-frames/tests/jeu.emulator.test.js`. Consentement à part (`memo.montrerClairiere`).
