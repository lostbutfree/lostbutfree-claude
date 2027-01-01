/* La clairière : passer des années dehors avec la bande. Ici, seulement les règles ; clairiere.js dessine, essais/clairiere.mjs vérifie.
   Une journée : des heures de jour à répartir, ou une sortie à vélo. Le soir, tout le monde mange et le feu brûle.
   Quatre choses demandent de prévoir : le bois vert chauffe deux fois moins que le sec, les vivres frais s'abîment,
   la terre s'épuise si on ne change pas de culture, la forêt et l'étang ne se remplissent pas aussi vite qu'on les vide. */
import { PERSOS } from './persos.js';
export const SAISONS = ['printemps', 'été', 'automne', 'hiver'], LONGUEUR = 7, FIN = SAISONS.length * LONGUEUR, HEURES = [9, 10, 8, 6], SORTIE = 6;
export const saison = j => Math.min(3, (j - 1) / LONGUEUR | 0);
export const NIVEAUX = [{ nom: 'Tranquille', k: .6, faim: .8, points: .7, texte: 'Un hiver doux, des provisions de départ' }, { nom: 'Normal', k: 1, faim: 1, points: 1, texte: 'Il faut prévoir l’hiver dès l’été' }, { nom: 'Rude', k: 1.35, faim: 1.1, points: 1.5, texte: 'Long froid, sangliers voraces, aucune marge' }];
/* jours : pousse si c'est arrosé. rend : repas sur une bonne terre. sol : ce que la plante prend (ou rend) à la terre. garde : part qui se conserve toute seule. */
export const PLANTS = {
  radis: { nom: 'Radis', jours: 2, rend: 2, sol: 0, garde: 0, mois: [0, 1, 2], teinte: '#d8405e' },
  pois: { nom: 'Pois', jours: 3, rend: 2, sol: 1, garde: .34, mois: [0, 1], teinte: '#8fd05a' },
  carotte: { nom: 'Carottes', jours: 3, rend: 5, sol: -1, garde: .2, mois: [0, 1, 2], teinte: '#ec8a2c' },
  courge: { nom: 'Courges', jours: 5, rend: 8, sol: -2, garde: .6, mois: [1, 2], teinte: '#e0a030' },
  chou: { nom: 'Choux d’hiver', jours: 4, rend: 5, sol: -1, garde: 0, mois: [2, 3], teinte: '#7fb08a' }
};
export const TERRES = ['épuisée', 'pauvre', 'correcte', 'riche', 'très riche'], RENDEMENT = [.4, .7, 1, 1.2, 1.4];
export const METIERS = {
  potager: { nom: 'Potager', texte: 'Récolte, puis arrose' }, bois: { nom: 'Bois', texte: 'Coupe du bois vert' }, peche: { nom: 'Pêche', texte: 'Ramène du poisson frais' },
  cueillette: { nom: 'Cueillette', texte: 'Des graines et quelques baies' }, cuisine: { nom: 'Cuisine', texte: 'Met le surplus frais en conserve' }, guet: { nom: 'Guet', texte: 'Éloigne les sangliers, veille sur le feu' }, repos: { nom: 'Repos', texte: 'Reprend des forces' }
};
export const DONS = { renard: 'cueillette', hibou: 'guet', ours: 'bois', cerf: 'bois', grenouille: 'peche', raton: 'cuisine', herisson: 'potager', loutre: 'peche', abeille: 'potager' };
export const BATIMENTS = {
  cabane: { nom: 'Cabane', bois: 16, pierre: 4, h: 4, texte: 'Le feu demande moitié moins, et la bande peut compter 6 copains' },
  bucher: { nom: 'Bûcher', bois: 8, pierre: 0, h: 2, texte: 'Le bois sèche deux fois plus vite, même sous la pluie' },
  fumoir: { nom: 'Fumoir', bois: 8, pierre: 4, h: 3, texte: 'Met jusqu’à 12 vivres frais en conserve d’un coup' },
  reserve: { nom: 'Cave', bois: 10, pierre: 5, h: 3, texte: 'Le frais s’abîme trois fois moins vite' },
  puits: { nom: 'Puits', bois: 4, pierre: 9, h: 3, texte: 'Le potager s’arrose tout seul' },
  palissade: { nom: 'Palissade', bois: 14, pierre: 0, h: 3, texte: 'Les sangliers n’entrent plus dans le potager' },
  atelier: { nom: 'Atelier', bois: 8, pierre: 5, h: 3, texte: 'Permet de fabriquer quatre outils' },
  serre: { nom: 'Serre', bois: 12, pierre: 8, h: 4, texte: 'Tout pousse en toute saison, même en hiver' },
  dortoir: { nom: 'Grand dortoir', bois: 24, pierre: 10, h: 5, apres: 'cabane', texte: 'De la place pour les 9 copains' }
};
export const OUTILS = {
  hache: { nom: 'Bonne hache', bois: 3, pierre: 5, texte: 'Deux bois de plus à chaque coupe' }, arrosoir: { nom: 'Grand arrosoir', bois: 4, pierre: 3, texte: 'Arroser et nourrir la terre ne prennent plus de temps' },
  nasse: { nom: 'Nasse', bois: 6, pierre: 1, texte: 'Un poisson par nuit, tant que l’étang en a' }, remorque: { nom: 'Remorque', bois: 8, pierre: 4, texte: 'Les sorties à vélo rapportent moitié plus' }
};
/* Ce qu'une sortie à vélo rapporte, selon la route */
export const SORTIES = { foret: { vert: 8, graines: 3, frais: 3, texte: 'Du bois vert, des graines et des champignons' }, cote: { conserves: 6, graines: 4, pierre: 2, texte: 'Du poisson fumé et beaucoup de graines' }, col: { pierre: 10, sec: 4, texte: 'De la pierre, et un peu de bois sec' } };
export const TOUS = Object.keys(DONS), PARCELLES = 8, FORET = 80, ETANG = 14, AGUERRI = 5;
export const STOCKS = { frais: 'vivres frais', conserves: 'conserves', sec: 'bois sec', vert: 'bois vert', pierre: 'pierres', graines: 'graines' };
const VALEUR = { frais: 1.4, conserves: 2.4, sec: 2, vert: 1, pierre: 3, graines: 1.6 };
const TEMPS = [['soleil', 'pluie', 'soleil'], ['soleil', 'soleil', 'orage', 'soleil'], ['pluie', 'vent', 'brouillard', 'soleil'], ['neige', 'neige', 'tempete', 'froid']];
const tirer = (l, r) => l[r() * l.length | 0], sorte = (c, j) => TEMPS[saison((j - 1) % FIN + 1)], MOUILLE = ['pluie', 'orage'];

export function nouvelle(niveau = 1, r = Math.random) {
  const d = [1.5, 1, .8][niveau], n = x => Math.round(x * d);
  return { v: 2, niveau, an: 1, jour: 1, heures: HEURES[0], frais: n(8), conserves: n(4), sec: n(8), vert: 2, pierre: niveau ? 0 : 3, graines: 6, compost: 2, foret: FORET, etang: ETANG, parcelles: Array.from({ length: PARCELLES }, () => ({ sol: 2, avant: null, p: null })), bat: [], outils: [], bande: [], temps: 'soleil', demain: tirer(TEMPS[0], r), apres: tirer(TEMPS[0], r), menace: false, troc: null, partis: 0, sorties: 0, points: 0, fini: false };
}
/* Une partie commencée avec les premières règles continue avec celles-ci */
export function migrer(c) {
  if (!c || c.v === 2 || !Array.isArray(c.parcelles)) return c; const N = nouvelle(1);
  return { ...N, jour: c.jour, heures: HEURES[saison(c.jour)], frais: c.repas, sec: c.bois, pierre: c.pierre, graines: c.graines, bat: c.bat, bande: c.bande.map(b => ({ ...b, xp: 0 })), parcelles: c.parcelles.map(p => ({ sol: 2, avant: null, p })), temps: c.temps, demain: c.demain, partis: c.partis, sorties: c.sorties, fini: c.fini };
}
const CIELS = new Set(TEMPS.flat());
export const valide = c => !!c && c.v === 2 && !!NIVEAUX[c.niveau] && c.an >= 1 && c.jour >= 1 && c.jour <= FIN + 1 && ['heures', 'frais', 'conserves', 'sec', 'vert', 'pierre', 'graines', 'compost', 'foret', 'etang'].every(k => Number.isFinite(c[k]) && c[k] >= 0) && [c.temps, c.demain, c.apres].every(t => CIELS.has(t))
  && Array.isArray(c.parcelles) && c.parcelles.length === PARCELLES && c.parcelles.every(q => q && RENDEMENT[q.sol] && (!q.p || PLANTS[q.p.g])) && Array.isArray(c.bat) && c.bat.every(b => BATIMENTS[b]) && Array.isArray(c.outils) && c.outils.every(o => OUTILS[o]) && Array.isArray(c.bande) && c.bande.every(b => PERSOS[b.n] && METIERS[b.m] && b.moral > 0);
export const a = (c, b) => c.bat.includes(b) || c.outils.includes(b);
export const places = c => a(c, 'dortoir') ? 9 : a(c, 'cabane') ? 6 : 3;
export const pousse = (c, g) => PLANTS[g].mois.includes(saison(c.jour)) || a(c, 'serre');
/* Sera-ce prêt avant que la saison ne l'emporte ? (arrosé chaque jour) */
export const aTemps = (c, g) => a(c, 'serre') || c.jour + PLANTS[g].jours > FIN || PLANTS[g].mois.includes(saison(c.jour + PLANTS[g].jours - 1));
export const mure = p => !!p && p.age >= PLANTS[p.g].jours;
/* La même culture deux fois de suite sur la même terre rend beaucoup moins */
export const rendement = (q, g) => Math.max(1, Math.round(PLANTS[g].rend * RENDEMENT[q.sol] * (q.avant === g ? .6 : 1)));
const dur = c => NIVEAUX[c.niveau].k * (1 + .2 * Math.min(6, c.an - 1)), guet = c => c.bande.some(b => b.m === 'guet');

/* Ce que le soir va coûter : toujours affiché, personne ne doit être surpris */
export const faim = c => Math.ceil((1 + c.bande.length) * (saison(c.jour) === 3 ? 1.8 : 1.4) * NIVEAUX[c.niveau].faim);      // au froid, on mange plus
export const chauffe = c => Math.ceil(([2, 1, 3.5, 10][saison(c.jour)] + c.bande.length * [.2, .1, .6, 1.5][saison(c.jour)]) * dur(c) * (c.temps === 'tempete' || c.temps === 'froid' ? 1.4 : 1) * (a(c, 'cabane') ? .5 : 1) * (guet(c) ? .85 : 1));
export const chaleur = c => c.sec + c.vert / 2;
const perte = c => [.15, .3, .15, .04][saison(c.jour)] * (a(c, 'reserve') ? .33 : 1);
/* La forêt repousse selon ce qu'il en reste : à moitié pleine, elle donne le plus ; rasée, presque rien */
export const repousse = c => saison(c.jour) === 3 ? 0 : Math.max(1, Math.round(c.foret * (1 - c.foret / FORET) * .3));
const seche = c => { const m = MOUILLE.includes(c.temps) || c.temps === 'neige'; return a(c, 'bucher') ? .6 : m ? .08 : [.3, .4, .22, .12][saison(c.jour)]; };
/* Ce que chacun fait en une journée. Un métier de cœur et cinq jours d'habitude comptent double. */
export const force = b => 1 + (DONS[b.n] === b.m ? 1 : 0) + (b.xp >= AGUERRI ? 1 : 0);

/* ---------- Les travaux de la journée : chacun prend des heures, et rend vrai s'il a eu lieu ---------- */
const geste = (c, h, ok, f) => { if (!ok || c.heures < h || c.fini) return false; c.heures -= h; f(); return true; };
const payer = (c, n) => { const v = Math.min(c.vert, n); c.vert -= v; c.sec -= n - v; };            // on bâtit avec le bois vert d'abord
export const HEURE = { planter: 1, recolter: 1, couper: 2, lancer: 1, fumer: 2, outil: 2 }, eauH = c => a(c, 'arrosoir') ? 0 : 1;
export const planter = (c, i, g) => geste(c, HEURE.planter, PLANTS[g] && c.parcelles[i] && !c.parcelles[i].p && c.graines > 0 && pousse(c, g), () => { c.graines--; c.parcelles[i].p = { g, age: 0, eau: a(c, 'puits') || MOUILLE.includes(c.temps) }; });
export const aSoif = c => c.parcelles.some(q => q.p && !q.p.eau && !mure(q.p));
export const arroser = c => geste(c, eauH(c), aSoif(c), () => { for (const q of c.parcelles) if (q.p) q.p.eau = true; });
function cueillir(c, q) { const P = PLANTS[q.p.g], n = rendement(q, q.p.g), k = Math.round(n * P.garde); c.conserves += k; c.frais += n - k; c.graines++; c.compost++; q.sol = Math.max(0, Math.min(4, q.sol + P.sol)); q.avant = q.p.g; q.p = null; }
export const recolter = c => geste(c, HEURE.recolter, c.parcelles.some(q => mure(q.p)), () => { for (const q of c.parcelles) if (mure(q.p)) cueillir(c, q); });
const pauvres = c => c.parcelles.filter(q => q.sol < 4).sort((x, y) => x.sol - y.sol);
export const peutNourrir = c => c.compost >= 2 && pauvres(c).length > 0;
export const nourrir = c => geste(c, eauH(c), peutNourrir(c), () => { for (const q of pauvres(c)) { if (c.compost < 2) break; c.compost -= 2; q.sol++; } });
export const coupe = c => Math.min(c.foret, (c.foret > 50 ? 6 : c.foret > 25 ? 4 : 2) + (a(c, 'hache') ? 2 : 0));
export const couper = c => geste(c, HEURE.couper, c.foret > 0, () => { const n = coupe(c); c.vert += n; c.foret -= n; });
/* Une graine et une heure : trois bois de plus debout, pour plus tard */
export const peutReplanter = c => c.graines > 0 && c.foret <= FORET - 3 && saison(c.jour) < 3;
export const replanter = c => geste(c, 1, peutReplanter(c), () => { c.graines--; c.foret += 3; });
/* La pêche est un vrai petit jeu : l'heure est dépensée au lancer, le poisson arrive avec la prise */
export const lancer = c => geste(c, HEURE.lancer, c.etang >= 1, () => {});
export const prise = (c, p) => { const n = Math.min(c.etang | 0, p ? p + 1 : 0); c.etang -= n; c.frais += n; return n; };
export const aFumer = c => Math.min(a(c, 'fumoir') ? 12 : 4, c.frais), enConserve = (c, n) => Math.floor(n * (a(c, 'fumoir') ? .75 : .5));
export const fumer = c => geste(c, HEURE.fumer, aFumer(c) >= 2 && c.sec >= 1, () => { const n = aFumer(c); c.frais -= n; c.conserves += enConserve(c, n); c.sec--; });
export const peutBatir = (c, b) => { const B = BATIMENTS[b]; return !!B && !a(c, b) && (!B.apres || a(c, B.apres)) && c.sec + c.vert >= B.bois && c.pierre >= B.pierre; };
export const batir = (c, b) => peutBatir(c, b) && geste(c, BATIMENTS[b].h, true, () => { payer(c, BATIMENTS[b].bois); c.pierre -= BATIMENTS[b].pierre; c.bat.push(b); });
export const peutForger = (c, o) => { const O = OUTILS[o]; return !!O && a(c, 'atelier') && !a(c, o) && c.sec + c.vert >= O.bois && c.pierre >= O.pierre; };
export const forger = (c, o) => peutForger(c, o) && geste(c, HEURE.outil, true, () => { payer(c, OUTILS[o].bois); c.pierre -= OUTILS[o].pierre; c.outils.push(o); });
export const affecter = (c, n, m) => { const b = c.bande.find(b => b.n === n); if (!b || !METIERS[m]) return false; if (b.m !== m) { b.m = m; b.xp = 0; } return true; };
/* Aidan passe tous les cinq jours avec trois échanges. Son prix change à chaque fois. */
function offres(r) { const K = Object.keys(VALEUR), l = []; while (l.length < 3) { const x = tirer(K, r), y = tirer(K, r); if (x === y || l.some(o => o.y === y)) continue; const n = 3 + (r() * 4 | 0); l.push({ x, y, n, m: Math.max(1, Math.round(n * VALEUR[y] / VALEUR[x] * (.8 + r() * .6))), fait: false }); } return l; }      // donne m de x contre n de y
export const echanger = (c, i) => { const o = c.troc && c.troc[i]; if (!o || o.fait || c.fini || c[o.x] < o.m) return false; c[o.x] -= o.m; c[o.y] += o.n; o.fait = true; c.trocs = (c.trocs || 0) + 1; return true; };

/* ---------- Les sorties à vélo : il faut partir tôt ---------- */
export const peutPartir = c => !c.fini && c.heures >= Math.min(SORTIE, HEURES[saison(c.jour)] - 1);
export const absents = (c, n = 9) => TOUS.filter(t => !c.bande.some(b => b.n === t)).slice(0, Math.min(n, Math.max(0, places(c) - c.bande.length), 2));
/* k : la course { route, copains: [noms], lucioles, total, nuit } */
export function revenir(c, { route, copains, lucioles, total, nuit }) {
  const s = SORTIES[route], q = (.5 + .5 * Math.min(1, lucioles / Math.max(1, total) * 1.25)) * (nuit ? .75 : 1) * (a(c, 'remorque') ? 1.5 : 1), butin = {}; for (const k of Object.keys(STOCKS)) if (s[k]) c[k] += butin[k] = Math.max(1, Math.round(s[k] * q));
  for (const n of copains) if (c.bande.length < places(c) && !c.bande.some(b => b.n === n)) c.bande.push({ n, m: DONS[n], moral: 3, xp: 0 }); c.heures = 0; c.sorties++; if (!nuit) { c.routes = c.routes || {}; c.routes[route] = (c.routes[route] || 0) + 1; } return butin;
}

/* ---------- Le registre : ce que la bande rapporte et ce que le soir coûte, pour prévoir ---------- */
export function registre(c) {
  const s = saison(c.jour), F = faim(c), B = chauffe(c), m = k => c.bande.filter(b => b.m === k).reduce((n, b) => n + force(b), 0);
  const poisson = Math.min(c.etang | 0, Math.round((m('peche') + (a(c, 'nasse') ? 1 : 0)) * (s === 3 ? .5 : 1))), baies = s < 3 ? c.bande.filter(b => b.m === 'cueillette').reduce((n, b) => n + force(b) - 1, 0) : 0, coupeB = Math.min(c.foret, m('bois')), secs = Math.min(c.vert, Math.ceil(c.vert * seche(c)));
  const gate = Math.ceil(Math.max(0, c.frais + poisson + baies - F) * perte(c));
  return { frais: poisson + baies, graines: c.bande.filter(b => b.m === 'cueillette').length, vert: coupeB, seche: secs, gate, faim: F, feu: B, vivres: (c.frais + c.conserves) / F, bois: chaleur(c) / Math.max(1, B), hiver: besoinHiver(c) };
}
/* Estimation honnête du prochain hiver, avec la bande d'aujourd'hui */
export function besoinHiver(c) { const d = { ...c, jour: FIN, temps: 'neige' }, j = saison(c.jour) === 3 ? FIN - c.jour + 1 : LONGUEUR; return { bois: Math.ceil(chauffe(d) * 1.15) * j, vivres: faim(d) * j, jours: FIN - LONGUEUR + 1 - c.jour }; }

/* Le conseil du matin : la chose la plus utile à savoir aujourd'hui, ou rien. « nom|texte » quand il parle d'un copain. */
export function conseil(c) {
  const R = registre(c), W = R.hiver, s = saison(c.jour), triste = c.bande.find(b => b.moral < 1.5 && b.m !== 'repos'), B = Math.round(W.bois - chaleur(c)), V = W.vivres - c.conserves - c.frais;
  if (triste) return `${triste.n}|n’a plus le moral. Un ou deux jours de repos lui feraient du bien.`;
  if (R.bois < 2) return 'Il reste à peine de quoi faire le feu. Coupe du bois aujourd’hui.'; if (R.vivres < 2) return 'Le garde-manger est presque vide. L’étang est juste là.';
  if (!a(c, 'cabane') && c.jour > 5 && c.bande.length) return 'Sans cabane, le feu mange deux fois plus de bois. À ta place, je commencerais par là.';
  if (c.foret < 20 && s < 3) return 'La forêt est clairsemée. Laisse-la respirer, ou replante.'; if (!a(c, 'bucher') && c.vert > 9 && c.vert > c.sec) return 'Ton bois est vert, il chauffe deux fois moins. Un bûcher le ferait sécher plus vite.';
  if (s === 2 || s === 1) { if (B > W.bois * .4) return `L’hiver est dans ${W.jours} jours. Il te manque environ ${B} bois sec.`; if (V > W.vivres * .4) return `L’hiver est dans ${W.jours} jours. Il te manque environ ${V} vivres. Mets-en en conserve.`; }
  if (c.frais > R.faim * 3 + 4) return 'Tout ce frais ne tiendra pas. Mets-en en conserve.'; if (!c.bande.length && c.jour > 3) return 'C’est calme, ici. Sur la route, on croise toujours quelqu’un.'; if (c.parcelles.every(q => !q.p) && c.graines && s < 3) return 'La terre est nue. Même des radis, c’est mieux que rien.'; return '';
}

/* ---------- Le soir ---------- */
export function soir(c, r = Math.random) {
  if (c.fini) return []; const l = [], s = saison(c.jour), R = registre(c), pluie = MOUILLE.includes(c.temps), garde = guet(c);
  for (const b of c.bande) {
    const f = force(b); b.xp++;
    if (b.m === 'potager') { let n = f * 2; for (const q of c.parcelles) { if (!n) break; if (mure(q.p)) { cueillir(c, q); n--; } else if (q.p && !q.p.eau && !pluie) { q.p.eau = true; n--; } } }
    if (b.m === 'cuisine' && c.frais > R.faim) { const n = Math.min(c.frais - R.faim, f * 2); c.frais -= n; c.conserves += Math.ceil(n * .7); }
  }
  c.frais += R.frais; c.etang -= Math.min(c.etang, Math.max(0, R.frais - (s < 3 ? c.bande.filter(b => b.m === 'cueillette').reduce((n, b) => n + force(b) - 1, 0) : 0))); c.graines += R.graines; c.vert += R.vert; c.foret -= R.vert;
  // Les sangliers, annoncés la veille
  if (c.menace && !garde) { const pris = a(c, 'palissade') ? 0 : Math.round(1.6 * dur(c)), P = c.parcelles.filter(q => q.p).slice(0, pris), v = Math.ceil(c.frais * .25); for (const q of P) q.p = null; c.frais -= v; if (P.length || v) l.push(`Les sangliers sont passés :${P.length ? ` ${P.length} parcelle${P.length > 1 ? 's' : ''} retournée${P.length > 1 ? 's' : ''}` : ''}${P.length && v ? ' et' : ''}${v ? ` ${v} vivres en moins` : ''}.`); } else if (c.menace) l.push('Les sangliers ont fait demi-tour devant le guet.');
  // On mange le frais d'abord, et on brûle le bois sec d'abord
  const assez = c.frais + c.conserves >= R.faim, chaud = chaleur(c) >= R.feu, manqueV = Math.max(0, 1 - (c.frais + c.conserves) / R.faim), manqueB = Math.max(0, 1 - chaleur(c) / R.feu), frais = Math.min(c.frais, R.faim); c.frais -= frais; c.conserves = Math.max(0, c.conserves - (R.faim - frais)); const sec = Math.min(c.sec, R.feu); c.sec -= sec; c.vert = Math.max(0, c.vert - (R.feu - sec) * 2);
  if (!assez) l.push('Il n’y avait pas assez à manger.'); if (!chaud) l.push('Le feu s’est éteint avant l’aube.');
  for (const b of c.bande) { const d = !assez || !chaud ? -(!assez ? .5 + manqueV : 0) - (!chaud ? .5 + manqueB : 0) : (b.m === 'repos' ? 1 : b.m === DONS[b.n] ? .25 : -.15) - (frais ? 0 : .2); b.moral = Math.max(0, Math.min(5, b.moral + d)); }
  for (const b of c.bande.filter(b => b.moral <= 0)) { l.push(`${b.n}|est reparti sur la route.`); c.partis++; } c.bande = c.bande.filter(b => b.moral > 0);
  // La nuit : le frais s'abîme, le bois sèche, tout pousse
  const g = Math.ceil(c.frais * perte(c)); if (g) { c.frais -= g; c.compost += g >> 1; if (g > 2) l.push(`${g} vivres frais se sont abîmés.`); } const k = Math.min(c.vert, Math.ceil(c.vert * seche(c))); c.vert -= k; c.sec += k;
  for (const { p } of c.parcelles) if (p) { if (p.eau || pluie) p.age++; p.eau = a(c, 'puits'); } c.foret = Math.min(FORET, c.foret + repousse(c)); c.etang = Math.min(ETANG, c.etang + [3, 3, 2, 1][s]);
  c.fatigue = !assez || !chaud; c.jour++; if (c.jour > FIN) { c.fini = true; c.points += note(c); return l; }
  const s2 = saison(c.jour); if (s2 !== s) { l.push(['', 'L’été est là : les courges peuvent pousser, et le frais s’abîme vite.', 'L’automne arrive. Il reste une semaine avant l’hiver.', 'L’hiver est là. Le feu mange beaucoup plus de bois.'][s2]); for (const q of c.parcelles) if (q.p && !mure(q.p) && !pousse(c, q.p.g)) { l.push(`Le changement de saison a eu raison des ${PLANTS[q.p.g].nom.toLowerCase()}.`); q.p = null; } }
  matin(c, r); if (c.menace) l.push('Il y a des traces de sangliers. Ils viendront cette nuit.'); if (c.troc) l.push('J’ai des choses à échanger, passe me voir.'); return [...new Set(l)];
}
function matin(c, r) {
  c.temps = c.demain; if (!sorte(c, c.jour).includes(c.temps)) c.temps = tirer(sorte(c, c.jour), r); c.demain = r() < .7 && sorte(c, c.jour + 1).includes(c.apres) ? c.apres : tirer(sorte(c, c.jour + 1), r); c.apres = tirer(sorte(c, c.jour + 2), r);
  c.heures = Math.max(3, HEURES[saison(c.jour)] - (c.fatigue ? 2 : 0) - (['orage', 'tempete'].includes(c.temps) ? 2 : 0)); c.menace = c.jour > 4 && r() < .17 * dur(c); c.troc = c.jour % 5 === 0 ? offres(r) : null;
}
/* Une année de plus : on garde tout, l'hiver suivant sera plus dur. La fonte laisse des arbres couchés et de l'ail des ours : de quoi souffler quelques jours. */
export function continuer(c, r = Math.random) { if (!c.fini) return; c.fini = false; c.an++; c.jour = 1; c.vert += 6; c.sec += 5; c.frais += faim(c) * 2; for (const b of c.bande) b.moral = Math.min(5, b.moral + 2); for (const q of c.parcelles) if (q.p && !mure(q.p) && !pousse(c, q.p.g)) q.p = null; matin(c, r); }
/* Le bilan de l'année : la bande d'abord, puis ce qu'on a construit et mis de côté */
export const note = c => Math.round((c.bande.length * 100 + c.bat.length * 40 + c.outils.length * 20 + Math.min(150, c.conserves * 3 + c.frais) + Math.min(80, chaleur(c)) + c.bande.reduce((n, b) => n + b.moral, 0) * 5 + c.parcelles.reduce((n, q) => n + q.sol, 0) * 3) * NIVEAUX[c.niveau].points * (1 + .25 * (c.an - 1)));
