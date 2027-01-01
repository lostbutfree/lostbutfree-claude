/* Niamh et Aidan en pâte à modeler, et les petits personnages assis du camp. */
import { T, Pate, ARGILE } from './formes.js';
const bou = new T.SphereGeometry(1, 14, 10), cone = new T.ConeGeometry(1, 1, 7);
const TEINTE = { renard: '#e5661f', hibou: '#8a5d3b', ours: '#8a5a3c', cerf: '#b8743f', grenouille: '#7cb34a', raton: '#8f949c', herisson: '#8f6544', loutre: '#7d5236', abeille: '#ffc233', tito: '#1f8a7a' };
const mesh = p => { const m = new T.Mesh(p.fin(), ARGILE); m.castShadow = true; return m; };
/* Une tête de copain sur un petit corps assis. t : la tête, pour la faire bouger. */
export function assis(modeles, n) {
  const c = TEINTE[n], g = new T.Group(), t = new T.Mesh(modeles[n], ARGILE);
  g.add(mesh(new Pate().poser(bou, c, [0, .27, 0], [0, 0, 0], [.25, .3, .22]).poser(bou, '#f8ecd6', [0, .25, .09], [0, 0, 0], [.17, .22, .16]).poser(bou, c, [-.12, .05, .17], [0, 0, 0], [.08, .06, .13]).poser(bou, c, [.12, .05, .17], [0, 0, 0], [.08, .06, .13])), t); t.castShadow = true; t.scale.setScalar(.36); t.position.y = .78; return { g, t };
}
function tete({ peau, cheveux, fonce, oeil, capuche, taches }) {
  const p = new Pate(); p.poser(bou, peau, [0, 0, 0], [0, 0, 0], [.27, .28, .25]);
  for (const s of [-1, 1]) {
    p.poser(cone, peau, [s * .36, .01, -.02], [0, 0, -s * 1.35], [.06, .3, .035]).poser(bou, '#fffdf4', [s * .105, -.01, .225], [0, s * .3, 0], [.062, .07, .03]).poser(bou, oeil, [s * .102, -.012, .246], [0, s * .3, 0], [.04, .052, .02]).poser(bou, '#1d1512', [s * .1, -.012, .262], [0, 0, 0], [.018, .036, .008]).poser(bou, '#ffffff', [s * .1 + .016, .012, .268], [0, 0, 0], .01).poser(bou, '#e88a78', [s * .17, -.1, .19], [0, s * .6, 0], [.04, .022, .012]);
    if (taches) for (let i = 0; i < 3; i++) p.poser(bou, '#a8623a', [s * (.1 + i * .032), -.075 - (i % 2) * .02, .238 - i * .012], [0, 0, 0], .008);
  }
  p.poser(bou, '#a4493f', [0, -.13, .232], [0, 0, 0], [.035, .01, .01]).poser(bou, peau, [0, -.06, .252], [0, 0, 0], [.018, .018, .018]);
  p.poser(bou, cheveux, [0, .075, -.045], [0, 0, 0], [.3, .27, .27]);
  for (let i = 0; i < 9; i++) { const a = (i - 4) / 4; p.poser(cone, i % 2 ? cheveux : fonce, [a * .24, .16 - Math.abs(a) * .09, .215 - Math.abs(a) * .1], [Math.PI - .25, 0, -a * .35], [.06, .2, .035]); }   // la frange
  if (capuche) {                                       // Aidan : capuche orange à deux gros boutons, mèches en bataille
    for (let i = 0; i < 7; i++) { const a = (i - 3) / 3; p.poser(cone, i % 2 ? cheveux : fonce, [a * .25, .25 - Math.abs(a) * .2, .17], [.5, 0, -a * 1.5], [.07, .22, .05]); }
    p.poser(bou, capuche, [0, .07, -.12], [0, 0, 0], [.37, .38, .31]).poser(new T.TorusGeometry(.325, .045, 8, 24), capuche, [0, .05, .02], [-.1, 0, 0], [1, 1.1, 1]); for (const s of [-1, 1]) p.poser(bou, '#2a1a16', [s * .13, .4, .1], [0, 0, 0], [.065, .075, .05]).poser(bou, '#fff3d6', [s * .13 + .02, .425, .145], [0, 0, 0], .014).poser(cone, capuche, [s * .2, .47, -.06], [0, 0, -s * .3], [.07, .12, .07]);
  } else for (const s of [-1, 1]) { p.poser(bou, cheveux, [s * .24, -.06, -.02], [0, 0, 0], [.085, .2, .13]); for (let i = 0; i < 4; i++) p.poser(bou, i === 3 ? '#e0b04a' : i % 2 ? cheveux : fonce, [s * .245, -.2 - i * .062, .09], [0, 0, 0], [.042, .04, .042]); }   // Niamh : deux petites tresses
  return p;
}
function elfe(o, debout) {
  const g = new T.Group(), c = new Pate(), h = debout ? .5 : 0;
  c.poser(new T.ConeGeometry(.3, .62, 14), o.habit, [0, h + .3, 0]).poser(new T.TorusGeometry(.13, .055, 7, 16), o.bord, [0, h + .55, .01], [Math.PI / 2, 0, 0]).poser(bou, '#f0c04a', [0, h + .47, .13], [0, 0, 0], .028);
  for (const s of [-1, 1]) if (debout) c.barre([s * .1, h + .08, 0], [s * .1, .06, 0], .055, o.jambe).poser(bou, '#5b3a26', [s * .1, .05, .05], [0, 0, 0], [.075, .055, .13]); else c.poser(bou, o.jambe, [s * .14, .08, .2], [0, 0, 0], [.08, .07, .17]).poser(bou, '#5b3a26', [s * .15, .08, .38], [0, 0, 0], [.07, .085, .06]);
  const t = mesh(tete(o)), bras = s => { const b = new T.Group(); b.add(mesh(new Pate().barre([0, 0, 0], [0, -.27, .03], .05, o.habit, .058).poser(bou, o.peau, [0, -.31, .035], [0, 0, 0], .05))); b.position.set(s * .17, h + .5, 0); b.rotation.z = s * .5; g.add(b); return b; };
  t.position.y = h + .84; t.scale.setScalar(1.12); g.add(mesh(c), t); return { g, t, y: h + .84, d: bras(1), b: bras(-1), phase: debout ? 0 : 2 };
}
export const niamh = () => elfe({ peau: '#9fd68a', cheveux: '#1f7a4c', fonce: '#17603c', oeil: '#e09a2a', habit: '#6b4a33', bord: '#8a6244', jambe: '#3f6a3e' }, true);
export const aidan = () => elfe({ peau: '#e8ab7e', cheveux: '#9a3a1e', fonce: '#7a2a16', oeil: '#f0942a', capuche: '#e8952a', habit: '#e8952a', bord: '#c9761a', jambe: '#3a4046', taches: true }, false);
/* salut : 1 quand elle fait signe */
export function animer(e, t, salut = 0) { const u = t + e.phase; e.t.rotation.z = Math.sin(u * 1.3) * .07; e.t.rotation.y = Math.sin(u * .7) * .16; e.t.position.y = e.y + Math.sin(u * 2) * .012; e.d.rotation.z = .5 + salut * (2 + Math.sin(u * 9) * .35); e.b.rotation.x = -.5 + Math.sin(u * 1.1) * .12; }
