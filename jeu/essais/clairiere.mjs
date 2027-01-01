/* La clairière jouée par des robots : celui qui ne fait rien perd sa bande, celui qui joue bien passe l'hiver. Usage : node jeu/essais/clairiere.mjs */
import * as G from '../gestion.js';
let s = 1; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const plante = c => ['courge', 'carotte', 'chou', 'radis'].find(g => G.pousse(c, g));
function jardin(c) { G.recolter(c); G.arroser(c); if (plante(c)) for (let i = 0; i < 8; i++) if (!c.parcelles[i]) G.planter(c, i, plante(c)); }
const rouler = (c, route, q) => G.revenir(c, { route, copains: G.absents(c).slice(0, q > .5 ? 2 : 1), lucioles: 44 * q, total: 44, nuit: q < .3 });
const J = {
  paresseux: () => {},
  cycliste: c => rouler(c, ['foret', 'cote', 'col'][c.jour % 3], .6),              // ne fait que rouler
  jardinier: c => { jardin(c); while (c.gestes) G.couper(c); },                     // ne sort jamais
  debutant: c => { G.batir(c, 'cabane'); if (c.jour % 4 === 2) return rouler(c, r() < .5 ? 'foret' : 'cote', .4); jardin(c); while (c.gestes) G.couper(c); },
  malin: c => {
    const but = ['cabane', 'dortoir', 'reserve', 'serre', 'puits'].find(b => !G.a(c, b)), B = G.BATIMENTS[but]; if (B) G.batir(c, but);
    for (const b of c.bande) b.m = b.moral < 2 ? 'repos' : G.DONS[b.n];
    if (G.peutPartir(c) && ((B && c.pierre < B.pierre) || G.absents(c).length) && c.repas > G.faim(c) * 1.5 && c.bois > G.chauffe(c) * 1.5) return rouler(c, B && c.pierre < B.pierre ? 'col' : c.repas < 12 ? 'cote' : 'foret', .7);
    if (c.repas < G.faim(c) * 2) while (c.gestes > 2 && G.lancer(c)) c.repas += r() < .7 ? 2 : 0; if (c.bois < 14 + c.jour * .8) G.couper(c); jardin(c); while (c.gestes) G.couper(c);
  }
};
let rate = 0; const M = {};
for (const [nom, f] of Object.entries(J)) {
  const N = 300, l = []; for (let k = 0; k < N; k++) { const c = G.nouvelle(r); let max = 0; while (!c.fini) { f(c); G.soir(c, r); if (!G.valide(JSON.parse(JSON.stringify(c)))) { rate++; console.log('état invalide', nom, c.jour); break; } max = Math.max(max, c.bande.length); } l.push({ c, max }); }
  const m = k => l.reduce((n, x) => n + k(x), 0) / N; M[nom] = { bande: m(x => x.c.bande.length), note: m(x => G.note(x.c)) };
  console.log(`${nom.padEnd(10)} bande à la fin ${M[nom].bande.toFixed(1)} (au plus ${m(x => x.max).toFixed(1)}) · partis ${m(x => x.c.partis).toFixed(1)} · bâtiments ${m(x => x.c.bat.length).toFixed(1)} · repas ${m(x => x.c.repas).toFixed(0)} · bois ${m(x => x.c.bois).toFixed(0)} · pierre ${m(x => x.c.pierre).toFixed(0)} · note ${M[nom].note.toFixed(0)}`);
}
if (!(M.malin.bande >= 6)) { rate++; console.log('RATÉ : bien jouer ne suffit pas'); } if (M.malin.note < 1.25 * Math.max(M.cycliste.note, M.jardinier.note, M.debutant.note)) { rate++; console.log('RATÉ : une seule activité vaut presque aussi bien'); } if (M.debutant.bande < 1) { rate++; console.log('RATÉ : un débutant perd tout le monde'); }
process.exit(rate ? 1 : 0);
