/* Les petits jeux vérifiés sans écran : cuisine, chantier, pêche complète ; chaque recette et chaque espèce peut s'obtenir.
   Usage : node jeu/essais/jeux.mjs */
import { cuisine, chantier } from '../epreuves.js';
import { Peche, POISSONS, APPATS, COINS } from '../peche.js';
import * as G from '../gestion.js';
const DT = 1 / 60; let rate = 0; const faux = t => { rate++; console.log('RATÉ :', t); };
/* Un joueur : adroit, ou qui appuie n'importe quand */
function jouer(E, adroit) {
  let n = 0, tenu = false, i = -1; while (!E.finie && n++ < 20000) { const e = E.etape, x = e.curseur; if (i !== E.i) { i = E.i; tenu = false; }
    if (!adroit) { if (Math.random() < .04) { tenu = !tenu; E.appui(tenu); } }
    else if (e.bouton === 'Souffler') { const v = x < e.zones[0].x; if (v !== tenu) E.appui(tenu = v); }
    else if (e.bouton === 'Frapper') { if (!tenu) E.appui(tenu = true); else if (Math.abs(e.zones[0].x - x) < .02) { E.appui(false); tenu = false; } }
    else { const z = e.zones.find(z => !z.e && Math.abs(z.x - x) < z.l * .5); if (z) { E.appui(true); E.appui(false); } }
    E.avancer(DT); }
  if (!E.finie) faux('une épreuve ne finit pas'); return [E.note, n * DT];
}
for (const [nom, faire] of [['cuisine vive', () => cuisine({ vif: true })], ['cuisine douce', () => cuisine({ vif: false })], ['chantier 1 h', () => chantier(1)], ['chantier 4 h', () => chantier(4)]]) {
  const m = k => { let s = 0, t = 0; for (let i = 0; i < 200; i++) { const r = jouer(faire(), k); s += r[0]; t += r[1]; } return [s / 200, t / 200]; }, a = m(true), b = m(false); console.log(`${nom.padEnd(14)} adroit ${a[0].toFixed(1)} sur 3 en ${a[1].toFixed(0)} s · au hasard ${b[0].toFixed(1)}`); if (a[0] < 2.5) faux(nom + ' trop dur'); if (b[0] > 1.8) faux(nom + ' se gagne sans jouer'); if (a[1] > 25) faux(nom + ' trop long');
}
/* Toutes les espèces, en essayant chaque appât, chaque coin, chaque moment */
const vus = {}, total = { adroit: [0, 0], bourrin: [0, 0] };
for (const appat of Object.keys(APPATS)) for (const coin of Object.keys(COINS)) for (const moment of [[], ['soir'], ['pluie'], ['hiver']]) for (let k = 0; k < 60; k++) for (const qui of ['adroit', 'bourrin']) {
  const p = new Peche({ canne: true, appat, coin, moment }); let t = 0; p.appui(true); const lache = .4 + Math.random() * .5; while (!['pris', 'rate'].includes(p.etat) && t < 90) { p.avancer(DT); t += DT; if (p.etat === 'elan' && t > lache) p.appui(false); else if (p.etat === 'touche' && p.t > .3) p.appui(true); else if (p.etat === 'combat') { if (qui === 'adroit') { p.penche = -p.cote; p.tenu = !(p.saute > 0) && p.tension < 62; } else p.tenu = true; } }
  if (t >= 90) faux('pêche sans fin'); total[qui][1]++; if (p.etat === 'pris') { total[qui][0]++; vus[p.p.id] = (vus[p.p.id] || 0) + 1; }
}
for (const [q, [a, b]] of Object.entries(total)) console.log(`pêche ${q} : ${(a / b * 100).toFixed(0)} % de prises`); if (total.adroit[0] / total.adroit[1] < .85) faux('pêche trop dure'); if (total.bourrin[0] / total.bourrin[1] > .35) faux('la pêche se gagne sans jouer');
for (const p of POISSONS) if (p.eaux.includes('clairiere') && !vus[p.id]) faux('introuvable : ' + p.nom);
/* Chaque recette : des ingrédients qui existent, et pas deux recettes pour le même mélange */
const M = new Set(); for (const p of G.PLATS) { const k = [...p.avec].sort().join(); if (M.has(k)) faux('deux recettes pour ' + k); M.add(k); if (p.avec.some(a => !G.INGREDIENTS[a]) || p.avec.length > 3) faux('recette impossible : ' + p.nom); if (G.plat([...p.avec].reverse()).id !== p.id) faux('l’ordre compte : ' + p.nom); }
console.log(`${G.PLATS.length} recettes, ${POISSONS.length} prises`); console.log(rate ? `${rate} problème(s)` : 'Tout va bien'); process.exit(rate ? 1 : 0);
