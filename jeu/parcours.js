/* Les parcours du jeu. Tout est inventé : aucun lieu réel, aucune étape du voyage.
   Un parcours = une suite de morceaux posés bout à bout, qui donne une ligne de sol
   (une hauteur tous les PAS mètres), plus ce qu'on y croise. Aucun dessin ici. */
import { duJour } from './jour.js';
import { COURSES, CHAPITRES } from './courses.js';
import { METEOS } from './voyage.js';
export const PAS = 0.1;

function hasard(graine) { let s = graine >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

class Chantier {
  constructor() { this.h = [0]; this.y = 0; this.lucioles = []; this.copains = []; this.eaux = []; this.objets = []; this.gouffres = []; this.points = []; this.plan = []; this.zones = []; this.bois = []; this.effets = []; this.dangers = []; this.fuites = []; this.gouffre = 'lave'; this.g = 1; }
  /* Ce qui compte sur le plan (cartes.html) : un nom, un début, une longueur */
  noter(nom, genre, f) { const x = this.x, n = this.plan.length; f(); this.plan.length = n; this.plan.push({ nom, genre, x, L: this.x - x }); return this; }
  get x() { return (this.h.length - 1) * PAS; }
  trace(L, f) { const n = Math.round(L / PAS), y0 = this.y; for (let i = 1; i <= n; i++) this.h.push(y0 + f(i / n)); this.y = this.h[this.h.length - 1]; return this; }
  plat(L) { return this.trace(L, () => 0); }
  pente(L, H) { const f = () => this.trace(L, t => H * (1 - Math.cos(t * Math.PI)) / 2); return Math.abs(H) < 2 ? f() : this.noter(`${H > 0 ? 'Montée' : 'Descente'} de ${Math.abs(H)} m`, H > 0 ? 'montee' : 'descente', f); }                 // départ et arrivée en douceur
  droite(L, H) { return this.trace(L, t => H * t); }
  bosse(L, H) { return this.noter('Bosse', 'bosse', () => this._bosse(L, H)); }
  _bosse(L, H) { return this.trace(L, t => H * (1 - Math.cos(t * 2 * Math.PI)) / 2); }
  vagues(n, L, H) { return this.noter(`${n} bosses à la suite`, 'bosse', () => this._vagues(n, L, H)); }
  _vagues(n, L, H) { for (let i = 0; i < n; i++) this._bosse(L, H); return this; }
  tremplin(L, H, trou, chute = 0) { return this.noter('Tremplin', 'saut', () => this._tremplin(L, H, trou, chute)); }
  _tremplin(L, H, trou, chute = 0) {                                                               // rampe qui se redresse, vide, puis réception en pente douce
    this.trace(L, t => H * t * t * (1.6 - .6 * t)); this.trace(.3, t => -(H + .5) * t); this.trace(Math.max(.2, trou - .3), () => 0);
    const y = this.y; this.trace(.5, t => .7 * t); return this.trace(7 + H * 2, t => (-.2 - chute) * (1 - Math.cos(t * Math.PI)) / 2);
  }
  tronc(r = .2) { return this.noter('Tronc', 'obstacle', () => this._tronc(r)); }
  _tronc(r = .2) { this.objets.push({ type: 'tronc', x: this.x + r, y: this.y, r, l: r * 2 }); return this.trace(r * 2, t => r * 1.5 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))); }
  rocher(l = .9, H = .36) { return this.noter('Rocher', 'obstacle', () => this._rocher(l, H)); }
  _rocher(l = .9, H = .36) { this.objets.push({ type: 'rocher', x: this.x + l / 2, y: this.y, l, H }); return this.trace(l, t => H * Math.pow(Math.sin(t * Math.PI), .6)); }
  ruisseau(L, prof = .55) { return this.noter('Ruisseau', 'eau', () => this._ruisseau(L, prof)); }
  _ruisseau(L, prof = .55) { this.eaux.push({ x0: this.x + .1, x1: this.x + L - .1, y: this.y - .16 }); return this.trace(L, t => -prof * Math.pow(Math.sin(t * Math.PI), .7)); }
  pont(L) { return this.noter('Pont', 'pont', () => this._pont(L)); }
  _pont(L) { this.objets.push({ type: 'pont', x: this.x, L, y: this.y }); return this.trace(L, t => -.25 * Math.sin(t * Math.PI)); }
  marches(n, l, H) { return this.noter(`${n} marches`, 'montee', () => this._marches(n, l, H)); }
  _marches(n, l, H) { for (let i = 0; i < n; i++) { this.trace(.25, t => H * t); this.plat(l); } return this; }
  /* Un looping : on y entre par le bas, à pleine vitesse. R = rayon de la piste */
  boucle(R) { return this.noter(`Looping de ${(R * 2).toFixed(0)} m de haut`, 'boucle', () => this._boucle(R)); }
  _boucle(R) { this.plat(R + 1.5); this.objets.push({ type: 'boucle', x: this.x, y: this.y, R, l: 0 }); return this.plat(R + 3); }
  /* Grand saut au-dessus de la lave : rampe, gouffre, puis réception en descente */
  saut(L, H, trou, arrivee, descente = 4) { return this.noter(`Grand saut de ${trou.toFixed(0)} m`, 'saut', () => this._saut(L, H, trou, arrivee, descente)); }
  _saut(L, H, trou, arrivee, descente = 4) {
    const x = this.x, P = 7; this.trace(L, t => H * t * t * (1.6 - .6 * t)); const bord = this.y, x0 = this.x; this.trace(.4, t => -P * t); this.plat(trou - .8); const haut = bord + arrivee;
    this.trace(.4, t => (haut - bord + P) * t); this.gouffres.push({ x0, x1: this.x }); this.eaux.push({ x0: x0 + .2, x1: this.x - .2, y: bord - P + 2.6, lave: true, genre: this.gouffre }); this.plat(.6);
    return this.pente(9 + descente * 2.2, -descente);
  }
  lave(L) { return this.noter('Petite coulée de lave', 'eau', () => this._lave(L)); }
  _lave(L) { const x0 = this.x; this.eaux.push({ x0: x0 + .15, x1: x0 + L - .15, y: this.y - .22, lave: true }); this.gouffres.push({ x0, x1: x0 + L }); return this.trace(L, t => -.8 * Math.pow(Math.sin(t * Math.PI), .35)); }
  /* Ce qu'on ne trouve que dans courses.js. Une nappe change le sol ou l'air sur une longueur : glace, feuilles, boue, brise, souffle, tapis, gravite, roulis */
  nappe(genre, f, k = 0) { const x0 = this.x; f(this); this.effets.push({ genre, x0, x1: this.x, k }); return this; }
  boue(L) { return this.noter('Boue', 'eau', () => this.nappe('boue', c => c.plat(L))); }
  tapis(L) { return this.noter('Tapis lance-vélo', 'boucle', () => this.nappe('tapis', c => c.plat(L))); }
  /* Le très grand : une fusée lance le vélo à k mètres par seconde, et ce qui suit est calculé pour cette vitesse */
  fusee(L, k) { return this.noter('Fusée', 'boucle', () => this.nappe('fusee', c => c.plat(L), k)); }
  anneau(R) { const k = Math.sqrt(5.9 * 11 * (R - .62)) + 1; return this.noter(`Looping géant de ${(R * 2).toFixed(0)} m de haut`, 'boucle', () => { this.nappe('fusee', c => c.plat(20 + R * 2), k); this.objets.push({ type: 'boucle', x: this.x, y: this.y, R, l: 0 }); this.plat(R + 3); }); }
  monte(L, H, k = 13) { return this.noter(`Remontée de ${H} m`, 'montee', () => this.nappe('fusee', c => c.plat(5).trace(L, t => H * (1 - Math.cos(t * Math.PI)) / 2), k)); }
  geant(k, L, H, arr = 0, desc = 12, n = 10, part = .7) {                 // la fusée pousse jusqu'au bord du tremplin
    const x0 = this.x; this.plat(24); const kg = this.g, a = Math.atan(1.4 * H / L), vx = k, vy = k * Math.tan(a), D = this.vol(vx, vy, kg, arr), i = this.h.length;
    this.trace(L, t => H * t * t * (1.6 - .6 * t)); this.envol(n, vx, vy, 0, .9, kg); this.effets.push({ genre: 'fusee', x0, x1: this.x + .3, k }); this.h.length = i; this.y = this.h[i - 1];
    return this.noter(`Saut géant de ${(D * part).toFixed(0)} m`, 'saut', () => this._saut(L, H, D * part, arr, desc));
  }
  brise(f) { return this.nappe('brise', f, 2.2); }
  botte(H = .4) { return this.noter('Botte de paille', 'obstacle', () => { this.objets.push({ type: 'botte', x: this.x + .6, y: this.y, l: 1.2, H }); this.trace(1.2, t => H * Math.pow(Math.sin(t * Math.PI), .5)); }); }
  /* Où retombe-t-on ? Le vol du vélo, sans personne dessus pour se pencher */
  vol(vx, vy, kg = this.g, bas = 0) { let x = 0, y = 0; const d = 1 / 300; while (vy > 0 || y > bas) { const v = Math.hypot(vx, vy); vx -= .016 * v * vx * d; vy -= (11 * kg + .016 * v * vy) * d; x += vx * d; y += vy * d; } return x; }
  /* Des lucioles posées sur la vraie trajectoire d'un envol */
  envol(n, vx, vy, dx = 0, h0 = .9, kg = this.g) { const y0 = this.y; let x = 0, y = 0, i = 1; const D = this.vol(vx, vy, kg) * .92, d = 1 / 300; while (i <= n) { const v = Math.hypot(vx, vy); vx -= .016 * v * vx * d; vy -= (11 * kg + .016 * v * vy) * d; x += vx * d; y += vy * d; if (x >= D * i / n) { this.lucioles.push({ x: this.x + dx + x, y: y0 + h0 + y }); i++; } } return this; }
  trou(L) { const x0 = this.x, y = this.y; this.trace(.3, t => -7 * t); this.plat(Math.max(.2, L - .6)); this.trace(.3, t => 7 * t); this.y = this.h[this.h.length - 1] = y; this.gouffres.push({ x0, x1: this.x }); this.eaux.push({ x0: x0 + .2, x1: this.x - .2, y: y - 4.4, lave: true, genre: this.gouffre }); return this; }
  champi(k, l = 2.6, n = 6, vise = 0) { return this.noter('Champignon', 'saut', () => { this.envol(n, 9.5, k, l / 2); this.objets.push({ type: 'champi', x: this.x + l / 2, y: this.y, l, k, vise }); this.trace(l, t => .3 * Math.sin(t * Math.PI) ** .6); }); }
  /* n trous à passer de chapeau en chapeau */
  relais(n, k, L) { return this.noter(`${n} trou${n > 1 ? 's' : ''}, de chapeau en chapeau`, 'saut', () => { for (let i = 0; i < n; i++) this.champi(k, 3.4, 4, L + 3.4 + (i === n - 1 ? .6 : 0)).trou(L); this.plat(7); }); }
  souffle(L, H) { return this.noter('Courant d’air', 'saut', () => { this.trace(3, t => .5 * t * t); this.nappe('souffle', c => c.arc(7, 1, L - 2, 1.6, H * .2).trou(L), 1); this.plat(8); }); }
  canon(vx, vy, kg = this.g) { return this.noter('Canon', 'saut', () => { this.plat(3); this.objets.push({ type: 'canon', x: this.x, y: this.y, l: 0, vx, vy }); this.plat(2.5); const D = this.vol(vx, vy, kg); this.envol(9, vx, vy, -2.5, 1.5, kg); this.trou(D * .74 - 2.5); this.plat(D * .26 + 12); }); }
  /* Ce qui bouge, toujours au même rythme pour tout le monde (ou() dans physique.js) */
  danger(d, nom) { return this.noter(nom, 'obstacle', () => { this.dangers.push({ x: this.x, y: this.y, ...d }); }); }
  pendule(L, A, w, f = 0, r = .55) { return this.danger({ type: 'pendule', L, A: Math.max(A, 1.25), w: Math.min(w * .7, L > 5 ? 1.08 : 1.35), f, r, h: L + r + .5 }, r > 1 ? 'Boulet géant' : 'Balancier'); }
  presse(T = 2.6, f = 0, r = .8) { return this.danger({ type: 'presse', T, f, r, H: 2.9 }, 'Presse'); }
  /* Quelque chose arrive par derrière, à k mètres par seconde. Mettre un point() juste avant. */
  fuite(genre, k, f) { const x0 = this.x + 2; f(this); this.fuites.push({ genre, k, x0, x1: this.x }); return this; }
  eboulis(T, f = 0, r = .5) { return this.danger({ type: 'chute', T, f, r, H: 9 + r * 4 }, 'Chute de pierres'); }
  boule(w, d, f = 0) { this.plat(d); this.danger({ type: 'boule', w: w * .55, d: d * .8, f, r: .42 }, 'Boule qui roule'); return this.plat(d); }
  /* Le terrain d'essai : chaque leçon a son coin (ecole.js), et ses modules de bois */
  zone(id) { this.zones.push({ id, x: this.x }); return this.point(); }
  planches(f) { const x0 = this.x; f(this); this.bois.push({ x0, x1: this.x }); return this; }
  point() { this.points.push(this.x + 1); return this; }          // ici, on est sûr de pouvoir reprendre son élan
  /* Lucioles : un rang au ras du sol derrière nous (dx < 0) ou devant, ou un arc au-dessus d'un saut */
  rang(n, dx = 0, haut = .9, ecart = 1.3) { for (let i = 0; i < n; i++) this.lucioles.push({ x: this.x + dx + i * ecart, haut }); return this; }
  arc(n, dx, L, h0, H) { const y = this.y; for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5; this.lucioles.push({ x: this.x + dx + t * L, y: y + h0 + H * 4 * t * (1 - t) }); } return this; }
  copain(dx = 0, haut = 1.1) { this.copains.push({ x: this.x + dx, haut }); return this; }
}

/* edition : à augmenter quand une route change vraiment, le classement repart alors de zéro
   (ajouter aussi la nouvelle dans JEU, compte/sync_firebase.js) */
const PARCOURS = [
  {
    id: 'foret', edition: 1, nom: 'La forêt du hibou', sous: 'Des sous-bois, des troncs et un ruisseau', niveau: 'Facile', duree: 95, graine: 11, decor: 'foret',
    faire: c => c.plat(22).rang(5, -4).pente(16, 1.6).pente(20, -2.4).plat(8).rang(5, -2).tronc(.16).plat(12).bosse(12, 1.2).plat(5)
      .copain(4).plat(8).pente(26, 4.5).plat(6).pente(30, -5.5).rang(6, 1).plat(9).arc(6, 5, 7, 1.5, .9).tremplin(6, 1.1, 2.6, .6).plat(10)
      .tronc(.2).plat(9).tronc(.2).plat(12).vagues(4, 7, .8).copain(3, 1.1).plat(12).pente(34, 6).rang(4, -2).plat(8).pente(18, -2.5).plat(6)
      .arc(5, -1, 5, 1.1, .8).ruisseau(3.2).plat(14).bosse(10, 1).rocher(.9, .28).plat(10).pente(30, -6).arc(7, 5, 9, 1.8, 1.3).copain(9.5, 3.1).tremplin(7, 1.5, 3.6, 1).plat(14)
      .pont(12).plat(8).pente(24, 3.8).plat(5).tronc(.2).plat(8).pente(26, -3).vagues(3, 8, 1).rang(6, 2).plat(14).copain(-2).ruisseau(3.4).plat(12).pente(20, 2).plat(16)
  },
  {
    id: 'cote', edition: 1, nom: 'La côte aux genêts', sous: 'Des falaises, du vent et des sauts au-dessus de l’eau', niveau: 'Moyen', duree: 110, graine: 27, decor: 'cote',
    faire: c => c.plat(20).rang(5, -3).pente(22, -3).vagues(3, 9, 1.2).plat(8).copain(2).plat(8).arc(6, 4, 8, 1.7, 1).tremplin(6.5, 1.4, 3.6, .8).plat(9).rocher(.9, .34).plat(9)
      .pente(32, 7).plat(5).rang(5, -2).pente(14, -2.5).pente(20, 4.5).copain(2).plat(8).pente(38, -10).arc(8, 5, 12, 2, 1.8).copain(11, 4.2).tremplin(7.5, 1.9, 5.2, 1.6).plat(16)
      .pont(16).plat(6).tronc(.2).plat(6).tronc(.22).plat(6).tronc(.2).plat(10).ruisseau(4.2).plat(10).arc(5, 0, 5, 1.1, .8).ruisseau(3.8).plat(12).pente(26, 5).plat(4).marches(4, 2.6, .24).plat(8).copain(-3)
      .pente(24, -5.5).vagues(5, 7.5, 1.1).rang(6, 3).plat(10).tremplin(6, 1.4, 4, .8).plat(8).tremplin(6.5, 1.6, 4.4, 1).copain(1, 1.1).plat(14).rocher(1, .36).plat(10).pente(30, 6.5).plat(6).pente(30, -5)
      .pont(14).rang(5, 1).plat(18)
  },
  {
    id: 'col', edition: 1, nom: 'Le col de la lune', sous: 'Ça grimpe, il neige, et la nuit tombe vite', niveau: 'Costaud', duree: 140, graine: 42, decor: 'col',
    faire: c => c.plat(20).rang(4, -3).pente(28, 6).plat(7).rocher(.9, .32).plat(7).pente(26, 7).plat(8).copain(-2).pente(14, -2.5).plat(4).tronc(.2).plat(8).pente(30, 9).rang(5, -2).plat(9)
      .marches(5, 2.8, .26).plat(8).pente(24, -5).arc(6, 5, 9, 1.9, 1.2).tremplin(7, 1.6, 4.4, 1).plat(10).copain(0).ruisseau(4).plat(10).pente(36, 11).plat(6).rang(5, -2).rocher(1, .36).plat(8).rocher(1, .36).plat(8)
      .pente(26, 8).plat(10).copain(-4).pont(18).plat(8).pente(20, 5).plat(12).rang(6, -4).pente(46, -15).arc(9, 5, 15, 2.3, 2.4).copain(13, 5.2).tremplin(8, 2.2, 6.2, 2.4).plat(12).vagues(5, 8, 1.3)
      .pente(34, -11).tremplin(7, 1.7, 5, 1.4).plat(8).tronc(.22).plat(8).rocher(1, .34).plat(10).pente(36, -9).rang(6, -8).plat(8).tremplin(6.5, 1.5, 4.6, 1).plat(12).copain(-1).pente(18, 2).plat(20)
  },
  {
    id: 'volcan', edition: 1, nom: 'La folie du dragon', sous: 'Un volcan, des loopings et des sauts de fou au-dessus de la lave', niveau: 'Ultra difficile', duree: 120, graine: 88, decor: 'volcan',
    faire: c => c.plat(18).point().rang(5, -6).pente(20, 3).plat(4).pente(26, -8).rang(5, -4).boucle(2.6).plat(5).copain(2, 1.1).plat(6).point().pente(22, 5).plat(4).pente(24, -7).arc(5, 8, 9, 2.8, 1.4).saut(8, 2.2, 8, .2, 4)
      .plat(7).tronc(.2).plat(9).lave(2.6).plat(9).lave(3).plat(10).copain(-5, 1.1).point().pente(30, 9).plat(6).rang(5, -6).pente(32, -13).boucle(2.9).plat(7).boucle(2.9).plat(8).copain(0, 1.1).plat(6).point()
      .pente(24, 6).plat(5).pente(28, -10).arc(7, 8, 11, 3.2, 1.6).copain(13.5, 5).saut(8.5, 2.3, 9.2, -.4, 5).plat(9).vagues(3, 8, 1.2).plat(6).point().pente(34, 12).plat(6).rang(6, -7).pente(38, -18).boucle(3.9).plat(10).point()
      .pente(20, 5).plat(4).pente(30, -13).arc(8, 8, 17, 3.8, 2.8).saut(9, 3.1, 15, -.6, 8).plat(6).copain(-2, 1.1).plat(8).rocher(1, .34).plat(10).lave(3).plat(10).point().pente(26, 9).plat(5).pente(34, -16).boucle(2.8).plat(6).boucle(3.4).plat(6)
      .arc(7, 7, 11, 2.9, 1.6).saut(8, 2, 8.4, -.3, 5).plat(24)
  }
];
/* Toutes les courses, dans l'ordre des chapitres */
const COURSE = CHAPITRES.flatMap((ch, i) => ch.routes.map(id => ({ ...[...PARCOURS, ...COURSES].find(p => p.id === id), chapitre: i })));

/* Pas une route non plus : le terrain d'essai. Pas de chrono, pas de classement, rien à gagner : on y apprend les touches et les figures. */
export const TERRAIN = { id: 'terrain', edition: 0, nom: 'Le terrain d’essai', sous: 'Des rampes, des bosses, un looping : apprends les touches, rate autant que tu veux', niveau: 'Pour apprendre', duree: 1e5, graine: 19, decor: 'terrain', gouffre: 'eau', clement: true,
  faire: c => c.plat(6).zone('rouler').plat(34)
    .zone('sauter').plat(12).tronc(.17).plat(11).tronc(.17).plat(11).tronc(.19).plat(8)
    .zone('roue').plat(78)
    .zone('tremplin').plat(12).planches(c => c.trace(3.6, t => 1.3 * t * t * (1.6 - .6 * t)).plat(3).pente(5.5, -1.3)).plat(15).planches(c => c.trace(3.8, t => 1.6 * t * t * (1.6 - .6 * t)).plat(3.4).pente(6.5, -1.6)).plat(16)
    .zone('salto').plat(8).pente(30, -9).plat(3).planches(c => c.trace(7.5, t => 3.5 * t * t * (1.5 - .5 * t)).trace(.4, t => -2 * t)).pente(34, -10).plat(20)
    .zone('boucle').plat(6).pente(22, -6).plat(3).boucle(2.6).plat(30)
    /* Le bike park, derrière les bases : six modules qui n'ont plus rien de raisonnable, et un défi dans chacun (DEFIS, ecole.js) */
    .zone('double').plat(10).monte(34, 16).plat(8).pente(36, -16).plat(4).geant(18, 11, 4.6, 0, 9, 10).plat(26)
    .zone('chapeaux').plat(12).champi(8).plat(17).champi(10).plat(22).relais(3, 8.2, 6.2).plat(24)
    .zone('canon').plat(10).canon(14, 13).plat(14).canon(20, 18).plat(26)
    .zone('triple').plat(8).geant(25, 14, 7, 0, 16, 16).plat(30)
    .zone('anneaux').plat(12).tapis(12).boucle(3.2).plat(6).anneau(7).anneau(11).plat(26)
    .zone('folie').plat(8).monte(44, 26, 15).plat(8).pente(76, -44).geant(37, 20, 10, -2, 28, 22).plat(44) };
/* Pas une route : le terrain plat où la bande s'installe (clairiere.js). Son décor change avec la saison. */
const CLAIRIERE = { edition: 0, nom: 'La clairière', duree: 100, graine: 5, faire: c => c.plat(66) };
export function construire(id) {
  const p = /^clairiere-\d$/.test(id) ? { ...CLAIRIERE, id, decor: id } : (id === 'terrain' ? TERRAIN : COURSE.find(q => q.id === id)) || duJour(id, hasard) || PARCOURS[0], c = new Chantier(), r = hasard(p.graine);
  c.gouffre = p.gouffre || 'lave'; c.g = p.gravite || 1; p.faire(c); if (!p.duree) { let haut = 0; for (let i = 1; i < c.h.length; i++) haut += Math.max(0, c.h[i] - c.h[i - 1]); p.duree = Math.round(((c.x + 6) / 7 + haut * .75) * (p.melange ? 1.18 : 1)); }   // course de la semaine : la nuit tombe selon la longueur et la grimpette
  const m = METEOS[p.ciel]; if (m) p.cond = { adherence: m.adherence || 1, frein: m.frein || 1, vent: m.vent || 0, kg: 0, effort: 1, reveil: 1, boosts: 0 };      // le temps qu'il fait, toujours le même sur cette route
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
  const vu = x => { for (const b of c.bois) if (x > b.x0 && x < b.x1) return Math.min(sol(x) - .1, sol(b.x0) + (sol(b.x1) - sol(b.x0)) * (x - b.x0) / (b.x1 - b.x0)); for (const o of c.objets) { if (o.type === 'boucle') continue; else if (o.type === 'pont') { const t = (x - o.x) / o.L; if (t > 0 && t < 1) return sol(x) - .12 - 2.6 * Math.sin(t * Math.PI) ** .5; } else if (Math.abs(x - o.x) < o.l / 2 + .06) return (sol(o.x - o.l / 2 - .1) + sol(o.x + o.l / 2 + .1)) / 2; } return sol(x); };
  return { ...p, faire: undefined, h, sol, vu, debut: -AVANT, bout: h.length * PAS - AVANT, depart: 2, fin, hasard: r, eaux: c.eaux, plan: c.plan, gouffres: c.gouffres, points: c.points, zones: c.zones, bois: c.bois, effets: c.effets, dangers: c.dangers, fuites: c.fuites.length ? c.fuites : null, objets: c.objets,
    lucioles: c.lucioles.map(l => ({ x: l.x, y: l.y === undefined ? sol(l.x) + l.haut : l.y })),
    copains: c.copains.map(q => ({ x: q.x, y: sol(q.x) + q.haut })) };
}
const fiche = ({ id, edition, nom, sous, niveau, duree, decor, chapitre }) => ({ id, edition, nom, sous, niveau, duree, decor, chapitre });
export const LISTE = COURSE.map(fiche), routeDeLaSemaine = id => fiche(duJour(id, hasard)), etape = routeDeLaSemaine;
