/* La route du jour : la même pour tout le monde, tirée de la date. Plus dure le week-end.
   On n'assemble que des morceaux déjà éprouvés ; essais/robot.mjs vérifie les 400 prochains jours. */
export const aujourdhui = (d = new Date()) => 'jour-' + [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()].map(n => String(n).padStart(2, '0')).join('');
export function duJour(id, hasard) {
  const n = +id.slice(5); if (!/^jour-\d{8}$/.test(id)) return null; const d = new Date(Date.UTC(n / 1e4 | 0, (n / 100 | 0) % 100 - 1, n % 100)), r = hasard(n * 7 + 5), s = d.getUTCDay(), dur = s === 0 || s === 6 ? 1 : .25 + .1 * s, e = (a, b) => a + r() * (b - a), choix = l => l[r() * l.length | 0];
  const decor = ['foret', 'cote', 'col'][Math.floor(d / 864e5) % 3], faire = c => {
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
  const jour = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(/ 1 /, ' 1er ');
  return { id, edition: 0, nom: 'La route du jour', sous: `Celle du ${jour}. Demain, elle aura changé`, niveau: dur > .9 ? 'Costaud' : dur > .5 ? 'Moyen' : 'Facile', duree: 0, graine: n, decor, faire };
}
