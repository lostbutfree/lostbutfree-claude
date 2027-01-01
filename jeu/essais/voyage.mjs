/* Le voyage vérifié sans écran : chaque route sous chaque météo, léger puis chargé, la pêche, la tente, un voyage entier.
   Usage : node jeu/essais/voyage.mjs */
import { construire } from '../parcours.js';
import { Velo } from '../physique.js';
import { joueurs } from './joueurs.mjs';
import * as V from '../voyage.js';
import { Peche, Montage, POISSONS } from '../peche.js';
const DT = 1 / 60; let rate = 0; const faux = t => { rate++; console.log('RATÉ :', t); };
function rouler(id, c, j) { const p = construire(id), v = new Velo(p, c), luc = new Set(); let t = 0; while (!v.arrive && t < 500) { v.avancer(DT, j(v, p)); t += DT; p.lucioles.forEach((l, i) => { if (!luc.has(i) && Math.hypot(l.x - v.x, l.y - v.y - .2) < 1) { luc.add(i); v.luciole(); } }); } return { t, v, q: t / (p.duree * c.jour) }; }
for (const [j, id] of V.JOURS.entries()) for (const m of id === 'volcan' ? ['soleil'] : Object.keys(V.METEOS)) for (const [charge, matos] of [['léger', []], ['chargé', ['tente', 'canne', 'popote', 'trousse']], ['tout', Object.keys(V.MATOS)]]) {
  const c = V.conditions({ ...V.nouveau(), j, matos, meteos: V.JOURS.map(() => m), repas: 'nouilles', sardines: 2 }); let l = `${id.padEnd(7)}${m.padEnd(11)}${charge.padEnd(7)}`;
  for (const nom of id === 'volcan' ? ['cascadeur'] : ['debutant', 'habitue']) { const r = rouler(id, c, joueurs[nom]); l += ` ${nom} ${r.v.arrive ? r.t.toFixed(0) + ' s, ' + (r.q * 100).toFixed(0) + ' %, ' + r.v.chutes + ' chutes' : 'BLOQUÉ à ' + r.v.x.toFixed(0)} ·`; if (!r.v.arrive) rate++; if (nom !== 'debutant' && r.q > 1) { rate++; l += ' NUIT TROP TÔT'; } }
  console.log(l);
}
// Un pêcheur qui réagit en 0,35 s et lâche quand le fil se tend
for (const canne of [false, true]) { let pris = 0, t = 0; const N = 2000, n = {}; for (let i = 0; i < N; i++) { const p = new Peche({ canne }); p.appui(true); p.appui(false); while (!['pris', 'rate'].includes(p.etat) && t < 1e7) { p.avancer(DT); t += DT; if (p.etat === 'touche' && p.t > .35) p.appui(true); else if (p.etat === 'combat') { if (p.tension > 70) p.tenu = false; else if (p.tension < 30) p.tenu = true; } } if (p.etat === 'pris') { pris++; n[p.p.id] = (n[p.p.id] || 0) + 1; } } const q = pris / N; console.log(`pêche ${canne ? 'bonne canne' : 'canne simple'} : ${(q * 100).toFixed(0)} % de prises, ${(t / N).toFixed(0)} s par lancer`, JSON.stringify(n)); if (q < .6) faux('pêche trop dure'); if (Object.keys(n).length !== POISSONS.length) faux('un poisson ne se prend jamais'); }
// Garder la touche sans réfléchir doit casser le fil la plupart du temps
{ let pris = 0; for (let i = 0; i < 1000; i++) { const p = new Peche(); p.appui(true); while (!['pris', 'rate'].includes(p.etat)) { p.avancer(DT); if (p.etat === 'touche') p.appui(true); } pris += p.etat === 'pris'; } console.log(`pêche sans jamais lâcher : ${pris / 10} %`); if (pris > 400) faux('la pêche se gagne sans jouer'); }
for (const g of [false, true]) { let n = 0; for (let i = 0; i < 1000; i++) { const m = new Montage(g); while (!m.fini) { m.avancer(DT); if (Math.abs(m.curseur - .5) < .02 + Math.random() * .2 && m.t > .2) m.taper(); } n += m.reussies; } console.log(`tente ${g ? 'grande' : 'simple'} : ${(n / 1000).toFixed(1)} sardines sur 4 pour un joueur approximatif`); }
// Un voyage entier, en laissant un copain derrière le premier jour
{ const v = V.nouveau(); let total = 0; for (let j = 0; j < 4; j++) { if (!V.valide(JSON.parse(JSON.stringify(v)))) faux('voyage invalide jour ' + j); const l = V.attendus(v, 5), pris = j ? l : l.slice(1); total += pris.length; V.arriver(v, { t: 80, duree: 90, copains: pris, chutes: 1, points: 500, defi: j === 1 }); if (new Set(v.bande).size !== v.bande.length) faux('copain en double'); v.panier = 2; if (!V.mange(v, 'brochettes') || v.panier || V.mange(v, 'nouilles')) faux('repas'); v.sardines = 4; if (!V.fini(v)) { V.dormir(v); const c = V.conditions(v); if (c.boosts !== 2) faux('boosts ' + c.boosts); } } if (!V.fini(v) || v.bande.length !== 9) faux('bande de ' + v.bande.length); console.log(`voyage : ${v.bande.length} copains, ${v.t} s, ${v.points} points`); }
console.log(rate ? `${rate} problème(s)` : 'Tout va bien'); process.exit(rate ? 1 : 0);
