/* Les balanciers et les presses se passent-ils ? Pour chacun : part des instants d'arrivée qui passent sans rien faire, à plusieurs allures,
   et la plus longue fenêtre d'affilée. Usage : node jeu/essais/balanciers.mjs */
import { construire, LISTE } from '../parcours.js';
import { ou, leve } from '../physique.js';
const ALLURES = [5, 7, 9, 12]; let rate = 0;
for (const { id } of LISTE) for (const o of construire(id).dangers) {
  if (o.type !== 'pendule' && o.type !== 'presse') continue; const T = o.T || 2 * Math.PI / o.w, pas = 1 / 60, l = [];
  for (const v of ALLURES) {
    const n = Math.round(T / pas), ok = []; for (let i = 0; i < n; i++) { let bon = true; for (let x = -7; x < 7 && bon; x += v * pas) { const [a, b] = ou(o, 10 + i * pas + (x + 7) / v); if (Math.hypot(a - o.x - x, b - o.y - .64 - .25) < o.r + .32) bon = false; } ok.push(bon); }
    let m = 0, c = 0; for (let i = 0; i < 2 * n; i++) { c = ok[i % n] ? c + 1 : 0; m = Math.max(m, c); } l.push([ok.filter(Boolean).length / n, Math.min(m, n) * pas]);
  }
  // La lampe ne ment pas : verte à 4 m du balancier, on passe, de 6 à 14 m/s
  let menti = 0, vert = 0, N = 0; for (let t = 0; t < T; t += pas) { N++; if (!leve(o, t)) continue; vert++; for (const v of [6, 8, 10, 14]) for (let x = -4; x < 7; x += v * pas) { const [a, b] = ou(o, t + (x + 4) / v); if (Math.hypot(a - o.x - x, b - o.y - .89) < o.r + .32) { menti++; break; } } }
  const bien = !menti && vert / N > (o.type === 'presse' ? .22 : .25) && l.every(([p, f]) => p >= .5 && f >= 1); if (!bien) rate++;
  console.log(`${bien ? '' : 'RATÉ '}${id} à ${o.x.toFixed(0)} m (${o.type}) : ${l.map(([p, f], i) => `${ALLURES[i]} m/s ${(p * 100).toFixed(0)} % ${f.toFixed(2)} s`).join(' · ')} · verte ${(vert / N * 100).toFixed(0)} %${menti ? ` MENT ${menti}` : ''}`);
}
process.exit(rate ? 1 : 0);
