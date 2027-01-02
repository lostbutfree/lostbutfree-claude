/* La clairière jouée par des robots : celui qui ne fait rien perd sa bande, celui qui prévoit passe l'hiver. Usage : node jeu/essais/clairiere.mjs */
import * as G from '../gestion.js';
import * as H from '../histoire.js';
import * as E from '../raisons.js';
import { avancer, commandes, envie, repas } from './chantiers.mjs';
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
  debutant: c => { G.faire(c, 'cabane'); if (c.jour % 4 === 2) return rouler(c, ['foret', 'cote', 'col'][r() * 3 | 0], .4); jardin(c, betement); while (G.couper(c)); },
  malin: (c, rase, plus) => {
    const veut = H.objectifs(c).filter(o => !o.fait).map(o => o.texte).join(), va = /col de la/.test(veut) ? 'col' : /côte aux/.test(veut) ? 'cote' : /forêt du/.test(veut) ? 'foret' : null;
    const R = G.registre(c), V = R.hiver, hiver = G.saison(c.jour) === 3, but = ['cabane', 'bucher', 'fumoir', 'dortoir', 'reserve', 'puits', 'atelier', 'palissade', 'serre'].find(b => !G.a(c, b) && G.ouvert(c, G.chantier(c, b))), B = G.BATIMENTS[but];
    const froid = G.chaleur(c) < V.bois * (c.jour > 12 ? 1 : .3); if (B && (!froid || c.jour < 15 || but === 'cabane')) G.faire(c, but); if (!froid) for (const o of ['hache', 'arrosoir', 'remorque', 'nasse']) if (!G.a(c, o)) G.faire(c, o); let pr = null; if (plus && !(B && c.bat.length < 4)) { commandes(c); if (!froid || c.jour < 15) pr = avancer(c, { h: 3 }); if (c.jour > 7) while (c.vert >= 5 && c.heures > 1 && G.fabriquer(c, 'charbon')); }
    for (const b of c.bande) G.affecter(c, b.n, b.moral < 1.5 ? 'repos' : G.DONS[b.n] === 'bois' && /respirer la forêt/.test(veut) && c.jour < 19 && c.foret < 50 && R.bois > 2 && !rase ? 'cueillette' : G.DONS[b.n]); if (c.menace && !c.bande.some(b => b.m === 'guet') && c.bande.length) G.affecter(c, c.bande.at(-1).n, 'guet');
    for (let i = 0; c.troc && i < c.troc.length; i++) { const o = c.troc[i], U = G.VALEUR; if (c[o.x] - o.m > 12 && o.n * U[o.y] > o.m * U[o.x]) G.echanger(c, i); }
    const manque = pr === 'col' || B && c.pierre < (B.cout.pierre || 0), place = G.absents(c).length; if (G.peutPartir(c) && (manque || place) && R.vivres > 1.8 && R.bois > 1.8 && !(hiver && c.bande.length > 3)) return rouler(c, manque ? 'col' : R.vivres < 3 ? 'cote' : 'foret', .7); if (G.peutPartir(c) && c.jour > 11 && froid && c.foret < 40 && R.vivres > 2 && c.jour % 2) return rouler(c, 'foret', .7);
    if (va && G.peutPartir(c) && R.vivres > 1.5 && R.bois > 1.5) return rouler(c, va, .7); jardin(c, plus ? (c, q) => envie(c) || bien(c, q) : bien); if (R.vivres < 2.5) while (c.heures > 1 && G.lancer(c)) if (r() < .7) G.prise(c, r() < .5 ? 1 : 2); if (c.frais > R.faim * 1.5 + 3 && c.conserves < V.vivres * 1.3) G.fumer(c); G.nourrir(c); while ((rase || c.foret > (/respirer la forêt/.test(veut) ? 48 : 36) || reste(c) < 9 && G.chaleur(c) < G.chauffe(c) * 4) && G.couper(c)); while (G.lancer(c)) if (r() < .7) G.prise(c, 1);
  }
};
J.batisseur = c => J.malin(c, false, true);
/* Celui qui dépense toute son énergie à récolter, en gardant de quoi travailler le lendemain. Il boit chaque jour. */
const farme = f => c => { G.boire(c); const r = () => { while (c.energie > 32 && G.ramasser(c, c.pierre < 6 ? 'pierre' : 'vert')); }; f(c, false); r(); };
let rate = 0; const M = {}, dit = (ok, t) => { if (!ok) { rate++; console.log('RATÉ : ' + t); } };
const note = c => { H.suivre(c); if (c.h.lire !== null) H.lue(c); H.suivre(c); if (!H.valide(JSON.parse(JSON.stringify(c.h)))) { rate++; console.log('histoire invalide'); } };
function jouer(nom, f, niveau, ans = 1) {
  const N = 300, l = []; for (let k = 0; k < N; k++) { const c = G.nouvelle(niveau, r); let max = 0; for (let a = 0; a < ans; a++) { if (a) G.continuer(c, r); while (!c.fini) { f(c, false); if (nom !== 'paresseux') repas(c, r, .6); note(c); G.soir(c, r); note(c); if (!G.valide(JSON.parse(JSON.stringify(c)))) { rate++; console.log('état invalide', nom, JSON.stringify(c)); break; } max = Math.max(max, c.bande.length); } } l.push({ c, max }); }
  const m = k => l.reduce((n, x) => n + k(x), 0) / N, o = { bande: m(x => x.c.bande.length), note: m(x => G.note(x.c)), ch: m(x => x.c.h.n), pal: m(x => x.c.palier), bout: m(x => +(x.c.h.n >= H.CHAPITRES.length)) };
  console.log(`${`${nom} ${G.NIVEAUX[niveau].nom}${ans > 1 ? `, an ${ans}` : ''}`.padEnd(24)} bande ${o.bande.toFixed(1)} (au plus ${m(x => x.max).toFixed(1)}, 9 dans ${(m(x => +(x.c.bande.length === 9)) * 100).toFixed(0)} %) · partis ${m(x => x.c.partis).toFixed(1)} · bât. ${m(x => x.c.bat.length).toFixed(1)} · palier ${o.pal.toFixed(1)}, améliorations ${m(x => G.ameliorees(x.c)).toFixed(1)} · outils ${m(x => x.c.outils.length).toFixed(1)} · frais ${m(x => x.c.frais).toFixed(0)} · cons. ${m(x => x.c.conserves).toFixed(0)} · bois ${m(x => G.chaleur(x.c)).toFixed(0)} · pierre ${m(x => x.c.pierre).toFixed(0)} · forêt ${m(x => x.c.foret).toFixed(0)} · note ${o.note.toFixed(0)} · chapitre ${o.ch.toFixed(1)}, histoire finie ${(o.bout * 100).toFixed(0)} %`); return o;
}
for (const [nom, f] of Object.entries(J)) M[nom] = jouer(nom, f, 1); const doux = jouer('malin', J.malin, 0), rude = jouer('malin', J.malin, 2), an3 = jouer('malin', J.malin, 1, 3), an5 = jouer('malin', J.malin, 1, 5); const debDoux = jouer('debutant', J.debutant, 0);
/* placée après an3 */
const farm = jouer('malin qui farme', farme(J.malin), 1), farm3 = jouer('malin qui farme', farme(J.malin), 1, 3), farmDeb = jouer('debutant qui farme', farme(J.debutant), 1), farmSeul = jouer('farme sans rien faire d’autre', farme(() => {}), 1); dit(farmDeb.note > M.debutant.note, 'récolter à la main n’aide pas un débutant'); dit(farmSeul.note < M.malin.note / 2, 'récolter à la main suffit à tout'); dit(farm3.note < an3.note * 1.6, 'récolter à la main écrase le reste');
/* Un beau voyage au début de chaque saison : ça aide, sans dispenser de jouer */
const MALLE = { malle: { vert: 14, graines: 10, herbes: 4, conserves: 6, pierre: 12, argile: 4, minerai: 4, planches: 2, fer: 1 }, elans: { heures: 1, peche: 1, feu: 1, moral: 1 }, etoiles: 11, ecaille: true }, voyage = f => c => { if (c.jour % G.LONGUEUR === 1) G.accueillir(c, MALLE); f(c, false); };
const voy = jouer('malin qui voyage', voyage(J.malin), 1), voyDeb = jouer('debutant qui voyage', voyage(J.debutant), 1); dit(voy.note > M.malin.note, 'le voyage n’aide pas'); dit(voy.note < M.malin.note * 1.6, 'le voyage écrase le reste'); dit(voyDeb.note < M.malin.note, 'le voyage dispense de gérer');
const bat5 = jouer('batisseur', J.batisseur, 1, 5);
const rase = jouer('malin qui rase', c => J.malin(c, true), 1, 3); dit(rase.note < an3.note, 'raser la forêt paie plus que la ménager');
dit(M.malin.bande >= 5, 'bien jouer ne suffit pas'); dit(rude.bande < 8.5 && an3.bande < 8.6, 'même rude ou à la longue, aucun risque : trop facile'); dit(M.malin.note > 1.3 * Math.max(M.cycliste.note, M.jardinier.note, M.debutant.note), 'une seule activité vaut presque aussi bien'); dit(debDoux.bande >= 1.5, 'un débutant perd tout le monde, même en Tranquille'); dit(doux.bande >= M.malin.bande - .3 && M.malin.bande > rude.bande + .3, 'les difficultés ne se suivent pas'); dit(rude.bande >= 2.5, 'le niveau rude est injouable'); dit(an3.bande >= 3, 'la troisième année est injouable');
dit(M.malin.ch >= 3 && M.malin.ch < 6.5, 'l’histoire avance trop vite ou trop lentement la première année'); dit(an3.bout > .4 && an5.bout > .75, 'l’histoire ne se finit pas en quelques années'); dit(M.debutant.ch >= 1, 'un débutant ne voit pas le deuxième chapitre');
dit(bat5.bande > an5.bande + 2, 'améliorer le camp ne change rien à la longue'); dit(bat5.pal >= 2.4, 'les derniers paliers sont hors de portée'); dit(M.batisseur.pal < 3.2, 'tout s’ouvre la première année');
/* Chaque chantier, à chaque niveau, doit pouvoir se faire en partant de rien et en suivant seulement les « prochaines étapes » */
for (const id of [...Object.keys(G.BATIMENTS), ...Object.keys(G.OUTILS)]) { const c = G.nouvelle(1, r); c.palier = 4; for (let j = 0; j < 900 && G.chantier(c, id); j++) { Object.assign(c, { jour: 3, heures: 9, graines: 20, foret: 80, frais: 40, sec: Math.max(c.sec, 6), fini: false }); c.projet = id; const va = avancer(c); jardin(c, c => envie(c)); if (va && G.peutPartir({ ...c, heures: 9 })) rouler(c, va, 1); c.bande = []; G.soir(c, r); } dit(!G.chantier(c, id), `chantier impossible : ${id}, ${E.etape(c, id).t}`); }
for (const [k, R] of Object.entries(G.RECETTES)) dit(Object.keys({ ...R.prend, ...R.donne }).every(m => G.MATIERES[m]) && G.BATIMENTS[R.lieu], 'recette fausse : ' + k); for (const k of Object.keys(G.MATIERES)) { const c = G.nouvelle(1, r); c.palier = 4; c.bat = Object.keys(G.BATIMENTS); dit(E.sert(c, k).length || ['conserves', 'pain', 'charbon', 'graines', 'remedes', 'manteaux'].includes(k), 'matière sans usage : ' + k); }
/* Une partie de la v0.7 continue */
{ const c = G.nouvelle(1, r); c.v = 2; c.bat = ['cabane']; for (const k of ['niv', 'palier', 'commande', 'projet', 'fete', ...Object.keys(G.MATIERES).slice(6)]) delete c[k]; const d = G.migrer(JSON.parse(JSON.stringify(c))); dit(G.valide(d) && d.bat[0] === 'cabane', 'une partie de la v0.7 est perdue'); }
/* Une partie des premières règles doit continuer */
dit(G.valide(G.migrer({ jour: 9, gestes: 2, bois: 5, pierre: 1, repas: 9, graines: 2, parcelles: [{ g: 'radis', age: 1, eau: true }, ...Array(7).fill(null)], bat: ['cabane'], bande: [{ n: 'ours', m: 'bois', moral: 3 }], temps: 'soleil', demain: 'soleil', partis: 0, sorties: 1, fini: false })), 'une ancienne partie est perdue');
process.exit(rate ? 1 : 0);
