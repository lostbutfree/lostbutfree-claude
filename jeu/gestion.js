/* La clairière : passer des années dehors avec la bande. Ici, seulement les règles ; clairiere.js dessine, essais/clairiere.mjs vérifie.
   Une journée : des heures de jour à répartir, ou une sortie à vélo. Le soir, tout le monde mange et le feu brûle.
   Quatre choses demandent de prévoir : le bois vert chauffe deux fois moins que le sec, les vivres frais s'abîment,
   la terre s'épuise si on ne change pas de culture, la forêt et l'étang ne se remplissent pas aussi vite qu'on les vide. */
import { PERSOS } from './persos.js';
import { APPATS, COINS } from './peche.js';
import { MATIERES, RECETTES, BATIMENTS, OUTILS, AMELIORATIONS, PALIERS, PLATS, INGREDIENTS, AMENAGEMENTS, CONFORTS, VEILLEES, ENVIES, FRAIS, ETAL, ARRIVAGES, SAVOIRS, BRANCHES, compte, quoi } from './matieres.js';
export { MATIERES, RECETTES, BATIMENTS, OUTILS, AMELIORATIONS, PALIERS, PLATS, INGREDIENTS, AMENAGEMENTS, CONFORTS, VEILLEES, ENVIES, FRAIS, SAVOIRS, BRANCHES, compte, quoi };
export const SAISONS = ['printemps', 'été', 'automne', 'hiver'], LONGUEUR = 7, FIN = SAISONS.length * LONGUEUR, HEURES = [9, 10, 8, 6], SORTIE = 6;
export const saison = j => Math.min(3, (j - 1) / LONGUEUR | 0);
export const NIVEAUX = [{ nom: 'Tranquille', k: .6, faim: .7, points: .7, texte: 'Un hiver doux, des provisions de départ' }, { nom: 'Normal', k: 1.02, faim: 1, points: 1, texte: 'Il faut prévoir l’hiver dès l’été' }, { nom: 'Rude', k: 2.1, faim: 1.08, points: 1.5, texte: 'Long froid, sangliers voraces, aucune marge' }];
/* jours : pousse si c'est arrosé. rend : repas sur une bonne terre. sol : ce que la plante prend (ou rend) à la terre. garde : part qui se conserve toute seule. */
export const PLANTS = {
  radis: { nom: 'Radis', jours: 2, rend: 2, sol: 0, garde: 0, mois: [0, 1, 2], teinte: '#d8405e' },
  pois: { nom: 'Pois', jours: 3, rend: 2, sol: 1, garde: .34, mois: [0, 1], teinte: '#8fd05a' },
  carotte: { nom: 'Carottes', jours: 3, rend: 5, sol: -1, garde: .2, mois: [0, 1, 2], teinte: '#ec8a2c' },
  courge: { nom: 'Courges', palier: 1, jours: 5, rend: 8, sol: -2, garde: .6, mois: [1, 2], teinte: '#e0a030' },
  chou: { nom: 'Choux d’hiver', palier: 1, jours: 4, rend: 5, sol: -1, garde: 0, mois: [2, 3], teinte: '#7fb08a' },
  patate: { nom: 'Pommes de terre', palier: 1, jours: 4, rend: 6, sol: -2, garde: .8, mois: [0, 1], teinte: '#c9a063' },
  ble: { nom: 'Blé', jours: 5, rend: 6, sol: -1, garde: 0, mois: [0, 1, 2], teinte: '#e6bf4a', donne: 'ble', palier: 2, pour: 'Pour les poules, puis le pain' },
  lin: { nom: 'Lin', jours: 4, rend: 4, sol: -1, garde: 0, mois: [0, 1], teinte: '#7f9ae0', donne: 'fibres', palier: 2, pour: 'Pour la corde et le tissu' },
  herbes: { nom: 'Herbes', jours: 3, rend: 3, sol: 0, garde: 0, mois: [0, 1, 2], teinte: '#b58ad0', donne: 'herbes', palier: 2, pour: 'Pour les remèdes et les fêtes' }
};
export const TERRES = ['épuisée', 'pauvre', 'correcte', 'riche', 'très riche'], RENDEMENT = [.4, .7, 1, 1.2, 1.4];
export const METIERS = {
  potager: { nom: 'Potager', texte: 'Récolte, puis arrose' }, bois: { nom: 'Bois', texte: 'Coupe du bois vert' }, peche: { nom: 'Pêche', texte: 'Ramène du poisson frais' },
  cueillette: { nom: 'Cueillette', texte: 'Des graines, des fibres et quelques baies' }, artisan: { nom: 'Atelier', palier: 1, texte: 'Fabrique la nuit ce que tu as commandé' }, cuisine: { nom: 'Cuisine', palier: 1, texte: 'Met le surplus frais en conserve' }, guet: { nom: 'Guet', palier: 1, texte: 'Éloigne les sangliers, veille sur le feu' }, repos: { nom: 'Repos', texte: 'Reprend des forces' }
};
export const DONS = { renard: 'cueillette', hibou: 'guet', ours: 'bois', cerf: 'bois', grenouille: 'peche', raton: 'cuisine', herisson: 'potager', loutre: 'artisan', abeille: 'potager' };
/* Ce qu'une sortie à vélo rapporte, selon la route */
export const SORTIES = { foret: { vert: 8, graines: 3, frais: 3, herbes: 2, texte: 'Du bois vert, des graines, des champignons et des herbes' }, cote: { conserves: 6, graines: 4, pierre: 2, argile: 4, sel: 2, palier: 1, texte: 'Des conserves, beaucoup de graines, de l’argile et du sel' }, col: { pierre: 10, sec: 4, minerai: 3, palier: 2, texte: 'De la pierre, du minerai et un peu de bois sec' } };
export const TOUS = Object.keys(DONS), PARCELLES = 8, FORET = 80, ETANG = 14, AGUERRI = 5;
const clesDe = f => Object.fromEntries(Object.entries(MATIERES).map(([k, M]) => [k, M[f]]));
export const STOCKS = clesDe('nom'), VALEUR = clesDe('vaut'), BASE = ['frais', 'conserves', 'sec', 'vert', 'pierre', 'graines'], NEUVES = Object.keys(MATIERES).filter(k => !BASE.includes(k));
/* entrain : des heures en plus, qu'on garde. repas et belle : fait aujourd'hui. envie : { n: qui, t: quoi, fait } */
const NEUFS = { entrain: 0, energie: 100, bu: false, sieste: false, repas: false, servi: 0, belle: false, envie: null, amen: [], qual: {}, veillee: 'histoires', trouve: null, chaud: false, appat: 'ver', coin: 'roseaux', elans: null, ecaille: false, sous: 10, panier: {}, cours: {}, etal: {}, cherche: null, gouter: false, eau: 6, velo: { pneus: 100, freins: 100, chaine: 100 }, fil: { hache: 100, pioche: 100 }, malleDe: 0, servis: 0, prises: 0, voyages: 0, ventes: 0, sait: [], annonce: 0 };
/* Ce que le palier du camp n'a pas encore ouvert n'existe pas pour le joueur : ni sur la carte, ni dans les listes */
export const MARCHE = 1, TROC = 1, VOYAGE = 2, ARGILE = 2, admis = (c, X) => (X.palier || 0) <= c.palier;
export const sait = (c, k) => c.sait.includes(k), gagnes = c => c.palier + (c.h ? c.h.n : 0), points = c => gagnes(c) - c.sait.reduce((n, k) => n + SAVOIRS[k].rang, 0);
/* Pourquoi on ne peut pas encore l'apprendre, ou rien */
export const bloque = (c, k) => { const S = SAVOIRS[k], avant = Object.keys(SAVOIRS).find(x => SAVOIRS[x].branche === S.branche && SAVOIRS[x].rang === S.rang - 1); return avant && !sait(c, avant) ? `après « ${SAVOIRS[avant].nom} »` : S.rang > c.palier ? `au palier ${PALIERS[S.rang].nom}` : points(c) < S.rang ? `il faut ${S.rang} point${S.rang > 1 ? 's' : ''}` : ''; };
export const apprendre = (c, k) => { if (c.fini || !SAVOIRS[k] || sait(c, k) || bloque(c, k)) return false; c.sait.push(k); return true; };
/* Ce qui est un objet se copie : deux parties ne doivent rien partager */
const neufs = () => JSON.parse(JSON.stringify(NEUFS));
/* Ce que le grand voyage a ramené (voyage.js) : elans = { jours, heures, peche, feu, moral }, chacun de 0 à 2, et l'écaille du dragon, pour toujours */
export const elan = (c, k) => c.elans ? c.elans[k] || 0 : 0;
/* Le confort : les aménagements, et les bâtiments construits avec soin (2 ou 3 étoiles) */
export const confort = c => c.amen.reduce((n, b) => n + AMENAGEMENTS[b].confort, 0) + Object.values(c.qual).reduce((n, q) => n + Math.max(0, q - 1), 0), aise = c => CONFORTS.filter(x => x[1] <= confort(c)).length - 1, entrainMax = c => 6 + aise(c);
const aucune = () => Object.fromEntries(NEUVES.map(k => [k, 0]));
const TEMPS = [['soleil', 'pluie', 'soleil'], ['soleil', 'soleil', 'orage', 'soleil'], ['pluie', 'vent', 'brouillard', 'soleil'], ['neige', 'neige', 'tempete', 'froid']];
const tirer = (l, r) => l[r() * l.length | 0], sorte = (c, j) => TEMPS[saison((j - 1) % FIN + 1)], MOUILLE = ['pluie', 'orage'];

export function nouvelle(niveau = 1, r = Math.random) {
  const d = [1.5, 1, .8][niveau], n = x => Math.round(x * d);
  const c = { v: 4, ...aucune(), ...neufs(), niv: {}, palier: 0, projet: null, commande: [], fete: 0, niveau, an: 1, jour: 1, heures: HEURES[0], rustines: 1, patins: 1, graisse: 1, frais: n(8), conserves: n(4), sec: n(8), vert: 2, pierre: niveau ? 0 : 3, graines: 6, compost: 2, foret: FORET, etang: ETANG, parcelles: Array.from({ length: PARCELLES }, () => ({ sol: 2, avant: null, p: null })), bat: [], outils: [], bande: [], temps: 'soleil', demain: tirer(TEMPS[0], r), apres: tirer(TEMPS[0], r), menace: false, troc: null, partis: 0, sorties: 0, points: 0, fini: false }; garnir(c, r); return c;
}
/* Une partie commencée avec les premières règles continue avec celles-ci */
export function migrer(c) {
  if (!c || !Array.isArray(c.parcelles)) return c; if (c.v === 4) return { ...aucune(), ...neufs(), ...c }; if (c.v === 3 || c.v === 2) { const d = { ...aucune(), ...neufs(), niv: {}, palier: 0, projet: null, commande: [], fete: 0, ...c, v: 4 }; d.annonce = ++d.palier; return d; }      // avant la v4, le camp commençait un palier plus haut
  const N = nouvelle(1);
  return { ...N, palier: 1, annonce: 1, jour: c.jour, heures: HEURES[saison(c.jour)], frais: c.repas, sec: c.bois, pierre: c.pierre, graines: c.graines, bat: c.bat, bande: c.bande.map(b => ({ ...b, xp: 0 })), parcelles: c.parcelles.map(p => ({ sol: 2, avant: null, p })), temps: c.temps, demain: c.demain, partis: c.partis, sorties: c.sorties, fini: c.fini };
}
export const ELANS = ['heures', 'peche', 'feu', 'moral'], DUREE_ELAN = 7;
const CIELS = new Set(TEMPS.flat());
export const valide = c => !!c && c.v === 4 && Array.isArray(c.sait) && c.sait.every(k => SAVOIRS[k]) && !!NIVEAUX[c.niveau] && c.an >= 1 && c.jour >= 1 && c.jour <= FIN + 1 && ['heures', 'entrain', 'energie', 'sous', 'frais', 'conserves', 'sec', 'vert', 'pierre', 'graines', 'compost', 'foret', 'etang', 'eau', 'malleDe', 'servis', 'prises', 'voyages', 'ventes', 'annonce', ...NEUVES].every(k => Number.isFinite(c[k]) && c[k] >= 0) && [[c.velo, VELO], [c.fil, LAMES]].every(([o, L]) => !!o && Object.keys(L).every(k => o[k] >= 0 && o[k] <= 100)) && [c.panier, c.cours, c.etal].every(o => !!o && typeof o === 'object' && Object.entries(o).every(([k, n]) => (MATIERES[k] || FRAIS[k]) && Number.isFinite(n) && n >= 0)) && (!c.cherche || !!MATIERES[c.cherche] || !!FRAIS[c.cherche]) && [c.temps, c.demain, c.apres].every(t => CIELS.has(t))
  && Array.isArray(c.parcelles) && c.parcelles.length === PARCELLES && c.parcelles.every(q => q && RENDEMENT[q.sol] && (!q.p || PLANTS[q.p.g])) && Array.isArray(c.bat) && c.bat.every(b => BATIMENTS[b]) && Array.isArray(c.outils) && c.outils.every(o => OUTILS[o]) && !!PALIERS[c.palier] && !!c.niv && Object.entries(c.niv).every(([k, n]) => AMELIORATIONS[k] && n >= 1 && n <= AMELIORATIONS[k].length) && (!c.projet || !!fiche(c.projet)) && Array.isArray(c.commande) && c.commande.every(k => RECETTES[k]) && Array.isArray(c.amen) && c.amen.every(b => AMENAGEMENTS[b]) && !!c.qual && Object.values(c.qual).every(q => q >= 0 && q <= 3) && !!VEILLEES[c.veillee] && !!APPATS[c.appat] && !!COINS[c.coin] && (!c.trouve || !!SORTIES[c.trouve]) && (!c.elans || ['jours', ...ELANS].every(k => c.elans[k] >= 0 && c.elans[k] <= DUREE_ELAN)) && (!c.envie || !!ENVIES[c.envie.t] && !!PERSOS[c.envie.n]) && Array.isArray(c.bande) && c.bande.every(b => PERSOS[b.n] && METIERS[b.m] && b.moral > 0);
export const a = (c, b) => c.bat.includes(b) || c.outils.includes(b) || c.amen.includes(b);
const fiche = b => BATIMENTS[b] || OUTILS[b] || AMENAGEMENTS[b];
/* 0 : pas là, 1 : construit, 2 et 3 : amélioré */
export const niv = (c, b) => a(c, b) ? 1 + (c.niv[b] || 0) : 0, ameliorees = c => Object.values(c.niv).reduce((n, x) => n + x, 0);
export const vivres = c => c.frais + c.pain + c.conserves;
export const places = c => a(c, 'dortoir') ? 9 : a(c, 'cabane') ? 6 : 3;
export const pousse = (c, g) => (PLANTS[g].palier || 0) <= c.palier && (PLANTS[g].mois.includes(saison(c.jour)) || a(c, 'serre'));
/* Sera-ce prêt avant que la saison ne l'emporte ? (arrosé chaque jour) */
export const aTemps = (c, g) => a(c, 'serre') || c.jour + PLANTS[g].jours > FIN || PLANTS[g].mois.includes(saison(c.jour + PLANTS[g].jours - 1));
export const mure = p => !!p && p.age >= PLANTS[p.g].jours;
/* La même culture deux fois de suite sur la même terre rend beaucoup moins */
export const rendement = (q, g, c) => Math.max(1, Math.round(PLANTS[g].rend * RENDEMENT[q.sol] * (q.avant === g ? .6 : 1))) + (c ? +sait(c, 'verte') + +a(c, 'ruche') + +(niv(c, 'puits') > 1) : 0);
const dur = c => NIVEAUX[c.niveau].k * (1 + .2 * Math.min(6, c.an - 1)), guet = c => c.bande.some(b => b.m === 'guet');

/* Ce que le soir va coûter : toujours affiché, personne ne doit être surpris */
/* Ce qu'on a cuisiné est déjà servi : il n'y a plus à le sortir de la réserve */
const appetit = c => Math.ceil((1 + c.bande.length) * (saison(c.jour) === 3 ? 2.6 : 1.5) * NIVEAUX[c.niveau].faim);      // au froid, on mange plus
export const faim = c => Math.max(0, appetit(c) - c.servi);
export const chauffe = c => { const t = saison(c.jour), n = c.bande.length; return Math.ceil(([2, 1, 3.5, 10][t] + (n - Math.min(n, c.manteaux) * .5) * [.2, .1, .6, 1.5][t]) * dur(c) * (c.temps === 'tempete' || c.temps === 'froid' ? 1.4 : 1) * [1, .5, .4, .32][niv(c, 'cabane')] * (guet(c) ? .85 : 1) * (a(c, 'foyer') ? .9 : 1) * (c.chaud ? .82 : 1) * (1 - .1 * elan(c, 'feu'))); };
export const chaleur = c => c.sec + c.charbon * 2 + c.vert / 2;
/* Même les conserves ne durent pas toujours : on ne peut pas vivre des années sur une seule bonne récolte */
const moisi = c => Math.floor(c.conserves * [.03, .012, .004][niv(c, 'reserve')]);
const perte = c => [.15, .3, .15, .04][saison(c.jour)] * [1, .33, .1][niv(c, 'reserve')];
/* La forêt repousse selon ce qu'il en reste : à moitié pleine, elle donne le plus ; rasée, presque rien */
export const repousse = c => saison(c.jour) === 3 ? 0 : Math.max(1, Math.round(c.foret * (1 - c.foret / FORET) * .3));
const seche = c => { const m = MOUILLE.includes(c.temps) || c.temps === 'neige'; return a(c, 'bucher') ? [.6, .9][niv(c, 'bucher') - 1] : m ? .08 : [.3, .4, .22, .12][saison(c.jour)]; };
/* Ce que chacun fait en une journée. Un métier de cœur et cinq jours d'habitude comptent double. */
export const force = b => 1 + (DONS[b.n] === b.m ? 1 : 0) + (b.xp >= AGUERRI ? 1 : 0);

/* ---------- Les travaux de la journée : chacun prend des heures, et rend vrai s'il a eu lieu ---------- */
/* L'entrain compte comme des heures en plus : il sert quand le jour est fini, et il se garde */
/* L'énergie, de 0 à energieMax : le corps. Chaque heure de travail en prend COUT, la récolte à la main un peu par coup, une sortie ROUTE.
   Dormir, manger et boire la rendent. Sans énergie, on ne travaille plus, même s'il reste du jour. */
export const COUT = 4, ROUTE = 30, cout = c => sait(c, 'mesure') ? 3 : COUT, routeE = c => sait(c, 'jambes') ? 15 : ROUTE, energieMax = c => 100 + (sait(c, 'souffle') ? 15 : 0) + aise(c) * 5 + (c.ecaille ? 10 : 0);
export const recuperer = (c, n) => { const a = c.energie; c.energie = Math.max(0, Math.min(energieMax(c), a + n)); return c.energie - a; };
export const temps = c => c.heures + c.entrain, dispo = c => Math.min(temps(c), Math.floor(c.energie / cout(c)));
const geste = (c, h, ok, f) => { if (!ok || dispo(c) < h || c.fini) return false; const d = Math.min(c.heures, h); c.heures -= d; c.entrain -= h - d; c.energie -= h * cout(c); f(); caler(c); return true; };
/* Le panier dit de quoi sont faits les vivres frais. La bande mange d'abord ce qui n'a pas de nom, puis ce qui vaut le moins. */
export const caler = c => { let n = Object.values(c.panier).reduce((a, x) => a + x, 0) - Math.floor(c.frais); if (n > 0) for (const k of Object.keys(c.panier).sort((x, y) => FRAIS[x].vaut - FRAIS[y].vaut)) { const q = Math.min(n, c.panier[k]); c.panier[k] -= q; n -= q; if (!c.panier[k]) delete c.panier[k]; if (n <= 0) break; } return c; };
const frais = (c, k, n) => { if (n <= 0) return; caler(c); c.frais += n; c.panier[k] = (c.panier[k] || 0) + n; };
export const gagner = (c, n) => { const a = c.entrain; c.entrain = Math.max(a, Math.min(entrainMax(c), a + n)); return c.entrain - a; };
const combler = (c, t) => { const e = c.envie; if (!e || e.fait || e.t !== t) return 0; e.fait = true; for (const b of c.bande) b.moral = Math.min(5, b.moral + (b.n === e.n ? .8 : .1)); return gagner(c, 1); };
/* Ce qu'on a d'une matière ; « bois » compte le vert et le sec, et le vert part en premier */
export const avoir = (c, k) => k === 'bois' ? c.sec + c.vert : k === 'poisson' ? Object.keys(c.panier).reduce((n, x) => n + (FRAIS[x].p ? c.panier[x] : 0), 0) : FRAIS[k] ? c.panier[k] || 0 : c[k] || 0, deQuoi = (c, prix, n = 1) => Object.entries(prix).every(([k, v]) => avoir(c, k) >= v * n);
const payer = (c, prix, n = 1) => { for (const [k, q] of Object.entries(prix)) { if (k === 'bois') { const v = Math.min(c.vert, q * n); c.vert -= v; c.sec -= q * n - v; } else oter(c, k, q * n); } };
/* Un poisson « en général » : le moins cher part d'abord */
const oter = (c, k, n) => { if (k === 'poisson') { for (const x of Object.keys(c.panier).filter(x => FRAIS[x].p).sort((x, y) => FRAIS[x].vaut - FRAIS[y].vaut)) { const q = Math.min(n, c.panier[x]); if (q) oter(c, x, q); n -= q; } return; } if (FRAIS[k]) { c.frais -= n; c.panier[k] -= n; if (!c.panier[k]) delete c.panier[k]; } else c[k] -= n; };
export const HEURE = { planter: 1, recolter: 1, couper: 1, lancer: 1, fumer: 1, outil: 1, creuser: 1, fabriquer: 1 }, eauH = c => a(c, 'arrosoir') ? 0 : 1;
/* Avec la houe, la deuxième parcelle plantée ne coûte rien */
export const planterH = c => a(c, 'houe') && c.elan ? 0 : HEURE.planter;
export const planter = (c, i, g) => geste(c, planterH(c), PLANTS[g] && c.parcelles[i] && !c.parcelles[i].p && c.graines > 0 && pousse(c, g), () => { c.graines--; c.elan = !c.elan; c.parcelles[i].p = { g, age: niv(c, 'serre') > 1 ? 1 : 0, eau: a(c, 'puits') || MOUILLE.includes(c.temps) }; combler(c, 'planter'); });
export const aSoif = c => c.parcelles.some(q => q.p && !q.p.eau && !mure(q.p));
export const arroser = c => geste(c, eauH(c), aSoif(c) && c.eau >= besoinEau(c), () => { c.eau -= besoinEau(c); for (const q of c.parcelles) if (q.p) q.p.eau = true; });
function cueillir(c, q) { const P = PLANTS[q.p.g], n = rendement(q, q.p.g, c), k = Math.round(n * P.garde); if (P.donne) c[P.donne] += n; else { c.conserves += k; frais(c, q.p.g, n - k); } c.graines++; c.compost++; q.sol = Math.max(0, Math.min(4, q.sol + P.sol)); q.avant = q.p.g; q.p = null; }
export const recolter = c => geste(c, HEURE.recolter, c.parcelles.some(q => mure(q.p)), () => { for (const q of c.parcelles) if (mure(q.p)) cueillir(c, q); });
const pauvres = c => c.parcelles.filter(q => q.sol < 4).sort((x, y) => x.sol - y.sol);
export const peutNourrir = c => c.compost >= 2 && pauvres(c).length > 0;
export const nourrir = c => geste(c, eauH(c), peutNourrir(c), () => { for (const q of pauvres(c)) { if (c.compost < 2) break; c.compost -= 2; q.sol++; } });
/* Le fil des outils : chaque coup l'use. Émoussé, l'outil perd un niveau ; une pierre suffit à l'aiguiser. */
export const LAMES = { hache: 'bois', pioche: 'pierre' }, EMOUSSE = 30, emousse = (c, o) => a(c, o) && c.fil[o] < EMOUSSE;
const lame = (c, o) => niv(c, o) - emousse(c, o), user = (c, o, n) => { if (a(c, o)) c.fil[o] = Math.max(0, c.fil[o] - n * (sait(c, 'lames') ? .5 : 1)); };
export const peutAffuter = (c, o) => !c.fini && !!LAMES[o] && a(c, o) && c.fil[o] < 90 && c.pierre >= 1, affuter = (c, o) => { if (!peutAffuter(c, o)) return false; c.pierre--; c.fil[o] = 100; return true; };
/* L'eau : on la puise à l'étang, ou le puits la donne chaque matin. Boire, cuisiner et arroser en demandent. */
export const EAU = 12, SEAU = 4, besoinEau = c => Math.ceil(c.parcelles.filter(q => q.p && !q.p.eau && !mure(q.p)).length / (a(c, 'arrosoir') ? 8 : 4)), peutPuiser = c => !c.fini && c.eau < EAU && c.energie >= SEAU;
export const puiser = c => { if (!peutPuiser(c)) return false; c.energie -= SEAU; c.eau = Math.min(EAU, c.eau + 4); return true; };
/* Le vélo : trois pièces de 0 à 100, usées par la route et par les chutes. Sous GENE, ça se sent en roulant ; presque à zéro, on ne part plus.
   Une pièce de rechange remet presque à neuf. Réviser ne coûte qu'une heure, mais ne fait pas de miracle. */
export const VELO = { pneus: { nom: 'Pneus', piece: 'rustines', gene: 'le vélo accroche moins' }, freins: { nom: 'Freins', piece: 'patins', gene: 'tu freines mal' }, chaine: { nom: 'Chaîne', piece: 'graisse', gene: 'tu t’essouffles plus vite' } }, GENE = 60, MORT = 8;
const ROUTES = { foret: [12, 8, 14], cote: [12, 8, 18], col: [20, 16, 12] }, abimer = (c, k, n) => { c.velo[k] = Math.max(0, Math.round(c.velo[k] - n * (sait(c, 'lames') ? .5 : 1))); };
export const userVelo = (c, route, chutes = 0, k = 1) => Object.keys(VELO).forEach((p, i) => abimer(c, p, (ROUTES[route] || ROUTES.col)[i] * k * (p === 'chaine' && MOUILLE.includes(c.temps) ? 1.5 : 1) + (p === 'chaine' ? 0 : Math.min(5, chutes) * 2)));
export const usure = c => { const t = k => Math.max(0, GENE - c.velo[k]) / GENE; return { adherence: 1 - .22 * t('pneus'), frein: 1 - .5 * t('freins'), effort: 1 + .35 * t('chaine') }; };
export const pireVelo = c => Object.keys(VELO).sort((x, y) => c.velo[x] - c.velo[y])[0], roule = c => c.velo[pireVelo(c)] >= MORT;
export const peutReparer = (c, k) => !c.fini && c.velo[k] < 90 && c[VELO[k].piece] >= 1, reparer = (c, k) => { if (!peutReparer(c, k)) return false; c[VELO[k].piece]--; c.velo[k] = Math.min(100, c.velo[k] + 60); return true; };
export const reviserH = c => a(c, 'pied') ? 0 : 1, aReviser = c => Object.values(c.velo).some(x => x < 70) && !c.revise, reviser = c => geste(c, reviserH(c), aReviser(c), () => { c.revise = true; for (const k of Object.keys(VELO)) if (c.velo[k] < 70) c.velo[k] = Math.min(70, c.velo[k] + (a(c, 'pied') ? 30 : 15)); });
/* Un grand voyage par saison : la malle ne se vide qu'une fois, et le vélo doit être prêt à tenir sept jours */
const cleSaison = c => c.an * 4 + saison(c.jour), PRET = 50; export const malleLibre = c => c.malleDe !== cleSaison(c), veloPret = c => c.velo[pireVelo(c)] >= PRET;
export const coupe = c => Math.min(c.foret, (c.foret > 50 ? 3 : c.foret > 25 ? 2 : 1) + lame(c, 'hache'));
export const couper = c => geste(c, HEURE.couper, c.foret > 0, () => { const n = coupe(c); c.vert += n; c.foret -= n; user(c, 'hache', 3); });
/* De ses mains : pas d'heure, mais de l'énergie à chaque coup, et la forêt ne s'épuise pas. Un meilleur outil demande moins de coups, donc moins d'énergie. */
const MAINS = { vert: ['hache', () => true], pierre: ['pioche', () => true], argile: ['pioche', c => c.palier >= ARGILE] };
export const coups = (c, k) => Math.max(1, 3 - lame(c, MAINS[k][0]));
export const effort = (c, k) => coups(c, k) * 2 - sait(c, 'geste');
export const ramasser = (c, k) => { if (c.fini || !MAINS[k] || !MAINS[k][1](c) || c.energie < effort(c, k)) return false; c.energie -= effort(c, k); c[k]++; user(c, MAINS[k][0], 1); return true; };
/* Boire, une fois par jour : de l'eau, ou une tisane si on a des herbes. La sieste demande un hamac. */
export const boire = (c, k = 'eau') => { if (c.fini || c.bu || c.eau < 1 || k === 'tisane' && !c.herbes || k === 'cafe' && !c.cafe) return 0; c.bu = true; c.eau--; if (k === 'tisane') c.herbes--; if (k === 'cafe') c.cafe--; return recuperer(c, { tisane: 25, cafe: 35 }[k] || 15); };
/* Le goûter, une fois par jour : une part de tarte, ou une pomme */
export const gouter = (c, k) => { const n = { tarte: 30, pommes: 12 }[k]; if (c.fini || c.gouter || !n || avoir(c, k) < 1) return 0; oter(c, k, 1); c.gouter = true; return recuperer(c, n); };
export const sieste = c => { if (c.fini || c.sieste || !a(c, 'hamac')) return 0; c.sieste = true; return recuperer(c, 20); };
/* Une graine et une heure : trois bois de plus debout, pour plus tard */
export const peutReplanter = c => c.graines > 0 && c.foret <= FORET - 3 && saison(c.jour) < 3;
export const replanter = c => geste(c, 1, peutReplanter(c), () => { c.graines--; c.foret += 3; });
/* La pêche est un vrai petit jeu : l'heure est dépensée au lancer, le poisson arrive avec la prise */
/* L'appât se paie à chaque lancer ; s'il n'y en a plus, on repasse au ver de terre */
export const peutAppater = (c, k) => !!APPATS[k] && (APPATS[k].palier || 0) <= c.palier && deQuoi(c, APPATS[k].prend);
export const lancer = c => geste(c, HEURE.lancer, c.etang >= 1, () => { if (!peutAppater(c, c.appat)) c.appat = 'ver'; payer(c, APPATS[c.appat].prend); }), moment = c => [...(MOUILLE.includes(c.temps) ? ['pluie'] : []), ...(c.heures <= 3 ? ['soir'] : []), ...(saison(c.jour) === 3 ? ['hiver'] : [])];
export const prise = (c, p, { id = '', neuf = false } = {}) => { if (id === 'coffre') { c.pierre += 2; c.graines += 3; if (c.palier > 1) c.minerai++; } if (neuf) gagner(c, 1); const n = Math.min(c.etang | 0, p ? p + 1 : 0); c.etang -= n; if (n) c.prises++; if (FRAIS[id]) frais(c, id, n); else c.frais += n; if (n && !c.belle) { c.belle = true; gagner(c, n > 1 ? 2 : 1); } if (n) combler(c, 'peche'); return n; };
/* La cuisine : un seul repas par jour, sans prendre d'heure. juste : de 0 à 3, ce que vaut le petit jeu. */
const DUJOUR = { poisson: c => c.belle, champignons: c => c.trouve === 'foret', sel: c => c.trouve === 'cote', fromage: c => c.trouve === 'col' };
export const duJour = (c, k) => !!DUJOUR[k] && !!DUJOUR[k](c), aPoint = (c, k) => duJour(c, k) || avoir(c, k) >= (INGREDIENTS[k].n || 1), plat = avec => { const k = [...avec].sort().join(' '); return PLATS.find(p => p.id === k) || (avec.length ? { id: k, avec: [...avec], nom: 'Ragoût du hasard', entrain: 1, moral: false, chaud: false, vif: false, nourrit: false, force: false, rien: true } : null); };
export const peutCuisiner = (c, avec) => !c.fini && !c.repas && c.eau >= 1 && avec.length > 0 && avec.length < 4 && avec.every(k => INGREDIENTS[k] && aPoint(c, k));
/* Un plat qui nourrit : jusqu'à un cinquième du repas du soir en moins à sortir de la réserve */
export const FORCE = 15, rab = (c, juste = 3) => Math.ceil(appetit(c) * .22 * juste / 3);
/* Ce que rapporte un plat selon les étoiles */
export const repas = (c, P, j) => { const m = sait(c, 'marmite'); return { entrain: Math.round(P.entrain * j / 3) + +m, energie: 10 + j * 5 + P.entrain * 3 + (P.force ? FORCE * j / 3 : 0) + (m ? 10 : 0), nourrit: P.nourrit && j ? rab(c, j) : 0 }; };
export const cuisiner = (c, avec, juste) => {
  if (!peutCuisiner(c, avec)) return false; const P = plat(avec), R = repas(c, P, juste); let n = 0; for (const k of avec) { if (duJour(c, k)) { n += 2; continue; } const q = INGREDIENTS[k].n || 1; if (k === 'poisson' || FRAIS[k]) oter(c, k, q); else c[k] -= q; if (!['herbes', 'graines', 'sel'].includes(k)) n += q * (['farine', 'fromage', 'fumes'].includes(k) ? 2 : 1); } caler(c);
  c.repas = true; c.eau--; if (juste > 1) c.servis++; c.servi = Math.min(appetit(c), n + R.nourrit); gagner(c, R.entrain); recuperer(c, R.energie); c.chaud = P.chaud && juste > 0; for (const b of c.bande) b.moral = Math.min(5, b.moral + (.05 + (P.moral ? .07 : 0)) * juste * (a(c, 'table') ? 2 : 1)); if (juste) combler(c, 'cuisine'); return true;
};
export const aFumer = c => Math.min([4, 12, 20][niv(c, 'fumoir')], c.frais), enConserve = (c, n) => Math.floor(n * [.5, .75, .9][niv(c, 'fumoir')]);
export const fumer = c => geste(c, HEURE.fumer, aFumer(c) >= 2 && c.sec >= 1, () => { const n = aFumer(c); c.frais -= n; c.conserves += enConserve(c, n); c.sec--; });
/* L'argile, au bord de l'étang. L'hiver, le sol est gelé : il faut la pioche. */
export const creuse = c => 2 + lame(c, 'pioche'), peutCreuser = c => c.palier >= ARGILE && (saison(c.jour) < 3 || a(c, 'pioche'));
export const creuser = c => geste(c, HEURE.creuser, peutCreuser(c), () => { c.argile += creuse(c); user(c, 'pioche', 3); });
/* Un chantier : ce qui vient ensuite pour ce bâtiment ou cet outil, du neuf jusqu'au dernier niveau. Rien quand tout est fait. */
export function chantier(c, b) { const n = niv(c, b), F = n ? (AMELIORATIONS[b] || [])[n - 1] : fiche(b); return F ? { palier: 0, ...F, h: F.h > 2 ? 1 : 0, id: b, n: n + 1, outil: !!OUTILS[b], amen: !!AMENAGEMENTS[b] } : null; }
export const ouvert = (c, X) => X.palier <= c.palier && (!X.apres || a(c, X.apres)) && (!X.outil || a(c, 'atelier'));
export const peutFaire = (c, b) => { const X = chantier(c, b); return !!X && ouvert(c, X) && deQuoi(c, X.cout); };
/* q : le soin, de 0 à 3 (1 quand on laisse faire la bande). Il reste, et compte dans le confort. */
/* Ce que les étoiles ajoutent : un bâtiment soigné rend le camp plus confortable, un outil soigné donne de l'entrain */
export const soin = (c, b, q) => BATIMENTS[b] ? { confort: Math.max(0, q - Math.max(1, c.qual[b] || 0)), entrain: +(q > 2) } : { confort: 0, entrain: Math.max(0, q - 1) };
export const faire = (c, b, q = 1) => peutFaire(c, b) && geste(c, chantier(c, b).h, true, () => { const X = chantier(c, b), S = soin(c, b, q); payer(c, X.cout); if (X.n > 1) c.niv[b] = X.n - 1; else (X.outil ? c.outils : X.amen ? c.amen : c.bat).push(b); if (!X.outil && !X.amen) c.qual[b] = X.n > 1 ? Math.max(c.qual[b] || 0, q) : q; gagner(c, S.entrain); if (c.projet === b) c.projet = null; });
/* Fabriquer : une heure par fournée, à la main ; la nuit, l'artisan suit la commande */
export const connue = (c, k) => (RECETTES[k].palier || 0) <= c.palier && niv(c, RECETTES[k].lieu) >= (RECETTES[k].niveau || 1);
export const lots = (c, k) => { const R = RECETTES[k]; return R.main ? 1 : Math.max(1, Math.min(R.lieu === 'moulin' || (R.lieu === 'atelier' || R.lieu === 'four') && niv(c, R.lieu) > 1 ? 2 : 1, ...Object.entries(R.prend).map(([m, n]) => avoir(c, m) / n | 0).filter(n => n < 2))); };
export const donne = (c, k) => { const d = { ...RECETTES[k].donne }; if (k === 'planches' && a(c, 'scie')) d.planches++; return d; };
const faitOuvrage = (c, k, n) => { payer(c, RECETTES[k].prend, n); for (const [m, q] of Object.entries(donne(c, k))) c[m] += q * n; if (k === 'fete') { c.fete = c.an * 4 + saison(c.jour); for (const b of c.bande) b.moral = Math.min(5, b.moral + 1.5); } };
export const peutFabriquer = (c, k) => !!RECETTES[k] && connue(c, k) && deQuoi(c, RECETTES[k].prend) && (k !== 'fete' || c.bande.length > 0 && c.fete !== c.an * 4 + saison(c.jour));
export const fabriquer = (c, k) => peutFabriquer(c, k) && geste(c, HEURE.fabriquer, true, () => faitOuvrage(c, k, lots(c, k)));
export const commander = (c, k) => { if (!RECETTES[k] || RECETTES[k].main) return; c.commande = c.commande.includes(k) ? c.commande.filter(x => x !== k) : [...c.commande, k]; };
const FAIT_MANGER = R => Object.entries(R.prend).reduce((n, [k, q]) => n + (k === 'frais' || k === 'poisson' || FRAIS[k] ? q : 0), 0);
/* L'artisan ne touche ni au repas du soir, ni au bois des deux prochaines nuits ; dès l'automne, il garde tout le bois de l'hiver */
function artisan(c, F, B, W) {
  const fait = {}, garde = Math.max(B * 2, saison(c.jour) > 1 ? W : 0); let n = a(c, 'atelier') ? c.bande.filter(b => b.m === 'artisan').reduce((n, b) => n + force(b), 0) : 0, vu = true;
  while (n > 0 && vu) { vu = false; for (const k of c.commande) { const R = RECETTES[k], m = Object.keys(R.donne)[0], bois = (R.prend.sec || 0) + (R.prend.vert || 0) / 2; if (!n || !peutFabriquer(c, k) || c[m] >= R.plafond || bois && chaleur(c) - bois < garde && k !== 'charbon' || FAIT_MANGER(R) && vivres(c) - FAIT_MANGER(R) < F) continue; const l = lots(c, k); faitOuvrage(c, k, l); fait[m] = (fait[m] || 0) + donne(c, k)[m] * l; n--; vu = true; } }
  return fait;
}
/* Le camp monte d'un palier dès que tout y est, et ne redescend jamais */
export const besoins = c => { const P = PALIERS[c.palier + 1]; return P ? [...P.bat.map(b => ({ texte: `Construire : ${BATIMENTS[b].nom.toLowerCase()}`, n: +a(c, b), but: 1, b })), { texte: P.bande > 1 ? 'Copains dans la bande' : 'Un premier copain', n: Math.min(P.bande, c.bande.length), but: P.bande }, ...(P.plus ? [{ texte: 'Améliorations faites', n: Math.min(P.plus, ameliorees(c)), but: P.plus }] : []), ...(P.vivres ? [{ texte: 'Vivres de côté', n: Math.min(P.vivres, vivres(c)), but: P.vivres }] : []), ...(P.hivers ? [{ texte: 'Un hiver passé ensemble', n: Math.min(P.hivers, c.an - 1), but: P.hivers }] : [])] : []; };
export function monter(c) { const l = besoins(c); if (!l.length || l.some(b => b.n < b.but)) return null; const P = PALIERS[++c.palier]; for (const [k, n] of Object.entries(P.don)) c[k] += n; for (const b of c.bande) if (b.attend && metierOuvert(c, DONS[b.n])) { b.m = DONS[b.n]; b.xp = 0; delete b.attend; } return P; }
/* Un métier s'ouvre avec le camp. En attendant, un copain donne un coup de main à la pêche, puis rejoint tout seul son métier de cœur si on ne lui a rien demandé d'autre. */
export const metierOuvert = (c, m) => admis(c, METIERS[m]) && (m !== 'artisan' || a(c, 'atelier')), routeOuverte = (c, r) => admis(c, SORTIES[r]);
export const affecter = (c, n, m) => { const b = c.bande.find(b => b.n === n); if (!b || !METIERS[m] || !metierOuvert(c, m)) return false; delete b.attend; if (b.m !== m) { b.m = m; b.xp = 0; } return true; };
/* Aidan passe tous les cinq jours avec trois échanges. Son prix change à chaque fois. */
function offres(c, r) { const Y = Object.keys(MATIERES).filter(k => !MATIERES[k].neuf && (MATIERES[k].palier || 0) <= c.palier), X = Y.filter(k => BASE.includes(k) || c[k] > 2), l = []; while (l.length < (c.palier > 1 ? 4 : 3)) { const x = tirer(X, r), y = tirer(Y, r); if (x === y || l.some(o => o.y === y)) continue; const n = Math.max(1, Math.round((3 + (r() * 4 | 0)) * Math.min(1, 3 / VALEUR[y]))); l.push({ x, y, n, m: Math.max(1, Math.round(n * VALEUR[y] / VALEUR[x] * (.8 + r() * .6))), fait: false }); } return l; }      // donne m de x contre n de y
export const echanger = (c, i) => { const o = c.troc && c.troc[i]; if (!o || o.fait || c.fini || c[o.x] < o.m) return false; c[o.x] -= o.m; c[o.y] += o.n; o.fait = true; c.trocs = (c.trocs || 0) + 1; return true; };

/* ---------- Le marché : aucune heure, mais les prix bougent ---------- */
/* On vend moins cher qu'on n'achète. Chaque vente fait baisser le prix, qui remonte en quelques jours. Chaque jour, une chose est très demandée.
   L'hiver, ce qui se mange vaut plus. L'étal est petit : il ne remplace pas une réserve. */
const SEMANGE = k => !!FRAIS[k] || ['conserves', 'pain', 'farine', 'fromage', 'beurre', 'fumes'].includes(k), valeur = (c, k) => 2 * quoi(k).vaut * (SEMANGE(k) && saison(c.jour) === 3 ? 1.4 : 1);
export const prixVente = (c, k) => Math.max(1, Math.round(valeur(c, k) * .6 * (c.cours[k] ?? 1) * (c.cherche === k ? 1.7 : 1))), prixAchat = (c, k) => Math.max(Math.ceil(valeur(c, k) * 1.05), prixVente(c, k) + 1);
export const aVendre = c => [...Object.keys(FRAIS), ...Object.keys(MATIERES).filter(k => k !== 'frais')].filter(k => avoir(c, k) >= 1);
export function vendre(c, k, n = 1) { let t = 0; if (c.fini || c.palier < MARCHE || !FRAIS[k] && (!MATIERES[k] || k === 'frais')) return 0; caler(c); while (n-- > 0 && avoir(c, k) >= 1) { t += prixVente(c, k); oter(c, k, 1); c.cours[k] = Math.max(.3, (c.cours[k] ?? 1) - .07); } c.sous += t; c.ventes += t; return t; }
export function acheter(c, k, n = 1) { let q = 0; while (!c.fini && c.palier >= MARCHE && n-- > 0 && c.etal[k] > 0 && c.sous >= prixAchat(c, k)) { c.sous -= prixAchat(c, k); c.etal[k]--; if (FRAIS[k]) frais(c, k, 1); else c[k]++; q++; } return q; }
function garnir(c, r) { const P = k => (MATIERES[k] && MATIERES[k].palier || 0) <= c.palier, l = ARRIVAGES.filter(([k]) => P(k) || k === 'farine' || k === 'herbes'); c.etal = Object.fromEntries(ETAL.filter(([k]) => k !== 'pommes' || saison(c.jour) !== 1)); for (let i = 0; i < 3; i++) { const [k, n] = tirer(l, r); c.etal[k] = n; } for (const k of Object.keys(c.cours)) if ((c.cours[k] += .12) >= 1) delete c.cours[k]; const V = aVendre(c); c.cherche = tirer(V.length && r() < .6 ? V : [...Object.keys(FRAIS), ...Object.keys(MATIERES).filter(k => MATIERES[k].neuf && P(k))], r); }

/* ---------- Les sorties à vélo : il faut partir tôt ---------- */
/* Plus on a d'énergie en partant, plus on a de souffle sur le vélo : de 0 à 1 */
export const forme = c => Math.min(1, c.energie / 100);
export const peutPartir = c => !c.fini && roule(c) && c.energie >= routeE(c) && c.heures >= Math.min(a(c, 'sacoches') ? 4 : SORTIE, HEURES[saison(c.jour)] - 1);
export const absents = (c, n = 9) => TOUS.filter(t => !c.bande.some(b => b.n === t)).slice(0, Math.min(n, Math.max(0, places(c) - c.bande.length), 2));
/* k : la course { route, copains: [noms], lucioles, total, nuit } */
export function revenir(c, { route, copains, lucioles, total, nuit, chutes = 0 }) {
  userVelo(c, route, chutes);
  const s = SORTIES[route], q = (.5 + .5 * Math.min(1, lucioles / Math.max(1, total) * 1.25)) * (nuit && !a(c, 'phare') ? .75 : 1) * [1, 1.5, 2][niv(c, 'remorque')], butin = {}; for (const k of Object.keys(STOCKS)) if (s[k] && admis(c, MATIERES[k])) { butin[k] = Math.max(1, Math.round(s[k] * q)); if (k === 'frais') frais(c, 'champignons', butin[k]); else c[k] += butin[k]; }
  for (const n of copains) if (c.bande.length < places(c) && !c.bande.some(b => b.n === n)) { const m = DONS[n], ok = metierOuvert(c, m); c.bande.push({ n, m: ok ? m : 'peche', moral: c.palier > 3 ? 4 : 3, xp: 0, ...(ok || m === 'artisan' ? {} : { attend: true }) }); } c.heures = 0; recuperer(c, -routeE(c)); c.sorties++; gagner(c, +!nuit + +(lucioles >= total * .6) + +(copains.length > 0)); combler(c, 'velo'); c.trouve = route; if (a(c, 'abri')) gagner(c, 1); if (!nuit) { c.routes = c.routes || {}; c.routes[route] = (c.routes[route] || 0) + 1; } return butin;
}

/* Le retour du grand voyage. r : { malle: { matière: n }, elans: { heures, peche, feu, moral }, etoiles, ecaille }. Le meilleur des deux reste, et la semaine repart. */
export function accueillir(c, r) {
  if (c.fini || !malleLibre(c)) return false; c.malleDe = cleSaison(c); c.voyages++; for (const [k, n] of Object.entries(r.malle)) if (STOCKS[k]) c[k] += n; const av = c.elans || {};
  if (ELANS.some(k => r.elans[k])) { c.elans = { jours: DUREE_ELAN, ...Object.fromEntries(ELANS.map(k => [k, Math.max(av[k] || 0, Math.min(2, r.elans[k] || 0))])) }; c.heures += Math.max(0, c.elans.heures - (av.heures || 0)); }
  if (r.ecaille) c.ecaille = true; gagner(c, r.etoiles / 3 | 0); combler(c, 'velo'); return true;
}

/* ---------- Le registre : ce que la bande rapporte et ce que le soir coûte, pour prévoir ---------- */
export function registre(c) {
  const s = saison(c.jour), F = faim(c), B = chauffe(c), m = k => c.bande.filter(b => b.m === k).reduce((n, b) => n + force(b), 0);
  const poisson = Math.min(c.etang | 0, Math.round((m('peche') + [0, 1, 3][niv(c, 'nasse')]) * (s === 3 ? .5 : 1))), baies = s < 3 ? c.bande.filter(b => b.m === 'cueillette').reduce((n, b) => n + force(b) - 1, 0) : 0, coupeB = Math.min(c.foret, m('bois')), secs = Math.min(c.vert, Math.ceil(c.vert * seche(c)));
  const H = niv(c, 'poulailler'), grain = Math.min(H, c.ble), oeufs = grain * 3 + (H - grain), M = niv(c, 'bergerie'), foin = s === 3 ? Math.min(M, c.ble - grain) : M;
  const gate = Math.ceil(Math.max(0, c.frais + poisson + baies + oeufs + foin + elan(c, 'peche') * 2 - F) * perte(c));
  return { frais: poisson + baies + oeufs + foin + elan(c, 'peche') * 2, baies, lait: foin, poisson, oeufs, grain: grain + (s === 3 ? foin : 0), laine: foin, miel: s < 3 && c.jour % 2 === 0 && c.parcelles.filter(q => q.p).length > 2 ? niv(c, 'ruche') : 0, fibres: s < 3 && c.palier > 1 && c.fibres < 20 ? c.bande.filter(b => b.m === 'cueillette').length : 0, graines: c.graines < 16 ? c.bande.filter(b => b.m === 'cueillette').length : 0, vert: coupeB, seche: secs, gate, moisi: moisi(c), faim: F, feu: B, vivres: F ? vivres(c) / appetit(c) + +(c.servi > 0) : 1 + vivres(c) / appetit(c), bois: chaleur(c) / Math.max(1, B), hiver: besoinHiver(c) };
}
/* Estimation honnête du prochain hiver, avec la bande d'aujourd'hui */
export function besoinHiver(c) { const d = { ...c, jour: FIN, temps: 'neige', elans: null }, j = saison(c.jour) === 3 ? FIN - c.jour + 1 : LONGUEUR; return { bois: Math.ceil(chauffe(d) * 1.15) * j, vivres: appetit(d) * j, jours: FIN - LONGUEUR + 1 - c.jour }; }

/* ---------- Le soir ---------- */
export function soir(c, r = Math.random) {
  if (c.fini) return []; const l = [], s = saison(c.jour), R = registre(c), pluie = MOUILLE.includes(c.temps), garde = guet(c) || c.veillee === 'garde';
  for (const b of c.bande) {
    const f = force(b); b.xp++;
    if (b.m === 'potager') { let n = f * 2; for (const q of c.parcelles) { if (!n) break; if (mure(q.p)) { cueillir(c, q); n--; } else if (q.p && !q.p.eau && !pluie) { q.p.eau = true; n--; } } }
    if (b.m === 'cuisine' && c.frais > R.faim) { const n = Math.min(c.frais - R.faim, f * 2); c.frais -= n; c.conserves += Math.ceil(n * .7); }
  }
  frais(c, 'gardon', R.poisson); frais(c, 'baies', R.baies); frais(c, 'oeufs', R.oeufs); frais(c, 'lait', R.lait); frais(c, 'perche', elan(c, 'peche') * 2); c.etang -= R.poisson; c.ble -= R.grain; c.laine += R.laine; c.compost += R.laine; c.miel += R.miel; c.fibres += R.fibres; c.graines += R.graines; c.vert += R.vert; c.foret -= R.vert; const O = artisan(c, R.faim, R.feu, R.hiver.bois); if (Object.keys(O).length) l.push(`À l’atelier cette nuit : ${Object.entries(O).map(([k, n]) => compte(n, k)).join(', ')}.`);
  // Les sangliers, annoncés la veille
  if (c.menace && !garde) { const pris = a(c, 'palissade') ? 0 : Math.round(1.6 * dur(c)), P = c.parcelles.filter(q => q.p).slice(0, pris), v = niv(c, 'palissade') > 1 ? 0 : Math.ceil(c.frais * .25); for (const q of P) q.p = null; c.frais -= v; if (P.length || v) l.push(`Les sangliers sont passés :${P.length ? ` ${P.length} parcelle${P.length > 1 ? 's' : ''} retournée${P.length > 1 ? 's' : ''}` : ''}${P.length && v ? ' et' : ''}${v ? ` ${v} vivres en moins` : ''}.`); } else if (c.menace) l.push('Les sangliers ont fait demi-tour devant le guet.');
  // On mange le frais d'abord, et on brûle le bois sec d'abord
  const F = R.faim, T = vivres(c), assez = T >= F, chaud = chaleur(c) >= R.feu, manqueV = Math.max(0, 1 - T / Math.max(1, F)), manqueB = Math.max(0, 1 - chaleur(c) / R.feu), mange = Math.min(c.frais, F), table = ['frais', 'pain', 'conserves', 'miel'].filter(k => c[k] > 0).length > 2; c.frais -= mange; const pain = Math.min(c.pain, F - mange); c.pain -= pain; c.conserves = Math.max(0, c.conserves - (F - mange - pain)); if (c.veillee === 'cidre') { if (c.cidre > 0) c.cidre--; else c.veillee = 'histoires'; }
  let feu = R.feu; const sec = Math.min(c.sec, feu); c.sec -= sec; feu -= sec; const ch = Math.min(c.charbon, Math.ceil(feu / 2)); c.charbon -= ch; feu = Math.max(0, feu - ch * 2); c.vert = Math.max(0, c.vert - Math.ceil(feu * 2));
  if (!assez) l.push('Il n’y avait pas assez à manger.'); if (!chaud) l.push('Le feu s’est éteint avant l’aube.');
  for (const b of c.bande) { const d = !assez || !chaud ? -(!assez ? .5 + manqueV : 0) - (!chaud ? .5 + manqueB : 0) : (b.m === 'repos' ? a(c, 'hamac') ? 1.5 : 1 : b.m === DONS[b.n] ? .25 : c.palier > 4 ? 0 : -.15) - (c.repas ? 0 : .1) - (mange || pain || c.servi ? 0 : .2) + (table ? .1 : 0) + (niv(c, 'dortoir') > 1 ? .15 : 0) + aise(c) * .05 + (sait(c, 'meneur') ? .12 : 0) + ({ histoires: .05, musique: .2, cidre: .35 }[c.veillee] || 0) + elan(c, 'moral') * .1; b.moral = Math.max(0, Math.min(5, b.moral + d)); }
  for (const b of [...c.bande].sort((x, y) => x.moral - y.moral)) if (c.remedes > 0 && b.moral < 1) { c.remedes--; b.moral += 1.5; l.push(`${b.n}|a pris un remède, ça va mieux.`); }
  for (const b of c.bande.filter(b => b.moral <= 0)) { l.push(`${b.n}|est reparti sur la route.`); c.partis++; } c.bande = c.bande.filter(b => b.moral > 0);
  // La nuit : le frais s'abîme, le bois sèche, tout pousse
  const g = Math.ceil(c.frais * perte(c)); if (g) { c.frais -= g; c.compost += g >> 1; if (g > 2) l.push(`${g} vivres frais se sont abîmés.`); } const mo = moisi(c); if (mo) { c.conserves -= mo; c.compost += mo >> 1; if (mo > 2) l.push(`${mo} conserves ont tourné.`); } const k = Math.min(c.vert, Math.ceil(c.vert * seche(c))); c.vert -= k; c.sec += k;
  for (const { p } of c.parcelles) if (p) { if (p.eau || pluie) p.age++; p.eau = a(c, 'puits'); } c.foret = Math.min(FORET, c.foret + repousse(c)); c.etang = Math.min(ETANG, c.etang + [3, 3, 2, 1][s]);
  if (pluie && !a(c, 'abri')) abimer(c, 'chaine', 4); caler(c); c.fatigue = !assez || !chaud; c.elan = false; monter(c); c.jour++; if (c.jour > FIN) { c.fini = true; c.points += note(c); return l; }
  const s2 = saison(c.jour); if (s2 !== s) { l.push(['', 'L’été est là : les courges peuvent pousser, et le frais s’abîme vite.', 'L’automne arrive. Il reste une semaine avant l’hiver.', 'L’hiver est là. Le feu mange beaucoup plus de bois.'][s2]); for (const q of c.parcelles) if (q.p && !mure(q.p) && !pousse(c, q.p.g)) { l.push(`Le changement de saison a eu raison des ${PLANTS[q.p.g].nom.toLowerCase()}.`); q.p = null; } }
  matin(c, r); if (c.menace) l.push('Il y a des traces de sangliers. Ils viendront cette nuit.'); if (c.troc) l.push('J’ai des choses à échanger, passe me voir.'); return [...new Set(l)];
}
function matin(c, r) {
  recuperer(c, (c.fatigue ? 35 : 65) + (sait(c, 'sommeil') ? 15 : 0)); if (c.elans && --c.elans.jours < 1) c.elans = null;
  c.temps = c.demain; if (!sorte(c, c.jour).includes(c.temps)) c.temps = tirer(sorte(c, c.jour), r); c.demain = r() < .7 && sorte(c, c.jour + 1).includes(c.apres) ? c.apres : tirer(sorte(c, c.jour + 1), r); c.apres = tirer(sorte(c, c.jour + 2), r);
  c.heures = Math.max(3, HEURES[saison(c.jour)] + (c.palier >= 3 ? 1 : 0) + elan(c, 'heures') - (c.fatigue ? 2 : 0) + ({ tot: 1, garde: -1 }[c.veillee] || 0) - (['orage', 'tempete'].includes(c.temps) ? 2 : 0)); c.menace = c.palier > 0 && c.jour > 4 && r() < .17 * dur(c); c.troc = c.palier >= TROC && c.jour % 5 === 0 ? offres(c, r) : null; c.repas = c.belle = c.chaud = c.bu = c.sieste = c.gouter = c.revise = false; c.eau = a(c, 'puits') ? EAU : Math.min(EAU, c.eau + (MOUILLE.includes(c.temps) ? 4 : 0)); garnir(c, r); c.servi = 0; c.trouve = null; const E = ['peche', 'velo', 'cuisine', ...(c.parcelles.some(q => !q.p) && saison(c.jour) < 3 && c.graines ? ['planter'] : [])]; c.envie = c.bande.length && r() < .7 ? { n: tirer(c.bande, r).n, t: tirer(E, r), fait: false } : null;
}
/* Une année de plus : on garde tout, l'hiver suivant sera plus dur. La fonte laisse des arbres couchés et de l'ail des ours : de quoi souffler quelques jours. */
export function continuer(c, r = Math.random) { if (!c.fini) return; c.fini = false; c.an++; c.jour = 1; c.vert += 6; c.sec += 5; c.frais += appetit(c) * 2; for (const b of c.bande) b.moral = Math.min(5, b.moral + 2); for (const q of c.parcelles) if (q.p && !mure(q.p) && !pousse(c, q.p.g)) q.p = null; matin(c, r); }
/* Le bilan de l'année : la bande d'abord, puis ce qu'on a construit et mis de côté */
export const note = c => Math.round((c.bande.length * 100 + c.bat.length * 40 + c.outils.length * 20 + ameliorees(c) * 25 + confort(c) * 5 + Math.max(0, c.palier - 1) * 50 + Math.min(150, (c.conserves + c.pain) * 3 + c.frais) + Math.min(80, chaleur(c)) + c.bande.reduce((n, b) => n + b.moral, 0) * 5 + c.parcelles.reduce((n, q) => n + q.sol, 0) * 3) * NIVEAUX[c.niveau].points * (1 + .25 * (c.an - 1)));
