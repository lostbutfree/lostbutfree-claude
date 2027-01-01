/* Le voyage : les routes s'enchaînent, un jour chacune, et la bande s'agrandit.
   Ici, seulement les règles (bagages, météo, repas, sommeil, défis) : ni dessin ni bouton, essais/robot.mjs les vérifie.
   Une course libre n'utilise rien de tout ça : elle reste la même pour tout le monde, le classement aussi. */
import { PERSOS } from './persos.js';
export const JOURS = ['foret', 'cote', 'col', 'volcan'], AVANT_DRAGON = 3;
export const MATOS = {
  tente: { nom: 'Grande tente', kg: 5, texte: 'Les sardines se plantent plus facilement' },
  canne: { nom: 'Bonne canne à pêche', kg: 2, texte: 'Le fil casse moins vite, et un lancer de plus' },
  popote: { nom: 'Popote et épices', kg: 3, texte: 'Les repas donnent deux fois plus de souffle' },
  crampons: { nom: 'Pneus à crampons', kg: 2, texte: 'Le vélo ne glisse plus sous la pluie' },
  veste: { nom: 'Coupe-vent', kg: 1, texte: 'Le vent te freine deux fois moins' },
  trousse: { nom: 'Trousse de réparation', kg: 2, texte: 'Tu repars deux fois plus vite après une chute' }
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
const CIELS = { foret: ['soleil', 'pluie', 'brouillard'], cote: ['soleil', 'vent', 'pluie', 'orage'], col: ['vent', 'brouillard', 'tempete'], volcan: ['soleil'] };
export const REPAS = {
  nouilles: { nom: 'Nouilles du camp', prix: 0, texte: 'Un peu de souffle en plus', effort: .1 },
  truite: { nom: 'Poisson au feu de bois', prix: 1, texte: 'Bien plus de souffle', effort: .22 },
  brochettes: { nom: 'Brochettes pour la bande', prix: 2, texte: 'Du souffle, et un boost au départ', effort: .16, boosts: 1 },
  tablee: { nom: 'La grande tablée', prix: 4, texte: 'Beaucoup de souffle, et deux boosts au départ', effort: .26, boosts: 2 }
};
const TOUS = Object.keys(PERSOS).filter(n => n !== 'tito');
export const nouveau = (r = Math.random) => ({ j: 0, etape: 'matin', bande: [], matos: ['canne', 'tente'], meteos: JOURS.map(d => CIELS[d][r() * CIELS[d].length | 0]), repas: null, sardines: 0, panier: 0, lancers: 0, t: 0, chutes: 0, points: 0, poissons: 0, nuits: 0, defi: false });
/* Un voyage gardé dans le navigateur peut être abîmé ou venir d'une ancienne version */
export const valide = v => !!v && JOURS[v.j] !== undefined && ['matin', 'soir'].includes(v.etape) && [v.bande, v.matos, v.meteos].every(Array.isArray) && v.meteos.every(m => METEOS[m]) && v.bande.every(n => PERSOS[n]) && v.matos.every(m => MATOS[m]);
/* Chez le dragon, Aidan garde les bagages : il faut toute la vitesse pour les loopings */
export const poids = v => v.j >= AVANT_DRAGON ? 0 : v.matos.reduce((n, m) => n + MATOS[m].kg, 0);
export const a = (v, m) => v.matos.includes(m);
/* Ce que la journée change pour le vélo */
export function conditions(v) {
  const dragon = v.j >= AVANT_DRAGON, m = METEOS[v.meteos[v.j]], r = REPAS[v.repas] || {}, crampons = a(v, 'crampons');
  return { adherence: crampons ? 1 : m.adherence || 1, frein: crampons ? 1 : m.frein || 1, vent: (m.vent || 0) * (a(v, 'veste') ? .5 : 1), kg: poids(v), effort: 1 - Math.min(.5, (r.effort || 0) * (v.popote ? 2 : 1)), reveil: a(v, 'trousse') && !dragon ? .5 : 1, boosts: (r.boosts || 0) + (v.sardines === 4 ? 1 : 0), jour: 1 + .04 * v.sardines };
}
/* Qui attend sur la route aujourd'hui : trois nouveaux, plus ceux qu'on a laissés derrière, tant qu'il y a des places */
export const attendus = (v, places) => TOUS.filter(n => !v.bande.includes(n)).slice(0, Math.min(places, Math.max(0, 3 * (v.j + 1) - v.bande.length)));
/* c : la course du jour { t, duree, copains: [noms], chutes, points, defi } */
export function arriver(v, c) {
  Object.assign(v, { etape: 'soir', bande: [...v.bande, ...c.copains], t: v.t + c.t, chutes: v.chutes + c.chutes, points: v.points + c.points, nuits: v.nuits + (c.t > c.duree ? 1 : 0), defi: c.defi, repas: null, sardines: 0, tente: false, panier: 0 });
  v.lancers = (c.t > c.duree ? 2 : 3) + (a(v, 'canne') ? 1 : 0) + (c.defi ? 1 : 0); return v;
}
export const mange = (v, r) => { if (v.repas || !REPAS[r] || REPAS[r].prix > v.panier) return false; v.panier -= REPAS[r].prix; v.repas = r; v.popote = a(v, 'popote'); return true; };
export const dormir = v => { v.j++; v.etape = 'matin'; v.panier = v.lancers = 0; return v; };
export const fini = v => v.etape === 'soir' && v.j >= JOURS.length - 1;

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
export const defi = (route, amis, r = Math.random) => { const l = DEFIS.filter(d => !(route === 'volcan' && ['propre', 'salto'].includes(d.id)) && !(route === 'foret' && d.id === 'vol') && !(d.id === 'copains' && !amis)); return l[r() * l.length | 0]; };
