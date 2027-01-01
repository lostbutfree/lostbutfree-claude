# Avant la nuit : essais et modèles

- `node jeu/essais/robot.mjs` : deux robots jouent chaque parcours (un débutant qui ne lâche jamais la pédale, un habitué qui saute). À relancer après tout changement de `physique.js` ou `parcours.js` : personne ne doit rester bloqué.
- `copains.bin` : les avatars 3D du site, allégés pour le jeu. Fabriqué avec Blender par `jeu-velo/exporter-copains.py` (fichiers du projet), à partir de `avatars/3d/avatars3d.py`. Changer le `?v=` dans `formes.js` et `index.html` si le fichier change.
- `?essai` dans l'adresse : le jeu n'avance plus tout seul, `window.essai` le pilote (captures, tests).
- Règle : tous les lieux sont inventés, jamais une vraie étape.
