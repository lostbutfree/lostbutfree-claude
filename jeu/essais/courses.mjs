/* Chaque course de courses.js doit pouvoir se finir. Usage : node jeu/essais/courses.mjs [id,id] [parties hésitantes] */
import { construire } from '../parcours.js';
import { COURSES } from '../courses.js';
import { Velo } from '../physique.js';
import { paliers } from '../medailles.js';
import { prevoyant } from './prevoyant.mjs';
const ids = process.argv[2] ? process.argv[2].split(',') : COURSES.map(c => c.id), n = +process.argv[3] || 0; let rate = 0, g = 1; const alea = () => (g = g * 16807 % 2147483647) / 2147483647;
for (const id of ids) for (let k = 0; k <= n; k++) {
  const p = construire(id), v = new Velo(p), j = prevoyant({ hesite: k ? .16 : 0, alea }), amis = new Set(), luc = new Set(); let t = 0; while (!v.arrive && t < 400) { v.avancer(1 / 60, j(v)); t += 1 / 60; p.copains.forEach((c, i) => { if (Math.hypot(c.x - v.x, c.y - v.y - .2) < 1.15) amis.add(i); }); p.lucioles.forEach((l, i) => { if (!luc.has(i) && Math.hypot(l.x - v.x, l.y - v.y - .2) < 1) { luc.add(i); v.luciole(); } }); }
  const ok = v.arrive && v.temps >= 35 && (k || v.chutes <= 4 && v.temps <= paliers(p)[2].t * .97); if (!ok) rate++; console.log(`${ok ? '' : 'RATÉ '}${id.padEnd(8)}${k ? 'hésite ' : ''}${v.arrive ? 'arrivé' : 'BLOQUÉ à ' + v.x.toFixed(0)} ${v.temps.toFixed(0)} s (nuit ${p.duree}) · ${p.fin.toFixed(0)} m · ${v.chutes} chutes · copains ${amis.size}/${p.copains.length} · lucioles ${luc.size}/${p.lucioles.length}`);
}
process.exit(rate ? 1 : 0);
