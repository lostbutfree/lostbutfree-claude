// bivouac.js — le petit bivouac de Niamh, en vraie 3D (decor3d.js).
//
// - « Cacher Niamh » : sa tente apparaît à côté d'elle (avec deux sapins),
//   elle y court, se retourne vers la porte et disparaît ; on la rappelle,
//   elle en ressort et revient à sa place (voir discretion.js) ;
// - son coin de repos (scene-reader.js) : la pêche au bord d'une mare sur
//   la page Météo & pêche, le coin du feu le soir. Décors : DECORS_REPOS.
//
// Tous les objets sont des modèles 3D libres (Assets/decor, catalogue
// decor.json) posés en MÈTRES autour de ses pieds : dx à sa droite (+) ou
// sa gauche (−) à l'écran, dz devant (+) ou derrière (−) elle.

const attendre = (ms) => new Promise(r => setTimeout(r, ms));

// Hauteur de Niamh à l'écran (px)
export function hauteurNiamh() {
  const h = Number(window.characterHauteurPx) || 330;
  return h * (Number(window.characterScale) || 1) * (Number(window.characterGetSize?.()) || 1);
}
// Pixels par mètre de la scène 3D
function pxParMetre() {
  return Number(window.characterDecorEchelle?.()) || hauteurNiamh() / 1.55;
}

// --- Le camp de la tente ---
// La tente est à sa gauche, porte tournée vers elle (rotation TENTE_ROT).
const TENTE_DX = -1.45;
const TENTE_ROT = 28;
const PORTE = 1.1; // la porte est à 1,1 m du centre de la tente
const rad = (d) => d * Math.PI / 180;
// Position de la porte (en m, depuis le centre du camp)
const PORTE_DX = TENTE_DX + PORTE * Math.sin(rad(TENTE_ROT));
const TENTE_DZ = -0.15 - PORTE * Math.cos(rad(TENTE_ROT));

function campTente() {
  return [
    { id: 'Pine_2', dx: TENTE_DX - 1.2, dz: TENTE_DZ - 1.6, hauteur: 2.3 },
    { id: 'Pine_4', dx: TENTE_DX + 1.25, dz: TENTE_DZ - 1.9, hauteur: 1.8 },
    { id: 'tente', dx: TENTE_DX, dz: TENTE_DZ, rotY: TENTE_ROT },
    { id: 'Fern_1', dx: TENTE_DX - 1.05, dz: TENTE_DZ + 0.9, hauteur: 0.4 },
    { id: 'Grass_Wispy_Tall', dx: PORTE_DX + 0.55, dz: 0.25 },
    { id: 'Rock_Medium_2', dx: TENTE_DX + 1.15, dz: TENTE_DZ - 0.4, hauteur: 0.3 },
  ];
}

// Le camp tient à l'écran : si elle est trop près du bord gauche, il est
// posé un peu plus à droite (elle commence alors par y aller).
function origineDuCamp(p) {
  const s = pxParMetre();
  const gaucheCamp = p.x + (TENTE_DX - 1.2) * s;
  return gaucheCamp < 8 ? p.x + (8 - gaucheCamp) : p.x;
}

// Petit déplacement de Niamh, en courant, d'un x à un autre (pieds).
export function deplacer(x1, duree = 1000) {
  return new Promise(resolve => {
    const p = window.characterGetPosition?.();
    if (!p || Math.abs(x1 - p.x) < 2) return resolve();
    const x0 = p.x;
    const y = p.y;
    const t0 = performance.now();
    window.characterPlay?.('Running');
    window.characterRotate?.(0, x1 < x0 ? -90 : 90, 0);
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / duree);
      window.characterMoveTo?.(x0 + (x1 - x0) * k, y);
      if (k < 1) requestAnimationFrame(pas);
      else resolve();
    };
    requestAnimationFrame(pas);
  });
}

let retour = null;
let campX = null;

// --- « Cacher Niamh » : elle rentre dans sa tente ---
export async function rentrerSousLaTente() {
  const p = window.characterGetPosition?.();
  if (!p || !window.characterDecor) return false;
  // Robe de fêtes : la course la soulève → simple fondu (discretion.js)
  if (window.characterTenueSobre?.()) return false;
  retour = { x: p.x, y: p.y };
  campX = origineDuCamp(p);
  if (campX !== p.x) { await deplacer(campX, 500); window.characterRotate?.(0, 0, 0); }
  await window.characterDecor('tente', campTente(), { ancre: 'fixe', fondu: 0.7 });
  await attendre(250);
  const porte = campX + PORTE_DX * pxParMetre();
  await deplacer(porte, 900);
  // dos au visiteur, face à la porte, puis elle entre
  window.characterPlay?.('Standing');
  window.characterRotate?.(0, 180 - TENTE_ROT, 0);
  await attendre(250);
  window.characterOpacite?.(0, 0.45);
  await attendre(900);
  window.characterDecorRetirer?.('tente', 0.8);
  await attendre(850);
  window.characterRotate?.(0, 0, 0);
  return true;
}

// --- Rappel : elle ressort de la tente et revient à sa place ---
export async function sortirDeLaTente() {
  const p = window.characterGetPosition?.();
  if (!p || !retour || !window.characterDecor) {
    window.characterOpacite?.(1, 0.5);
    return;
  }
  const x = campX ?? retour.x;
  // le camp est posé là où elle était avant de partir
  window.characterMoveTo?.(x, retour.y);
  await window.characterDecor('tente', campTente(), { ancre: 'fixe', fondu: 0.7 });
  window.characterMoveTo?.(x + PORTE_DX * pxParMetre(), retour.y);
  window.characterRotate?.(0, TENTE_ROT, 0);
  await attendre(200);
  window.characterOpacite?.(1, 0.45);
  await attendre(450);
  await deplacer(retour.x, 900);
  window.characterRotate?.(0, 0, 0);
  window.characterPlay?.('Standing');
  await attendre(500);
  window.characterDecorRetirer?.('tente', 0.8);
}

// --- Décors du coin de repos (scene-reader.js) ---
// Pêche : elle est tournée vers sa gauche, la mare devant elle ; le bouchon
// de la canne se pose au centre de la mare (decor3d.js, __ciblePeche).
export function decorPeche() {
  // Elle est au coin bas de l'écran : tout est à sa gauche et jamais devant
  // elle (dz ≤ 0), sinon ça sortirait par le bas.
  return [
    { id: 'mare', dx: -1.45, dz: -0.75, echelleXZ: 0.62 },
    { id: 'Rock_Medium_1', dx: -2.3, dz: -0.95, hauteur: 0.32 },
    { id: 'Grass_Wispy_Tall', dx: -0.75, dz: -0.2 },
    { id: 'Grass_Common_Tall', dx: -2.05, dz: -0.3 },
    { id: 'Plant_1', dx: -1.0, dz: -1.35, hauteur: 0.35 },
    { id: 'Fern_1', dx: -2.3, dz: -1.7, hauteur: 0.5 },
    { id: 'Flower_3_Group', dx: -0.55, dz: -0.05 },
    { id: 'k-bucket', dx: -0.4, dz: -0.55, hauteur: 0.3, rotY: 20 },
    { id: 'Bush_Common_Flowers', dx: -2.75, dz: -1.9, hauteur: 0.6 },
  ];
}

// Coin du feu : la souche est taillée à la hauteur de ses hanches assises
// (en m, mesurée une fois la pose prise) ; le feu à sa gauche, un peu
// derrière (jamais devant : elle est au bas de l'écran).
export function decorSoir(hauteurSouche) {
  return [
    { id: 'k-tree-trunk', dx: 0.02, dz: -0.08, hauteur: hauteurSouche, echelleXZ: 0.95, teinte: '#94847a' },
    // Scène resserrée (Tito 08/12) : feu plus près d'elle, bûche contre le
    // feu, herbe en fond entre elle et le feu, pour donner de la profondeur.
    { id: 'feu-de-camp', dx: -0.7, dz: -0.3, teinte: '#b4aaa2' },
    { id: 'k-resource-wood', dx: -1.08, dz: -0.42, rotY: 30, teinte: '#94847a' },
    { id: 'Grass_Wispy_Short', dx: -0.4, dz: -0.62 },
    { id: 'Mushroom_Common', dx: -0.24, dz: -0.02 },
  ];
}

// Hauteur de ses hanches au-dessus du sol, en mètres (pose en cours)
export function hauteurHanches() {
  const hanches = window.characterOsEcran?.('hips');
  const pieds = window.characterPieds?.();
  if (!hanches || !pieds) return null;
  const sol = window.innerHeight - pieds.y;
  return (sol - hanches.y) / pxParMetre();
}
