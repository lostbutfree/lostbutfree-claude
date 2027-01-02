/* Un robot joue chaque parcours pour vérifier qu'il se termine. Usage : node jeu/essais/robot.mjs [course], ou robot.mjs semaines 0 50 pour une part des semaines seulement */
import { LISTE, construire } from '../parcours.js';
import { COURSES } from '../courses.js';
import { cetteSemaine } from '../jour.js';
import { readFileSync } from 'node:fs';
import { Velo } from '../physique.js';
import { joueurs } from './joueurs.mjs';
import { Ecole, LECONS } from '../ecole.js';
const DT = 1 / 60;
let rate = 0;
// Chaque route a sa place dans le classement
{ const s = readFileSync(new URL('../../compte/sync_firebase.js', import.meta.url), 'utf8'); for (const p of LISTE) if (!s.includes(`'${p.id}-${p.edition}'`)) { rate++; console.log(`${p.id}-${p.edition} manque dans JEU (compte/sync_firebase.js)`); } }
// Un wheeling se tient en équilibre par petits appuis, retombe si on lâche, bascule si on garde la touche
for (const [nom, j, attendu] of [['équilibre', v => v.leve < .75, 'wheeling'], ['lâché', (v, t) => t < 2.4, ''], ['gardé', () => true, 'bascule']]) {
  const p = construire('foret'), v = new Velo(p); let vu = '', duree = 0; for (let t = 0; t < 6; t += DT) for (const [n, x] of v.avancer(DT, { pedale: true, cabre: t > 2 && t < 5 && j(v, t) })) if (['wheeling', 'bascule', 'chute'].includes(n) && !vu) { vu = n; duree = x; }
  console.log(`wheeling ${nom} : ${vu || 'rien'} ${duree.toFixed(1)}`); if (vu !== attendu) rate++;
}
// Le terrain d'essai : chaque module se réussit, et celui qui ne sait que pédaler arrive au bout
{ const p = construire('terrain'), R = p.bois[2], essai = (nom, j, attendu) => { const v = new Velo(p), E = new Ecole(p); let t = 0; while (!v.arrive && t < 200) { E.avancer(v, v.avancer(DT, j(v, p.zones[E.ou(v.x)].id)).slice()); t += DT; } console.log(`terrain ${nom} : ${v.arrive ? 'arrivé' : 'BLOQUÉ à ' + v.x.toFixed(0)}, ${v.chutes} chutes, réussi : ${E.su.join(', ')}`); if (!v.arrive || attendu.some(k => !E.su.includes(k))) rate++; };
  essai('pédale', v => ({ pedale: v.air === 0 }), ['rouler', 'boucle']);
  essai('complet', (v, z) => ({ pedale: v.air === 0 || z === 'salto' && v.air > .06 && v.tour < 4.9, cabre: z === 'roue' && v.leve < .75, saut: z === 'sauter' && p.objets.some(o => o.type === 'tronc' && o.x > v.x && o.x - v.x < 1.6) || p.bois.some(b => b === R ? v.x > b.x1 - .75 && v.x < b.x1 : v.x > b.x0 + 3.1 && v.x < b.x0 + 3.6) }), LECONS.map(l => l.id)); }
// Les quatre premières routes ; celles de courses.js ont leur robot à elles (courses.mjs)
for (const { id, duree } of LISTE.filter(p => !COURSES.some(q => q.id === p.id))) for (const [nom, j] of Object.entries(joueurs)) {
  const p = construire(id), v = new Velo(p), chutes = [], pris = new Set(), luc = new Set(); if (process.argv[2] && process.argv[2] !== id) continue; let t = 0, vmax = 0, air = 0, lent = 0;
  while (!v.arrive && t < 600) { const e = v.avancer(DT, j(v, p)).slice(); if (chutes.length > 25) break; t += DT; for (const q of e) if (q[0] === 'chute' || q[0] === 'lave') chutes.push(q[0][0] + Math.round(v.x) + '@' + v.vx.toFixed(0)); vmax = Math.max(vmax, v.vx); air = Math.max(air, v.air); if (Math.abs(v.vx) < 1) lent += DT;
    p.copains.forEach((c, i) => { if (Math.hypot(c.x - v.x, c.y - v.y - .2) < 1.15) pris.add(i); }); p.lucioles.forEach((c, i) => { if (!luc.has(i) && Math.hypot(c.x - v.x, c.y - v.y - .2) < 1) { luc.add(i); v.luciole(); } }); }
  if (!v.arrive && !(id === 'volcan' && nom !== 'cascadeur')) rate++;   // le volcan demande de sauter et de garder ses boosts
  console.log(`${id.padEnd(7)}${nom.padEnd(10)}${v.arrive ? 'arrivé' : 'BLOQUÉ à ' + v.x.toFixed(0)} ${t.toFixed(0)} s (nuit ${duree}) · ${p.fin.toFixed(0)} m · chutes ${chutes.length} ${[...new Set(chutes)]} · copains ${[...pris]}/${p.copains.length} · lucioles ${luc.size}/${p.lucioles.length} · max ${(vmax * 3.6).toFixed(0)} km/h · saut ${air.toFixed(1)} s · à l'arrêt ${lent.toFixed(0)} s`);
}
// Les 200 prochaines courses de la semaine : même le débutant arrive, et avant la nuit, sans rester coincé
let tardives = 0; const SEM = process.argv[2] === 'semaines', DE = SEM ? +process.argv[3] || 0 : 0, A = SEM ? +process.argv[4] || 200 : 200;
if (!process.argv[2] || SEM) { let pire = 0, lon = [], tard = [], chutes = 0, luc = 99; for (let k = DE; k < A; k++) { const id = cetteSemaine(new Date(Date.UTC(2027, 0, 1 + 7 * k))), p = construire(id); lon.push(p.fin); luc = Math.min(luc, p.lucioles.length); for (const nom of ['debutant', 'habitue']) { const v = new Velo(p); let t = 0; while (!v.arrive && t < 400) { v.avancer(DT, joueurs[nom](v, p)); t += DT; } chutes += v.chutes; if (!v.arrive) { rate++; console.log(id, nom, 'BLOQUÉ à', v.x.toFixed(0)); } const q = t / p.duree; pire = Math.max(pire, nom === 'habitue' ? q : 0); if (nom === 'habitue') tard.push(q); if (nom === 'habitue' && q > 1) { tardives++; console.log(id, 'nuit trop tôt', t.toFixed(0), p.duree); } } }
  tard.sort((a, b) => a - b); console.log(`courses de la semaine : ${A - DE} · ${Math.min(...lon).toFixed(0)} à ${Math.max(...lon).toFixed(0)} m · habitué à ${(tard[0] * 100).toFixed(0)} à ${(pire * 100).toFixed(0)} % du jour · ${chutes} chutes en ${2 * (A - DE)} courses · au moins ${luc} lucioles`); if (tardives > (A - DE) * .1) rate++; }   // ce robot-là ne vise pas : une semaine sur dix peut lui échapper ; semaines.mjs, lui, doit toutes les finir bien avant la nuit
process.exit(rate ? 1 : 0);
