/* La clairière jouée par des robots : celui qui ne fait rien perd sa bande, celui qui prévoit passe l'hiver. Usage : node jeu/essais/clairiere.mjs */
import * as G from '../gestion.js';
import * as H from '../histoire.js';
let s = 1; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const ORDRE = ['courge', 'carotte', 'chou', 'pois', 'radis'];
const betement = c => ORDRE.find(g => G.pousse(c, g)), reste = c => G.FIN - c.jour;
/* Le bon jardinier regarde la terre, la culture d'avant et le temps qui reste */
const bien = (c, q) => ORDRE.filter(g => G.pousse(c, g) && G.PLANTS[g].jours <= reste(c) && (G.a(c, 'serre') || G.PLANTS[g].mois.includes(G.saison(Math.min(28, c.jour + G.PLANTS[g].jours - 1))))).sort((x, y) => v(q, y) - v(q, x))[0], v = (q, g) => (G.rendement(q, g) + G.PLANTS[g].sol * 1.6) / (G.PLANTS[g].jours + .6);
function jardin(c, choix) { G.recolter(c); G.arroser(c); for (let i = 0; i < 8; i++) if (!c.parcelles[i].p) { const g = choix(c, c.parcelles[i]); if (g) G.planter(c, i, g); } G.arroser(c); }
const rouler = (c, route, q) => G.revenir(c, { route, copains: G.absents(c).slice(0, q > .5 ? 2 : 1), lucioles: 44 * q, total: 44, nuit: q < .3 });
const J = {
  paresseux: () => {},
  cycliste: c => rouler(c, ['foret', 'cote', 'col'][c.jour % 3], .6),              // ne fait que rouler
  jardinier: c => { jardin(c, betement); while (G.couper(c)); },                    // ne sort jamais, replante toujours pareil
  debutant: c => { G.batir(c, 'cabane'); if (c.jour % 4 === 2) return rouler(c, ['foret', 'cote', 'col'][r() * 3 | 0], .4); jardin(c, betement); while (G.couper(c)); },
  malin: (c, rase) => {
    const veut = H.objectifs(c).filter(o => !o.fait).map(o => o.texte).join(), va = /col de la/.test(veut) ? 'col' : /côte aux/.test(veut) ? 'cote' : /forêt du/.test(veut) ? 'foret' : null;
    const R = G.registre(c), V = R.hiver, hiver = G.saison(c.jour) === 3, but = ['cabane', 'bucher', 'fumoir', 'dortoir', 'reserve', 'puits', 'atelier', 'palissade', 'serre'].find(b => !G.a(c, b)), B = G.BATIMENTS[but];
    const froid = G.chaleur(c) < V.bois * (c.jour > 12 ? 1 : .3); if (B && (!froid || c.jour < 15 || but === 'cabane')) G.batir(c, but); if (!froid) for (const o of ['hache', 'arrosoir', 'remorque', 'nasse']) G.forger(c, o);
    for (const b of c.bande) G.affecter(c, b.n, b.moral < 1.5 ? 'repos' : G.DONS[b.n] === 'bois' && /respirer la forêt/.test(veut) && c.jour < 19 && c.foret < 50 && R.bois > 2 && !rase ? 'cueillette' : G.DONS[b.n]); if (c.menace && !c.bande.some(b => b.m === 'guet') && c.bande.length) G.affecter(c, c.bande.at(-1).n, 'guet');
    for (let i = 0; c.troc && i < 3; i++) { const o = c.troc[i], U = { frais: 1.4, conserves: 2.4, sec: 2, vert: 1, pierre: 3, graines: 1.6 }; if (c[o.x] - o.m > 12 && o.n * U[o.y] > o.m * U[o.x]) G.echanger(c, i); }
    const manque = B && c.pierre < B.pierre, place = G.absents(c).length; if (G.peutPartir(c) && (manque || place) && R.vivres > 1.8 && R.bois > 1.8 && !(hiver && c.bande.length > 3)) return rouler(c, manque ? 'col' : R.vivres < 3 ? 'cote' : 'foret', .7); if (G.peutPartir(c) && c.jour > 11 && froid && c.foret < 40 && R.vivres > 2 && c.jour % 2) return rouler(c, 'foret', .7);
    if (va && G.peutPartir(c) && R.vivres > 1.5 && R.bois > 1.5) return rouler(c, va, .7); jardin(c, bien); if (R.vivres < 2.5) while (c.heures > 2 && G.lancer(c)) if (r() < .7) G.prise(c, r() < .5 ? 1 : 2); if (c.frais > R.faim * 1.5 + 3 && c.conserves < V.vivres * 1.3) G.fumer(c); G.nourrir(c); while ((rase || c.foret > (/respirer la forêt/.test(veut) ? 48 : 36) || reste(c) < 9 && G.chaleur(c) < G.chauffe(c) * 4) && G.couper(c)); while (G.lancer(c)) if (r() < .7) G.prise(c, 1);
  }
};
let rate = 0; const M = {}, dit = (ok, t) => { if (!ok) { rate++; console.log('RATÉ : ' + t); } };
const note = c => { H.suivre(c); if (c.h.lire !== null) H.lue(c); H.suivre(c); if (!H.valide(JSON.parse(JSON.stringify(c.h)))) { rate++; console.log('histoire invalide'); } };
function jouer(nom, f, niveau, ans = 1) {
  const N = 300, l = []; for (let k = 0; k < N; k++) { const c = G.nouvelle(niveau, r); let max = 0; for (let a = 0; a < ans; a++) { if (a) G.continuer(c, r); while (!c.fini) { f(c, false); note(c); G.soir(c, r); note(c); if (!G.valide(JSON.parse(JSON.stringify(c)))) { rate++; console.log('état invalide', nom, JSON.stringify(c)); break; } max = Math.max(max, c.bande.length); } } l.push({ c, max }); }
  const m = k => l.reduce((n, x) => n + k(x), 0) / N, o = { bande: m(x => x.c.bande.length), note: m(x => G.note(x.c)), ch: m(x => x.c.h.n), bout: m(x => +(x.c.h.n >= H.CHAPITRES.length)) };
  console.log(`${`${nom} ${G.NIVEAUX[niveau].nom}${ans > 1 ? `, an ${ans}` : ''}`.padEnd(24)} bande ${o.bande.toFixed(1)} (au plus ${m(x => x.max).toFixed(1)}, 9 dans ${(m(x => +(x.c.bande.length === 9)) * 100).toFixed(0)} %) · partis ${m(x => x.c.partis).toFixed(1)} · bât. ${m(x => x.c.bat.length).toFixed(1)} · outils ${m(x => x.c.outils.length).toFixed(1)} · frais ${m(x => x.c.frais).toFixed(0)} · cons. ${m(x => x.c.conserves).toFixed(0)} · bois ${m(x => G.chaleur(x.c)).toFixed(0)} · pierre ${m(x => x.c.pierre).toFixed(0)} · forêt ${m(x => x.c.foret).toFixed(0)} · note ${o.note.toFixed(0)} · chapitre ${o.ch.toFixed(1)}, histoire finie ${(o.bout * 100).toFixed(0)} %`); return o;
}
for (const [nom, f] of Object.entries(J)) M[nom] = jouer(nom, f, 1); const doux = jouer('malin', J.malin, 0), rude = jouer('malin', J.malin, 2), an3 = jouer('malin', J.malin, 1, 3), an5 = jouer('malin', J.malin, 1, 5); const debDoux = jouer('debutant', J.debutant, 0);
const rase = jouer('malin qui rase', c => J.malin(c, true), 1, 3); dit(rase.note < an3.note, 'raser la forêt paie plus que la ménager');
dit(M.malin.bande >= 5, 'bien jouer ne suffit pas'); dit(rude.bande < 8.5 && an3.bande < 8.6, 'même rude ou à la longue, aucun risque : trop facile'); dit(M.malin.note > 1.3 * Math.max(M.cycliste.note, M.jardinier.note, M.debutant.note), 'une seule activité vaut presque aussi bien'); dit(debDoux.bande >= 1.5, 'un débutant perd tout le monde, même en Tranquille'); dit(doux.bande >= M.malin.bande - .3 && M.malin.bande > rude.bande + .3, 'les difficultés ne se suivent pas'); dit(rude.bande >= 2.5, 'le niveau rude est injouable'); dit(an3.bande >= 3, 'la troisième année est injouable');
dit(M.malin.ch >= 3 && M.malin.ch < 6.5, 'l’histoire avance trop vite ou trop lentement la première année'); dit(an3.bout > .4 && an5.bout > .75, 'l’histoire ne se finit pas en quelques années'); dit(M.debutant.ch >= 1, 'un débutant ne voit pas le deuxième chapitre');
/* Une partie des premières règles doit continuer */
dit(G.valide(G.migrer({ jour: 9, gestes: 2, bois: 5, pierre: 1, repas: 9, graines: 2, parcelles: [{ g: 'radis', age: 1, eau: true }, ...Array(7).fill(null)], bat: ['cabane'], bande: [{ n: 'ours', m: 'bois', moral: 3 }], temps: 'soleil', demain: 'soleil', partis: 0, sorties: 1, fini: false })), 'une ancienne partie est perdue');
process.exit(rate ? 1 : 0);
