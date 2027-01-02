/* Les lieux qu'on aperçoit depuis les routes réalistes : un moulin, un hameau, un feu de berger, une vieille tour.
   Ils sont choisis avant les arbres, pour que la forêt leur laisse la place (libre, dans decor.js). Modèles : tresors.js. */
import { T } from './formes.js';
import { tresor } from './tresors.js';
/* Un lieu : z = distance au chemin, r = place à laisser, l = [modèle, taille en mètres, dx, dz, tour sur lui-même, teinte]. Le premier est le plus grand. */
const PIERRE = '#a09a8e', BOIS = '#c4b49c';
const LIEUX = {
  moulin: { z: 27, r: 6.5, l: [['moulin', 12, 0, 0, .25, '#bdb4a4'], ['bois', 1.1, 3.9, 4.3, .4, BOIS], ['bois', 1, 5, 3.9, 2, BOIS]] },
  hameau: { z: 15, r: 6.5, l: [['maison', 9, 0, 0, -.35, '#c2b6a2'], ['bois', 1.1, 5, 2.4, 1, BOIS], ['bougain', 2.6, -5.6, 1.6, .5, '#b8b4a0']] },
  tonnelle: { z: 8, r: 2.6, l: [['bougain', 3.2, 0, 0, .35, '#bcb8a4'], ['bois', .95, 2.4, .5, .8, BOIS]] },
  berger: { z: 6.4, r: 2.4, l: [['marmite', 2.3, 0, 0, .2, '#a8a096'], ['bois', .9, 1.9, -.7, 2.2, BOIS]] },
  tir: { z: 7.5, r: 2.2, l: [['cible', 1.9, 0, 0, .5, '#c8c0b0'], ['bois', .9, -1.7, -.6, .3, BOIS]] },
  tour: { z: 29, r: 5.5, l: [['tour', 14, 0, 0, .4, '#a8a49c'], ['rochers', 3, 4.6, 3, 1, PIERRE]] },
  chaos: { z: 8.5, r: 3.4, l: [['rochers', 4.2, 0, 0, .4, PIERRE], ['rochers', 2.2, 3.2, .9, 2.4, PIERRE], ['rochers', 1.3, -2.7, 1.2, 4, PIERRE]] },
  carriere: { z: 7, r: 3, l: [['rochers', 3, 0, 0, 2.2, PIERRE], ['pioche', 1.25, 1.9, .9, .3, BOIS], ['bois', .95, 2.9, -.2, 1, BOIS]] },
  guet: { z: 7.6, r: 2.6, l: [['tour', 8.5, 0, 0, .4, '#b4aea2'], ['rochers', 1.9, 2.5, 1, 1, PIERRE], ['rochers', 1.2, -2.2, .8, 3, PIERRE]] },
  epave: { z: 6.2, r: 2, l: [['coffre', 1.5, 0, 0, .3, '#b0a494'], ['bois', .95, -1.9, .3, 1.4, BOIS], ['rochers', 1.2, 1.9, -.6, 1, PIERRE]] },
};
const ROUTES = {
  foret: ['tir', 'berger', 'hameau', 'chaos', 'tonnelle'], pre: ['hameau', 'tonnelle', 'moulin', 'berger'], cote: ['epave', 'guet', 'chaos', 'berger', 'tonnelle'], bles: ['moulin', 'tonnelle', 'hameau', 'berger', 'chaos', 'tir'],
  orage: ['tour', 'carriere', 'chaos', 'berger'], ravin: ['carriere', 'hameau', 'tir', 'chaos', 'berger'], col: ['chaos', 'berger', 'tour', 'carriere'], lac: ['epave', 'tour', 'chaos', 'berger']
};
/* Où ils seront : réguliers, jamais sur l'eau, un trou, un pont ou le camp */
export function choisir(D) {
  const l = ROUTES[D.p.decor], S = []; if (/^clairiere/.test(D.p.id)) return [{ x: D.p.fin + .3, z: -10.5, r: 3, L: { l: [] } }];      // la place du moulin
  if (!l) return S; let g = D.p.graine || 7; const r = () => (g = g * 16807 % 2147483647) / 2147483647; r();
  for (let x = 34, i = D.p.edition ? 0 : (D.p.graine || 0) % l.length; x < D.p.fin - 24; x += 50 + r() * 26, i++) { const L = LIEUX[l[i % l.length]]; for (let k = 0; k < 14; k++) { const X = x + k * 2, z = -L.z - r() * 1.5; if (X < D.p.fin - 20 && [-L.r, 0, L.r].every(d => D.libre(X + d, z))) { S.push({ x: X, z, r: L.r, L }); x = X; break; } } }
  return S;
}
/* Un arbre ne pousse ni dans un lieu, ni juste devant */
export const gene = (S, x, z, haut) => S.some(s => Math.hypot(x - s.x, z - s.z) < s.r * (haut ? 1.15 : .55) || haut && z < -2.6 && z > s.z && Math.abs(x - s.x) < s.r * (.35 + .45 * z / s.z));
export function poser(D) {
  const neige = D.d.neige ? new T.Color('#eef3f8') : null, mats = [], vifs = []; let clos = false;
  for (const s of D.sites) for (const [nom, t, dx, dz, a, c] of s.L.l) {
    const x = s.x + dx, z = s.z + dz, e = t * .24, y = Math.min(...[[0, 0], [-e, 0], [e, 0], [0, e], [0, -e]].map(([i, j]) => D.sol(x + i, z + j))) - .02 * t;
    tresor(nom, VEILLE).then(m => { if (clos) return m.material.dispose(); mats.push(m.material); if (VIT.includes(nom)) vifs.push(m.material); m.material.color.set(c); if (neige) m.material.color.lerp(neige, .6); placer(m, t, x, y, z, a); D.g.add(m); }).catch(() => {});
  }
  /* La nuit, les fenêtres et les braises ressortent */
  return { nuit(n) { for (const m of vifs) m.emissive.setScalar(VEILLE + n * .3); }, fermer() { clos = true; mats.forEach(m => m.dispose()); } };
}
const VEILLE = .04, VIT = ['maison', 'tour', 'marmite'], placer = (m, t, x, y, z, a) => { m.scale.setScalar(t); m.position.set(x, y, z); m.rotation.y = a; m.castShadow = m.receiveShadow = true; };
/* Un modèle posé dans un groupe déjà en place ; remplace : la forme calculée s'efface derrière lui, une fois qu'il est là */
export function habiller(g, nom, t, { x = 0, y = 0, z = 0, a = 0, c = BOIS, remplace = false } = {}, pret) {
  tresor(nom, VEILLE).then(m => { m.material.color.set(c); placer(m, t, x, y, z, a); if (remplace) g.geometry.setDrawRange(0, 0); g.add(m); if (pret) pret(); }).catch(() => {});
}
