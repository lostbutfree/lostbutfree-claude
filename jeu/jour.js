/* La course de la semaine : la même pour tout le monde, du lundi au dimanche (heure universelle), tirée de la date du lundi.
   On n'assemble que des morceaux déjà éprouvés ; essais/robot.mjs vérifie les 200 prochaines semaines. */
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
  const date = (x, o) => x.toLocaleDateString('fr-FR', { day: 'numeric', timeZone: 'UTC', ...o }).replace(/^1( |$)/, '1er$1'), fin = new Date(+d + 6 * 864e5), M = { month: 'long' };
  return { id, edition: 1, nom: 'La course de la semaine', sous: `Du ${date(d, d.getUTCMonth() === fin.getUTCMonth() ? {} : M)} au ${date(fin, M)}, la même pour tous. Lundi, on remet tout à zéro`, niveau: dur > .9 ? 'Costaud' : dur > .6 ? 'Moyen' : 'Facile', duree: 0, graine: n, decor, faire };
}
