/* Le vélo chargé et celui qui pédale. L'origine est le centre de gravité du vélo dans physique.js. */
import { T, Pate, ARGILE } from './formes.js';
import { COULEURS } from './exploits.js';
import { ROUE } from './physique.js';
const PEAU = { tito: '#1f8a7a', renard: '#e5661f', hibou: '#8a5d3b', ours: '#8a5a3c', cerf: '#b8743f', grenouille: '#7cb34a', raton: '#8f949c', herisson: '#f1cfa2', loutre: '#7d5236', abeille: '#ffc233' };
const HAUT = { tito: '#e58e26', renard: '#3f6f8f', hibou: '#4f7a52', ours: '#c8553d', cerf: '#3f6f6a', grenouille: '#8a6189', raton: '#d9a032', herisson: '#5d7fa8', loutre: '#d0693a', abeille: '#5b4a7d' };
const NOIR = '#231d1b', ACIER = '#cfd5d8', CUIR = '#8d5433', SAC = '#3a4046', ORANGE = '#e07a2a';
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
  for (const z of [-.17, .17]) p.poser(boite(.36, .34, .15), ORANGE, [-.62, -.02, z]).poser(boite(.38, .09, .17), RABAT, [-.62, .13, z]).poser(boite(.05, .14, .03), '#f3dfb6', [-.62, .03, z * 1.5]);
  p.poser(boite(.46, .2, .26), SAC, [-.58, .29, 0]).poser(cyl(.085, .44, 12), '#4f7a52', [-.58, .46, 0], [Math.PI / 2, 0, 0]);
  for (const z of [-.13, .13]) p.poser(new T.TorusGeometry(.087, .012, 5, 14), '#f3dfb6', [-.58, .46, z]);
  p.poser(boite(.18, .2, .3), ORANGE, [.53, .41, 0]).poser(boite(.19, .06, .31), RABAT, [.53, .5, 0]).barre([.1, -.08, .05], [.17, .1, .05], .036, '#5bb0c4').poser(bou, '#fff1c8', [.56, .28, 0], [0, 0, 0], .045, .9);
  p.poser(new T.TorusGeometry(.1, .012, 5, 18), ACIER, [PED[0], PED[1], .05]); return p.fin();
}
const AXE = new T.Vector3(0, 1, 0), v1 = new T.Vector3();
function tendre(m, a, b) { v1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = v1.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(AXE, v1.normalize()); }
function plier(a, b, l1, l2, sens) { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), (l1 + l2) * .999), k = Math.atan2(dy, dx), g = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * sens; return [a[0] + Math.cos(k + g) * l1, a[1] + Math.sin(k + g) * l1, (a[2] + b[2]) / 2]; }

export class Cycliste {
  constructor(tetes, nom, couleur = 'kaki') {
    this.g = new T.Group(); this.velo = new T.Group(); this.corps = new T.Group(); this.g.add(this.velo); this.velo.add(this.corps); this.tetes = tetes; this.bagage = []; this.haut = 0; this.vhaut = 0; this.pas = 0; this.t = 0;
    const mesh = g => { const m = new T.Mesh(g, ARGILE); m.castShadow = true; return m; };
    this.cadre = mesh(cadre(COULEURS[couleur])); this.velo.add(this.cadre); const R = roue(); this.roues = [mesh(R), mesh(R)]; this.velo.add(...this.roues);
    this.maniv = mesh(new Pate().barre([0, 0, .07], [0, -MANIV, .09], .014, ACIER).barre([0, 0, -.07], [0, MANIV, -.09], .014, ACIER).fin()); this.maniv.position.set(...PED, 0); this.velo.add(this.maniv);
    this.pile = new T.Group(); this.velo.add(this.pile); this.choisir(nom);
  }
  repeindre(couleur) { if (couleur === this.couleur) return; this.couleur = couleur; this.cadre.geometry.dispose(); this.cadre.geometry = cadre(COULEURS[couleur]); }
  choisir(nom) {
    this.nom = nom; this.corps.clear(); const peau = PEAU[nom] || '#1f8a7a', habit = HAUT[nom] || ORANGE, mesh = p => { const m = new T.Mesh(p.fin(), ARGILE); m.castShadow = true; this.corps.add(m); return m; };
    const membre = (c, r, r2) => mesh(new Pate().poser(new T.CylinderGeometry(r2, r, 1, 9), c)), bout = (c, e) => mesh(new Pate().poser(bou, c, [0, 0, 0], [0, 0, 0], e));
    this.torse = mesh(new Pate().poser(new T.CapsuleGeometry(.15, .26, 5, 12), habit).poser(new T.TorusGeometry(.1, .035, 6, 14), '#f3dfb6', [0, .25, 0], [Math.PI / 2, 0, 0]));
    this.jambes = [0, 1].map(() => ({ cuisse: membre('#4a4f58', .085, .07), tibia: membre(peau, .068, .05), genou: bout('#4a4f58', .075), pied: bout('#7a4527', [.1, .05, .05]) }));
    this.bras = [0, 1].map(() => ({ haut: membre(habit, .06, .055), bas: membre(peau, .05, .045), coude: bout(habit, .057), main: bout(peau, .06) }));
    this.tete = new T.Mesh(this.tetes[nom] || this.tetes.tito, ARGILE); this.tete.castShadow = true; this.tete.scale.setScalar(.33); this.corps.add(this.tete); this.queue = null;
    if (nom === 'tito' || nom === 'renard' || nom === 'raton' || nom === 'loutre') {
      const q = new Pate(); for (let i = 0; i < 7; i++) { const t = i / 6; q.poser(bou, nom === 'renard' && i > 4 ? '#fbeed8' : nom === 'raton' && i % 2 ? '#33343c' : peau, [-.07 - .42 * t, .02 + .3 * t * t, 0], [0, 0, 0], (nom === 'renard' ? .05 + .06 * Math.sin(t * 3) : .085 - .055 * t)); }
      if (nom === 'tito') q.poser(new T.ConeGeometry(.08, .16, 4), '#f2b233', [-.55, .38, 0], [0, 0, .9]); this.queue = mesh(q);
    }
  }
  charger(nom) {          // un copain de plus sur les bagages
    const m = new T.Mesh(this.tetes[nom], ARGILE); m.castShadow = true; m.scale.setScalar(.01); m.rotation.y = .5; this.pile.add(m); this.bagage.push({ m, nom, x: 0, v: 0, e: 0 });
  }
  vider() { this.pile.clear(); this.bagage = []; }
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
    this.tete.position.set(ep[0] + .09, ep[1] + .25 + Math.sin(this.t * 9) * (pedale ? .008 : .002), 0); this.tete.rotation.set(0, .72, -v.a * .55 + (this.nom === 'tito' ? 0 : .04));
    if (this.queue) { this.queue.position.set(hanche[0] - .1, hanche[1] - .06, 0); this.queue.rotation.z = Math.sin(this.t * 5) * .14 - v.w * .08; }
    // La pile de copains oscille comme un ressort
    let bx = -.58, by = .62; this.bagage.forEach((b, i) => { b.v += ((-v.w * .05 * (i + 1) - b.x) * 90 - b.v * 7) * dt; b.x += b.v * dt; b.e += (1 - b.e) * Math.min(1, dt * 7); const s = .25 * b.e; b.m.scale.setScalar(s); by += i ? .33 : .1; b.m.position.set(bx + Math.max(-.16, Math.min(.16, b.x)), by, 0); b.m.rotation.z = -b.x * .9; });
    // En tombant, il roule hors du vélo
    if (v.tombe) { const t = v.tombe; this.corps.position.set(t * 1.6, Math.max(-.35, t * 2.4 - 5 * t * t), .35 * t); this.corps.rotation.z = -t * 6.5; } else { this.corps.position.set(0, 0, 0); this.corps.rotation.z = 0; }
  }
}
