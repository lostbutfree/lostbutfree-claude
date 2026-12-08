#!/bin/sh
# preparer-decor.sh — prépare les modèles de décor 3D de Niamh (Assets/decor).
# Sources (CC0) : Kenney Survival Kit 2.0 (dossier « GLB format ») et
# Quaternius Stylized Nature MegaKit (dossier « glTF »).
# Chaque modèle → un .glb léger : géométrie Draco, textures WebP 512 px.
#   npm i @gltf-transform/cli sharp
#   sh outils/preparer-decor.sh <dossier Kenney GLB> <dossier Quaternius glTF> Assets/decor
# Les modèles Kenney prennent le préfixe « k- ». Le catalogue decor.json
# (noms français, groupes, tailles réelles) est tenu à la main ensuite.
K="$1"; Q="$2"; OUT="$3"
for f in "$Q"/*.gltf; do n=$(basename "$f" .gltf)
  npx gltf-transform optimize "$f" "$OUT/$n.glb" --compress draco --texture-compress webp --texture-size 512 --simplify false; done
for f in "$K"/*.glb; do n=$(basename "$f" .glb)
  npx gltf-transform optimize "$f" "$OUT/k-$n.glb" --compress draco --texture-compress webp --texture-size 512 --simplify false; done
