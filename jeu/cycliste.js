/* Le vélo chargé et celui qui pédale. L'origine est le centre de gravité du vélo dans physique.js. */
import { T, Pate, ARGILE } from './formes.js';
import { COULEURS } from './exploits.js';
import { ROUE } from './physique.js';
import { GENS } from './elfes.js';
const NOIR = '#1c1a19', ACIER = '#85898b', CUIR = '#4a3122', SAC = '#34373a', ORANGE = '#8a5226', TOILE = '#3a352f';
const FORMES = new Map(), garde = (k, f) => { if (!FORMES.has(k)) FORMES.set(k, f()); return FORMES.get(k); };      // tous les vélos partagent leurs formes
const SEL = [-.2, .36], PED = [-.05, -.24], GUI = [.4, .47], MANIV = .15;
const cyl = (r, l, s = 10) => new T.CylinderGeometry(r, r, l, s), bou = new T.SphereGeometry(1, 12, 9), boite = (x, y, z) => new T.CapsuleGeometry(1, .9, 3, 8).rotateZ(Math.PI / 2).scale(x / 2.9, y / 2, z / 2);

function roue() {
  const p = new Pate(), r = ROUE.r; p.poser(new T.TorusGeometry(r - .035, .038, 7, 28), NOIR).poser(new T.TorusGeometry(r - .08, .014, 5, 28), ACIER).poser(cyl(.03, .12), ACIER, [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 7; i++) { const a = i * Math.PI / 7, x = Math.cos(a) * (r - .08), y = Math.sin(a) * (r - .08); p.barre([-x, -y, 0], [x, y, 0], .006, ACIER, .006, 4); }
  p.poser(bou, ORANGE, [r * .55, 0, .012], [0, 0, 0], [.035, .02, .012]); return p.fin();
}
function cadre([, CADRE, ORANGE, RABAT]) {
  const p = new Pate(), [ax, ay] = ROUE.ar, [vx, vy] = ROUE.av, t = .027;
  for (const [a, b] of [[SEL, PED], [[-.17, .27], [.34, .31]], [PED, [.37, .2]]]) p.barre([...a, 0], [...b, 0], t, CADRE);
  for (const z of [-.06, .06]) p.barre([ax, ay, z], [PED[0], PED[1], z * .4], .016, CADRE).barre([ax, ay, z], [-.16, .24, z * .4], .016, CADRE).barre([.38, .14, z], [vx, vy, z], .022, '#3a3f3a');
  p.barre([.33, .36, 0], [.385, .13, 0], .034, CADRE).barre([.33, .36, 0], [.315, .44, 0], .018, ACIER).barre([.315, .44, 0], [.39, .47, 0], .018, ACIER).poser(cyl(.019, .56), NOIR, [GUI[0], GUI[1], 0], [Math.PI / 2, 0, 0]);
  for (const z of [-.25, .25]) p.poser(cyl(.03, .12), CUIR, [GUI[0], GUI[1], z], [Math.PI / 2, 0, 0]);
  p.barre([SEL[0] + .02, SEL[1] - .08, 0], [SEL[0] - .01, SEL[1] + .02, 0], .017, ACIER).poser(bou, CUIR, [SEL[0] - .04, SEL[1] + .04, 0], [0, 0, .08], [.13, .035, .085]).poser(bou, CUIR, [SEL[0] + .09, SEL[1] + .035, 0], [0, 0, 0], [.1, .025, .035]);
  // Porte-bagages, sacoches, rouleau de tente, sacoche de guidon et gourde
  p.barre([-.17, .17, .07], [-.86, .17, .07], .012, NOIR).barre([-.17, .17, -.07], [-.86, .17, -.07], .012, NOIR).barre([ax, ay, .08], [-.72, .17, .08], .011, NOIR).barre([ax, ay, -.08], [-.72, .17, -.08], .011, NOIR);
  for (const z of [-.17, .17]) p.poser(boite(.36, .34, .15), ORANGE, [-.62, -.02, z]).poser(boite(.38, .09, .17), RABAT, [-.62, .13, z]).poser(boite(.05, .14, .03), '#8d8266', [-.62, .03, z * 1.5]);
  p.poser(boite(.46, .2, .26), SAC, [-.58, .29, 0]).poser(cyl(.085, .44, 12), '#4b4a36', [-.58, .46, 0], [Math.PI / 2, 0, 0]);
  for (const z of [-.13, .13]) p.poser(new T.TorusGeometry(.087, .012, 5, 14), '#8d8266', [-.58, .46, z]);
  p.poser(boite(.18, .2, .3), ORANGE, [.53, .41, 0]).poser(boite(.19, .06, .31), RABAT, [.53, .5, 0]).barre([.1, -.08, .05], [.17, .1, .05], .036, '#5d6a6c').poser(bou, '#ffd9a0', [.56, .28, 0], [0, 0, 0], .045, .9);
  p.poser(new T.TorusGeometry(.1, .012, 5, 18), ACIER, [PED[0], PED[1], .05]); return p.fin();
}
const AXE = new T.Vector3(0, 1, 0), v1 = new T.Vector3();
function tendre(m, a, b) { v1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = v1.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(AXE, v1.normalize()); }
function plier(a, b, l1, l2, sens) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), (l1 + l2) * .999), k = Math.atan2(dy, dx), g = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * sens; return [a[0] + Math.cos(k + g) * l1, a[1] + Math.sin(k + g) * l1, (a[2] + b[2]) / 2]; }

const MOBILE = matchMedia('(pointer: coarse)').matches;
export class Cycliste {
  constructor(tetes, nom, couleur = 'kaki') {
    this.g = new T.Group(); this.velo = new T.Group(); this.corps = new T.Group(); this.g.add(this.velo); this.velo.add(this.corps); this.tetes = tetes; this.file = []; this.trace = []; this.haut = 0; this.vhaut = 0; this.pas = 0; this.t = 0;
    const mesh = g => { const m = new T.Mesh(g, ARGILE); m.castShadow = true; return m; }; this.couleur = couleur;
    this.cadre = mesh(garde('c' + couleur, () => cadre(COULEURS[couleur]))); this.velo.add(this.cadre); const R = garde('roue', roue); this.roues = [mesh(R), mesh(R)]; this.velo.add(...this.roues);
    this.maniv = mesh(garde('maniv', () => new Pate().barre([0, 0, .07], [0, -MANIV, .09], .014, ACIER).barre([0, 0, -.07], [0, MANIV, -.09], .014, ACIER).fin())); this.maniv.position.set(...PED, 0); this.velo.add(this.maniv);
    this.choisir(nom);
  }
  repeindre(couleur) { if (couleur === this.couleur) return; this.couleur = couleur; this.cadre.geometry = garde('c' + couleur, () => cadre(COULEURS[couleur])); }
  choisir(nom) {
    this.nom = nom; this.corps.clear(); const { p: peau, v: habit, f, l } = GENS[nom] || GENS.tito, mesh = (k, faire, ombre = true) => { const m = new T.Mesh(garde(k, () => { const p = new Pate(); faire(p); return p.fin(); }), ARGILE); m.castShadow = ombre; this.corps.add(m); return m; };
    const membre = (c, r, r2) => mesh(['m', c, r, r2].join(), p => p.poser(new T.CylinderGeometry(r2, r, 1, 9), c)), bout = (c, e) => mesh(['b', c, e].join(), p => p.poser(bou, c, [0, 0, 0], [0, 0, 0], e), false);
    this.torse = mesh('t' + nom, p => { p.poser(new T.CylinderGeometry(.16, .135, .44, 12), habit, [0, 0, 0], [0, 0, 0], [.8, 1, 1.08 * l]).poser(bou, habit, [0, .21, 0], [0, 0, 0], [.125, .09, .19 * l]).poser(new T.CylinderGeometry(.145, .15, .06, 12), CUIR, [0, -.2, 0], [0, 0, 0], [.85, 1, 1.1 * l]); p.poser(new T.TorusGeometry(.1, .05, 7, 14), f, [0, .26, 0], [Math.PI / 2, 0, 0], [1, 1.1, 1]); for (let i = 0; i < 24; i++) { const a = i * 2.4; p.poser(new T.ConeGeometry(.026, .08, 5), new T.Color(f).multiplyScalar(.75 + (i * 7 % 5) * .11).getStyle(), [Math.cos(a) * .13, .25 + (i % 3 - 1) * .025, Math.sin(a) * .14], [Math.sin(a) * 2.3, 0, -Math.cos(a) * 2.3]); } });
    this.jambes = [0, 1].map(() => ({ cuisse: membre(TOILE, .078, .09), tibia: membre(TOILE, .052, .07), genou: bout(TOILE, .072), pied: mesh('pied', p => p.poser(bou, CUIR, [0, 0, 0], [0, 0, 0], [.125, .05, .05]).barre([-.05, 0, 0], [-.07, .11, 0], .055, CUIR, .06, 8), false) }));
    this.bras = [0, 1].map(() => ({ haut: membre(habit, .06, .052), bas: membre(habit, .044, .052), coude: bout(habit, .054), main: bout(peau, .05) }));
    this.tete = new T.Mesh(this.tetes[nom] || this.tetes.tito, ARGILE); this.tete.castShadow = true; this.tete.scale.setScalar(.43); this.corps.add(this.tete);
  }
  /* Un copain de plus : il enfourche son vélo et suit dans la trace, à sa place dans la file. x : là où il attend */
  charger(nom, x = -1e9, part = null) {
    if (this.file.length >= (MOBILE ? 3 : 5)) { if (part) part(); return; }
    const c = new Cycliste(this.tetes, nom, ['rouge', 'bleu', 'kaki', 'menthe', 'violet'][this.file.length]); c.g.visible = false; this.g.parent.add(c.g); this.file.push({ c, x, part, r: 0 });
  }
  vider() { this.file.forEach(q => q.c.g.removeFromParent()); this.file = []; this.trace = []; this.fait = 0; }
  /* La file roule là où le premier est passé, à distance égale */
  suivre(v, cmd, dt, z) {
    const T0 = this.trace, d = T0[T0.length - 1]; if (d && Math.abs(v.x - d.x) > 6) { T0.length = 0; } const a = T0[T0.length - 1];
    if (!a) T0.push({ s: 0, x: v.x, y: v.y, a: v.a, z }); else { const e = Math.hypot(v.x - a.x, v.y - a.y); if (e > .12 && !v.tombe) T0.push({ s: a.s + e, x: v.x, y: v.y, a: v.a, z }); } if (T0.length > 260) T0.splice(0, 60); const fin = T0[T0.length - 1], deb = T0[0], reste = Math.hypot(v.x - fin.x, v.y - fin.y);
    this.file.forEach((q, i) => {
      const s = fin.s + reste - 2.15 * (i + 1) - .25 * Math.sin(this.t * .5 + i * 2); let p; if (s < deb.s) { const x = deb.x + s - deb.s, f = this.sol; if (!f) return; p = { x, y: f(x) + deb.y - f(deb.x), a: Math.atan2(f(x + .5) - f(x - .5), 1), z: 0 }; } else { let k = T0.length - 1; while (k > 0 && T0[k].s > s) k--; const m = T0[k], n = T0[k + 1] || { ...v, s: fin.s + reste + 1e-4, z }, u = Math.max(0, Math.min(1, (s - m.s) / (n.s - m.s || 1))); p = { x: m.x + (n.x - m.x) * u, y: m.y + (n.y - m.y) * u, a: m.a + Math.atan2(Math.sin(n.a - m.a), Math.cos(n.a - m.a)) * u, z: m.z + (n.z - m.z) * u }; }
      if (!q.c.g.visible) { if (p.x < q.x) return; q.c.g.visible = true; if (q.part) q.part(); q.dx = p.x; } const vx = dt ? (p.x - (q.dx ?? p.x)) / dt : 0; q.dx = p.x; q.r -= (vx * dt) / ROUE.r;
      q.c.poser({ x: p.x, y: p.y, a: p.a, vx, w: 0, air: 0, rot: [q.r, q.r], enf: [.02, .02], vr: [vx, vx] }, { pedale: vx > 1 }, dt, p.z - .12 - (i % 2) * .3);
    });
  }
  poser(v, cmd, dt, z = 0) {
    this.t += dt; this.g.position.set(v.x, v.y, z); this.velo.rotation.z = v.a;
    [ROUE.ar, ROUE.av].forEach((r, k) => { this.roues[k].position.set(r[0], r[1] + Math.max(-.03, Math.min(.12, v.enf[k] * .8 - .02)), 0); this.roues[k].rotation.z = v.rot[k]; });
    const pedale = cmd.pedale && !v.arrive && !v.tombe; if (pedale) this.pas -= Math.min(15, 3.5 + Math.abs(v.vr[0]) * 1.1) * dt;
    const fond = v.air > .05 ? 1 : 0; const cible = (fond ? .16 : pedale && v.vx < 4 ? .1 : 0) - Math.min(.14, (v.enf[0] + v.enf[1]) * .5);
    this.vhaut += ((cible - this.haut) * 130 - this.vhaut * 15) * dt; this.haut += this.vhaut * dt;
    const a = this.pas, hanche = [SEL[0] - .03, SEL[1] + .16 + this.haut], lean = (pedale ? .62 : .5) + (fond ? .18 : 0) - Math.max(-.25, Math.min(.35, v.a * .5)) * .5, ep = [hanche[0] + Math.sin(lean) * .46, hanche[1] + Math.cos(lean) * .46];
    this.maniv.rotation.z = a; this.torse.position.set((hanche[0] + ep[0]) / 2, (hanche[1] + ep[1]) / 2, 0); this.torse.rotation.z = -lean;
    this.jambes.forEach((j, k) => { const z = k ? -.1 : .1, q = a + (k ? Math.PI : 0), p = [PED[0] + Math.sin(q) * MANIV, PED[1] - Math.cos(q) * MANIV + .05, z], h = [...hanche, z * .9], g = plier(h, p, .44, .43, 1); g[2] = z * 1.25; tendre(j.cuisse, h, g); tendre(j.tibia, p, g); j.genou.position.set(...g); j.pied.position.set(p[0] + .04, p[1] - .01, z); });
    this.bras.forEach((b, k) => { const z = k ? -.17 : .17, e = [ep[0], ep[1] - .04, z], m = [GUI[0], GUI[1] + .03, k ? -.24 : .24], c = plier(e, m, .27, .27, -1); c[2] = z * 1.35; tendre(b.haut, e, c); tendre(b.bas, m, c); b.coude.position.set(...c); b.main.position.set(...m); });
    this.tete.position.set(ep[0] + .09, ep[1] + .2, 0); this.tete.rotation.set(0, 1.25, 0); this.tete.rotation.z = -v.a * .5;
    // En tombant, il roule hors du vélo
    if (v.tombe) { const t = v.tombe; const r = v.arriere; this.corps.position.set(r ? -t * .9 : t * 1.6, Math.max(r ? -.6 : -.35, t * (r ? 1.2 : 2.4) - 5 * t * t), .35 * t); this.corps.rotation.z = r ? Math.min(1.5, t * 3.2) : -t * 6.5; } else { this.corps.position.set(0, 0, 0); this.corps.rotation.z = 0; }
    if (this.file.length) this.suivre(v, cmd, dt, z);
  }
}
