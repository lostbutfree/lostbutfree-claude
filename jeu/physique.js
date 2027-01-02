/* Le vélo : un corps rigide posé sur deux roues à ressort, face à la ligne de sol d'un parcours.
   Aucun dessin et aucun bouton ici, pour pouvoir le faire rouler tout seul dans essais/robot.mjs. */
import { PAS } from './parcours.js';
export const ROUE = { r: .34, ar: [-.54, -.28], av: [.56, -.28] };
const G = 11, TETE = [.14, 1.06], R_TETE = .2, INERTIE = .34, SOUS = 1 / 300;

/* Un boost à la 10e luciole, un autre à la 25e : deux par course, pas plus */
export const PALIERS = [10, 25], DUREE_BOOST = 2.2;
const POUSSEE = 8;

/* Ce que la météo et les bagages changent, seulement pendant le voyage. Ces valeurs-ci ne changent rien : ce sont celles des courses libres. */
export const NORMAL = { adherence: 1, frein: 1, vent: 0, kg: 0, effort: 1, reveil: 1, boosts: 0 };

/* Jusqu'où la roue avant peut monter : bien, attention, chute (en radians), et le temps qu'on a encore pour se rattraper (un creux dans le sol ne fait pas tomber d'un coup) */
export const EQUILIBRE = { bas: .3, haut: .95, chute: 1.22, sursis: .3 };
/* Ce qui bouge sur la route : toujours au même endroit au même instant, pour que chacun ait la même course */
/* Le balancier s'attarde en haut, traverse vite, et laisse passer dessous tant qu'il est levé */
export function leve(o, t) { for (let k = 0; k <= (o.type === 'presse' ? .9 : .84 + o.r * .34); k += .1) { const q = ou(o, t + k); if (q[1] - o.y - o.r < 1.75) return false; } return true; }
export function ou(o, t) {
  if (o.type === 'pendule') { const s = Math.sin(o.w * t + o.f), a = o.A * s * 1.18 / Math.sqrt(s * s + .39); return [o.x + o.L * Math.sin(a), o.y + o.h - o.L * Math.cos(a), a]; }
  if (o.type === 'boule') { const s = Math.sin(o.w * t + o.f); return [o.x + o.d * s, o.y + o.r, -o.d * s / o.r]; }
  if (o.type === 'presse') { const u = (t / o.T + o.f) % 1, k = u < .5 ? 1 : u < .56 ? 1 - ((u - .5) / .06) ** 2 : u < .68 ? 0 : (u - .68) / .32; return [o.x, o.y + o.r + .05 + o.H * k, 0]; }      // levée la moitié du temps, puis elle tombe d'un coup et remonte lentement
  const u = (t / o.T + o.f) % 1, s = u / .42; return u < .42 ? [o.x, o.y + o.r + o.H * (1 - s * s), t * 4] : null;      // la pierre tombe, puis plus rien jusqu'à la suivante
}
/* Le salto au doigt : temps de vol qu'il faut encore pour le tenter, vitesse et élan du tour */
export const SALTO = { temps: .85, max: 7.4, elan: 24 };
const TOUR = 2 * Math.PI, droit = a => Math.atan2(Math.sin(a), Math.cos(a));
const GLISSE = { glace: .16, feuilles: .5, gele: .3 };
export class Velo {
  constructor(parcours, c = parcours.cond || NORMAL) { this.c = c; this.lourd = 1 / (1 + .013 * c.kg); this.p = parcours; this.chutes = 0; this.temps = 0; this.saltos = 0; this.souffle = 100; this.lucioles = 0; this.boosts = c.boosts; this.turbo = 0; this.sur = [parcours.depart]; this.poser(parcours.depart); }
  poser(x) {
    const s = this.p.sol, pente = Math.atan2(s(x + .55) - s(x - .55), 1.1);
    Object.assign(this, { x, y: s(x) + .64, a: pente, vx: 0, vy: 0, w: 0, tombe: 0, air: 0, sol2: 0, tour: 0, rot: [0, 0], enf: [0, 0], vr: [0, 0], fraisPedale: true, fraisFrein: true, lance: 0, recharge: 0, souple: 0, boucle: null, canon: null, attente: 0, recharge2: 0, cabre: 0, leve: 0, figure: false, tours: 0, pose: null, recale: 0, fusee: null, front: null, evt: [] });
  }
  monde(l) { const c = Math.cos(this.a), s = Math.sin(this.a); return [this.x + l[0] * c - l[1] * s, this.y + l[0] * s + l[1] * c]; }
  luciole() { this.lucioles++; this.souffle = Math.min(100, this.souffle + 7); if (!PALIERS.includes(this.lucioles)) return false; this.boosts++; return true; }
  /* Dans un looping, le vélo suit l'anneau : seule compte sa vitesse. Trop lent en haut, il décroche. */
  tourner(dt, cmd) {
    const b = this.boucle, R = b.o.R - .62, v = Math.abs(b.v); let f = -G * Math.sin(b.t) - .016 * Math.min(1, (4.5 / b.o.R) ** 3) * b.v * v - .12 * Math.sign(b.v);
    if (cmd.pedale) { f += this.vide ? 1.5 : Math.min(6.8, 42 / Math.max(1, v)); this.souffle = Math.max(0, this.souffle - 8 * dt); } if (cmd.frein) f -= 4 * Math.sign(b.v); if (this.turbo > 0) f += POUSSEE;
    b.v += f * dt; b.t += b.v / R * dt; this.a = b.t; this.w = b.v / R; this.x = b.o.x + R * Math.sin(b.t); this.y = b.o.y + b.o.R - R * Math.cos(b.t); if (b.dy || b.da) { const k = Math.exp(-7 * (b.u += dt)); this.y += b.dy * k; this.a += b.da * k; } this.vx = b.v * Math.cos(b.t); this.vy = b.v * Math.sin(b.t); this.air = 0;
    for (const k of [0, 1]) { this.rot[k] -= b.v / ROUE.r * dt; this.vr[k] = b.v; }
    if (b.t >= 2 * Math.PI || b.t < 0) { const fini = b.t > 0; this.a = this.tour = 0; this.w = 0; this.boucle = null; this.sorti = b.o; if (fini) this.evt.push(['boucle']); }
    else if (b.v * b.v / R + G * Math.cos(b.t) < 0) { this.boucle = null; this.sorti = b.o; this.w *= .4; this.decroche = true; this.tour = this.tours = 0; this.figure = true; this.w = (b.t > Math.PI ? 1 : -1) * Math.max(2.5, Math.abs(this.w)); }      // il tombe de l'anneau en se remettant à l'endroit par le plus court
  }
  /* Contact d'un disque avec le sol : [enfoncement, nx, ny] */
  contact(cx, cy, r) {
    const { h, debut } = this.p, i0 = Math.max(0, Math.floor((cx - r - debut) / PAS)), i1 = Math.min(h.length - 2, Math.ceil((cx + r - debut) / PAS));
    if (cy < this.p.sol(cx)) { const d = .15, t = Math.atan2(this.p.sol(cx + d) - this.p.sol(cx - d), 2 * d); return [Math.min(r * 1.6, r + (this.p.sol(cx) - cy) * Math.cos(t)), -Math.sin(t), Math.cos(t)]; }
    let m = r * r, nx = 0, ny = 1, ok = false;
    for (let i = i0; i < i1; i++) {
      const ax = debut + i * PAS, ay = h[i], by = h[i + 1] - ay, t = Math.min(1, Math.max(0, ((cx - ax) * PAS + (cy - ay) * by) / (PAS * PAS + by * by))), dx = cx - ax - t * PAS, dy = cy - ay - t * by, d = dx * dx + dy * dy;
      if (d < m) { m = d; nx = dx; ny = dy; ok = true; }
    }
    if (!ok) return null;
    const d = Math.sqrt(m) || 1e-6; return [r - d, nx / d, ny / d];
  }
  /* Dans combien de temps touche-t-on le sol ? */
  chute() { let x = this.x, y = this.y, vy = this.vy, t = 0; const g = G * (this.kg || 1); while (t < 6 && y - .6 > this.p.sol(x)) { t += .04; vy -= g * .04; x += this.vx * .04; y += vy * .04; } this.la = x; return t; }
  get saltoPret() { return this.air > .1 && !this.lance && !this.fini && this.vol > SALTO.temps && !this.tombe && !this.boucle && !this.canon; }
  /* Le salto au doigt : il ne part que si on a le temps de faire le tour, et personne ne tourne jusqu'au sol */
  doucement() {
    if (this.fini) return false; const T = Math.abs(this.tour); if (T < .9) return this.figure || this.vol > SALTO.temps;
    if (T % TOUR > TOUR - 1.2 && this.vol < (TOUR + 1.2) / Math.max(SALTO.max, Math.abs(this.w)) + .35) { this.fini = true; return false; } return true;
  }
  avancer(dt, cmd) {
    this.evt.length = 0; this.reste = (this.reste || 0) + Math.min(dt, .05);
    if (cmd.boost && this.boosts > 0 && this.turbo <= 0 && !this.tombe && !this.arrive) { this.boosts--; this.turbo = DUREE_BOOST; this.evt.push(['boost']); }
    if (cmd.doux) this.vol = this.air > 0 && !this.tombe && !this.arrive ? this.chute() : 0;
    if (cmd.saut) this.souhait = cmd.doux ? .2 : .13;                  // un saut demandé juste avant de toucher le sol compte quand même
    while (this.reste >= SOUS) { this.reste -= SOUS; this.pas(SOUS, cmd); }
    return this.evt;
  }
  pas(dt, cmd) {
    if (!this.arrive) this.temps += dt;
    if (this.tombe) { this.tombe += dt; this.vx *= 1 - 2.5 * dt; this.vy -= G * dt; this.x += this.vx * dt; this.y += this.vy * dt; const s = this.p.sol(this.x) + .3; if (this.y < s) { this.y = s; this.vy = 0; } if (this.tombe > 1.5 * this.c.reveil) this.relever(); return; }
    if (this.turbo > 0) { this.turbo -= dt; this.souffle = Math.min(100, this.souffle + 45 * dt); this.vide = false; }
    if (this.p.fuites && !this.arrive) {      // ce qui te poursuit : toujours à la même allure, jamais très loin derrière
      const z = this.p.fuites.find(z => this.x > z.x0 && this.x < z.x1); if (!z) this.front = null;
      else { if (!this.front || this.front.z !== z) { this.front = { z, x: z.x0 - 9 }; this.evt.push(['fuite', z.genre]); } const f = this.front; f.x = Math.max(f.x + z.k * dt, this.x - 12.5); if (this.boucle) f.x = Math.min(f.x, this.boucle.o.x - this.boucle.o.R - 2); if (f.x > this.x - .9) { this.chuter('choc', Math.hypot(this.vx, this.vy), z.genre); return; } }
    }
    if (this.boucle) return this.tourner(dt, cmd);
    if (this.canon) { this.attente -= dt; this.vx = this.vy = this.w = 0; if (this.attente > 0) return; const o = this.canon; this.canon = null; this.vx = o.vx; this.vy = o.vy; this.a = Math.atan2(o.vy, o.vx) * .6; this.y = o.y + 1.5; this.fraisPedale = this.fraisFrein = false; this.evt.push(['canon']); }
    let kg = this.p.gravite || 1, prise = 1, ax = 0, ay = 0, boue = false; for (const z of this.p.effets) if (this.x > z.x0 && this.x < z.x1) { const q = z.genre; if (q in GLISSE) prise = GLISSE[q]; else if (q === 'gravite') kg = z.k; else if (q === 'boue') boue = true; else if (q === 'brise') ax += z.k; else if (q === 'souffle') { ay += 11 * kg * .8 - .5 * this.vy; ax += .6; } else if (q === 'tapis' && this.vx < 17) ax += 15; else if (q === 'fusee') { if (this.vx < z.k) ax += 36; if (this.fusee !== z) { this.fusee = z; this.evt.push(['fusee']); } } }
    this.kg = kg; let fx = 0, fy = -G * kg, couple = 0, touche = 0;
    const v = Math.hypot(this.vx, this.vy), pedale = cmd.pedale && !this.arrive, frein = cmd.frein && !this.arrive;
    const roues = [ROUE.ar, ROUE.av];
    let pente = 0;
    for (let k = 0; k < 2; k++) {
      const [cx, cy] = this.monde(roues[k]), c = this.contact(cx, cy, ROUE.r); this.enf[k] += ((c ? c[0] : 0) - this.enf[k]) * Math.min(1, 40 * dt);
      if (!c) { if (k === 0 && pedale) this.vr[0] += (9 - this.vr[0]) * 4 * dt; this.rot[k] -= this.vr[k] / ROUE.r * dt; continue; }
      touche++;
      const [e, nx, ny] = c, rx = cx - nx * (ROUE.r - e) - this.x, ry = cy - ny * (ROUE.r - e) - this.y, px = this.vx - this.w * ry, py = this.vy + this.w * rx;
      const vn = px * nx + py * ny, tx = ny, ty = -nx, vt = px * tx + py * ty, N = Math.max(0, 260 * e + 900 * e * e - 15 * vn);
      if (this.airAvant > .25 && vn < -3) { this.evt.push(['reception', -vn]); this.airAvant = 0; }
      let T = -.12 * Math.sign(vt) * Math.min(1, Math.abs(vt));                                     // roulement
      if (k === 0 && pedale) T += this.vide ? Math.min(7.6, 9.5 / Math.max(1, vt)) : Math.min(vt < 2.5 ? 8 : 6.8 * this.lourd, 42 * this.lourd / Math.max(1, vt));   // la cuisse, puis la puissance ; à bout de souffle on avance au pas, mais on avance
      if (frein) T -= Math.max(-4.5, Math.min(4.5, vt * 8)) * this.c.frein;
      if (this.arrive) T = Math.max(-5, Math.min(3, (Math.min(7, Math.max(Math.sqrt(7 * Math.max(0, this.p.fin + 3.5 - this.x)) - .3, 0)) - vt) * 5));   // au camp, il se range tout seul
      { const g = 1.1 * N * this.c.adherence * prise; T = Math.max(-g, Math.min(g, T)); }
      fx += N * nx + T * tx; fy += N * ny + T * ty;
      couple += (rx * ny - ry * nx) * N + (rx * ty - ry * tx) * T * .3;
      this.vr[k] = vt; this.rot[k] -= vt / ROUE.r * dt; pente += Math.atan2(ty, tx) / 2;
    }
    // Wheeling : la roue avant se lève tant qu'on tient la touche, redescend quand on lâche. Trop haut, on bascule en arrière.
    // Près du point de bascule (EQUILIBRE), tout ralentit : on a le temps de voir la jauge et de lâcher. Sur une bosse, l'élan de la roue est coupé, sinon le vélo fait la culbute.
    if (!cmd.cabre) this.tenu = false; else if (cmd.doux && this.air > .1) this.tenu = true;      // au doigt, garder Salto jusqu'au sol ne lève pas la roue
    if (cmd.cabre && !this.tenu && touche && this.vx > 1.5 && !this.arrive && this.enf[0] > .001 && !this.cabre) this.cabre = 1e-3;
    if (this.cabre) {
      const X = this.x - .54 * Math.cos(this.a), leve = this.a - Math.atan2(this.p.sol(X + .3) - this.p.sol(X - .3), .6); this.leve = leve;
      if (this.air > (cmd.cabre ? .4 : .15) || this.arrive || (!cmd.cabre && leve < .1)) { if (this.air) this.w *= .25; if (this.cabre > .9) this.evt.push(['wheeling', this.cabre]); this.cabre = 0; }
      else if (!this.air) { const but = cmd.cabre ? (leve < .5 ? 2.4 : leve < EQUILIBRE.haut ? .62 : .5) : leve > .95 ? -1.5 : -1.05; couple = (but - this.w) * 16 * INERTIE; if (leve > .3) { this.cabre += dt; this.souffle = Math.min(100, this.souffle + 24 * dt); } this.trop = leve > EQUILIBRE.chute ? (this.trop || 0) + dt : 0; if (this.trop > EQUILIBRE.sursis) { this.trop = 0; this.chuter('bascule', v); return; } }
    }
    fx -= .016 * v * this.vx; fy -= .016 * v * this.vy; fx += ax; fy += ay; if (boue && touche) { fx -= 1.15 * this.vx; if (!this.sale) { this.sale = true; this.evt.push(['boue', v]); } } else if (!boue) this.sale = false;
    if (this.c.vent && !this.arrive) { this.rafale = this.c.vent * Math.max(0, .55 + .55 * Math.sin(this.temps * .8) + .25 * Math.sin(this.temps * 2.3)); if (this.vx > 1) fx -= this.rafale; }
    if (this.turbo > 0 && v < 19) { fx += Math.cos(this.a) * POUSSEE; fy += Math.sin(this.a) * POUSSEE * (touche ? 1 : .35); }
    for (const e of this.p.eaux) if (e.lave) { if (this.x > e.x0 && this.x < e.x1 && this.y - .62 < e.y + .1) { this.chuter('lave', v, e.genre); return; } } else if (this.x > e.x0 && this.x < e.x1 && this.y - .62 < e.y + .05) { fx -= 2.6 * this.vx; if (!this.mouille) { this.mouille = true; this.evt.push(['plouf', v]); } }
    if (this.mouille && !this.p.eaux.some(e => this.x > e.x0 - 1 && this.x < e.x1 + 1)) this.mouille = false;

    // Le souffle : il part en pédalant, plus vite en montée, et revient en roue libre
    if (pedale && touche) this.souffle -= (4.5 + 13 * Math.max(0, Math.sin(this.a)) * (1 + .02 * this.c.kg)) * this.c.effort * dt; else this.souffle += (v < 1 ? 26 : 15) * dt;
    this.souffle = Math.max(0, Math.min(100, this.souffle)); if (this.souffle <= 0) { if (!this.vide) this.evt.push(['essouffle']); this.vide = true; } else if (this.souffle > 28) this.vide = false;

    // En l'air : réappuyer penche le vélo. Garder le doigt depuis le sol ne fait rien, pour ne pas punir les débutants.
    if (touche) {
      this.fraisPedale = this.fraisFrein = this.fraisRoue = this.fini = false; this.lance = 0; if (this.air > .12) this.airAvant = this.air; if (this.air > .25 && Math.abs(this.tour) > 4.6) { this.souffle = 100; this.pose = { tour: this.tour, t: .45 }; } if (this.air > .7) this.evt.push(['vol', this.air]); this.air = 0; this.tour = 0; this.souple = .09;
      if (this.figure) { this.figure = false; this.tours = 0; this.a = droit(this.a); this.w *= .35; this.recale = .25; }      // un tour complet ramène à zéro : sans ça, lever la roue ensuite faisait tomber
      if (this.recale > 0) { const s = this.p.sol, d = droit(Math.atan2(s(this.x + .55) - s(this.x - .55), 1.1) - this.a); if (Math.abs(d) < 1) couple += (d * 55 - this.w * 12) * INERTIE; }
    }
    else {
      this.air += dt; this.souple -= dt; this.tour += this.w * dt;
      if (!cmd.pedale) this.fraisPedale = true; if (!cmd.frein) this.fraisFrein = true; if (!cmd.cabre) this.fraisRoue = true;
      // Au doigt, pédaler et freiner en l'air ne font rien : le salto a son bouton (Roue, une fois en l'air ; en glissant vers la gauche il part vers l'avant). Un petit appui fait un tour entier, garder en fait plusieurs
      const tape = cmd.doux && this.fraisRoue && cmd.cabre && this.air > .1; if (tape && !this.lance && this.doucement()) this.lance = cmd.avant ? -1 : 1; if (tape && cmd.avant && this.lance > 0 && Math.abs(this.tour) < .7) this.lance = -1;
      const roue = this.lance && !this.fini && (Math.abs(this.tour) < (this.lance < 0 ? 1.9 : .95) || tape && this.doucement()), haut = cmd.doux ? roue && this.lance > 0 : this.fraisPedale && cmd.pedale, bas = cmd.doux ? roue && this.lance < 0 : this.fraisFrein && cmd.frein;
      // Tenir la touche : un tour tranquille, puis il se groupe et tourne de plus en plus vite, jusqu'au quadruple
      const k = Math.max(0, Math.min(1, (Math.abs(this.tour) - 1.6) / 3.2)), B = cmd.doux ? SALTO.max : 5.2, max = B + (17 - B) * k, pousse = ((cmd.doux ? SALTO.elan : 10) + 28 * k) * INERTIE;
      if (haut && this.w < max) couple += pousse; if (bas && this.w > -max) couple -= pousse; if ((haut || bas) && Math.abs(this.tour) > .9) this.figure = true;
      const n = Math.floor((Math.abs(this.tour) + .5) / TOUR); if (n > this.tours && this.figure) { this.tours = n; this.evt.push(['tour', n]); }
      if (!haut && !bas) { const s = this.p.sol, x = cmd.doux && this.vol ? this.la : this.x + this.vx * .25, pente = Math.atan2(s(x + .6) - s(x - .6), 1.2), vise = (cmd.doux ? Math.max(-.6, Math.min(.5, pente)) : pente) + (this.cabre && cmd.cabre ? .6 : 0); let d = vise - this.a; d = Math.atan2(Math.sin(d), Math.cos(d));
        // Touche lâchée en plein tour : il s'ouvre, finit le tour commencé et se redresse. Juste après la verticale, il revient.
        const q = Math.sign(this.w), reste = ((q * d) % TOUR + TOUR) % TOUR;
        if (this.figure && Math.abs(this.w) > .5 && reste < TOUR - 1.1) { const but = q * Math.min(Math.max(Math.abs(this.w), B), Math.sqrt(90 * reste)); couple += Math.max(-95, Math.min(95, (but - this.w) * 34)) * INERTIE; }
        else couple += this.figure ? (d * 40 - this.w * 11) * INERTIE : (d * 9 - this.w * 3.4) * INERTIE; }
    }
    // Coincé contre un obstacle alors qu'on pousse : il soulève son vélo, personne ne reste bloqué
    this.coince = pedale && touche && Math.abs(this.vx) < .7 ? (this.coince || 0) + dt : 0;
    if (this.coince > .7) { this.coince = 0; this.vy = 3.4; this.vx = 2.3; this.souple = 0; this.evt.push(['porte']); }
    this.recale -= dt; if (this.pose && (this.pose.t -= dt) <= 0 && touche && Math.cos(this.a - Math.atan2(this.p.sol(this.x + .55) - this.p.sol(this.x - .55), 1.1)) > .8) { this.saltos++; this.evt.push(['salto', this.pose.tour]); this.pose = null; }      // un salto compte une fois qu'on roule encore après
    this.recharge -= dt; this.souhait = (this.souhait || 0) - dt;
    if (this.souhait > 0 && this.souple > 0 && this.recharge <= 0 && !this.arrive) { this.vy = Math.max(this.vy, 0) * .9 + 4.5; this.recharge = .35; this.souhait = this.souple = 0; this.evt.push(['saut']); }

    // Un chapeau renvoie toujours ; sauter juste à ce moment-là renvoie plus haut
    if (touche && this.recharge2 <= 0) for (const o of this.p.objets) if (o.type === 'champi' && Math.abs(this.x - o.x) < o.l / 2 + .2) { const bien = this.recharge > 0 || this.souhait > 0; this.vy = o.k * (bien ? 1.18 : 1); this.vx = o.vise ? o.vise * 11 * kg / (2 * this.vy) * 1.05 : Math.max(this.vx, 7.5); this.w *= .3; this.recharge = this.recharge2 = .4; this.souhait = this.souple = 0; fy = Math.max(0, fy); this.evt.push(['rebond', bien]); break; }
    this.recharge2 = Math.max(0, (this.recharge2 || 0) - dt);

    this.vx += fx * dt; this.vy += fy * dt; this.w += couple / INERTIE * dt; this.w *= 1 - (touche ? 2.2 : .5) * dt;
    const xAvant = this.x; this.x += this.vx * dt; this.y += this.vy * dt; this.a += this.w * dt;
    if (this.sorti && (Math.abs(this.x - this.sorti.x) > 2 || this.x < this.sorti.x - .6)) this.sorti = null;
    // Un petit saut à l'entrée ne fait plus passer au travers : l'anneau rattrape le vélo, en douceur
    if (this.vx > 0) for (const o of this.p.objets) if (o.type === 'boucle' && o !== this.sorti && xAvant < o.x && this.x >= o.x && (this.air < .15 || this.y < o.y + Math.min(3.2, o.R * .8))) { const haut = this.air >= .15; this.boucle = { o, t: 0, v: this.vx, u: 0, dy: haut ? this.y - o.y - .62 : 0, da: haut ? droit(this.a) : 0 }; this.cabre = 0; this.figure = false; this.tour = this.tours = 0; this.decroche = false; return; }
    if (this.vx > 0) for (const o of this.p.objets) if (o.type === 'canon' && xAvant < o.x && this.x >= o.x && this.y < o.y + 3) { this.canon = o; this.attente = .3; this.x = o.x; this.y = o.y + .8; this.turbo = 0; this.evt.push(['charge']); return; }
    for (const o of this.p.dangers) if (Math.abs(o.x - this.x) < 7) { const q = ou(o, this.temps); if (q && Math.hypot(q[0] - this.x + .25 * Math.sin(this.a), q[1] - this.y - .25 * Math.cos(this.a)) < o.r + (o.type === 'pendule' || o.type === 'presse' ? .32 : .42)) { this.chuter('choc', v, o.type); return; } }
    if (this.x < -20) { this.x = -20; this.vx = Math.max(0, this.vx); }

    const t = this.monde(TETE);
    if (this.contact(t[0], t[1], R_TETE)) { this.chuter('chute', v); return; }
    const d = this.sur[this.sur.length - 1];
    if (touche === 2 && this.x > d + 4 && Math.abs(pente) < .3 && Math.abs(this.p.sol(this.x + .5) - this.p.sol(this.x - .5)) < .4 && !this.p.eaux.some(e => this.x > e.x0 - 2 && this.x < e.x1 + 2)) this.sur.push(this.x);
    if (!this.arrive && this.x > this.p.fin - 5) { this.arrive = true; this.evt.push(['arrivee']); }
  }
  chuter(quoi, v, genre) { if (this.pose) { this.evt.push(['rate', this.pose.tour]); this.pose = null; } this.impact = [this.vx, this.vy, this.w]; this.genre = quoi; this.bas = this.y; this.chutes++; this.arriere = quoi === 'bascule'; this.tombe = 1e-3; this.turbo = 0; this.evt.push([quoi, v, genre]); this.vx *= quoi === 'lave' ? .2 : .5; this.vy = quoi === 'lave' ? 3 : Math.max(1.5, this.vy * .2); }
  /* Le premier endroit plat et libre après x */
  derriere(x) { const p = this.p, s = p.sol, loin = (l, a, b) => !l.some(e => a < (e.x1 ?? e.x) + 2.5 && b > (e.x0 ?? e.x) - 2.5); for (let q = x + 2; q < Math.min(x + 220, p.fin - 4); q += .5) if (Math.abs(s(q + .7) - s(q - .7)) < .5 && Math.abs(s(q + 4) - s(q)) < 3 && loin(p.eaux, q, q) && loin(p.gouffres, q, q) && loin(p.objets.filter(o => o.type !== 'pont'), q, q) && loin(p.dangers, q, q) && !(p.fuites || []).some(f => q > f.x0 && q < f.x1)) return q; return 0; }
  /* On repart un peu avant la chute, à un endroit où le vélo tenait debout, avec un petit élan */
  relever() {
    const ou = this.x, P = this.p.points.filter(x => x < ou - 2); if (P.length) this.sur = [P[P.length - 1]];
    while (this.sur.length > 1 && this.sur[this.sur.length - 1] > ou - 9) this.sur.pop();
    let x = this.sur[this.sur.length - 1];
    // Trois chutes de suite au même endroit : on repart juste après, personne ne reste bloqué (sauf chez le dragon)
    this.memes = Math.abs(ou - (this.ou || -99)) < 6 ? this.memes + 1 : 1; this.ou = ou;
    if (this.memes > 2 && !P.length) { const s = this.p.sol, sur = q => Math.abs(s(q + .6) - s(q - .6)) < .5 && !this.p.eaux.some(e => q > e.x0 - 2 && q < e.x1 + 2) && !this.p.objets.some(o => o.type !== 'pont' && Math.abs(o.x - q) < 1.6); for (let q = ou + 2; q < ou + 14; q += .5) if (sur(q)) { x = q; this.sur = [q]; this.memes = 0; break; } }
    // La course de la semaine et le bike park sont pour tout le monde : quatre chutes sans passer un nouveau point, et on repart derrière l'obstacle. Le temps perdu suffit comme prix
    if (this.p.clement && P.length) { this.ici = this.ici && this.ici[0] === x ? [x, this.ici[1] + 1, Math.max(this.ici[2], ou)] : [x, 1, ou]; if (this.ici[1] > 3) { const q = this.derriere(this.ici[2]); if (q) { x = q; this.ici = null; } } }
    this.poser(x); this.vx = P.length ? 4 : 2; this.souffle = Math.max(P.length ? 100 : 60, this.souffle); this.vide = false; if (P.length && !this.boosts) this.boosts = 1; this.evt.push(['releve']);   // chez le dragon, chaque nouvel essai a droit à son boost
  }
}
