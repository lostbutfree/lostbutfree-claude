/* Le voyage : les routes s'enchaînent, un jour chacune, et la bande s'agrandit.
   Ici, seulement les règles (bagages, météo, repas, sommeil, défis) : ni dessin ni bouton, essais/robot.mjs les vérifie.
   Une course libre n'utilise rien de tout ça : elle reste la même pour tout le monde, le classement aussi. */
import { PERSOS } from './persos.js';
/* Le fil du voyage : six étapes, puis le dragon qui garde le dernier col. Chaque matin on choisit entre deux routes : leur ciel, leur mission et
   ce qu'on y trouve. Chaque jour donne jusqu'à trois étoiles. Elles remplissent la malle qu'on ramène à la clairière, et PAR_BOOST étoiles
   font un boost de plus chez le dragon. Dans l'autre sens, la clairière allège le matériel, agrandit le porte-bagages et donne les provisions. */
export const CHARGE = 7, PAR_BOOST = 5, AVANT_DRAGON = 6, JOURS = AVANT_DRAGON + 1;
/* ramene : ce qu'on rapporte à la clairière si la journée a au moins deux étoiles. clairiere : ce qui, là-bas, enlève un kilo. */
export const MATOS = {
  tente: { nom: 'Grande tente', kg: 5, texte: 'Les sardines se plantent plus facilement', ramene: ['corde', 1], clairiere: 'cabane' },
  canne: { nom: 'Bonne canne à pêche', kg: 2, texte: 'Le fil tient mieux, et un lancer de plus', ramene: ['conserves', 2], clairiere: 'nasse' },
  popote: { nom: 'Popote et épices', kg: 3, texte: 'Un plat coûte une part de moins et donne deux fois plus de souffle', ramene: ['herbes', 2], clairiere: 'foyer' },
  crampons: { nom: 'Pneus à crampons', kg: 2, texte: 'Le vélo ne glisse plus', ramene: ['minerai', 1], clairiere: 'forge' },
  veste: { nom: 'Coupe-vent', kg: 1, texte: 'Le vent te freine deux fois moins', ramene: ['graines', 2], clairiere: 'bergerie' },
  trousse: { nom: 'Trousse de réparation', kg: 2, texte: 'Tu repars plus vite, et ta première chute ne compte pas', ramene: ['planches', 1], clairiere: 'atelier' }
};
/* Ce qu'on prend le matin dans la réserve de la clairière, pour la journée */
export const PROVISIONS = {
  conserves: { n: 2, nom: '2 conserves', texte: '2 parts au panier ce soir' }, pain: { n: 2, nom: '2 pains', texte: 'Un peu de souffle en plus' },
  miel: { n: 1, nom: '1 pot de miel', texte: '1 boost au départ' }, remedes: { n: 1, nom: '1 remède', texte: 'Une chute ne compte pas' }, bougies: { n: 1, nom: '1 bougie', texte: 'La nuit tombe un peu plus tard' }, fumes: { n: 2, nom: '2 poissons fumés', texte: '3 parts au panier ce soir' }
};
/* Ce qu'on trouve sur chaque paysage, pour une journée à trois étoiles */
export const BUTIN = { foret: { vert: 6, graines: 3, herbes: 2 }, cote: { conserves: 4, argile: 4, graines: 2 }, col: { pierre: 7, minerai: 2, sec: 3 } };
/* Ce que tout le voyage apporte à la clairière pendant une semaine, en deux paliers. de : ce qu'on compte sur la route et au camp. */
export const ELANS = {
  heures: { de: 'luc', nom: 'Nuits claires', quoi: 'luciole', paliers: [130, 260], effet: n => `+${n} h de jour` },
  peche: { de: 'parts', nom: 'Filets pleins', quoi: 'part de poisson', paliers: [6, 14], effet: n => `+${n * 2} vivres par nuit` },
  feu: { de: 'clous', nom: 'Camp bien monté', quoi: 'sardine plantée', paliers: [8, 18], effet: n => `feu −${n * 10} %` },
  moral: { de: 'toiles', nom: 'Des histoires à raconter', quoi: 'étoile', paliers: [6, 13], effet: n => `moral de la bande +${n}` }
};
/* gris et brume : ce qu'on voit. adherence, frein et vent : ce que le vélo sent. */
export const METEOS = {
  soleil: { nom: 'Grand soleil', texte: 'Rien à signaler, roule !' },
  pluie: { nom: 'Pluie', texte: 'Ça glisse : les freins mordent moins', gris: .6, brume: .3, gouttes: 1, adherence: .8, frein: .5 },
  vent: { nom: 'Vent de face', texte: 'Des rafales te retiennent, surtout à découvert', gris: .12, souffle: 1, vent: 1.15 },
  brouillard: { nom: 'Brouillard', texte: 'On voit les obstacles au dernier moment', gris: .55, brume: 1 },
  orage: { nom: 'Orage', texte: 'Pluie, rafales et éclairs', gris: .85, brume: .4, gouttes: 1, souffle: .6, eclairs: true, adherence: .8, frein: .5, vent: .7 },
  tempete: { nom: 'Tempête de neige', texte: 'Ça glisse, et le vent pousse dans le mauvais sens', gris: .5, brume: .65, souffle: .8, flocons: true, adherence: .85, frein: .6, vent: .8 }
};
const CIELS = { foret: ['soleil', 'pluie', 'brouillard'], cote: ['soleil', 'vent', 'pluie', 'orage'], col: ['vent', 'brouillard', 'tempete'] }, PAYSAGES = Object.keys(CIELS), tirer = (l, r) => l[r() * l.length | 0];
export const REPAS = {
  nouilles: { nom: 'Nouilles du camp', prix: 0, texte: 'Un peu de souffle en plus', effort: .1 },
  truite: { nom: 'Poisson au feu de bois', prix: 1, texte: 'Bien plus de souffle', effort: .22 },
  brochettes: { nom: 'Brochettes pour la bande', prix: 2, texte: 'Du souffle, et un boost au départ', effort: .16, boosts: 1 },
  tablee: { nom: 'La grande tablée', prix: 4, texte: 'Beaucoup de souffle, et deux boosts au départ', effort: .26, boosts: 2 }
};
const TOUS = Object.keys(PERSOS).filter(n => n !== 'tito');
const VIDE = { j: 0, etape: 'matin', bande: [], matos: [], routes: [], meteos: [], offres: null, sens: 0, sac: [], parti: false, plus: [], charge: CHARGE, repas: null, sardines: 0, panier: 0, lancers: 0, t: 0, chutes: 0, points: 0, poissons: 0, nuits: 0, defi: false, etoiles: [], mission: null, faites: [], peche: 0, tombes: 0, heure: false, tous: false, malle: {}, luc: 0, usure: null, lucioles: 0, assez: 0, amis: 0, parts: 0, clous: 0, ecaille: false };
export const nouveau = () => ({ v: 2, ...JSON.parse(JSON.stringify(VIDE)) });
/* Un voyage d'une ancienne version (trois jours) continue avec ces règles : ses étoiles comptent, le dragon reste au bout */
export const completer = v => {
  const vieux = v.v !== 2; if (vieux) { v.routes = ['foret', 'cote', 'col'].slice(0, v.j + (v.etape === 'soir' ? 1 : 0)); if (v.j > 2) { v.j = AVANT_DRAGON; while (v.routes.length < AVANT_DRAGON) v.routes.push('col'); } v.meteos = (v.meteos || []).slice(0, v.routes.length); while (v.meteos.length < v.routes.length) v.meteos.push('soleil'); v.v = 2; }
  for (const [k, x] of Object.entries(VIDE)) if (v[k] === undefined || Array.isArray(x) && !Array.isArray(v[k])) v[k] = JSON.parse(JSON.stringify(x)); if (vieux && v.etape === 'matin') v.mission = null; alleger(v); return v;
};
/* Un voyage gardé dans le navigateur peut être abîmé ou venir d'une ancienne version */
export const valide = v => !!v && v.j >= 0 && v.j < JOURS && ['matin', 'soir'].includes(v.etape) && [v.bande, v.matos, v.meteos].every(Array.isArray) && v.meteos.every(m => METEOS[m]) && v.bande.every(n => PERSOS[n]) && v.matos.every(m => MATOS[m]);
export const dragon = v => v.j >= AVANT_DRAGON, route = v => dragon(v) ? 'volcan' : v.routes[v.j], ciel = v => dragon(v) ? 'soleil' : v.meteos[v.j] || 'soleil', paysage = r => r.startsWith('etape-') ? r.split('-')[1] : r;
/* Deux routes au choix, avec deux paysages et deux missions. Les trois grandes routes du jeu passent en premier. */
export function offrir(v, r = Math.random) {
  if (v.offres || dragon(v)) return v.offres; const d1 = v.j ? tirer(PAYSAGES, r) : 'foret', d2 = tirer(PAYSAGES.filter(d => d !== d1), r); let reste = Object.keys(MISSIONS).filter(k => !v.faites.slice(-2).includes(k));
  v.offres = [d1, d2].map(d => { const m = tirer(CIELS[d], r), l = reste.filter(k => k !== 'ciel' || m !== 'soleil'), k = tirer(l, r); reste = reste.filter(x => x !== k); return { route: v.routes.includes(d) ? `etape-${d}-${v.j}-${r() * 1e6 | 0}` : d, meteo: m, mission: k }; }); choisir(v, 0); return v.offres;
}
export function choisir(v, i) { const o = v.offres[i]; v.sens = i; v.routes[v.j] = o.route; v.meteos[v.j] = o.meteo; v.mission = o.mission; alleger(v); return v; }
/* La clairière prépare le voyage. c : la partie en cours, ou rien. a : gestion.js dit ce qui est construit */
export function equiper(v, c, niv) { v.plus = c ? Object.keys(MATOS).filter(m => niv(c, MATOS[m].clairiere)) : []; v.charge = CHARGE + (c ? niv(c, 'remorque') * 2 : 0); alleger(v); return v; }
export const kg = (v, m) => MATOS[m].kg - (v.plus || []).includes(m);
/* Chez le dragon, Aidan garde les bagages : il faut toute la vitesse pour les loopings */
export const poids = v => dragon(v) ? 0 : v.matos.reduce((n, m) => n + kg(v, m), (MISSIONS[v.mission] || {}).kg || 0);
const alleger = v => { while (v.matos.length && poids(v) > v.charge) v.matos.pop(); };
export const a = (v, m) => v.matos.includes(m), fautes = v => Math.max(0, v.tombes - a(v, 'trousse') - v.sac.includes('remedes'));
/* On paie les provisions en partant, une seule fois */
export function partir(v, c) { if (v.parti) return; v.parti = true; v.sac = v.sac.filter(k => c && !c.fini && c[k] >= PROVISIONS[k].n); for (const k of v.sac) c[k] -= PROVISIONS[k].n; }
/* Ce que la journée change pour le vélo */
export function conditions(v) {
  const D = dragon(v), m = METEOS[ciel(v)], sac = v.sac || [], r = REPAS[v.repas] || {}, crampons = a(v, 'crampons');
  const U = v.usure || { adherence: 1, frein: 1, effort: 1 };      // l'état du vélo (gestion.js)
  return { adherence: (crampons ? 1 : m.adherence || 1) * U.adherence, frein: (crampons ? 1 : m.frein || 1) * U.frein, vent: (m.vent || 0) * (a(v, 'veste') ? .5 : 1), kg: poids(v), effort: (1 - Math.min(.5, (r.effort || 0) * (v.popote ? 2 : 1) + (v.forme || 0) * .25 + (sac.includes('pain') ? .1 : 0))) * U.effort, reveil: a(v, 'trousse') && !D ? .5 : 1, boosts: (r.boosts || 0) + (v.sardines === 4 ? 1 : 0) + (sac.includes('miel') ? 1 : 0) + (D ? elan(v) : 0), jour: 1 + .04 * v.sardines + (sac.includes('bougies') ? .06 : 0) };
}
/* Qui attend sur la route aujourd'hui : un ou deux nouveaux, plus ceux qu'on a laissés derrière, tant qu'il y a des places */
export const attendus = (v, places) => TOUS.filter(n => !v.bande.includes(n)).slice(0, Math.min(places, Math.max(0, Math.round(1.5 * (v.j + 1) + .1) - v.bande.length)));
/* c : la course du jour { t, duree, copains: [noms], amis, lucioles, total, chutes, points, defi }. Sans copain à ramener, ce sont les lucioles qui comptent. */
export const assez = n => Math.round((n || 0) * .6);
export function arriver(v, c) {
  Object.assign(v, { etape: 'soir', bande: [...v.bande, ...c.copains], t: v.t + c.t, chutes: v.chutes + c.chutes, points: v.points + c.points, nuits: v.nuits + (c.t > c.duree ? 1 : 0), defi: c.defi, heure: c.t <= c.duree, amis: c.amis || 0, tous: c.amis ? c.copains.length >= c.amis : (c.lucioles || 0) >= assez(c.total), lucioles: c.lucioles || 0, assez: assez(c.total), luc: v.luc + (c.lucioles || 0), tombes: c.chutes, peche: 0, repas: null, sardines: 0, tente: false, panier: (v.sac.includes('conserves') ? 2 : 0) + (v.sac.includes('fumes') ? 3 : 0), ecaille: dragon(v) });
  v.lancers = (c.t > c.duree ? 2 : 3) + (a(v, 'canne') ? 1 : 0) + (c.defi ? 1 : 0); return v;
}
export const prix = (v, r) => Math.max(0, REPAS[r].prix - (a(v, 'popote') ? 1 : 0));
export const mange = (v, r) => { if (v.repas || !REPAS[r] || prix(v, r) > v.panier) return false; v.panier -= prix(v, r); v.repas = r; v.popote = a(v, 'popote'); return true; };
export const dormir = v => { compter(v); v.j++; Object.assign(v, { mission: null, offres: null, sens: 0, etape: 'matin', panier: 0, lancers: 0, sac: [], parti: false }); return v; };
export const fini = v => v.etape === 'soir' && v.j >= JOURS - 1;

/* ---------- Les étoiles ---------- */
/* matos : ce qui aide vraiment. route : la mission se joue sur le vélo, les autres se jouent au camp. */
export const MISSIONS = {
  colis: { texte: 'Porter le colis d’Aidan : une chute au plus', dit: 'J’ai un colis pour le prochain camp. Il est fragile. Toi aussi, mais lui, je l’ai promis.', matos: ['trousse'], route: true, kg: 2, ok: v => fautes(v) <= 1 },
  ciel: { texte: 'Traverser le mauvais temps : deux chutes au plus', dit: 'Le ciel est mauvais. Passe en douceur, il finira par se lasser.', matos: ['crampons', 'veste', 'trousse'], route: true, ok: v => fautes(v) <= 2 },
  peche: { texte: 'Ramener quatre parts de poisson ce soir', dit: 'La bande a faim. Il y a un étang au camp. Je dis ça, je ne dis rien.', matos: ['canne'], ok: v => v.peche >= 4 },
  camp: { texte: 'Planter les quatre sardines ce soir', dit: 'Il va y avoir du vent cette nuit. Une tente qui vole, c’est beau. De loin.', matos: ['tente'], ok: v => !!v.tente && v.sardines === 4 },
  table: { texte: 'Servir des brochettes, ou la grande tablée', dit: 'Ce soir, un vrai repas. Les nouilles, le hibou ne les digère plus.', matos: ['popote', 'canne'], ok: v => ['brochettes', 'tablee'].includes(v.repas) }
};
/* Les trois étoiles du jour : [texte, gagnée ?] */
export const objectifs = v => { if (dragon(v) || !MISSIONS[v.mission]) return []; const s = v.etape === 'soir', n = s ? v.amis : attendus(v, 9).length; return [['Arriver avant la nuit', s && v.heure], [n ? 'Ramasser tous les copains' : 'Ramasser six lucioles sur dix', s && v.tous], [MISSIONS[v.mission].texte, s && MISSIONS[v.mission].ok(v)]]; };
export const duJour = v => objectifs(v).filter(o => o[1]).length;
export const total = v => v.etoiles.reduce((n, x) => n + x, 0);
export const elan = v => total(v) / PAR_BOOST | 0;
const compte = v => v.etoiles.length > v.j;
/* Ce que la journée ajoute à la malle : le paysage selon les étoiles, et une trouvaille par bagage à partir de deux étoiles */
export function recolte(v, n = duJour(v)) {
  if (dragon(v)) return v.ecaille ? { fer: 2, miel: 2 } : {}; const B = {}; for (const [k, q] of Object.entries(BUTIN[paysage(route(v))])) { const x = Math.round(q * (1 + n) / 4); if (x) B[k] = x; }
  if (n > 1) for (const m of v.matos) { const [k, q] = MATOS[m].ramene; B[k] = (B[k] || 0) + q; } return B;
}
/* On compte en quittant le camp : la pêche, le repas et la tente ont eu leur chance */
export function compter(v) { if (v.etape !== 'soir' || compte(v)) return v; const n = duJour(v), B = recolte(v, n); while (v.etoiles.length < v.j) v.etoiles.push(0); v.etoiles.push(n); for (const [k, q] of Object.entries(B)) v.malle[k] = (v.malle[k] || 0) + q; if (v.peche > 1) v.malle.fumes = (v.malle.fumes || 0) + (v.peche >> 1); v.parts += v.peche; v.clous += v.sardines; if (v.mission) v.faites.push(v.mission); return v; }
/* Où on en est ce soir, journée comprise */
export const bilan = v => compter(JSON.parse(JSON.stringify(v)));
export const avancee = (v, k) => { const E = ELANS[k], n = E.de === 'toiles' ? total(v) : v[E.de] || 0, p = E.paliers.filter(x => n >= x).length; return { n, palier: p, but: E.paliers[p] || 0 }; };
/* Ce qui rentre à la clairière (gestion.js, accueillir) */
export const retour = v => ({ malle: { ...v.malle }, elans: Object.fromEntries(Object.keys(ELANS).map(k => [k, avancee(v, k).palier])), etoiles: total(v), ecaille: !!v.ecaille });
/* Pourquoi prendre ça aujourd'hui : une raison, ou rien */
export function utile(v, m) {
  const M = METEOS[ciel(v)], k = MISSIONS[v.mission];
  if (m === 'crampons' && M.adherence) return `${M.nom} : ça glisse`; if (m === 'veste' && M.vent) return `${M.nom} : ça souffle`;
  if (k && k.matos.includes(m)) return 'Aide pour la mission du jour'; return '';
}
/* Le choix d'Aidan : ce qui sert aujourd'hui d'abord, dans la limite du porte-bagages */
export function conseil(v) { const l = []; for (const m of Object.keys(MATOS).filter(m => utile(v, m)).sort((x, y) => (MISSIONS[v.mission] || { matos: [] }).matos.includes(y) - (MISSIONS[v.mission] || { matos: [] }).matos.includes(x))) if (poids({ ...v, matos: [...l, m] }) <= v.charge) l.push(m); return l; }

/* Les défis de Niamh : un par course. Elle se moque de Tito ou d'elle-même, jamais de celui qui joue. */
export const DEFIS = [
  ['salto', 'Un salto avant le camp. Je l’ai déjà fait, évidemment. (En rêve.)', 'Réussir un salto', c => c.saltos >= 1],
  ['roue', 'Tiens-toi trois secondes sur une roue. L’autre se repose, c’est logique.', 'Wheeling de 3 secondes', c => c.wheeling >= 3],
  ['lucioles', 'Ramène-moi trente lucioles. C’est pour lire mes feuilles.', 'Ramasser 30 lucioles', c => c.lucioles >= 30],
  ['propre', 'Arrive sans tomber. Tito n’y arrive pas, ne lui dis rien.', 'Aucune chute', c => c.chutes === 0],
  ['jour', 'Sois au camp avant la nuit. Le noir, c’est très surfait.', 'Arriver avant la nuit', c => c.t <= c.duree],
  ['figures', 'Mille points de figures. J’ai compté sur mes doigts, ça en fait beaucoup.', 'Faire 1 000 points de figures', c => c.points >= 1000],
  ['copains', 'N’oublie personne en route. La dernière fois, c’était moi. (Presque.)', 'Ramener tous les copains', c => c.copains === c.amis],
  ['vol', 'Reste une seconde et demie en l’air. Les ailes ne sont pas fournies.', 'Un saut d’une seconde et demie', c => c.vol >= 1.5]
].map(([id, dit, texte, ok]) => ({ id, dit, texte, ok }));
/* amis : combien de copains attendent sur la route. Sans personne à ramener, pas de défi « copains ». */
/* dur : dans les chapitres fous, arriver sans tomber n'est plus un petit défi */
export const defi = (route, amis, r = Math.random, dur = false) => { const l = DEFIS.filter(d => !((route === 'volcan' || dur) && ['propre', 'salto'].includes(d.id)) && !(['foret', 'pre'].includes(route) && d.id === 'vol') && !(d.id === 'copains' && !amis)); return l[r() * l.length | 0]; };
