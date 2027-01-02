/* Niamh, Aidan et la bande : de vrais corps humains (humain.js), posés assis, debout ou un outil en main. */
import { T, Pate, ARGILE } from './formes.js';
import { Humain } from './humain.js';
const ACIER = '#6d7376', GRAND = 1.06;
const mesh = p => { const o = new T.Mesh(p.fin(), ARGILE); o.castShadow = o.receiveShadow = true; return o; };
const OUTILS = {
  /* Les deux qui se manient à deux mains : l'origine est au bout du manche, la tête tout en haut */
  hache: p => p.barre([0, 0, 0], [0, .78, 0], .017, '#6b4f37', .015, 7).poser(new T.BoxGeometry(.026, .1, .17), ACIER, [0, .73, .05]).poser(new T.BoxGeometry(.012, .13, .03), '#9aa0a2', [0, .73, .145]),
  beche: p => p.barre([0, 0, 0], [0, 1.0, 0], .016, '#6b4f37', .016, 7).barre([-.05, 0, 0], [.05, 0, 0], .014, '#6b4f37', .014, 6).poser(new T.BoxGeometry(.16, .25, .016), ACIER, [0, 1.1, 0], [.06, 0, 0]),
  baton: p => p.barre([.32, 0, .3], [.3, 1.6, .2], .024, '#5b4632', .016, 6),
  lanterne: p => p.barre([.3, .82, .28], [.3, .72, .28], .005, ACIER, .005, 4).poser(new T.CylinderGeometry(.05, .05, .14, 9), '#d9802c', [.3, .63, .28], [0, 0, 0], 1, .75).poser(new T.CylinderGeometry(.075, .08, .04, 9), '#2c2a28', [.3, .54, .28]).poser(new T.CylinderGeometry(.03, .08, .05, 9), '#2c2a28', [.3, .725, .28]),
  panier: p => p.poser(new T.CylinderGeometry(.19, .14, .2, 10), '#6e5639', [0, .62, .36])
};
/* Les poses. s vaut 1 à gauche de la personne, -1 à droite ; R : où sont ses os quand elle se tient droite */
const deux = f => ({ g: f(1), d: f(-1) });
export const POSES = {
  debout: (R, outil) => { const H = R.bassin.y, p = deux(s => [s * R.pied_g.x * .62, R.pied_g.y, s > 0 ? .03 : -.03]), m = deux(s => outil === 'panier' ? [s * .17, .7, .22] : outil && s > 0 && outil !== 'hache' && outil !== 'beche' ? [.28, .84, .2] : [s * (R.bras_g.x + .085), H - .03, .05]); return { bassin: [0, H - .012, 0], penche: .02, dos: .02, cou: -.04, pg: p.g, pd: p.d, g: m.g, d: m.d, gg: [.1, 0, 1], gd: [-.1, 0, 1] }; },
  sol: R => { const p = deux(s => [s * .15, R.pied_g.y, .47]), m = deux(s => [s * .17, .385, .35]); return { bassin: [0, .1, -.02], penche: -.1, dos: .2, torse: .16, cou: -.2, pg: p.g, pd: p.d, g: m.g, d: m.d, gg: [.25, 1, .3], gd: [-.25, 1, .3], cg: [.8, -.6, -.2], cd: [-.8, -.6, -.2] }; },
  banc: R => { const p = deux(s => [s * .13, R.pied_g.y - .3, s > 0 ? .36 : .3]), m = deux(s => [s * .1, .2, .33]); return { bassin: [0, .1, 0], penche: .05, dos: .2, torse: .18, cou: -.3, pg: p.g, pd: p.d, g: m.g, d: m.d, gg: [.2, 1, .6], gd: [-.2, 1, .6], cg: [.8, -.5, -.3], cd: [-.8, -.5, -.3] }; }
};
/* Une personne déjà prête et rangée sert à nouveau : la clairière se redessine souvent */
const REMISE = new Map();
/* pres : tout le détail, pour les portraits et le camp vu de près */
export function assis(n, pose = 'sol', outil = null, pres = false) {
  const k = [n, pose, outil, pres].join(); if (!REMISE.has(k)) REMISE.set(k, []); const l = REMISE.get(k); let q = l.find(q => { let r = q.g; while (r.parent) r = r.parent; return !r.isScene; });
  if (!q) { const h = new Humain(n, !pres), g = new T.Group(); h.g.scale.setScalar(GRAND); g.add(h.g); const o = outil && mesh(OUTILS[outil](new Pate())); if (o) g.add(o); q = { g, h, o, outil, t: h.o.tete, y: 0 }; l.push(q); }
  q.h.poser(POSES[pose](q.h.R, outil)); q.y = q.h.ou('tete', new T.Vector3()).y * GRAND + .085; q.g.position.set(0, 0, 0); q.g.rotation.set(0, 0, 0); q.g.scale.setScalar(1); q.g.visible = true; if (outil === 'hache' || outil === 'beche') manier(q, .3); return q;
}
/* Un coup de hache ou de bêche. k : 0 levé, 1 en bas. Les deux mains suivent le manche. */
const HAUT = new T.Vector3(0, 1, 0), u = new T.Vector3(), lerp = (a, b, k) => a + (b - a) * k;
export function manier(q, k) {
  const R = q.h.R, H = R.bassin.y, pelle = q.outil === 'beche', f = pelle ? -1.2 : lerp(1.95, -.42, k), y = pelle ? lerp(1.13, .95, k) : lerp(1.02, .8, k), z = pelle ? lerp(.17, .2, k) : lerp(.16, .34, k), x = pelle ? 0 : lerp(-.1, -.02, k), b = [x, y, z]; u.set(pelle ? 0 : lerp(.12, 0, k), Math.sin(f), Math.cos(f)).normalize();
  const main = (d, s) => [b[0] + u.x * d + s * .012, b[1] + u.y * d - .02, b[2] + u.z * d - .05], p = pelle ? .1 + .25 * k : -.04 + .34 * k;
  q.h.poser({ bassin: [0, H - .02 - .05 * k, -.02 * k], penche: p * .5, dos: p * .8, torse: p * 1.1, cou: p * .6, tete: [pelle ? .3 : .12, 0, 0], pg: [.15, R.pied_g.y, .17], pd: [-.13, R.pied_g.y, -.1], gg: [.25, 0, 1], gd: [-.25, 0, 1], g: main(pelle ? .4 : .34, 1), d: main(.05, -1), cg: [1, -.5, -.3], cd: [-1, -.4, -.3] });
  q.o.position.set(...b).multiplyScalar(GRAND); q.o.scale.setScalar(GRAND); q.o.quaternion.setFromUnitVectors(HAUT, u);
}
/* Le rythme : on lève sans se presser, ça tombe d'un coup */
export const coup = t => { const s = t - Math.floor(t), d = x => x * x * (3 - 2 * x); return s < .62 ? 1 - d(s / .62) : s < .76 ? ((s - .62) / .14) ** 2 : 1; };
function elfe(n, debout) { const h = new Humain(n, true), p = POSES[debout ? 'debout' : 'sol'](h.R); h.poser(p); return { g: h.g, h, p, phase: debout ? 0 : 2, debout }; }
export const niamh = () => elfe('niamh', true), aidan = () => elfe('aidan', false);
/* salut : 1 quand elle fait signe */
export function animer(e, t, salut = 0) {
  const u = t + e.phase, p = e.p, r = Math.sin(u * 1.5) * .012, k = salut * salut * (3 - 2 * salut), R = e.h.R, l = (a, b) => a + (b - a) * k; e.h.poser({ ...p, torse: (p.torse ?? p.dos) + r, tete: [Math.sin(u * .7) * .03, Math.sin(u * .45) * .3, Math.sin(u * .9) * .03], g: [l(p.g[0], R.bras_g.x + .17 + Math.sin(u * 6) * .05 * k), l(p.g[1], e.h.ou('bras_g', new T.Vector3()).y + .33), l(p.g[2], .1)], cg: [l((p.cg || [.6])[0], 1), l((p.cg || [0, -.5])[1], -.5), l((p.cg || [0, 0, -.6])[2], -.1)] });
}
