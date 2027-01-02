/* Niamh, Aidan et la bande : de vrais corps humains (humain.js), posés assis, debout ou un outil en main. */
import { T, Pate, ARGILE } from './formes.js';
import { Humain } from './humain.js';
const ACIER = '#6d7376', GRAND = 1.06;
const OUTILS = {
  /* Les deux qui se manient à deux mains : l'origine est au bout du manche, la tête tout en haut */
  hache: p => p.barre([0, 0, 0], [0, .78, 0], .017, '#6b4f37', .015, 7).poser(new T.BoxGeometry(.026, .1, .17), ACIER, [0, .73, .05]).poser(new T.BoxGeometry(.012, .13, .03), '#9aa0a2', [0, .73, .145]),
  beche: p => p.barre([0, 0, 0], [0, 1.0, 0], .016, '#6b4f37', .016, 7).barre([-.05, 0, 0], [.05, 0, 0], .014, '#6b4f37', .014, 6).poser(new T.BoxGeometry(.16, .25, .016), ACIER, [0, 1.1, 0], [.06, 0, 0]),
  baton: p => p.barre([.32, 0, .3], [.3, 1.6, .2], .024, '#5b4632', .016, 6),
  lanterne: p => p.barre([.3, .82, .28], [.3, .72, .28], .005, ACIER, .005, 4).poser(new T.CylinderGeometry(.05, .05, .14, 9), '#d9802c', [.3, .63, .28], [0, 0, 0], 1, .75).poser(new T.CylinderGeometry(.075, .08, .04, 9), '#2c2a28', [.3, .54, .28]).poser(new T.CylinderGeometry(.03, .08, .05, 9), '#2c2a28', [.3, .725, .28]),
  panier: p => p.poser(new T.CylinderGeometry(.19, .14, .2, 10), '#6e5639', [0, .62, .36]),
  canne: p => p.barre([0, 0, 0], [0, 1.1, 0], .014, '#5b4632', .01, 6).barre([0, 1.1, 0], [0, 2.3, 0], .01, '#6b5138', .004, 5).barre([0, 2.3, 0], [0, 2.1, 1.1], .0025, '#cfc9b8', .0025, 3),
  buche: p => p.barre([0, 0, 0], [0, 1.15, 0], .085, '#57473a', .08, 9).barre([0, -.004, 0], [0, 0, 0], .074, '#a9885c', .074, 9).barre([0, 1.15, 0], [0, 1.154, 0], .07, '#a9885c', .07, 9),
  marteau: p => p.barre([0, 0, 0], [0, .3, 0], .013, '#6b4f37', .012, 6).poser(new T.BoxGeometry(.035, .04, .12), ACIER, [0, .3, 0]),
  louche: p => p.barre([0, -.42, 0], [0, .12, 0], .011, '#6b4f37', .011, 6)
};
/* Les poses. s vaut 1 à gauche de la personne, -1 à droite ; R : où sont ses os quand elle se tient droite */
const deux = f => ({ g: f(1), d: f(-1) });
export const POSES = {
  debout: (R, outil) => { const H = R.bassin.y, p = deux(s => [s * R.pied_g.x * .62, R.pied_g.y, s > 0 ? .03 : -.03]), m = deux(s => outil === 'panier' ? [s * .17, .7, .22] : outil && s > 0 && outil !== 'hache' && outil !== 'beche' ? [.28, .84, .2] : [s * (R.bras_g.x + .085), H - .03, .05]); return { bassin: [0, H - .012, 0], penche: .02, dos: .02, cou: -.04, pg: p.g, pd: p.d, g: m.g, d: m.d, gg: [.1, 0, 1], gd: [-.1, 0, 1] }; },
  sol: R => { const p = deux(s => [s * .15, R.pied_g.y, .47]), m = deux(s => [s * .17, .385, .35]); return { bassin: [0, .1, -.02], penche: -.1, dos: .2, torse: .16, cou: -.2, pg: p.g, pd: p.d, g: m.g, d: m.d, gg: [.25, 1, .3], gd: [-.25, 1, .3], cg: [.8, -.6, -.2], cd: [-.8, -.6, -.2] }; },
  banc: R => { const p = deux(s => [s * .13, R.pied_g.y - .3, s > 0 ? .36 : .3]), m = deux(s => [s * .1, .2, .33]); return { bassin: [0, .1, 0], penche: .05, dos: .2, torse: .18, cou: -.3, pg: p.g, pd: p.d, g: m.g, d: m.d, gg: [.2, 1, .6], gd: [-.2, 1, .6], cg: [.8, -.5, -.3], cd: [-.8, -.5, -.3] }; }
};
/* Une personne déjà prête et rangée sert à nouveau : la clairière se redessine souvent. Ses outils sont faits à la demande. */
const REMISE = new Map(), FORMES = new Map();
/* pres : tout le détail, pour les portraits et le camp vu de près */
export function assis(n, pose = 'sol', outil = null, pres = false) {
  const k = n + pres; if (!REMISE.has(k)) REMISE.set(k, []); const l = REMISE.get(k); let q = l.find(q => { let r = q.g; while (r.parent) r = r.parent; return !r.isScene; });
  if (!q) { const h = new Humain(n, !pres), g = new T.Group(); h.g.scale.setScalar(GRAND); g.add(h.g); q = { g, h, o: null, outil: null, tous: {}, t: h.o.tete, y: 0 }; l.push(q); }
  prendre(q, outil); q.p = complete(POSES[pose](q.h.R, outil)); q.de = null; q.geste = pose; q.h.poser(q.p); q.y = q.h.ou('tete', new T.Vector3()).y * GRAND + .085; q.g.position.set(0, 0, 0); q.g.rotation.set(0, 0, 0); q.g.scale.setScalar(1); q.g.visible = true; if (outil === 'hache' || outil === 'beche') manier(q, .3); return q;
}
/* L'outil en main : le bon se montre, les autres se cachent */
export function prendre(q, nom) {
  if (nom && !q.tous[nom]) { if (!FORMES.has(nom)) FORMES.set(nom, OUTILS[nom](new Pate()).fin()); const o = new T.Mesh(FORMES.get(nom), ARGILE); o.castShadow = o.receiveShadow = true; o.userData.partage = true; q.tous[nom] = o; q.g.add(o); } for (const k in q.tous) q.tous[k].visible = k === nom; q.o = nom ? q.tous[nom] : null; q.outil = nom; if (q.o) { q.o.position.set(0, 0, 0); q.o.quaternion.identity(); q.o.scale.setScalar(1); }
}
const HAUT = new T.Vector3(0, 1, 0), u = new T.Vector3(), lerp = (a, b, k) => a + (b - a) * k, doux = x => x * x * (3 - 2 * x);
/* Place le manche : b, le bout tenu ; u, vers où il pointe */
const tenir = (q, b) => { q.o.position.set(...b).multiplyScalar(GRAND); q.o.scale.setScalar(GRAND); q.o.quaternion.setFromUnitVectors(HAUT, u); };
/* Un coup de hache ou de bêche. k : 0 levé, 1 en bas. Les deux mains suivent le manche. */
function frappe(q, k) {
  const R = q.h.R, H = R.bassin.y, pelle = q.outil === 'beche', f = pelle ? -1.2 : lerp(1.95, -.42, k), y = pelle ? lerp(1.13, .95, k) : lerp(1.02, .8, k), z = pelle ? lerp(.17, .2, k) : lerp(.16, .34, k), x = pelle ? 0 : lerp(-.1, -.02, k), b = [x, y, z]; u.set(pelle ? 0 : lerp(.12, 0, k), Math.sin(f), Math.cos(f)).normalize();
  const main = (d, s) => [b[0] + u.x * d + s * .012, b[1] + u.y * d - .02, b[2] + u.z * d - .05], p = pelle ? .1 + .25 * k : -.04 + .34 * k; tenir(q, b);
  return { bassin: [0, H - .02 - .05 * k, -.02 * k], penche: p * .5, dos: p * .8, torse: p * 1.1, cou: p * .6, tete: [pelle ? .3 : .12, 0, 0], pg: [.15, R.pied_g.y, .17], pd: [-.13, R.pied_g.y, -.1], gg: [.25, 0, 1], gd: [-.25, 0, 1], g: main(pelle ? .4 : .34, 1), d: main(.05, -1), cg: [1, -.5, -.3], cd: [-1, -.4, -.3] };
}
export function manier(q, k) { q.p = frappe(q, k); q.h.poser(q.p); }

/* ---------- Bouger ---------- */
const DEFAUT = { penche: 0, dos: 0, cou: 0, tete: [0, 0, 0], cg: [.6, -.5, -.6], cd: [-.6, -.5, -.6], gg: [.15, 0, 1], gd: [-.15, 0, 1], ag: 0, ad: 0 };
const complete = p => ({ ...DEFAUT, torse: p.dos || 0, ...p }), mele = (a, b, k) => { const o = {}; for (const c in b) { const x = a[c] ?? b[c], y = b[c]; o[c] = Array.isArray(y) ? y.map((v, i) => lerp(x[i], v, k)) : lerp(x, y, k); } return o; };
const COTE = new T.Vector3(1, 0, 0), L = .32, APPUI = .6;
export const FOULEE = 2 * L / APPUI * GRAND;       // ce qu'on avance en un tour de jambes : le pied posé ne glisse pas
/* Ce qu'on porte en marchant : rien, un panier devant soi, un bâton, ou un manche sur l'épaule */
function porter(q, p, t) {
  const R = q.h.R, E = R.bras_d.y, o = q.outil; if (!o) return; if (o === 'panier') { p.g = [.17, .7, .22]; p.d = [-.17, .7, .22]; p.cg = [.8, -.5, -.5]; p.cd = [-.8, -.5, -.5]; return; }
  if (o === 'baton') { const k = Math.max(0, Math.sin(t * Math.PI * 2)); q.o.position.set(0, k * .07, k * .1); p.g = [.28, .84 + k * .07, .2 + k * .1]; return; }
  if (o === 'marteau' || o === 'louche') { q.o.position.set(p.d[0] * GRAND, p.d[1] * GRAND, p.d[2] * GRAND); q.o.rotation.x = 1.2; return; }
  const b = o === 'buche' ? [-.16, E + .06, .5] : [-.13, E - .3, .27], haut = o === 'buche' ? E + .13 : E + .085; u.set(0, haut - b[1], -.03 - b[2]).normalize(); tenir(q, b); const m = o === 'buche' ? .16 : .08; p.d = [b[0] + .01, b[1] + u.y * m - (o === 'buche' ? .11 : .02), b[2] + u.z * m]; p.cd = [-.7, -.7, 0];
}
const GESTES = {
  marche(q, t) {
    const R = q.h.R, H = R.bassin.y, B = R.pied_g.y, pied = f => { f -= Math.floor(f); if (f < APPUI) { const k = f / APPUI; return [L - 2 * L * k, 0, k < .15 ? -.28 * (1 - k / .15) : k > .6 ? (k - .6) * 1.1 : 0]; } const w = (f - APPUI) / (1 - APPUI); return [-L + 2 * L * doux(w), .1 * Math.sin(w * Math.PI), .44 * (1 - w) - .28 * w]; }, g = pied(t), d = pied(t + .5), s = Math.cos(t * Math.PI * 2);
    const p = { bassin: [0, H - .035 - .016 * Math.cos(t * Math.PI * 4), 0], penche: .05, dos: .03, torse: .03, cou: -.05, pg: [R.pied_g.x * .8, B + g[1], g[0]], pd: [-R.pied_g.x * .8, B + d[1], d[0]], ag: g[2], ad: d[2], g: [R.bras_g.x + .09, H - .01 + .03 * s * s, .03 - .17 * s], d: [-R.bras_g.x - .09, H - .01 + .03 * s * s, .03 + .17 * s], cg: [.5, -.2, -1], cd: [-.5, -.2, -1] }; porter(q, p, t); return p;
  },
  debout(q, t) { const p = POSES.debout(q.h.R, q.outil); p.torse = p.dos + Math.sin(t * 1.6) * .012; porter(q, p, 0); return p; },
  sol(q, t) { const p = POSES.sol(q.h.R); p.torse += Math.sin(t * 1.5) * .014; return p; },
  /* Hache ou bêche, chacun à son rythme */
  manier(q, t) { return frappe(q, coup(t)); },
  /* Accroupi, une main après l'autre, le panier posé à côté */
  cueille(q, t) { const R = q.h.R, B = R.pied_g.y, k = f => { f -= Math.floor(f); return f < .55 ? 0 : Math.sin((f - .55) / .45 * Math.PI); }, a = k(t * .5), b = k(t * .5 + .5); if (q.o) q.o.position.set(.34, -.5, .12); return { bassin: [0, .36, -.1], penche: .42, dos: .3, torse: .28, cou: -.35, tete: [.1, 0, 0], pg: [.14, B, .16], pd: [-.13, B, -.06], gg: [.45, .1, 1], gd: [-.5, .1, 1], g: [lerp(.1, .3, a), lerp(.14, .28, a), lerp(.5, .26, a)], d: [lerp(-.12, .18, b), lerp(.14, .3, b), lerp(.46, .3, b)], cg: [.9, .1, -.4], cd: [-.9, .1, -.4] }; },
  /* Tourner la marmite */
  remue(q, t) { const R = q.h.R, H = R.bassin.y, a = t * 2.1, m = [-.04 + Math.cos(a) * .07, .93, .43 + Math.sin(a) * .06]; if (q.o) { u.set(-Math.cos(a) * .1, 1, -.35).normalize(); tenir(q, m); } return { bassin: [0, H - .02, 0], penche: .12, dos: .14, torse: .12, cou: .05, tete: [.22, 0, 0], pg: [R.pied_g.x * .8, R.pied_g.y, .08], pd: [-R.pied_g.x * .8, R.pied_g.y, -.08], g: [.2, H + .02, .1], d: m, cg: [1, 0, -.6], cd: [-.9, -.3, -.4] }; },
  /* À l'établi : le marteau monte doucement et tombe sec */
  martele(q, t) { const R = q.h.R, H = R.bassin.y, k = coup(t * .95), m = [-.13, lerp(1.2, .87, k), lerp(.24, .36, k)]; if (q.o) { const f = lerp(1.7, .12, k); u.set(0, Math.sin(f), Math.cos(f)); tenir(q, m); } return { bassin: [0, H - .03, 0], penche: .16, dos: .16, torse: .14 + .06 * k, cou: .05, tete: [.24, 0, 0], pg: [R.pied_g.x * .9, R.pied_g.y, .1], pd: [-R.pied_g.x * .9, R.pied_g.y, -.08], g: [.13, .83, .42], d: m, cg: [1, -.3, -.4], cd: [-1, -.2, -.5] }; },
  /* La canne à deux mains ; de temps en temps, on relève */
  peche(q, t) { const R = q.h.R, H = R.bassin.y, v = t * .11, k = Math.max(0, Math.sin((v - Math.floor(v)) * Math.PI * 2 - 4.2)) ** 2, f = .32 + .55 * k + Math.sin(t * .8) * .015, b = [-.05, .9 + .06 * k, .16]; if (q.o) { u.set(0, Math.sin(f), Math.cos(f)); tenir(q, b); } const m = d => [b[0], b[1] + Math.sin(f) * d, b[2] + Math.cos(f) * d]; return { bassin: [0, H - .012, 0], penche: .03 - .08 * k, dos: .04 - .06 * k, torse: .03, cou: 0, tete: [.1 - .1 * k, 0, 0], pg: [R.pied_g.x, R.pied_g.y, .1], pd: [-R.pied_g.x, R.pied_g.y, -.08], g: m(.3), d: m(.05), cg: [1, -.5, -.3], cd: [-1, -.4, -.4] }; }
};
/* Un geste, à l'instant t. Changer de geste prend un petit moment : on se lève, on se baisse, on ne saute pas d'une pose à l'autre. */
export function bouger(q, geste, t, dt) {
  if (q.geste !== geste) { if (q.p) { q.de = complete(q.p); q.fondu = 0; q.long = q.geste === 'sol' || geste === 'sol' ? .8 : .35; } q.geste = geste; } let p = complete(GESTES[geste](q, t));
  if (q.de) { q.fondu += dt / q.long; if (q.fondu >= 1) q.de = null; else p = mele(q.de, p, doux(q.fondu)); } q.p = p; q.h.poser(p); for (const [s, a] of [['g', p.ag], ['d', p.ad]]) if (a) { q.h.Q[`pied_${s}`].setFromAxisAngle(COTE, a); q.h.local(`pied_${s}`); }
}
/* Le rythme : on lève sans se presser, ça tombe d'un coup */
export const coup = t => { const s = t - Math.floor(t), d = x => x * x * (3 - 2 * x); return s < .62 ? 1 - d(s / .62) : s < .76 ? ((s - .62) / .14) ** 2 : 1; };
function elfe(n, debout) { const h = new Humain(n, true), p = POSES[debout ? 'debout' : 'sol'](h.R); h.poser(p); return { g: h.g, h, p, phase: debout ? 0 : 2, debout }; }
export const niamh = () => elfe('niamh', true), aidan = () => elfe('aidan', false);
/* salut : 1 quand elle fait signe */
export function animer(e, t, salut = 0) {
  const u = t + e.phase, p = e.p, r = Math.sin(u * 1.5) * .012, k = salut * salut * (3 - 2 * salut), R = e.h.R, l = (a, b) => a + (b - a) * k; e.h.poser({ ...p, torse: (p.torse ?? p.dos) + r, tete: [Math.sin(u * .7) * .03, Math.sin(u * .45) * .3, Math.sin(u * .9) * .03], g: [l(p.g[0], R.bras_g.x + .17 + Math.sin(u * 6) * .05 * k), l(p.g[1], e.h.ou('bras_g', new T.Vector3()).y + .33), l(p.g[2], .1)], cg: [l((p.cg || [.6])[0], 1), l((p.cg || [0, -.5])[1], -.5), l((p.cg || [0, 0, -.6])[2], -.1)] });
}
