/* Un robot joue chaque parcours pour vérifier qu'il se termine. Usage : node jeu/essais/robot.mjs */
import { LISTE, construire } from '../parcours.js';
import { aujourdhui } from '../jour.js';
import { readFileSync } from 'node:fs';
import { Velo } from '../physique.js';
const DT = 1 / 60;
const joueurs = {
  // Garde le doigt sur « pédaler » et ne saute jamais : le pire débutant doit quand même arriver
  debutant: () => ({ pedale: true, frein: false, saut: false }),
  // Gère son souffle et saute les obstacles
  habitue: (v, p) => { const d = Math.max(1.0, v.vx * .2), o = p.objets.some(o => (o.type === 'tronc' || o.type === 'rocher') && o.x - (o.l || 0) / 2 - v.x > d && o.x - (o.l || 0) / 2 - v.x < d + .5), e = p.eaux.some(e => e.x0 - v.x > .6 && e.x0 - v.x < 1.1);
    if (v.souffle < 12) v.pause = true; if (v.souffle > 55) v.pause = false; return { pedale: !v.pause && v.vx < (p.points.length ? 30 : 11), boost: v.souffle < 30 && !p.points.length, frein: (v.vx > 15 && !p.points.length) || (v.pause && v.vx < 1), saut: o || e }; },
  // Saute au bord des grands gouffres et garde ses boosts pour eux
  cascadeur: (v, p) => { const g = p.gouffres.find(g => g.x0 > v.x), d = g ? g.x0 - v.x : 99, c = joueurs.habitue(v, p); return { ...c, saut: c.saut || (d < v.vx * .07 + .6), boost: p.gouffres.length > 0 && d < 16 && d > 8 && g.x1 - g.x0 > 9 }; }
};
let rate = 0;
// Chaque route a sa place dans le classement
{ const s = readFileSync(new URL('../../compte/sync_firebase.js', import.meta.url), 'utf8'); for (const p of LISTE) if (!s.includes(`'${p.id}-${p.edition}'`)) { rate++; console.log(`${p.id}-${p.edition} manque dans JEU (compte/sync_firebase.js)`); } }
// Un wheeling se tient en équilibre par petits appuis, retombe si on lâche, bascule si on garde la touche
for (const [nom, j, attendu] of [['équilibre', v => v.leve < .75, 'wheeling'], ['lâché', (v, t) => t < 2.4, ''], ['gardé', () => true, 'bascule']]) {
  const p = construire('foret'), v = new Velo(p); let vu = '', duree = 0; for (let t = 0; t < 6; t += DT) for (const [n, x] of v.avancer(DT, { pedale: true, cabre: t > 2 && t < 5 && j(v, t) })) if (['wheeling', 'bascule', 'chute'].includes(n) && !vu) { vu = n; duree = x; }
  console.log(`wheeling ${nom} : ${vu || 'rien'} ${duree.toFixed(1)}`); if (vu !== attendu) rate++;
}
for (const { id, duree } of LISTE) for (const [nom, j] of Object.entries(joueurs)) {
  const p = construire(id), v = new Velo(p), chutes = [], pris = new Set(), luc = new Set(); if (process.argv[2] && process.argv[2] !== id) continue; let t = 0, vmax = 0, air = 0, lent = 0;
  while (!v.arrive && t < 600) { const e = v.avancer(DT, j(v, p)).slice(); if (chutes.length > 25) break; t += DT; for (const q of e) if (q[0] === 'chute' || q[0] === 'lave') chutes.push(q[0][0] + Math.round(v.x) + '@' + v.vx.toFixed(0)); vmax = Math.max(vmax, v.vx); air = Math.max(air, v.air); if (Math.abs(v.vx) < 1) lent += DT;
    p.copains.forEach((c, i) => { if (Math.hypot(c.x - v.x, c.y - v.y - .2) < 1.15) pris.add(i); }); p.lucioles.forEach((c, i) => { if (!luc.has(i) && Math.hypot(c.x - v.x, c.y - v.y - .2) < 1) { luc.add(i); v.luciole(); } }); }
  if (!v.arrive && !(id === 'volcan' && nom !== 'cascadeur')) rate++;   // le volcan demande de sauter et de garder ses boosts
  console.log(`${id.padEnd(7)}${nom.padEnd(10)}${v.arrive ? 'arrivé' : 'BLOQUÉ à ' + v.x.toFixed(0)} ${t.toFixed(0)} s (nuit ${duree}) · ${p.fin.toFixed(0)} m · chutes ${chutes.length} ${[...new Set(chutes)]} · copains ${[...pris]}/${p.copains.length} · lucioles ${luc.size}/${p.lucioles.length} · max ${(vmax * 3.6).toFixed(0)} km/h · saut ${air.toFixed(1)} s · à l'arrêt ${lent.toFixed(0)} s`);
}
// Les 400 prochaines routes du jour : même le débutant arrive, et avant la nuit, sans rester coincé
if (!process.argv[2]) { let pire = 0, lon = [], tard = [], chutes = 0, luc = 99; for (let k = 0; k < 400; k++) { const id = aujourdhui(new Date(Date.UTC(2027, 0, 1 + k))), p = construire(id); lon.push(p.fin); luc = Math.min(luc, p.lucioles.length); for (const nom of ['debutant', 'habitue']) { const v = new Velo(p); let t = 0; while (!v.arrive && t < 400) { v.avancer(DT, joueurs[nom](v, p)); t += DT; } chutes += v.chutes; if (!v.arrive) { rate++; console.log(id, nom, 'BLOQUÉ à', v.x.toFixed(0)); } const q = t / p.duree; pire = Math.max(pire, nom === 'habitue' ? q : 0); if (nom === 'habitue') tard.push(q); if (nom === 'habitue' && q > 1) { rate++; console.log(id, 'nuit trop tôt', t.toFixed(0), p.duree); } } }
  tard.sort((a, b) => a - b); console.log(`routes du jour : 400 · ${Math.min(...lon).toFixed(0)} à ${Math.max(...lon).toFixed(0)} m · habitué à ${(tard[0] * 100).toFixed(0)} à ${(pire * 100).toFixed(0)} % du jour · ${chutes} chutes en 800 courses · au moins ${luc} lucioles`); }
process.exit(rate ? 1 : 0);
