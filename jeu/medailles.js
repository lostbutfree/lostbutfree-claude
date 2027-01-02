/* Les étoiles des courses : bronze, argent, or. Un palier s'obtient quand toutes ses conditions sont remplies dans la même course.
   Bronze : arriver avant la nuit. Argent : un bon temps, une partie des lucioles et des figures. Or : tout, avec toute la bande.
   Réglé sur ce que les robots de essais/ réussissent vraiment, et sur les vrais temps du classement.
   [temps de l'or en secondes, points de figures, lucioles si toutes ne tiennent pas dans une seule course, copains de même] */
const OR = {
  foret: [73, 1500], marais: [72, 1800, 40], canyon: [92, 4500, 60], mine: [82, 5000, 33], gouter: [98, 9000, 68], trounoir: [140, 12000, 64], pre: [66, 1500], cote: [82, 2000], bles: [84, 2500], col: [99, 2500, 40], orage: [98, 2500], ravin: [94, 3000], lac: [97, 2500, 60],
  champi: [106, 12000, 80], nuages: [110, 8000, 65], horloge: [84, 3500, 34], volcan: [113, 8000, 40, 4], lune: [132, 12000, 60, 5], cirque: [118, 8000, 100], envers: [130, 5000, 48], fin: [145, 18000, 98],
  forge: [140, 3500], banquise: [145, 4000, 66, 4], cyclone: [168, 15000, 108], neant: [184, 15000, 86]
};
export const NOMS_OR = ['Pas encore d’étoile', 'Bronze', 'Argent', 'Or'];
export function paliers(p) {
  const n = p.lucioles.length, [t, pts, l, a] = OR[p.id] || [Math.round(p.duree * (p.melange ? .542 : .7)), 1200, Math.floor(n * (p.melange ? .55 : .9))], L = l || n;
  return [{ t: p.duree, l: 0, p: 0, a: 0 }, { t: Math.round(t + (p.duree - t) * .45), l: Math.round(L * .6), p: Math.round(pts * .4 / 100) * 100, a: 0 }, { t, l: L, p: pts, a: a || p.copains.length }];
}
const tient = (c, P) => c.t <= P.t && c.l >= P.l && c.p >= P.p && c.a >= P.a;
/* c : { t, l: lucioles, p: points, a: copains } */
export const medaille = (c, P) => { let n = 0; while (n < 3 && tient(c, P[n])) n++; return n; };
/* Celles d'une course finie avant ces règles : le bronze, si elle l'a été avant la nuit */
export const gagnees = (r, duree) => !r ? 0 : r.m !== undefined ? r.m : r.t <= duree ? 1 : 0;
const S = n => n > 1 ? 's' : '', minute = t => `${t / 60 | 0}:${String(Math.floor(t % 60)).padStart(2, '0')}`, mille = n => n.toLocaleString('fr-FR');
export const but = (P, p) => [minute(P.t), P.l && (P.l === p.lucioles.length ? `les ${P.l} lucioles` : `${P.l} lucioles`), P.a && `${P.a} copains`, P.p && `${mille(P.p)} points de figures`].filter(Boolean);
/* Le détail à l'arrivée : ce qu'on a fait, ce que demande le palier visé */
export const detail = (c, P) => [['Temps', minute(c.t), minute(P.t), c.t <= P.t], P.l && ['Lucioles', c.l, P.l, c.l >= P.l], P.p && ['Figures', mille(c.p), mille(P.p), c.p >= P.p], P.a && ['Copains', c.a, P.a, c.a >= P.a]].filter(Boolean);
export const manque = (c, P) => [c.t > P.t && `${Math.max(1, Math.ceil(c.t - P.t))} seconde${S(Math.ceil(c.t - P.t))} de moins`, c.l < P.l && `${P.l - c.l} luciole${S(P.l - c.l)}`, c.p < P.p && `${mille(P.p - c.p)} points de figures`, c.a < P.a && `${P.a - c.a} copain${S(P.a - c.a)}`].filter(Boolean);
