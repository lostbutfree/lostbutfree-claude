/* Les parcours du jeu. Tout est inventé : aucun lieu réel, aucune étape du voyage.
   Un parcours = une suite de morceaux posés bout à bout, qui donne une ligne de sol
   (une hauteur tous les PAS mètres), plus ce qu'on y croise. Aucun dessin ici. */
export const PAS = 0.1;

function hasard(graine) { let s = graine >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

class Chantier {
  constructor() { this.h = [0]; this.y = 0; this.lucioles = []; this.copains = []; this.eaux = []; this.objets = []; }
  get x() { return (this.h.length - 1) * PAS; }
  trace(L, f) { const n = Math.round(L / PAS), y0 = this.y; for (let i = 1; i <= n; i++) this.h.push(y0 + f(i / n)); this.y = this.h[this.h.length - 1]; return this; }
  plat(L) { return this.trace(L, () => 0); }
  pente(L, H) { return this.trace(L, t => H * (1 - Math.cos(t * Math.PI)) / 2); }                 // départ et arrivée en douceur
  droite(L, H) { return this.trace(L, t => H * t); }
  bosse(L, H) { return this.trace(L, t => H * (1 - Math.cos(t * 2 * Math.PI)) / 2); }
  vagues(n, L, H) { for (let i = 0; i < n; i++) this.bosse(L, H); return this; }
  tremplin(L, H, trou, chute = 0) {                                                               // rampe qui se redresse, vide, puis réception en pente douce
    this.trace(L, t => H * t * t * (1.6 - .6 * t)); this.trace(.3, t => -(H + .5) * t); this.trace(Math.max(.2, trou - .3), () => 0);
    const y = this.y; this.trace(.5, t => .7 * t); return this.trace(7 + H * 2, t => (-.2 - chute) * (1 - Math.cos(t * Math.PI)) / 2);
  }
  tronc(r = .2) { this.objets.push({ type: 'tronc', x: this.x + r, y: this.y, r, l: r * 2 }); return this.trace(r * 2, t => r * 1.5 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))); }
  rocher(l = .9, H = .36) { this.objets.push({ type: 'rocher', x: this.x + l / 2, y: this.y, l, H }); return this.trace(l, t => H * Math.pow(Math.sin(t * Math.PI), .6)); }
  ruisseau(L, prof = .55) { this.eaux.push({ x0: this.x + .1, x1: this.x + L - .1, y: this.y - .16 }); return this.trace(L, t => -prof * Math.pow(Math.sin(t * Math.PI), .7)); }
  pont(L) { this.objets.push({ type: 'pont', x: this.x, L, y: this.y }); return this.trace(L, t => -.25 * Math.sin(t * Math.PI)); }
  marches(n, l, H) { for (let i = 0; i < n; i++) { this.trace(.25, t => H * t); this.plat(l); } return this; }
  /* Lucioles : un rang au ras du sol derrière nous (dx < 0) ou devant, ou un arc au-dessus d'un saut */
  rang(n, dx = 0, haut = .9, ecart = 1.3) { for (let i = 0; i < n; i++) this.lucioles.push({ x: this.x + dx + i * ecart, haut }); return this; }
  arc(n, dx, L, h0, H) { const y = this.y; for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5; this.lucioles.push({ x: this.x + dx + t * L, y: y + h0 + H * 4 * t * (1 - t) }); } return this; }
  copain(dx = 0, haut = 1.1) { this.copains.push({ x: this.x + dx, haut }); return this; }
}

const PARCOURS = [
  {
    id: 'foret', nom: 'La forêt du hibou', sous: 'Des sous-bois, des troncs et un ruisseau', niveau: 'Facile', duree: 95, graine: 11, decor: 'foret',
    faire: c => c.plat(22).rang(5, -4).pente(16, 1.6).pente(20, -2.4).plat(8).rang(5, -2).tronc(.16).plat(12).bosse(12, 1.2).plat(5)
      .copain(4).plat(8).pente(26, 4.5).plat(6).pente(30, -5.5).rang(6, 1).plat(9).arc(6, 5, 7, 1.5, .9).tremplin(6, 1.1, 2.6, .6).plat(10)
      .tronc(.2).plat(9).tronc(.2).plat(12).vagues(4, 7, .8).copain(3, 1.1).plat(12).pente(34, 6).rang(4, -2).plat(8).pente(18, -2.5).plat(6)
      .arc(5, -1, 5, 1.1, .8).ruisseau(3.2).plat(14).bosse(10, 1).rocher(.9, .28).plat(10).pente(30, -6).arc(7, 5, 9, 1.8, 1.3).copain(9.5, 3.1).tremplin(7, 1.5, 3.6, 1).plat(14)
      .pont(12).plat(8).pente(24, 3.8).plat(5).tronc(.2).plat(8).pente(26, -3).vagues(3, 8, 1).rang(6, 2).plat(14).copain(-2).ruisseau(3.4).plat(12).pente(20, 2).plat(16)
  },
  {
    id: 'cote', nom: 'La côte aux genêts', sous: 'Des falaises, du vent et des sauts au-dessus de l’eau', niveau: 'Moyen', duree: 110, graine: 27, decor: 'cote',
    faire: c => c.plat(20).rang(5, -3).pente(22, -3).vagues(3, 9, 1.2).plat(8).copain(2).plat(8).arc(6, 4, 8, 1.7, 1).tremplin(6.5, 1.4, 3.6, .8).plat(9).rocher(.9, .34).plat(9)
      .pente(32, 7).plat(5).rang(5, -2).pente(14, -2.5).pente(20, 4.5).copain(2).plat(8).pente(38, -10).arc(8, 5, 12, 2, 1.8).copain(11, 4.2).tremplin(7.5, 1.9, 5.2, 1.6).plat(16)
      .pont(16).plat(6).tronc(.2).plat(6).tronc(.22).plat(6).tronc(.2).plat(10).ruisseau(4.2).plat(10).arc(5, 0, 5, 1.1, .8).ruisseau(3.8).plat(12).pente(26, 5).plat(4).marches(4, 2.6, .24).plat(8).copain(-3)
      .pente(24, -5.5).vagues(5, 7.5, 1.1).rang(6, 3).plat(10).tremplin(6, 1.4, 4, .8).plat(8).tremplin(6.5, 1.6, 4.4, 1).copain(1, 1.1).plat(14).rocher(1, .36).plat(10).pente(30, 6.5).plat(6).pente(30, -5)
      .pont(14).rang(5, 1).plat(18)
  },
  {
    id: 'col', nom: 'Le col de la lune', sous: 'Ça grimpe, il neige, et la nuit tombe vite', niveau: 'Costaud', duree: 140, graine: 42, decor: 'col',
    faire: c => c.plat(20).rang(4, -3).pente(28, 6).plat(7).rocher(.9, .32).plat(7).pente(26, 7).plat(8).copain(-2).pente(14, -2.5).plat(4).tronc(.2).plat(8).pente(30, 9).rang(5, -2).plat(9)
      .marches(5, 2.8, .26).plat(8).pente(24, -5).arc(6, 5, 9, 1.9, 1.2).tremplin(7, 1.6, 4.4, 1).plat(10).copain(0).ruisseau(4).plat(10).pente(36, 11).plat(6).rang(5, -2).rocher(1, .36).plat(8).rocher(1, .36).plat(8)
      .pente(26, 8).plat(10).copain(-4).pont(18).plat(8).pente(20, 5).plat(12).rang(6, -4).pente(46, -15).arc(9, 5, 15, 2.3, 2.4).copain(13, 5.2).tremplin(8, 2.2, 6.2, 2.4).plat(12).vagues(5, 8, 1.3)
      .pente(34, -11).tremplin(7, 1.7, 5, 1.4).plat(8).tronc(.22).plat(8).rocher(1, .34).plat(10).pente(36, -9).rang(6, -8).plat(8).tremplin(6.5, 1.5, 4.6, 1).plat(12).copain(-1).pente(18, 2).plat(20)
  }
];

export function construire(id) {
  const p = PARCOURS.find(q => q.id === id) || PARCOURS[0], c = new Chantier(), r = hasard(p.graine);
  p.faire(c);
  const fin = c.x + 6;            // la tente
  c.plat(70);
  // Derrière le départ : une clairière, pour ne jamais voir le bout du monde
  const AVANT = 50, n = Math.round(AVANT / PAS), h = new Float32Array(c.h.length + n);
  for (let i = 0; i < n; i++) { const d = (n - i) * PAS; h[i] = c.h[0] + Math.max(0, d - 8) ** 1.6 * .02; }
  h.set(c.h, n);
  // Le chemin n'est jamais tout à fait lisse
  const a = r() * 9, b = r() * 9;
  for (let i = 0; i < h.length; i++) { const x = i * PAS - AVANT; h[i] += .022 * Math.sin(x * 2.3 + a) + .016 * Math.sin(x * 4.1 + b); }
  const sol = x => { const u = Math.min(h.length - 1.001, Math.max(0, (x + AVANT) / PAS)), i = u | 0; return h[i] + (h[i + 1] - h[i]) * (u - i); };
  // Le sol qu'on dessine : sans les troncs et rochers (ils ont leur propre forme), et creusé sous les ponts
  const vu = x => { for (const o of c.objets) { if (o.type === 'pont') { const t = (x - o.x) / o.L; if (t > 0 && t < 1) return sol(x) - .12 - 2.6 * Math.sin(t * Math.PI) ** .5; } else if (Math.abs(x - o.x) < o.l / 2 + .06) return (sol(o.x - o.l / 2 - .1) + sol(o.x + o.l / 2 + .1)) / 2; } return sol(x); };
  return { ...p, faire: undefined, h, sol, vu, debut: -AVANT, bout: h.length * PAS - AVANT, depart: 2, fin, hasard: r, eaux: c.eaux, objets: c.objets,
    lucioles: c.lucioles.map(l => ({ x: l.x, y: l.y === undefined ? sol(l.x) + l.haut : l.y })),
    copains: c.copains.map(q => ({ x: q.x, y: sol(q.x) + q.haut })) };
}
export const LISTE = PARCOURS.map(({ id, nom, sous, niveau, duree }) => ({ id, nom, sous, niveau, duree }));
