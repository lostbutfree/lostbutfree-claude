/* Le vélo : un corps rigide posé sur deux roues à ressort, face à la ligne de sol d'un parcours.
   Aucun dessin et aucun bouton ici, pour pouvoir le faire rouler tout seul dans essais/robot.mjs. */
import { PAS } from './parcours.js';
export const ROUE = { r: .34, ar: [-.54, -.28], av: [.56, -.28] };
const G = 11, TETE = [.14, 1.06], R_TETE = .2, INERTIE = .34, SOUS = 1 / 300;

export class Velo {
  constructor(parcours) { this.p = parcours; this.chutes = 0; this.temps = 0; this.saltos = 0; this.souffle = 100; this.sur = [parcours.depart]; this.poser(parcours.depart); }
  poser(x) {
    const s = this.p.sol, pente = Math.atan2(s(x + .55) - s(x - .55), 1.1);
    Object.assign(this, { x, y: s(x) + .64, a: pente, vx: 0, vy: 0, w: 0, tombe: 0, air: 0, sol2: 0, tour: 0, rot: [0, 0], enf: [0, 0], vr: [0, 0], fraisPedale: true, fraisFrein: true, recharge: 0, souple: 0, evt: [] });
  }
  monde(l) { const c = Math.cos(this.a), s = Math.sin(this.a); return [this.x + l[0] * c - l[1] * s, this.y + l[0] * s + l[1] * c]; }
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
  avancer(dt, cmd) {
    this.evt.length = 0; this.reste = (this.reste || 0) + Math.min(dt, .05);
    if (cmd.saut) this.souhait = .13;                  // un saut demandé juste avant de toucher le sol compte quand même
    while (this.reste >= SOUS) { this.reste -= SOUS; this.pas(SOUS, cmd); }
    return this.evt;
  }
  pas(dt, cmd) {
    if (!this.arrive) this.temps += dt;
    if (this.tombe) { this.tombe += dt; this.vx *= 1 - 2.5 * dt; this.vy -= G * dt; this.x += this.vx * dt; this.y += this.vy * dt; const s = this.p.sol(this.x) + .3; if (this.y < s) { this.y = s; this.vy = 0; } if (this.tombe > 1.5) this.relever(); return; }
    let fx = 0, fy = -G, couple = 0, touche = 0;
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
      if (k === 0 && pedale) T += this.vide ? Math.min(7.6, 9.5 / Math.max(1, vt)) : Math.min(vt < 2.5 ? 8 : 6.8, 42 / Math.max(1, vt));   // la cuisse, puis la puissance ; à bout de souffle on avance au pas, mais on avance
      if (frein) T -= Math.max(-4.5, Math.min(4.5, vt * 8));
      if (this.arrive) T = Math.max(-5, Math.min(3, (Math.min(7, Math.max(Math.sqrt(7 * Math.max(0, this.p.fin + 3.5 - this.x)) - .3, 0)) - vt) * 5));   // au camp, il se range tout seul
      T = Math.max(-1.1 * N, Math.min(1.1 * N, T));
      fx += N * nx + T * tx; fy += N * ny + T * ty;
      couple += (rx * ny - ry * nx) * N + (rx * ty - ry * tx) * T * .3;
      this.vr[k] = vt; this.rot[k] -= vt / ROUE.r * dt; pente += Math.atan2(ty, tx) / 2;
    }
    fx -= .016 * v * this.vx; fy -= .016 * v * this.vy;
    for (const e of this.p.eaux) if (this.x > e.x0 && this.x < e.x1 && this.y - .62 < e.y + .05) { fx -= 2.6 * this.vx; if (!this.mouille) { this.mouille = true; this.evt.push(['plouf', v]); } }
    if (this.mouille && !this.p.eaux.some(e => this.x > e.x0 - 1 && this.x < e.x1 + 1)) this.mouille = false;

    // Le souffle : il part en pédalant, plus vite en montée, et revient en roue libre
    if (pedale && touche) this.souffle -= (4.5 + 13 * Math.max(0, Math.sin(this.a))) * dt; else this.souffle += (v < 1 ? 26 : 15) * dt;
    this.souffle = Math.max(0, Math.min(100, this.souffle)); if (this.souffle <= 0) { if (!this.vide) this.evt.push(['essouffle']); this.vide = true; } else if (this.souffle > 28) this.vide = false;

    // En l'air : réappuyer penche le vélo. Garder le doigt depuis le sol ne fait rien, pour ne pas punir les débutants.
    if (touche) { this.fraisPedale = this.fraisFrein = false; if (this.air > .12) this.airAvant = this.air; if (this.air > .25 && Math.abs(this.tour) > 4.6) { this.saltos++; this.souffle = 100; this.evt.push(['salto']); } this.air = 0; this.tour = 0; this.souple = .09; }
    else {
      this.air += dt; this.souple -= dt; this.tour += this.w * dt;
      if (!cmd.pedale) this.fraisPedale = true; if (!cmd.frein) this.fraisFrein = true;
      const haut = this.fraisPedale && cmd.pedale, bas = this.fraisFrein && cmd.frein;
      if (haut && this.w < 5.2) couple += 10 * INERTIE; if (bas && this.w > -5.2) couple -= 10 * INERTIE;
      if (!haut && !bas) { const s = this.p.sol, x = this.x + this.vx * .25, vise = Math.atan2(s(x + .6) - s(x - .6), 1.2); let d = vise - this.a; d = Math.atan2(Math.sin(d), Math.cos(d)); couple += (d * 9 - this.w * 3.4) * INERTIE; }
    }
    // Coincé contre un obstacle alors qu'on pousse : il soulève son vélo, personne ne reste bloqué
    this.coince = pedale && touche && Math.abs(this.vx) < .7 ? (this.coince || 0) + dt : 0;
    if (this.coince > .7) { this.coince = 0; this.vy = 3.4; this.vx = 2.3; this.souple = 0; this.evt.push(['porte']); }
    this.recharge -= dt; this.souhait = (this.souhait || 0) - dt;
    if (this.souhait > 0 && this.souple > 0 && this.recharge <= 0 && !this.arrive) { this.vy = Math.max(this.vy, 0) * .9 + 4.5; this.recharge = .35; this.souhait = this.souple = 0; this.evt.push(['saut']); }

    this.vx += fx * dt; this.vy += fy * dt; this.w += couple / INERTIE * dt; this.w *= 1 - (touche ? 2.2 : .5) * dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.a += this.w * dt;
    if (this.x < -20) { this.x = -20; this.vx = Math.max(0, this.vx); }

    const t = this.monde(TETE);
    if (this.contact(t[0], t[1], R_TETE)) { this.chutes++; this.tombe = dt; this.evt.push(['chute', v]); this.vx *= .5; this.vy = Math.max(1.5, this.vy * .2); return; }
    const d = this.sur[this.sur.length - 1];
    if (touche === 2 && this.x > d + 4 && Math.abs(pente) < .3 && Math.abs(this.p.sol(this.x + .5) - this.p.sol(this.x - .5)) < .4 && !this.p.eaux.some(e => this.x > e.x0 - 2 && this.x < e.x1 + 2)) this.sur.push(this.x);
    if (!this.arrive && this.x > this.p.fin - 5) { this.arrive = true; this.evt.push(['arrivee']); }
  }
  /* On repart un peu avant la chute, à un endroit où le vélo tenait debout, avec un petit élan */
  relever() {
    const ou = this.x; while (this.sur.length > 1 && this.sur[this.sur.length - 1] > ou - 9) this.sur.pop();
    const x = this.sur[this.sur.length - 1]; this.poser(x); this.vx = 2; this.souffle = Math.max(60, this.souffle); this.vide = false; this.evt.push(['releve']);
  }
}
