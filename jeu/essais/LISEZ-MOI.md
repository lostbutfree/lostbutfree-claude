# Avant la nuit : essais et modèles

- `node jeu/essais/robot.mjs` : deux robots jouent chaque parcours (un débutant qui ne lâche jamais la pédale, un habitué qui saute). À relancer après tout changement de `physique.js` ou `parcours.js` : personne ne doit rester bloqué.
- `copains.bin` : les avatars 3D du site, allégés pour le jeu. Fabriqué avec Blender par `jeu-velo/exporter-copains.py` (fichiers du projet), à partir de `avatars/3d/avatars3d.py`. Changer le `?v=` dans `formes.js` et `index.html` si le fichier change.
- `?essai` dans l'adresse : le jeu n'avance plus tout seul, `window.essai` le pilote (captures, tests).
- Trois robots depuis la v0.2 : le « cascadeur » saute les gouffres et garde ses boosts, lui seul doit finir le volcan.
- `plans.html` : chaque route à l'échelle, dessinée depuis `parcours.js`. `./?route=volcan&ici=465` démarre à cet endroit, sans rien enregistrer.
- Classement : `jeu/<route>-<edition>/scores/<uid>` dans Firestore (règles : `source-lost-in-frames/firestore.rules`, essai : `tests/jeu.emulator.test.js`). Une route qui change vraiment prend une nouvelle `edition` dans `parcours.js`, à ajouter aussi dans `JEU` (`compte/sync_firebase.js`). Les temps viennent du navigateur : un tricheur motivé peut en inventer un.
- Règle : tous les lieux sont inventés, jamais une vraie étape.
