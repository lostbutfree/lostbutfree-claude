/* Niamh, Aidan et la bande : des corps d'adulte, des habits de laine et de toile usée. */
import { T, Pate, ARGILE } from './formes.js';
const bou = new T.SphereGeometry(1, 14, 10), cone = new T.ConeGeometry(1, 1, 7);
/* La bande : des gens. L'animal est un surnom, qu'on reconnaît à la fourrure, aux couleurs et à la coiffe.
   p : peau, c : cheveux, b : barbe (0 à 1), v : veste, f : fourrure du col, k : coiffe et sa couleur, l : carrure */
export const GENS = {
  tito: { p: '#b98a68', c: '#2b201a', b: .55, v: '#23504a', f: '#4a4136', k: ['casque', '#9a5420'], l: 1 }, renard: { p: '#c29672', c: '#6e3016', b: .8, v: '#39434a', f: '#9a4a22', k: null, l: .97 },
  hibou: { p: '#a47a5a', c: '#57504a', b: 0, v: '#4b4a36', f: '#6a4f38', k: ['capuche', '#54432f'], l: .94 }, ours: { p: '#ab7f60', c: '#2e1f16', b: 1, v: '#4e2b23', f: '#3f2b1e', k: ['bonnet', '#4a4a3c'], l: 1.16 },
  cerf: { p: '#b58662', c: '#5a3b24', b: .35, v: '#3e4a3f', f: '#80583a', k: ['chapeau', '#4a3422'], l: 1.04 }, grenouille: { p: '#8f6446', c: '#1d1613', b: 0, v: '#4c5a2e', f: '#3b4426', k: ['capuche', '#4c5a2e'], l: .92 },
  raton: { p: '#bd9274', c: '#3b3c40', b: .45, v: '#55544f', f: '#6a6b70', k: ['bonnet', '#33343a'], l: .98 }, herisson: { p: '#9a6f50', c: '#44301f', b: .7, v: '#3d4656', f: '#5b4632', k: null, l: 1.02 },
  loutre: { p: '#7c543a', c: '#1b1411', b: 0, v: '#5c4634', f: '#4a3628', k: null, l: .93 }, abeille: { p: '#b88c6a', c: '#7a5a30', b: 0, v: '#7a6430', f: '#36302a', k: ['chapeau', '#9a8350'], l: .92 }
};
const TOILE = '#3a352f', CUIR = '#3d2a1e', LAINE = '#8a7f6c', ACIER = '#6d7376';
const mesh = p => { const m = new T.Mesh(p.fin(), ARGILE); m.castShadow = m.receiveShadow = true; return m; };
/* Un membre : deux tubes et une articulation */
const membre = (p, a, b, c, r, k1, k2 = k1) => p.barre(a, b, r, k1, r * .86, 8).poser(bou, k1, b, [0, 0, 0], r * .92).barre(b, c, r * .84, k2, r * .66, 8);
const OUTILS = {
  hache: p => p.barre([.3, .05, .34], [.3, .95, .24], .022, '#6b4f37', .02, 6).poser(new T.BoxGeometry(.03, .13, .2), ACIER, [.3, .9, .32]),
  beche: p => p.barre([.3, .2, .34], [.3, 1.15, .2], .02, '#6b4f37', .02, 6).poser(new T.BoxGeometry(.17, .24, .02), ACIER, [.3, .12, .36], [-.14, 0, 0]),
  baton: p => p.barre([.32, 0, .3], [.3, 1.6, .2], .024, '#5b4632', .016, 6),
  lanterne: p => p.barre([.3, .82, .28], [.3, .72, .28], .005, ACIER, .005, 4).poser(new T.CylinderGeometry(.05, .05, .14, 9), '#d9802c', [.3, .63, .28], [0, 0, 0], 1, .75).poser(new T.CylinderGeometry(.075, .08, .04, 9), '#2c2a28', [.3, .54, .28]).poser(new T.CylinderGeometry(.03, .08, .05, 9), '#2c2a28', [.3, .725, .28]),
  panier: p => p.poser(new T.CylinderGeometry(.19, .14, .2, 10), '#6e5639', [0, .62, .36])
};
/* pose : « sol » assis par terre, « banc » assis sur un tronc, « debout » au travail. t : la tête, y : sa hauteur. */
export function assis(modeles, n, pose = 'sol', outil = null) {
  const { p: c, v, f, l } = GENS[n] || GENS.tito, g = new T.Group(), p = new Pate(), t = new T.Mesh(modeles[n], ARGILE), D = pose === 'debout', h = D ? .66 : .13, cou = h + .47, av = D ? .03 : .07;
  for (const s of [-1, 1]) {
    const [G, P] = { sol: [[s * .15, .42, .24], [s * .15, .07, .44]], banc: [[s * .13, .15, .34], [s * .14, -.24, .4]], debout: [[s * .11, .36, .05], [s * .12, .07, 0]] }[pose]; membre(p, [s * .09, h, 0], G, P, .082, TOILE).poser(bou, CUIR, [P[0], P[1] - .01, P[2] + .05], [0, 0, 0], [.062, .06, .115]).barre([P[0], P[1] + .02, P[2]], [P[0], P[1] + .12, P[2] - (D ? 0 : .03)], .066, CUIR, .07, 8);
    const main = D ? [s * .2, outil === 'panier' ? .6 : .82, .28] : [s * .15, h + .32, .3]; if (D && outil && outil !== 'panier' && s > 0) main[0] = .3; membre(p, [s * .17, cou - .05, av], [s * .26, h + .22, .05 + av], main, .06, v).poser(bou, c, main, [0, 0, 0], .05);
  }
  p.poser(new T.CylinderGeometry(.15, .185, .5, 12), v, [0, h + .22, av / 2], [av, 0, 0], [1.08, 1, .78]).poser(bou, v, [0, cou - .05, av], [0, 0, 0], [.19, .1, .135]).poser(new T.CylinderGeometry(.185, .2, .07, 12), CUIR, [0, h + .04, 0], [0, 0, 0], [1, 1, .8]);
  p.poser(new T.TorusGeometry(.115, .05, 7, 16), f, [0, cou + .005, av], [Math.PI / 2, 0, 0], [1.1, 1, 1]); for (let i = 0; i < 34; i++) { const a = i * 2.4, e = (i % 3 - 1) * .03; p.poser(cone, new T.Color(f).multiplyScalar(.75 + (i * 7 % 5) * .11).getStyle(), [Math.cos(a) * .15, cou - .005 + e, av + Math.sin(a) * .14], [Math.sin(a) * 2.3, 0, -Math.cos(a) * 2.3], [.03, .085, .03]); } p.barre([-.14, cou - .02, av + .1], [.15, h + .1, .15], .016, CUIR, .016, 5);
  if (outil) OUTILS[outil](p); g.add(mesh(p), t); t.castShadow = t.receiveShadow = true; t.scale.setScalar(.4); const y = cou + .165; t.position.set(0, y, av + .01); g.children[0].scale.set(l, 1, l); return { g, t, y };
}
/* Un visage d'adulte : front, mâchoire, nez, arcades. Les oreilles en pointe sont pour les elfes. */
function tete({ p: peau, c: ch, b: barbe = 0, k, oeil = '#3a2a1c', elfe, nattes }) {
  const p = new Pate(), fonce = new T.Color(ch).multiplyScalar(.7).getStyle(); p.poser(bou, peau, [0, .03, 0], [0, 0, 0], [.205, .27, .235]).poser(bou, peau, [0, -.13, .06], [0, 0, 0], [.14, .15, .155]).poser(cone, peau, [0, -.035, .235], [-.3, 0, 0], [.034, .14, .055]).poser(bou, peau, [0, -.09, .25], [0, 0, 0], [.034, .024, .026]).poser(bou, '#6b3a30', [0, -.165, .2], [0, 0, 0], [.05, .01, .014]).barre([0, -.12, -.02], [0, -.42, -.04], .1, peau, .11, 9);
  for (const s of [-1, 1]) { if (elfe) p.poser(cone, peau, [s * .27, .04, -.03], [0, 0, -s * 1.05], [.045, .24, .03]); else p.poser(bou, peau, [s * .208, -.01, -.02], [0, 0, 0], [.022, .055, .036]); p.poser(bou, '#c9c2b2', [s * .083, .015, .207], [0, s * .3, 0], [.03, .015, .016]).poser(bou, oeil, [s * .083, .015, .219], [0, 0, 0], [.013, .015, .008]).poser(bou, '#0e0b0a', [s * .083, .015, .225], [0, 0, 0], .007).poser(bou, peau, [s * .085, .05, .2], [.3, s * .35, 0], [.06, .02, .03]).poser(bou, fonce, [s * .09, .063, .215], [0, s * .3, -s * .1], [.05, .012, .016]).poser(bou, peau, [s * .1, -.055, .135], [0, 0, 0], [.065, .06, .062]); }
  p.poser(bou, ch, [0, .1, -.05], [0, 0, 0], [.228, .25, .235]).poser(bou, ch, [0, -.08, -.1], [0, 0, 0], [.2, .2, .15]); for (let i = 0; i < 9; i++) { const a = (i - 4) / 4; p.poser(cone, i % 2 ? ch : fonce, [a * .17, .215 - Math.abs(a) * .1, .15 - Math.abs(a) * .09], [Math.PI - .7, 0, -a * .8], [.05, .13, .03]); }
  if (barbe) { p.poser(bou, ch, [0, -.215 - barbe * .03, .1], [0, 0, 0], [.15, .08 + barbe * .08, .125]).poser(bou, ch, [0, -.135, .21], [0, 0, 0], [.075, .017, .025]); for (const s of [-1, 1]) p.poser(bou, ch, [s * .15, -.12, .07], [0, 0, 0], [.05, .13, .1]); for (let i = 0; i < 6 * barbe; i++) p.poser(cone, i % 2 ? ch : fonce, [(i - 2.5) * .042, -.31 - barbe * .07, .13], [Math.PI - .2, 0, 0], [.035, .14 * barbe, .04]); }
  const [coiffe, K] = k || [];
  if (coiffe === 'capuche') p.poser(new T.SphereGeometry(1, 16, 12, Math.PI * .8, Math.PI * 1.4), K, [0, .05, -.04], [-.15, 0, 0], [.285, .345, .315]).poser(bou, K, [0, -.27, -.06], [0, 0, 0], [.24, .13, .21]).poser(cone, K, [0, .17, -.32], [-2, 0, 0], [.11, .2, .1]);
  if (coiffe === 'bonnet') p.poser(new T.SphereGeometry(1, 14, 8, 0, 6.2832, 0, Math.PI / 2), K, [0, .11, -.02], [-.12, 0, 0], [.25, .27, .265]).poser(new T.TorusGeometry(.235, .036, 7, 18), K, [0, .115, -.02], [Math.PI / 2 - .12, 0, 0], [1, 1.07, 1.3]);
  if (coiffe === 'chapeau') p.poser(new T.CylinderGeometry(.43, .45, .018, 18), K, [0, .15, -.02], [-.06, 0, .03], [1, 1, .95]).poser(new T.CylinderGeometry(.18, .235, .21, 14), K, [0, .25, -.02], [-.06, 0, 0], [1, 1, 1.08]).poser(new T.CylinderGeometry(.238, .24, .04, 14), '#2a1f17', [0, .175, -.02], [-.06, 0, 0], [1, 1, 1.08]);
  if (coiffe === 'casque') { p.poser(new T.SphereGeometry(1, 16, 8, 0, 6.2832, 0, Math.PI / 2), K, [0, .1, -.03], [-.1, 0, 0], [.255, .255, .3]).poser(new T.TorusGeometry(.245, .02, 6, 20), '#1d1b19', [0, .105, -.03], [Math.PI / 2 - .1, 0, 0], [1, 1.17, 1]); for (const x of [-.11, 0, .11]) p.poser(new T.BoxGeometry(.035, .03, .34), '#1d1b19', [x, .335 - Math.abs(x) * .35, -.03], [-.1, 0, 0]); for (const s of [-1, 1]) p.barre([s * .225, .08, 0], [s * .08, -.27, .08], .01, '#1d1b19', .01, 4); }
  if (nattes) for (const s of [-1, 1]) { p.poser(bou, ch, [s * .18, -.1, -.03], [0, 0, 0], [.065, .23, .11]); for (let i = 0; i < 8; i++) p.poser(bou, i === 7 ? '#6b5636' : i % 2 ? ch : fonce, [s * (.19 - i * .004), -.3 - i * .055, .06 + i * .008], [0, 0, 0], [.034, .038, .034]); }
  return p;
}
export const visages = () => Object.fromEntries(Object.entries(GENS).map(([n, q]) => [n, tete({ ...q, nattes: n === 'loutre' }).fin()]));
function elfe(o, debout) {
  const g = new T.Group(), c = new Pate(), h = debout ? .84 : .14, cou = h + .52;
  for (const s of [-1, 1]) { const G = debout ? [s * .11, .44, .04] : [s * .17, .47, .27], P = debout ? [s * .12, .07, 0] : [s * .17, .07, .48]; membre(c, [s * .1, h, 0], G, P, .085, o.jambe).poser(bou, CUIR, [P[0], .05, P[2] + .05], [0, 0, 0], [.066, .06, .13]).barre([P[0], .05, P[2]], [P[0], .3, P[2] - (debout ? 0 : .09)], .066, CUIR, .08, 8); }
  c.poser(new T.CylinderGeometry(.155, .2, .56, 12), o.habit, [0, h + .25, 0], [0, 0, 0], [1.1, 1, .78]).poser(new T.CylinderGeometry(.205, .215, .06, 12), CUIR, [0, h + .08, 0], [0, 0, 0], [1.05, 1, .8]).poser(new T.BoxGeometry(.06, .06, .02), '#8a7340', [0, h + .08, .175]).barre([0, cou - .04, 0], [0, cou + .1, .01], .062, o.peau, .058, 8).poser(new T.TorusGeometry(.13, .06, 7, 16), o.bord, [0, cou - .01, 0], [Math.PI / 2, 0, 0], [1.1, 1, 1]);
  if (debout) { c.poser(new T.CylinderGeometry(.2, .29, .42, 14, 1, true), o.habit, [0, h - .14, 0], [0, 0, 0], [1, 1, .8]); for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + i / 9.6), x = Math.cos(a), z = Math.sin(a); c.barre([x * .17, cou, z * .13], [x * .36, .2 + (i * 7 % 4) * .05, z * .3 - .04], .07, i % 2 ? o.bord : o.cape, .1, 6); } } else c.poser(new T.CylinderGeometry(.17, .33, .5, 12, 1, true, Math.PI * .6, Math.PI * 1.8), o.cape, [0, h + .2, -.04]);
  const t = mesh(tete(o)), bras = s => { const b = new T.Group(), q = new Pate(); membre(q, [0, 0, 0], [s * .03, -.26, -.02], [s * .02, -.48, .07], .06, o.habit).poser(bou, o.peau, [s * .02, -.52, .085], [0, 0, 0], [.04, .055, .045]).poser(new T.CylinderGeometry(.05, .058, .1, 8), CUIR, [s * .02, -.43, .05]); b.add(mesh(q)); b.position.set(s * .2, cou - .05, 0); g.add(b); return b; };
  const y = cou + .19; t.position.set(0, y, .02); t.scale.setScalar(.47); g.add(mesh(c), t); return { g, t, y, d: bras(1), b: bras(-1), phase: debout ? 0 : 2, debout };
}
export const niamh = () => elfe({ p: '#b9a68a', peau: '#b9a68a', c: '#26452f', oeil: '#b5802a', elfe: true, nattes: true, habit: '#4b3a2b', bord: '#57513a', cape: '#39402c', jambe: '#33352a' }, true);
export const aidan = () => elfe({ p: '#b58a68', peau: '#b58a68', c: '#5f2a18', b: .3, oeil: '#7a5426', elfe: true, k: ['capuche', '#7a5026'], cape: '#694521', habit: '#5b4028', bord: '#7a5026', jambe: '#2e3134' }, false);
/* salut : 1 quand elle fait signe */
export function animer(e, t, salut = 0) { const u = t + e.phase; e.t.rotation.z = Math.sin(u * .9) * .03; e.t.rotation.y = Math.sin(u * .45) * .22; e.t.position.y = e.y + Math.sin(u * 1.6) * .005; e.d.rotation.z = .1 + salut * (2.35 + Math.sin(u * 6) * .18); e.b.rotation.z = -.1; e.b.rotation.x = e.debout ? Math.sin(u * .8) * .05 : -.75; if (!e.debout) e.d.rotation.x = -.75 * (1 - salut); }
