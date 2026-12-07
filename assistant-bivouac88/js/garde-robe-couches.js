// Garde-robe de Niamh : faire tenir les vêtements les uns sur les autres.
//
// Chaque vêtement porté a une « couche » (1 = contre la peau, plus grand =
// plus à l'extérieur, voir garde-robe.json). Deux corrections, refaites à
// chaque fois qu'on met ou qu'on enlève une pièce :
//  0. couche 0 = accessoire posé sur la tête (chapeau, lunettes) : ni gonflé
//     ni rentré (gonfler un chapeau écarte le dessus et le dessous du bord) ;
//  1. chaque couche est gonflée de 3 mm par rang le long des normales ;
//  2. là où un vêtement du dessous dépasse quand même d'un vêtement du
//     dessus (un haut qui sort de la cape, par exemple), ses points sont
//     rentrés sous le vêtement du dessus. Ils sont cachés de toute façon,
//     donc on ne voit pas la différence, sauf que le dessous ne perce plus.
//
// Pas de dépendance à three.js : on ne touche qu'aux tableaux de sommets,
// pour que la page d'essai et le personnage du site partagent ce fichier.

const GONFLE = 0.003;   // m par rang de couche
const PORTEE = 0.035;   // distance max entre un point du dessous et le vêtement du dessus
const MARGE = 0.004;    // le dessous finit 4 mm sous le dessus
const CASE = PORTEE;

function maillages(racine) {
  const liste = [];
  racine.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.normal) return;
    // pieds fournis avec des sandales (peau) : ni gonflés ni rentrés
    if ((Array.isArray(o.material) ? o.material : [o.material]).some(m => /SKIN/.test(m.name))) return;
    const g = o.geometry;
    if (!g.userData.posOrigine) {
      g.userData.posOrigine = g.attributes.position.array.slice();
      if (g.attributes.skinIndex) {
        g.userData.indexOrigine = g.attributes.skinIndex.array.slice();
        g.userData.poidsOrigine = g.attributes.skinWeight.array.slice();
      }
    }
    g.userData.maillage = o;
    liste.push(g);
  });
  return liste;
}

/**
 * @param {Array<{racine: object, couche: number, talonExport?: number}>} pieces
 *   racine : la scène du VRM du vêtement ; talonExport : de combien VRoid
 *   avait remonté le corps dans le fichier d'origine (talons), pour comparer
 *   des pièces venues de tenues différentes.
 */
export function ajusterCouches(pieces) {
  let infos = pieces.map(p => ({ ...p, geos: maillages(p.racine), couche: p.couche ?? 1, dy: p.talonExport || 0 }));

  // 1. repartir des sommets d'origine, gonflés selon la couche
  for (const p of infos) {
    const ecart = GONFLE * p.couche;
    for (const g of p.geos) {
      const pos = g.attributes.position.array, nor = g.attributes.normal.array, orig = g.userData.posOrigine;
      for (let i = 0; i < pos.length; i++) pos[i] = orig[i] + nor[i] * ecart;
      if (g.userData.indexOrigine) {
        g.attributes.skinIndex.array.set(g.userData.indexOrigine);
        g.attributes.skinWeight.array.set(g.userData.poidsOrigine);
        g.attributes.skinIndex.needsUpdate = g.attributes.skinWeight.needsUpdate = true;
      }
    }
  }

  // 2. rentrer le dessous sous le dessus (accessoires exclus)
  const toutes = infos;
  infos = infos.filter(p => p.couche > 0);
  infos.sort((a, b) => a.couche - b.couche);
  for (let k = infos.length - 1; k > 0; k--) {
    const dessus = infos[k];
    const grille = new Map();
    const cle = (x, y, z) => `${Math.floor(x / CASE)},${Math.floor(y / CASE)},${Math.floor(z / CASE)}`;
    for (const g of dessus.geos) {
      const pos = g.attributes.position.array, nor = g.attributes.normal.array;
      for (let i = 0; i < pos.length; i += 3) {
        const y = pos[i + 1] - dessus.dy;
        const c = cle(pos[i], y, pos[i + 2]);
        if (!grille.has(c)) grille.set(c, []);
        grille.get(c).push(pos[i], y, pos[i + 2], nor[i], nor[i + 1], nor[i + 2], g, i / 3);
      }
    }
    for (let m = 0; m < k; m++) {
      const dessous = infos[m];
      if (dessous.couche >= dessus.couche) continue;
      for (const g of dessous.geos) {
        const pos = g.attributes.position.array, nor = g.attributes.normal.array;
        const os = g.userData.maillage.skeleton ? g.userData.maillage.skeleton.bones : null;
        const numero = os ? new Map(os.map((b, n) => [b.name, n])) : null;
        let bouge = false;
        for (let i = 0; i < pos.length; i += 3) {
          const x = pos[i], y = pos[i + 1] - dessous.dy, z = pos[i + 2];
          const cx = Math.floor(x / CASE), cy = Math.floor(y / CASE), cz = Math.floor(z / CASE);
          let meilleur = PORTEE * PORTEE, t = null, j0 = 0;
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
            const l = grille.get(`${cx + a},${cy + b},${cz + c}`);
            if (!l) continue;
            for (let j = 0; j < l.length; j += 8) {
              const d2 = (l[j] - x) ** 2 + (l[j + 1] - y) ** 2 + (l[j + 2] - z) ** 2;
              if (d2 < meilleur) { meilleur = d2; t = l; j0 = j; }
            }
          }
          if (!t) continue;
          const nx = t[j0 + 3], ny = t[j0 + 4], nz = t[j0 + 5];
          // même côté du corps (pas le dos de la cape contre le devant du haut)
          if (nx * nor[i] + ny * nor[i + 1] + nz * nor[i + 2] < 0.2) continue;
          const d = (x - t[j0]) * nx + (y - t[j0 + 1]) * ny + (z - t[j0 + 2]) * nz;
          if (d > -MARGE) { // dépasse : on le rentre sous le dessus
            const r = d + MARGE;
            pos[i] -= nx * r; pos[i + 1] -= ny * r; pos[i + 2] -= nz * r;
            bouge = true;
          }
          // Et il suit désormais les mêmes os que le vêtement du dessus : sans
          // ça, la cape (accrochée aux bras) et le haut (accroché au buste)
          // bougent différemment dès qu'elle baisse les bras, et le haut ressort.
          if (numero) transfererPoids(g, i / 3, t[j0 + 6], t[j0 + 7], numero);
        }
        if (bouge) g.attributes.position.needsUpdate = true;
      }
    }
  }
  for (const p of toutes) for (const g of p.geos) g.attributes.position.needsUpdate = true;
}

function transfererPoids(g, v, gSource, vSource, numero) {
  const os = gSource.userData.maillage.skeleton?.bones;
  if (!os || !g.attributes.skinIndex || !gSource.attributes.skinIndex) return;
  const si = gSource.attributes.skinIndex.array, sw = gSource.attributes.skinWeight.array;
  const di = g.attributes.skinIndex.array, dw = g.attributes.skinWeight.array;
  const idx = [], pds = [];
  for (let k = 0; k < 4; k++) {
    const w = sw[vSource * 4 + k];
    if (!w) continue;
    const n = numero.get(os[si[vSource * 4 + k]].name);
    if (n === undefined) return; // os absent de ce vêtement : on laisse
    idx.push(n); pds.push(w);
  }
  if (!idx.length) return;
  for (let k = 0; k < 4; k++) { di[v * 4 + k] = idx[k] || 0; dw[v * 4 + k] = pds[k] || 0; }
  g.attributes.skinIndex.needsUpdate = g.attributes.skinWeight.needsUpdate = true;
}
