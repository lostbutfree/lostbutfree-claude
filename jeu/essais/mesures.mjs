/* Des bots de styles différents jouent la clairière, et on regarde ce qui se passe vraiment : où la bande s'en va, ce que personne n'utilise,
   où en est l'histoire. Ce n'est pas un contrôle (voir clairiere.mjs) : c'est pour régler. Usage : node jeu/essais/mesures.mjs [parties] [années] */
import * as G from '../gestion.js';
import * as H from '../histoire.js';
const N = +process.argv[2] || 300, ANS = +process.argv[3] || 3; let s = 7; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const veut = c => H.objectifs(c).filter(o => !o.fait).map(o => o.texte).join(' | '), route = t => /col de la/.test(t) ? 'col' : /côte aux/.test(t) ? 'cote' : /forêt du/.test(t) ? 'foret' : null;
const PL = ['courge', 'carotte', 'chou', 'pois', 'radis'], rouler = (c, x, q) => G.revenir(c, { route: x, copains: G.absents(c).slice(0, r() < q ? 2 : 1), lucioles: 44 * q, total: 44, nuit: r() > q + .25 });
const valeur = (c, q, g) => (G.rendement(q, g) + G.PLANTS[g].sol * 1.6) / (G.PLANTS[g].jours + .6), tient = (c, g) => c.jour + G.PLANTS[g].jours <= G.FIN + 1 && (G.a(c, 'serre') || G.PLANTS[g].mois.includes(G.saison(Math.min(G.FIN, c.jour + G.PLANTS[g].jours - 1))));
function jardin(c, soin) { G.recolter(c); for (const [i, q] of c.parcelles.entries()) if (!q.p) { const l = PL.filter(g => G.pousse(c, g) && (soin < .5 || tient(c, g))), g = soin > .5 ? l.sort((x, y) => valeur(c, q, y) - valeur(c, q, x))[0] : l[r() * l.length | 0]; if (g) G.planter(c, i, g); } G.arroser(c); }
const pecher = (c, n, q) => { while (n-- > 0 && G.lancer(c)) if (r() < q) G.prise(c, r() < .6 ? 1 : 2); };
/* soin : 0 joue au hasard, 1 lit le registre chaque jour. marge : ce qu'il garde d'avance pour l'hiver. */
const bot = ({ soin, marge = 1, sorties = .35, ordre, eco = true, outils = true }) => c => {
  const R = G.registre(c), W = R.hiver, t = veut(c), S = G.saison(c.jour), x = route(t), absents = G.absents(c).length, erreur = () => r() > soin;
  const tard = Math.min(1, c.jour / 21), froid = G.chaleur(c) < W.bois * marge * tard ** 1.5, maigre = c.conserves + c.frais < Math.max(R.faim * 2.2, W.vivres * marge * .7 * tard ** 2);
  for (const b of c.bande) if (!erreur()) G.affecter(c, b.n, b.moral < 1.6 ? 'repos' : G.DONS[b.n] === 'bois' && eco && c.foret < 26 && S < 2 ? 'cueillette' : G.DONS[b.n]); if (c.menace && !erreur() && c.bande.length && !c.bande.some(b => b.m === 'guet') && !G.a(c, 'palissade')) G.affecter(c, c.bande.at(-1).n, 'guet');
  for (let i = 0; c.troc && i < 3; i++) { const o = c.troc[i], U = { frais: 1.4, conserves: 2.4, sec: 2, vert: 1, pierre: 3, graines: 1.6 }; if (c[o.x] - o.m > 10 && o.n * U[o.y] >= o.m * U[o.x] * .95) G.echanger(c, i); }
  const but = ordre.find(b => !G.a(c, b) && (!G.BATIMENTS[b].apres || G.a(c, G.BATIMENTS[b].apres))), B = G.BATIMENTS[but]; if (B && (S < 2 || but === 'cabane' || !froid)) G.batir(c, but);
  if (outils && G.a(c, 'atelier')) for (const o of ['hache', 'remorque', 'arrosoir', 'nasse']) if (S < 2 || !froid) G.forger(c, o);
  const sur = R.vivres > 1.6 && R.bois > 1.6 && !(S === 3 && c.bande.length > 2 && soin > .6), manque = B && c.pierre < B.pierre; if (G.peutPartir(c) && (soin < .5 ? r() < sorties : sur && (x || manque || absents || (froid && c.foret < 30)) && r() < sorties * 2)) return rouler(c, soin > .5 ? x || (manque ? 'col' : maigre ? 'cote' : 'foret') : ['foret', 'cote', 'col'][r() * 3 | 0], .25 + .55 * soin);
  jardin(c, soin); if (R.vivres < 2) pecher(c, 4, .7); if (!erreur() && c.frais > R.faim * 1.4 + 3) G.fumer(c); if (!erreur()) G.nourrir(c);
  if (eco && !erreur() && c.graines > 4 && c.foret < 50) G.replanter(c); const garde = /respirer/.test(t) ? 42 : 32; while ((!eco || c.foret > garde || R.bois < 2 || (froid && S > 1)) && (soin < .5 || froid || B || R.bois < 4) && G.couper(c)); if (maigre) pecher(c, 9, .7); if (soin > .7 && c.frais > R.faim + 3) G.fumer(c);
};
const O = ['cabane', 'bucher', 'fumoir', 'atelier', 'reserve', 'puits', 'dortoir', 'palissade', 'serre'];
const BOTS = { hasard: bot({ soin: .15, ordre: O }), curieux: bot({ soin: .55, marge: .6, ordre: O }), attentif: bot({ soin: .8, marge: .9, ordre: O }), expert: bot({ soin: 1, marge: 1.15, ordre: O }), presse: bot({ soin: .9, marge: .9, ordre: ['cabane', 'dortoir', 'bucher', 'fumoir', 'reserve', 'atelier', 'puits', 'palissade', 'serre'] }), bucheron: bot({ soin: .9, marge: 1, eco: false, ordre: O }), sedentaire: bot({ soin: .9, sorties: .08, ordre: O }) };
const f1 = n => n.toFixed(1), pc = n => `${(n * 100).toFixed(0)} %`;
for (const niv of process.argv[4] ? [+process.argv[4]] : [1]) for (const [nom, joue] of Object.entries(BOTS)) {
  const sem = Array(ANS * 4).fill(0), ch = Array(ANS).fill(0), bat = {}, outil = {}, plant = {}, dep = Array(ANS * 4).fill(0), met = {}; let vides = 0, heures = 0, sorties = 0, faimN = 0, froidN = 0, sang = 0, notes = 0, echanges = 0, sol = 0, an1 = 0; const fin = Array(ANS).fill(0);
  for (let k = 0; k < N; k++) {
    const c = G.nouvelle(niv, r); H.ouvrir(c); H.lue(c); const suit = () => { H.suivre(c); if (c.h.lire !== null) H.lue(c); };
    for (let a = 0; a < ANS; a++) { if (a) { G.continuer(c, r); } while (!c.fini) { const d = c.sorties, p0 = c.partis, av = c.parcelles.map(q => q.p), w = a * 4 + G.saison(c.jour); heures += c.heures; joue(c); if (c.sorties > d) sorties++; else vides += c.heures; c.parcelles.forEach((q, i) => { if (q.p && q.p !== av[i]) plant[q.p.g] = (plant[q.p.g] || 0) + 1; }); suit(); for (const b of c.bande) met[b.m] = (met[b.m] || 0) + 1; const l = G.soir(c, r); suit(); faimN += l.some(t => /assez à manger/.test(t)); froidN += l.some(t => /éteint/.test(t)); sang += l.some(t => /passés/.test(t)); dep[w] += c.partis - p0; if (c.fini || (c.jour - 1) % 7 === 0) sem[w] += c.bande.length; } ch[a] += c.h.n; if (!a) an1 += c.bat.length + c.outils.length / 100; fin[a] += c.h.n >= H.CHAPITRES.length; }
    for (const b of c.bat) bat[b] = (bat[b] || 0) + 1; for (const o of c.outils) outil[o] = (outil[o] || 0) + 1; notes += G.note(c); echanges += c.trocs || 0; sol += c.parcelles.reduce((n, q) => n + q.sol, 0) / 8;
  }
  const tri = (o, n) => Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${n ? pc(v / n) : v}`).join(', '), tot = Object.values(plant).reduce((a, b) => a + b, 0);
  console.log(`\n${nom} (${G.NIVEAUX[niv].nom}) · note ${(notes / N).toFixed(0)} · chapitres ${ch.map(x => f1(x / N)).join(' → ')} · finie ${fin.map(x => pc(x / N)).join(' ')} · chantiers an 1 : ${f1(an1 / N)} · terre ${f1(sol / N)} · échanges ${f1(echanges / N)} · sorties ${f1(sorties / N / ANS)}/an · heures perdues ${pc(vides / heures)}\n  bande   ${sem.map(x => f1(x / N)).join(' ')}\n  départs ${dep.map(x => f1(x / N)).join(' ')}\n  nuits par an : faim ${f1(faimN / N / ANS)}, froid ${f1(froidN / N / ANS)}, sangliers ${f1(sang / N / ANS)}\n  bâtiments ${tri(bat, N)}\n  outils ${tri(outil, N) || 'aucun'}\n  cultures ${tri(plant, tot)}`);
}
