/* La clairière : passer une année dehors avec la bande. Ici, seulement les règles ; clairiere.js dessine, essais/clairiere.mjs vérifie.
   Une journée : quelques gestes, ou une sortie à vélo. Le soir, tout le monde mange et le feu brûle du bois. */
import { PERSOS } from './persos.js';
export const SAISONS = ['printemps', 'été', 'automne', 'hiver'], LONGUEUR = 7, FIN = SAISONS.length * LONGUEUR, GESTES = 5;
export const saison = j => Math.min(3, (j - 1) / LONGUEUR | 0);
/* jours : durée de pousse si c'est arrosé. mois : saisons où ça pousse. */
export const PLANTS = {
  radis: { nom: 'Radis', jours: 2, rend: 2, mois: [0, 1, 2], teinte: '#d8405e' },
  carotte: { nom: 'Carottes', jours: 3, rend: 4, mois: [0, 1, 2], teinte: '#ec8a2c' },
  courge: { nom: 'Courges', jours: 5, rend: 8, mois: [1, 2], teinte: '#e0a030' },
  chou: { nom: 'Choux d’hiver', jours: 4, rend: 4, mois: [2, 3], teinte: '#7fb08a' }
};
/* Chacun a un métier de cœur : il y rapporte une part de plus chaque jour */
export const METIERS = {
  potager: { nom: 'Potager', texte: 'Arrose, puis récolte ce qui est mûr' }, bois: { nom: 'Bois', texte: '1 bois par jour' },
  peche: { nom: 'Pêche', texte: '1 repas par jour, plus rien en hiver' }, cueillette: { nom: 'Cueillette', texte: 'Une graine par jour' }, repos: { nom: 'Repos', texte: 'Ne fait rien, et son moral remonte' }
};
export const DONS = { renard: 'cueillette', hibou: 'potager', ours: 'bois', cerf: 'cueillette', grenouille: 'peche', raton: 'potager', herisson: 'potager', loutre: 'peche', abeille: 'cueillette' };
export const BATIMENTS = {
  cabane: { nom: 'Cabane', bois: 14, pierre: 4, texte: 'Le feu consomme moitié moins, et la bande peut compter 6 copains' },
  reserve: { nom: 'Garde-manger', bois: 8, pierre: 2, texte: 'Rien ne se perd : sans lui, ce qui dépasse 20 repas se gâte' },
  serre: { nom: 'Serre', bois: 10, pierre: 6, texte: 'Tout pousse en toute saison, même en hiver' },
  puits: { nom: 'Puits', bois: 4, pierre: 8, texte: 'Le potager s’arrose tout seul' },
  dortoir: { nom: 'Grand dortoir', bois: 20, pierre: 8, apres: 'cabane', texte: 'De la place pour les 9 copains' }
};
/* Ce qu'une sortie à vélo rapporte, selon la route */
export const SORTIES = { foret: { bois: 6, graines: 2, repas: 2, texte: 'Du bois, des graines et des champignons' }, cote: { repas: 6, graines: 4, pierre: 1, texte: 'Du poisson fumé et beaucoup de graines' }, col: { pierre: 8, bois: 3, texte: 'De la pierre, pour construire' } };
export const TOUS = Object.keys(DONS), PARCELLES = 8;
const TEMPS = [['soleil', 'pluie', 'soleil'], ['soleil', 'soleil', 'orage', 'soleil'], ['pluie', 'vent', 'brouillard', 'soleil'], ['neige', 'neige', 'tempete', 'froid']];
const tirer = (l, r) => l[r() * l.length | 0];

export const nouvelle = (r = Math.random) => ({ jour: 1, gestes: GESTES, bois: 8, pierre: 0, repas: 8, graines: 5, parcelles: Array.from({ length: PARCELLES }, () => null), bat: [], bande: [], temps: 'soleil', demain: tirer(TEMPS[0], r), partis: 0, sorties: 0, journal: [], fini: false });
export const valide = c => !!c && c.jour >= 1 && c.jour <= FIN + 1 && ['gestes', 'bois', 'pierre', 'repas', 'graines'].every(k => Number.isFinite(c[k]) && c[k] >= 0) && Array.isArray(c.parcelles) && c.parcelles.length === PARCELLES && c.parcelles.every(p => !p || PLANTS[p.g]) && Array.isArray(c.bat) && c.bat.every(b => BATIMENTS[b]) && Array.isArray(c.bande) && c.bande.every(b => PERSOS[b.n] && METIERS[b.m]);
export const a = (c, b) => c.bat.includes(b);
export const places = c => a(c, 'dortoir') ? 9 : a(c, 'cabane') ? 6 : 3;
export const pousse = (c, g) => PLANTS[g].mois.includes(saison(c.jour)) || a(c, 'serre');
export const mure = p => !!p && p.age >= PLANTS[p.g].jours;
/* Ce que le soir va coûter : on l'affiche toujours, personne ne doit être surpris */
export const faim = c => 1 + c.bande.length;
export const chauffe = c => Math.ceil(([1, 1, 2, 5][saison(c.jour)] + c.bande.length * [0, 0, .2, .4][saison(c.jour)]) * (c.temps === 'tempete' || c.temps === 'froid' ? 1.5 : 1) * (a(c, 'cabane') ? .5 : 1));

/* ---------- Les gestes de la journée. Chacun rend vrai s'il a eu lieu. ---------- */
const geste = (c, ok, f) => { if (!ok || c.gestes < 1 || c.fini) return false; c.gestes--; f(); return true; };
export const planter = (c, i, g) => geste(c, c.parcelles[i] === null && c.graines > 0 && PLANTS[g] && pousse(c, g), () => { c.graines--; c.parcelles[i] = { g, age: 0, eau: a(c, 'puits') || c.temps === 'pluie' || c.temps === 'orage' }; });
export const aSoif = c => c.parcelles.some(p => p && !p.eau && !mure(p));
export const arroser = c => geste(c, aSoif(c), () => { for (const p of c.parcelles) if (p) p.eau = true; });
const cueillir = (c, i) => { const p = PLANTS[c.parcelles[i].g]; c.repas += p.rend; c.graines += 1; c.parcelles[i] = null; return p.rend; };
export const recolter = c => geste(c, c.parcelles.some(mure), () => { for (let i = 0; i < PARCELLES; i++) if (mure(c.parcelles[i])) cueillir(c, i); });
export const arracher = (c, i) => { if (!c.parcelles[i]) return false; c.parcelles[i] = null; return true; };
export const couper = c => geste(c, true, () => { c.bois += 3; });
/* La pêche est un vrai petit jeu : le geste est dépensé au lancer, les repas arrivent avec la prise */
export const parts = p => p ? p + 1 : 0;
export const lancer = c => geste(c, true, () => {});
export const batir = (c, b) => { const B = BATIMENTS[b]; return geste(c, B && !a(c, b) && (!B.apres || a(c, B.apres)) && c.bois >= B.bois && c.pierre >= B.pierre, () => { c.bois -= B.bois; c.pierre -= B.pierre; c.bat.push(b); }); };
export const affecter = (c, n, m) => { const b = c.bande.find(b => b.n === n); if (!b || !METIERS[m]) return false; b.m = m; return true; };
/* Partir à vélo prend toute la journée : il faut partir avant d'avoir trop travaillé */
export const peutPartir = c => !c.fini && c.gestes >= 3;
export const absents = (c, n = 9) => TOUS.filter(t => !c.bande.some(b => b.n === t)).slice(0, Math.min(n, Math.max(0, places(c) - c.bande.length), 2));
/* c2 : la course { route, copains: [noms], lucioles, total, nuit } */
export function revenir(c, { route, copains, lucioles, total, nuit }) {
  const s = SORTIES[route], q = (.5 + .5 * Math.min(1, lucioles / Math.max(1, total) * 1.25)) * (nuit ? .75 : 1), butin = {}; for (const k of ['bois', 'pierre', 'repas', 'graines']) if (s[k]) c[k] += butin[k] = Math.max(1, Math.round(s[k] * q));
  for (const n of copains) if (c.bande.length < places(c) && !c.bande.some(b => b.n === n)) c.bande.push({ n, m: DONS[n], moral: 3 }); c.gestes = 0; c.sorties++; return butin;
}

/* ---------- Le soir : les copains ont travaillé, on mange, on se chauffe, et tout pousse ---------- */
export function soir(c, r = Math.random) {
  if (c.fini) return []; const l = [], s = saison(c.jour), pluie = c.temps === 'pluie' || c.temps === 'orage';
  for (const b of c.bande) {
    const don = DONS[b.n] === b.m ? 2 : 1;
    if (b.m === 'bois') c.bois += don;
    else if (b.m === 'peche') c.repas += s === 3 ? don - 1 : don;
    else if (b.m === 'cueillette') { c.graines += 1; if (s < 3) c.repas += don - 1; }
    else if (b.m === 'potager') { let n = 2 * don; for (let i = 0; i < PARCELLES && n; i++) { const p = c.parcelles[i]; if (mure(p)) { cueillir(c, i); n--; } else if (p && !p.eau && !pluie) { p.eau = true; n--; } } }
    else b.moral = Math.min(5, b.moral + 1);
  }
  const F = faim(c), B = chauffe(c), assez = c.repas >= F, chaud = c.bois >= B; c.repas = Math.max(0, c.repas - F); c.bois = Math.max(0, c.bois - B);
  if (!assez) l.push('Il n’y avait pas assez à manger.'); if (!chaud) l.push('Le feu s’est éteint avant l’aube.');
  for (const b of c.bande) b.moral = Math.min(5, b.moral + (assez && chaud ? (r() < .5 ? 1 : 0) : -1 - (!assez && !chaud)));
  for (const b of c.bande.filter(b => b.moral <= 0)) { l.push(`${b.n}|est reparti sur la route.`); c.partis++; } c.bande = c.bande.filter(b => b.moral > 0);
  for (const p of c.parcelles) if (p) { if (p.eau || pluie) p.age++; p.eau = a(c, 'puits'); }
  if (!a(c, 'reserve') && c.repas > 20) { l.push(`${c.repas - 20} repas se sont gâtés.`); c.repas = 20; }
  c.fatigue = !assez || !chaud; c.jour++; if (c.jour > FIN) { c.fini = true; c.journal = l; return l; }
  const s2 = saison(c.jour); if (s2 !== s) { l.push(['', 'L’été est là : les courges peuvent pousser.', 'L’automne arrive. Il reste une semaine avant l’hiver.', 'L’hiver est là. Le feu mange beaucoup plus de bois.'][s2]); for (let i = 0; i < PARCELLES; i++) { const p = c.parcelles[i]; if (p && !mure(p) && !pousse(c, p.g)) { c.parcelles[i] = null; l.push(`${PLANTS[p.g].nom} : gelé${p.g === 'chou' || p.g === 'radis' ? 's' : 'es'} sur pied.`); } } }
  c.temps = c.demain; if (!TEMPS[s2].includes(c.temps)) c.temps = tirer(TEMPS[s2], r); c.demain = tirer(TEMPS[saison(Math.min(FIN, c.jour + 1))], r); c.gestes = GESTES - (c.fatigue ? 2 : 0); c.journal = l; return l;
}
/* Le bilan de l'année : la bande d'abord */
export const note = c => c.bande.length * 100 + c.bat.length * 40 + Math.min(100, c.repas * 2) + Math.min(60, c.bois) + Math.round(c.bande.reduce((n, b) => n + b.moral, 0) * 5);
