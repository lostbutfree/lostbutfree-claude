// ressorts.js — cheveux et tissus de Niamh dans les outils (studio photo,
// garde-robe).
//
//   avancer(vrm, dt, poser)
//     La physique avance toujours par pas de 1/60 s : sur un téléphone qui
//     affiche 10 images par seconde, un grand pas faisait claquer les cheveux
//     et la robe. poser = true (la pose vient de changer) : elle repart du
//     repos et se stabilise avant l'image, on ne voit pas le tissu s'envoler.
const PAS = 1 / 60;

export function avancer(vrm, dt, poser = false) {
  const ressorts = vrm.springBoneManager;
  if (!ressorts) { vrm.update(dt); return; }
  let pas = Math.max(1, Math.round(dt / PAS)) - 1;
  if (poser) {
    vrm.update(0);
    vrm.scene.updateWorldMatrix(true, true);
    ressorts.reset();
    pas = 45;
  } else vrm.update(Math.min(dt, PAS));
  for (let i = 0; i < pas; i++) ressorts.update(PAS);
}
