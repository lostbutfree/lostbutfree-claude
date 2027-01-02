/* Pour les robots : mener un projet du début à la fin en suivant la même « prochaine étape » que celle montrée au joueur.
   Si un robot reste bloqué, le joueur le serait aussi. */
import * as G from '../gestion.js';
import * as E from '../raisons.js';
const POIDS = { cabane: 9, bucher: 5, atelier: 6, fumoir: 4, four: 6, dortoir: 4, forge: 5, moulin: 4, bergerie: 4, poulailler: 4, ruche: 3, reserve: 3, puits: 4, hache: 3, arrosoir: 3, palissade: 2 };
export const possibles = c => [...Object.keys(G.BATIMENTS), ...Object.keys(G.OUTILS)].map(b => G.chantier(c, b)).filter(X => X && G.ouvert(c, X));
/* Ce que le palier demande d'abord, puis l'utile */
export function choisir(c) {
  const B = G.besoins(c).filter(b => b.n < b.but), m = B.find(b => b.b), plus = B.some(b => /Amél/.test(b.texte)), l = possibles(c); if (m) { const X = l.find(X => X.id === m.b); if (X) return X.id; }
  const cher = X => Object.entries(X.cout).reduce((n, [k, q]) => n + q * (k === 'bois' ? 1.2 : G.VALEUR[k]), 0); return (l.sort((x, y) => val(y) - val(x))[0] || {}).id || null; function val(X) { return ((POIDS[X.id] || 2) + (plus && X.n > 1 ? 4 : 0)) / (8 + cher(X)) ** .6; }
}
/* Le savoir-faire, dans l'ordre le plus simple : le premier qu'on peut s'offrir */
export const apprendre = c => { for (const k of ['geste', 'souffle', 'verte', 'marmite', 'sommeil', 'lames', 'mesure', 'meneur', 'jambes']) G.apprendre(c, k); };
export const ouverte = (c, x) => G.routeOuverte(c, x) ? x : 'foret';
/* De la pierre à la main, jusqu'à en avoir n, en gardant de quoi finir la journée */
export const casser = (c, n) => { while (c.pierre < n && c.energie > 34 && G.ramasser(c, 'pierre')); return c.pierre >= n; };
/* Rend la route à prendre si c'est la prochaine étape, sinon fait ce qu'il peut aujourd'hui */
export function avancer(c, { garde = 30, h = 0 } = {}) {
  apprendre(c); let route = null; if (!c.projet || !G.chantier(c, c.projet)) c.projet = choisir(c);
  for (let i = 0; c.projet && i < 30 && G.dispo(c) > h; i++) { let { par } = E.etape(c, c.projet); if (!par) break; const [quoi, x] = par.split(':');
    if (quoi === 'faire') { if (x !== c.projet) { c.projet = x; continue; } if (!G.faire(c, x)) break; c.projet = choisir(c); } else if (quoi === 'fabriquer') { if (!G.fabriquer(c, x)) break; } else if (quoi === 'couper') { if (c.foret <= garde || !G.couper(c)) break; } else if (quoi === 'main') { if (!casser(c, G.chantier(c, c.projet).cout.pierre)) break; } else if (quoi === 'creuser') { if (!G.creuser(c)) break; }
    else if (quoi === 'route') { route = ouverte(c, x); break; } else if (quoi === 'plante') { c.semer = x; break; } else break; }
  return route;
}
/* Les commandes qui aident tout le temps, et de quoi planter pour elles */
export function commandes(c) { if (!c.bande.some(b => b.m === 'artisan')) return; c.commande = [...(G.saison(c.jour) > 0 ? ['charbon'] : []), 'remede', 'pain', 'farine', 'manteau', 'tissu', 'fer', 'briques', 'corde', 'planches', 'confiture'].filter(k => G.connue(c, k)); }
export const envie = c => { const s = c.semer; delete c.semer; if (s && G.pousse(c, s) && G.aTemps(c, s)) return s; for (const [g, k, n] of [['lin', 'fibres', 5], ['ble', 'ble', G.a(c, 'moulin') ? 20 : G.a(c, 'poulailler') ? 8 : 0], ['herbes', 'herbes', 3]]) if (c[k] < n && G.pousse(c, g) && G.aTemps(c, g) && c.parcelles.filter(q => q.p && q.p.g === g).length < (g === 'ble' ? 3 : 1)) return g; return null; };
/* L'entretien de tous les jours : de l'eau dans les seaux, des lames qui coupent, un vélo qui roule. vend : ce que l'histoire demande de gagner au marché */
export function entretien(c, vend = 0) { while (c.eau < 8 && G.puiser(c)); for (const o of Object.keys(G.LAMES)) if (c.fil[o] < 40) G.affuter(c, o); for (const k of Object.keys(G.VELO)) if (c.velo[k] < 40) { if (!G.reparer(c, k) && G.acheter(c, G.VELO[k].piece)) G.reparer(c, k); } if (c.velo[G.pireVelo(c)] < 20) G.reviser(c); if (vend) for (const k of ['graines', 'radis', 'perche', 'gardon', 'argile', 'fibres']) while (G.avoir(c, k) > 8 && (c.cours[k] ?? 1) > .6 && c.ventes < vend) if (!G.vendre(c, k)) break; }
/* Le repas du jour, s'il reste de quoi manger ce soir ; q : la chance de réussir chaque geste */
export function repas(c, r, q) { const k = G.PLATS.filter(P => G.peutCuisiner(c, P.avec) && P.avec.every(k => !['conserves', 'pain', 'farine', 'graines'].includes(k))).sort((x, y) => y.entrain + 2 * y.nourrit - x.entrain - 2 * x.nourrit)[0]; if (k) G.cuisiner(c, k.avec, [0, 1, 2].filter(() => r() < q).length); }
