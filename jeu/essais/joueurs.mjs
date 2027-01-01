/* Trois façons de jouer, pour les robots de robot.mjs et voyage.mjs */
export const joueurs = {
  // Garde le doigt sur « pédaler » et ne saute jamais : le pire débutant doit quand même arriver
  debutant: () => ({ pedale: true, frein: false, saut: false }),
  // Gère son souffle et saute les obstacles
  habitue: (v, p) => { const d = Math.max(1.0, v.vx * .2), o = p.objets.some(o => (o.type === 'tronc' || o.type === 'rocher') && o.x - (o.l || 0) / 2 - v.x > d && o.x - (o.l || 0) / 2 - v.x < d + .5), e = p.eaux.some(e => e.x0 - v.x > .6 && e.x0 - v.x < 1.1);
    if (v.souffle < 12) v.pause = true; if (v.souffle > 55) v.pause = false; return { pedale: !v.pause && v.vx < (p.points.length ? 30 : 11), boost: v.souffle < 30 && !p.points.length, frein: (v.vx > 15 && !p.points.length) || (v.pause && v.vx < 1), saut: o || e }; },
  // Saute au bord des grands gouffres et garde ses boosts pour eux
  cascadeur: (v, p) => { const g = p.gouffres.find(g => g.x0 > v.x), d = g ? g.x0 - v.x : 99, c = joueurs.habitue(v, p); return { ...c, saut: c.saut || (d < v.vx * .07 + .6), boost: p.gouffres.length > 0 && d < 16 && d > 8 && g.x1 - g.x0 > 9 }; }
};
