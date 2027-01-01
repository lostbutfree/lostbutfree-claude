/* Un robot joue chaque parcours pour vérifier qu'il se termine. Usage : node jeu/essais/robot.mjs */
import { LISTE, construire } from '../parcours.js';
import { Velo } from '../physique.js';
const DT = 1 / 60;
const joueurs = {
  // Garde le doigt sur « pédaler » et ne saute jamais : le pire débutant doit quand même arriver
  debutant: () => ({ pedale: true, frein: false, saut: false }),
  // Gère son souffle et saute les obstacles
  habitue: (v, p) => { const d = Math.max(1.0, v.vx * .2), o = p.objets.some(o => (o.type === 'tronc' || o.type === 'rocher') && o.x - (o.l || 0) / 2 - v.x > d && o.x - (o.l || 0) / 2 - v.x < d + .5), e = p.eaux.some(e => e.x0 - v.x > .6 && e.x0 - v.x < 1.1);
    if (v.souffle < 12) v.pause = true; if (v.souffle > 55) v.pause = false; return { pedale: !v.pause && v.vx < 11, frein: v.vx > 15 || (v.pause && v.vx < 1), saut: o || e }; }
};
let rate = 0;
for (const { id, duree } of LISTE) for (const [nom, j] of Object.entries(joueurs)) {
  const p = construire(id), v = new Velo(p), chutes = [], pris = new Set(), luc = new Set(); let t = 0, vmax = 0, air = 0, lent = 0;
  while (!v.arrive && t < 600) { const e = v.avancer(DT, j(v, p)); t += DT; for (const q of e) if (q[0] === 'chute') chutes.push(Math.round(v.x)); vmax = Math.max(vmax, v.vx); air = Math.max(air, v.air); if (Math.abs(v.vx) < 1) lent += DT;
    p.copains.forEach((c, i) => { if (Math.hypot(c.x - v.x, c.y - v.y - .2) < 1.15) pris.add(i); }); p.lucioles.forEach((c, i) => { if (Math.hypot(c.x - v.x, c.y - v.y - .2) < 1) luc.add(i); }); }
  if (!v.arrive) rate++;
  console.log(`${id.padEnd(7)}${nom.padEnd(10)}${v.arrive ? 'arrivé' : 'BLOQUÉ à ' + v.x.toFixed(0)} ${t.toFixed(0)} s (nuit ${duree}) · ${p.fin.toFixed(0)} m · chutes ${chutes} · copains ${[...pris]}/${p.copains.length} · lucioles ${luc.size}/${p.lucioles.length} · max ${(vmax * 3.6).toFixed(0)} km/h · saut ${air.toFixed(1)} s · à l'arrêt ${lent.toFixed(0)} s`);
}
process.exit(rate ? 1 : 0);
