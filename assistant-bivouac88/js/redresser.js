// redresser.js — une vingtaine de fichiers d'animation ont perdu, à l'export
// de Blender, le réglage de leur armature (debout, et centimètres → mètres).
// Lus tels quels, ils sont couchés et cent fois trop grands : Niamh
// s'envolait hors du cadre. On remet ce réglage avant de lire le mouvement.
export function redresser(racine) {
  let bassin = null;
  racine.traverse(n => { if (!bassin && /^mixamorig:?Hips$/.test(n.name)) bassin = n; });
  const armature = bassin?.parent;
  if (!armature || armature === racine) return;
  const neutre = Math.abs(armature.quaternion.w) > 0.999 && Math.abs(armature.scale.x - 1) < 0.001;
  if (!neutre || Math.abs(bassin.position.z) < 10) return; // fichier déjà bon
  armature.rotation.set(Math.PI / 2, 0, 0);
  armature.scale.setScalar(0.01);
}
