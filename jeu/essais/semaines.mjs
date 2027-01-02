/* Les courses de la semaine depuis le 4 janvier 2027 : chacune doit se finir, et l'or doit être à portée. Usage : node jeu/essais/semaines.mjs [de] [à] */
import { construire } from '../parcours.js';
import { Velo } from '../physique.js';
import { cetteSemaine } from '../jour.js';
import { paliers } from '../medailles.js';
import { prevoyant } from './prevoyant.mjs';
const [de, a] = [+process.argv[2] || 0, +process.argv[3] || 24]; let rate = 0;
for (let k = de; k < a; k++) {
  const p = construire(cetteSemaine(new Date(Date.UTC(2027, 0, 4 + 7 * k)))), v = new Velo(p), j = prevoyant(), amis = new Set(), luc = new Set(), or = paliers(p)[2]; let t = 0, der = 0, ou = [];
  while (!v.arrive && t < 300) { const n = v.chutes; v.avancer(1 / 60, j(v)); if (v.chutes > n) ou.push(v.x | 0); t += 1 / 60; p.copains.forEach((c, i) => { if (Math.hypot(c.x - v.x, c.y - v.y - .2) < 1.15) amis.add(i); }); p.lucioles.forEach((l, i) => { if (!luc.has(i) && Math.hypot(l.x - v.x, l.y - v.y - .2) < 1) { luc.add(i); v.luciole(); } }); }
  const ok = v.arrive && v.chutes <= 3 && v.temps <= or.t * .97 && v.temps >= 35 && luc.size >= or.l && p.copains.length === 5; if (!ok) rate++;
  console.log(`${ok ? '' : 'RATÉ '}${p.id} ${p.niveau} ${p.decor} · ${v.arrive ? v.temps.toFixed(0) + ' s' : 'BLOQUÉ à ' + v.x.toFixed(0)} (or ${or.t}, nuit ${p.duree}) · ${p.fin.toFixed(0)} m · ${v.chutes} chutes ${ou} · copains ${amis.size}/${p.copains.length} · lucioles ${luc.size}/${p.lucioles.length} (or ${or.l}) · ${p.sous}`);
}
process.exit(rate ? 1 : 0);
