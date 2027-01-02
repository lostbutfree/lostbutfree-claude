/* La course de la semaine : la même pour tout le monde, du lundi au dimanche (heure universelle), tirée de la date du lundi.
   On n'assemble que des morceaux déjà éprouvés ; essais/robot.mjs et essais/semaines.mjs vérifient les prochaines. */
import { COURSES } from './courses.js';
const SEMAINE = 6048e5, LUNDI = 3456e5;      // le premier lundi après le 1er janvier 1970
const numero = d => Math.floor((+d - LUNDI) / SEMAINE), lundi = k => new Date(LUNDI + k * SEMAINE);
/* recul : 1 pour la semaine dernière */
export const cetteSemaine = (d = new Date(), recul = 0) => 'semaine-' + lundi(numero(d) - recul).toISOString().slice(0, 10).replace(/-/g, '');
export const hebdo = id => id.startsWith('semaine-');
export function duJour(id, hasard) {
  const E = /^etape-(foret|cote|col)-([0-5])-(\d{1,6})$/.exec(id), n = E ? +E[3] : +id.slice(8); if (!E && !/^semaine-\d{8}$/.test(id)) return null; const d = new Date(E ? 0 : Date.UTC(n / 1e4 | 0, (n / 100 | 0) % 100 - 1, n % 100)), r = hasard(n * 7 + 5), s = numero(d), dur = E ? .3 + .12 * E[2] : [.55, .75, .9, 1][s & 3], e = (a, b) => a + r() * (b - a), choix = l => l[r() * l.length | 0];
  const decor = E ? E[1] : ['foret', 'cote', 'col'][s % 3], faire = c => {
    c.plat(20).rang(5, -3); let haut = 0, copains = 0, rangs = 1, avant = '';
    const M = {
      colline: () => { const H = e(3, 5 + dur * 4), L = H * 3.6 + 8; c.pente(L, H).plat(e(5, 8)); haut += H; },
      descente: () => { const H = Math.min(haut + 3, e(4, 6 + dur * 5)); c.pente(H * 2.6 + 11, -H); haut -= H; const t = e(5.2, 6.4), v = 1.1 + dur * e(.3, .9); c.arc(6, 5, 7 + v, 1.6, .9 + v * .4).tremplin(t, v, 2.4 + dur * e(.6, 2.6), .6 + dur * .8).plat(11); },
      vagues: () => c.vagues(3 + (r() * 3 | 0), e(7.5, 9), .75 + dur * .4).plat(9),
      troncs: () => { for (let i = 0; i < 1 + (r() * (1 + dur * 2) | 0); i++) c.tronc(.16 + dur * .035).plat(e(8, 10)); },
      ruisseau: () => { c.arc(5, -.5, 5, 1.1, .8).ruisseau(e(3, 3.4 + dur * .7)).plat(13); },
      rocher: () => c.rocher(.9, .28 + dur * .06).plat(10),
      pont: () => c.pont(e(11, 17)).plat(7),
      marches: () => c.marches(3 + (dur * 2 | 0), 2.7, .22 + dur * .03).plat(8)
    };
    while (c.x < 560 || copains < 5) { const l = Object.keys(M).filter(k => k !== avant && !(k === 'descente' && haut < 2.5) && !(k === 'colline' && haut > 9)), k = haut > 7 ? 'descente' : choix(l); M[k](); avant = k; if (c.x > 90 + copains * 105 && copains < 5) { c.copain(-3, 1.1); copains++; } if (c.x > rangs * 85 && rangs < 7) { c.plat(8).rang(5, -7); rangs++; } }
    c.plat(18);
  };
  /* Une étape du voyage (voyage.js) : le même chantier, avec son paysage et sa difficulté. Noms inventés. */
  if (E) { const N = { foret: ['Le bois des mousses', 'La sente aux fougères', 'Les taillis du cerf', 'Le chemin des charbonniers'], cote: ['La lande salée', 'Le sentier des goélands', 'Les dunes rousses', 'La pointe aux ajoncs'], col: ['Les éboulis gris', 'Le pas du bouquetin', 'La combe froide', 'La crête aux corneilles'] }[decor]; return { id, edition: 0, nom: N[n % 4], sous: 'Une étape du voyage', niveau: dur > .7 ? 'Costaud' : dur > .45 ? 'Moyen' : 'Facile', duree: 0, graine: n + 1, decor, faire }; }
  if (n >= 20270104) return melange(id, n, d, s, r);
  const date = (x, o) => x.toLocaleDateString('fr-FR', { day: 'numeric', timeZone: 'UTC', ...o }).replace(/^1( |$)/, '1er$1'), fin = new Date(+d + 6 * 864e5), M = { month: 'long' };
  return { id, edition: 1, nom: 'La course de la semaine', sous: `Du ${date(d, d.getUTCMonth() === fin.getUTCMonth() ? {} : M)} au ${date(fin, M)}, la même pour tous. Lundi, on remet tout à zéro`, niveau: dur > .9 ? 'Costaud' : dur > .6 ? 'Moyen' : 'Facile', duree: 0, graine: n, decor, faire };
}
const jusquau = d => new Date(+d + 6 * 864e5).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/^1 /, '1er ');
/* Depuis le 4 janvier 2027 : un mélange de toutes les courses. Quatre spécialités tirées au sort, les morceaux de tous les jours entre deux,
   un paysage différent, et parfois une fantaisie. La difficulté tourne : facile, moyen, costaud, dingue. */
const PAYS = [['foret', 'pre', 'marais', 'cote', 'bles'], ['canyon', 'bles', 'cote', 'ravin', 'marais', 'col'], ['orage', 'lac', 'canyon', 'nuages', 'ravin', 'mine', 'champi'], ['champi', 'gouter', 'horloge', 'cirque', 'forge', 'banquise', 'mine', 'lune']];
function melange(id, n, d, s, r) {
  const niv = s & 3, e = (a, b) => a + r() * (b - a), choix = l => l[r() * l.length | 0], decor = PAYS[niv][(s >> 2) % PAYS[niv].length], C = COURSES.find(c => c.decor === decor) || {}, k = niv / 3;
  const vide = (c, H, trou, desc) => { const L = 6.5 + niv * .5; c.arc(7, L, trou + 3, H + .9, Math.max(1, trou * .14)).saut(L, H, trou, 0, desc); };
  /* nom, à partir de quel niveau, jusqu'à quel niveau, ce qu'on pose */
  const P = {
    'champignons': [0, 3, c => c.champi(e(6.5, 7.5)).plat(16).champi(e(7, 8 + k)).plat(18)], 'pontons': [0, 1, c => c.pont(e(12, 18)).plat(7).pont(e(10, 14)).plat(7)], 'bottes de paille': [0, 2, c => c.botte().plat(9).botte().plat(9).botte(.42 + k * .05).plat(11)],
    'boue': [0, 2, c => c.boue(e(6, 7)).plat(8).boue(e(5, 7)).plat(10)], 'vent dans le dos': [0, 1, c => c.brise(c => c.plat(16).arc(8, 6, 10, 1.7, 1.4).tremplin(7, 1.6, 4.4, 1).plat(8).vagues(3, 10, 1.3)).plat(8)],
    'loopings': [0, 3, c => { c.point().tapis(12).boucle(2.6 + k * .6).plat(5); if (niv > 1) c.boucle(2.8).plat(5); c.plat(6); }], 'grands sauts': [0, 3, c => { c.point().pente(22 + niv * 3, -5 - niv * 1.5); vide(c, 1.5 + k * .5, 4.6 + niv * 1.5, 3); c.plat(10); }],
    'canons': [1, 3, c => c.point().plat(4).canon(11 + niv * 1.5, 8 + niv * 2).plat(10)], 'éboulis': [1, 3, c => c.eboulis(3 - k * .6).plat(9).eboulis(3 - k * .6, .5).plat(11)], 'glace': [1, 3, c => c.nappe('glace', c => c.plat(16).tronc(.16).plat(12).vagues(3, 10, .8)).plat(8)],
    'chapeaux au-dessus du vide': [1, 3, c => c.point().plat(7).relais(niv, 8, 6).plat(12)], 'sauts géants': [1, 3, c => c.point().plat(4).geant(15 + niv * 3, 11 + niv, 4 + k, 0, 8 + niv, 10).plat(18)],
    'balanciers': [2, 3, c => c.point().plat(5).pendule(4, .9 + k * .1, 1.7).plat(10).pendule(4, .9 + k * .1, 1.7, 1.4).plat(13)], 'boules': [2, 3, c => c.point().plat(5).boule(2.2, 4).plat(12)], 'courants d’air': [2, 2, c => c.point().plat(7).souffle(13, 4).plat(14)],
    'anneaux géants': [2, 3, c => c.point().monte(30 + niv * 2, 14 + niv).plat(7).pente(46 + niv * 3, -20 - niv * 2).anneau(5.5 + niv).plat(14)], 'lave': [3, 3, c => c.point().plat(5).lave(3).plat(10).lave(3.2).plat(12)], 'presses': [3, 3, c => c.point().plat(5).presse(2.6).plat(12).presse(2.6, .5).plat(13)]
  };
  const sac = Object.keys(P).filter(q => P[q][0] <= niv && niv <= P[q][1]), S = []; while (S.length < 4) S.push(sac.splice(r() * sac.length | 0, 1)[0]);
  const faire = c => {
    c.plat(20).rang(5, -3); let copains = 0, rangs = 1, avant = '', i = 0;
    const M = { colline: () => { const H = e(4, 6 + niv * 1.5); c.pente(H * 3.4 + 8, H).plat(6).pente(H * 2.6 + 12, -H).arc(6, 5, 8, 1.6, 1).tremplin(e(5.5, 6.5), 1.2 + k * .6, 3 + k * 2, 1).plat(12); }, vagues: () => c.vagues(3 + (r() * 3 | 0), e(7.5, 9), .9 + k * .4).plat(9), troncs: () => c.tronc(.17 + k * .03).plat(e(9, 11)).tronc(.17 + k * .03).plat(10), bosse: () => c.bosse(11, 1.1 + k * .3).plat(8).rocher(.9, .28 + k * .06).plat(10), marches: () => c.marches(3 + niv, 2.6, .24).plat(9) };
    if (C.eau !== null) M.ruisseau = () => c.ruisseau(3 + k).plat(13);
    while (i < 4 || c.x < 560 + niv * 40) { const q = choix(Object.keys(M).filter(x => x !== avant)); M[q](); avant = q; if (copains < 5) { c.copain(-3); copains++; } P[S[i % 4]][2](c); if (rangs < 7) { c.plat(8).rang(5, -7); rangs++; } i++; }
    c.point(); while (copains < 5) { c.plat(14).copain(-3); copains++; } c.plat(18);
  };
  const nom = l => l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1], m = nom(S.slice(0, 3));
  return { id, edition: 1, melange: true, clement: true, nom: 'La course de la semaine', sous: `${m[0].toUpperCase()}${m.slice(1)}. Jusqu’au dimanche ${jusquau(d)}, la même pour tous`, niveau: ['Facile', 'Moyen', 'Costaud', 'Dingue'][niv], duree: 0, graine: n, decor, eau: C.eau, gouffre: C.gouffre || 'eau', ciel: C.ciel, faire };
}
