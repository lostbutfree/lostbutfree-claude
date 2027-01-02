/* La vie du camp : chacun va à son poste, travaille, ramène ce qu'il a fait, et revient s'asseoir au feu quand le jour tombe.
   Rien ici ne change les règles (gestion.js) : on ne fait que montrer ce qu'elles disent. */
import { T, Pate, MAT } from './formes.js';
import { bouger, prendre, FOULEE } from './elfes.js';
/* ---------- Le chemin : une grille, et le plus court passage entre les cabanes ---------- */
const PAS = .4, X0 = -16.4, Z0 = -10, NX = 72, NZ = 40;
export class Sentiers {
  /* murs : [x0, z0, x1, z1] par rapport au feu ; lents : on y passe s'il le faut (le potager) */
  constructor(murs, lents = []) {
    this.c = new Float32Array(NX * NZ).fill(1); const pose = (l, v, m) => { for (const [a, b, c, d] of l) for (let j = Math.max(0, Math.ceil((b - m - Z0) / PAS)); j < NZ && Z0 + j * PAS <= d + m; j++) for (let i = Math.max(0, Math.ceil((a - m - X0) / PAS)); i < NX && X0 + i * PAS <= c + m; i++) this.c[j * NX + i] = v; }; pose(lents, 5, 0); pose(murs, 0, .24);
  }
  k(x, z) { return Math.max(0, Math.min(NZ - 1, Math.round((z - Z0) / PAS))) * NX + Math.max(0, Math.min(NX - 1, Math.round((x - X0) / PAS))); }
  /* L'endroit libre le plus proche */
  libre(k) { if (this.c[k]) return k; const i0 = k % NX, j0 = k / NX | 0; let m = k, D = 1e9; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) if (this.c[j * NX + i]) { const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < D) { D = d; m = j * NX + i; } } return m; }
  droit(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .2); for (let i = 1; i < n; i++) { const v = this.c[this.k(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)]; if (!v || v > 1) return false; } return true; }
  aller(de, a) {
    const s = this.libre(this.k(...de)), f = this.libre(this.k(...a)), D = new Float32Array(NX * NZ).fill(1e9), P = new Int32Array(NX * NZ).fill(-1), T = [[0, s]], fi = f % NX, fj = f / NX | 0; D[s] = 0;
    while (T.length) { let m = 0; for (let i = 1; i < T.length; i++) if (T[i][0] < T[m][0]) m = i; const [, k] = T[m]; T[m] = T[T.length - 1]; T.pop(); if (k === f) break; const i = k % NX, j = k / NX | 0;
      for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const I = i + x, J = j + y; if (!x && !y || I < 0 || J < 0 || I >= NX || J >= NZ) continue; const n = J * NX + I, v = this.c[n]; if (!v || x && y && (!this.c[k + x] || !this.c[k + y * NX])) continue; const d = D[k] + v * (x && y ? 1.414 : 1); if (d < D[n]) { D[n] = d; P[n] = k; T.push([d + Math.hypot(I - fi, J - fj), n]); } } }
    const l = []; for (let k = f; k >= 0; k = P[k]) l.unshift([X0 + k % NX * PAS, Z0 + (k / NX | 0) * PAS]); if (this.c[this.k(...a)]) l.push(a); const r = [de]; let i = 0; while (i < l.length) { let j = l.length - 1; while (j > i && !this.droit(r[r.length - 1], l[j])) j--; r.push(l[j]); i = j + 1; } return r.slice(1);
  }
}
/* La marmite sur son trépied, quand quelqu'un est à la cuisine */
export function marmite() { const p = new Pate(), F = '#26241f'; for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; p.barre([Math.cos(a) * .72, 0, Math.sin(a) * .72], [0, 1.45, 0], .025, '#4a3b2d', .02, 6); } p.barre([0, 1.42, 0], [0, .95, 0], .006, F, .006, 4).poser(new T.SphereGeometry(.24, 14, 9, 0, Math.PI * 2, Math.PI * .42, Math.PI * .58), F, [0, .8, 0]).poser(new T.CylinderGeometry(.238, .238, .03, 16), F, [0, .85, 0]).poser(new T.CylinderGeometry(.21, .21, .01, 14), '#7a5a34', [0, .855, 0]).poser(new T.TorusGeometry(.2, .008, 5, 14, Math.PI), F, [0, .86, 0]); return new T.Mesh(p.fin(), MAT); }

const entre = (a, b) => a + Math.random() * (b - a), virage = (de, a, k) => de + Math.atan2(Math.sin(a - de), Math.cos(a - de)) * k;
/* Un copain : où il est, ce qu'il fait, où il va ensuite */
export class Vivant {
  /* q : son corps (elfes.js) ; lieu() : sentiers et postes du moment */
  constructor(q, x, z, a) { this.q = q; this.x = x; this.z = z; this.a = a; this.pas = Math.random(); this.t = Math.random() * 9; this.v = 0; this.route = []; this.geste = 'debout'; this.attend = 0; this.vite = 1.02 + Math.random() * .22; this.but = null; }
  /* but : { x, z, a, geste, outil, dure } ; porte : ce qu'il tient en chemin */
  partir(but, S, porte = but.outil) { this.but = but; this.route = S.aller([this.x, this.z], [but.x, but.z]); this.porte = porte; }
  y_est(but) { this.route = []; this.but = but; this.x = but.x; this.z = but.z; this.a = but.a; this.attend = entre(.2, 1) * (but.dure || 9); this.saisir(but.outil); this.geste = but.geste; }
  saisir(o) { if (this.q.outil !== (o || null)) prendre(this.q, o || null); }
  /* Rend vrai quand il a fini ce qu'il faisait */
  avancer(dt) {
    this.t += dt; let geste = this.geste;
    if (this.route.length) {
      const [x, z] = this.route[0], dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz), but = Math.atan2(dx, dz), ecart = Math.abs(Math.atan2(Math.sin(but - this.a), Math.cos(but - this.a))), leve = this.q.de && this.q.geste === 'marche' && this.q.long > .5; if (this.geste !== 'marche') { this.geste = geste = 'marche'; this.saisir(this.porte); }
      const fin = this.route.length === 1 ? Math.min(1, d / .5 + .3) : 1; this.v += ((leve ? 0 : this.vite * fin * (ecart > 1.1 ? .25 : 1)) - this.v) * Math.min(1, dt * 6); this.a = virage(this.a, but, Math.min(1, dt * 7)); const s = Math.min(d, this.v * dt); if (d > 1e-4) { this.x += dx / d * s; this.z += dz / d * s; } this.pas += s / FOULEE; if (d - s < .05) { this.route.shift(); if (!this.route.length) { this.v = 0; this.attend = this.but.dure ? entre(.75, 1.25) * this.but.dure : 1e9; this.geste = geste = this.but.geste; this.saisir(this.but.outil); } }
    } else { if (this.but) this.a = virage(this.a, this.but.a, Math.min(1, dt * 5)); this.attend -= dt; }
    bouger(this.q, geste, geste === 'marche' ? this.pas : this.t, dt); return !this.route.length && this.attend <= 0;
  }
}

/* ---------- Les postes, par rapport au feu ---------- */
const vers = (x, z, X, Z) => Math.atan2(X - x, Z - z);
/* m : le métier ; i : le combientième à ce métier ; C : ce qui existe ({ a(b), lieu(b), arbres, rive, places }) ; n : l'étape */
export function etape(m, i, C, n) {
  const depot = (...l) => { for (const b of l) if (C.a(b)) { const [x, z] = C.lieu(b), p = { reserve: 1.15, fumoir: 1, bucher: 1.25, cabane: 1.7, four: 1.3 }[b]; return { x: x + (i % 2 ? .45 : -.25), z: z + p, a: Math.PI }; } return { x: 1.15 + i * .5, z: -1.25, a: vers(1.15, -1.25, 0, 0) }; }, pose = (d, outil) => ({ ...d, geste: 'debout', outil, dure: 1.6 });
  if (m === 'bois') { if (n % 2) return { but: pose(depot('bucher'), 'buche'), porte: 'buche' }; const A = C.arbres[(i + (n >> 1)) % C.arbres.length], s = A[0] < 0 ? -1 : 1, x = A[0] + s * .68, z = A[1] + .12 + (i > 2 ? .5 : 0); return { but: { x, z, a: vers(x, z, ...A), geste: 'manier', outil: 'hache', dure: 15 } }; }
  if (m === 'potager') { if (n % 4 === 3) return { but: pose(depot('reserve', 'fumoir', 'cabane'), 'panier'), porte: 'panier' }; const c = (i * 3 + n * 2 + (Math.random() * 2 | 0)) % 4, r = (i + n) % 2, [x, z] = C.places[c + r * 4]; return n % 4 === 2 ? { but: { x: x - .5, z: z + .95, a: 2.7, geste: 'cueille', outil: 'panier', dure: 9 }, porte: 'panier' } : { but: { x, z: z + .98, a: Math.PI - .25, geste: 'manier', outil: 'beche', dure: 12 } }; }
  if (m === 'peche') { if (n % 2) return { but: pose(depot('fumoir', 'reserve', 'cabane'), 'panier'), porte: 'panier' }; const [x, z, a] = C.rive[i % C.rive.length]; return { but: { x, z, a, geste: 'peche', outil: 'canne', dure: 26 } }; }
  if (m === 'cueillette') { if (n % 4 === 3) return { but: pose(depot('reserve', 'cabane'), 'panier'), porte: 'panier' }; const [x, z] = [[-11, .5], [-8.3, .9], [-13.6, .7], [-5.6, 1.1], [-14.4, -2.2], [-9.4, 4], [-13.8, 3]][(i * 3 + n + (Math.random() * 2 | 0)) % 7]; return { but: { x, z, a: entre(-1.2, 1.2), geste: 'cueille', outil: 'panier', dure: 9 } }; }
  if (m === 'cuisine') { if (n % 2) return { but: pose(depot('reserve', 'cabane', 'fumoir'), 'panier'), porte: 'panier' }; const s = i % 2 ? [-.55, -.75] : [.62, -.72]; return { but: { x: s[0], z: s[1], a: vers(...s, 0, 0), geste: 'remue', outil: 'louche', dure: 22 }, porte: n ? 'panier' : 'louche' }; }
  if (m === 'guet') { const R = [[-14, .2], [-9, -.4], [-4.7, -.9], [-4.6, -4.6], [-13.9, -3.4]], k = (n + i * 2) % R.length, [x, z] = R[k]; return { but: { x, z, a: [-1.2, .2, 1, 2.6, -2][k], geste: 'debout', outil: 'baton', dure: 4.5 } }; }
  if (m === 'artisan') { const [x, z] = C.a('atelier') ? C.lieu('atelier') : [2.4, 1.4]; if (n % 3 === 2 && (C.a('forge') || C.a('four'))) { const f = C.a('forge') ? 'forge' : 'four', [X, Z] = C.lieu(f); return { but: { x: X + (f === 'forge' ? -1.55 : 1.25), z: Z + .2, a: f === 'forge' ? 1.57 : -1.57, geste: 'martele', outil: 'marteau', dure: 9 } }; } return { but: { x: x - .35 + (i % 3) * .6, z: z - .62, a: 0, geste: 'martele', outil: 'marteau', dure: 20 } }; }
  return null;
}
/* Ce que fait celui qui joue quand il vient d'agir quelque part : il y va, puis revient s'asseoir */
export function ailleurs(id, C) {
  if (id === 'potager' || id === 'foret') return etape(id === 'foret' ? 'bois' : 'potager', 1 + (Math.random() * 2 | 0), C, 0).but; if (!C.a(id) || ['foyer', 'lanternes', 'guitare'].includes(id)) return null; const [x, z] = C.lieu(id); return { x, z: z + 1.5, a: Math.PI, geste: 'martele', outil: 'marteau', dure: 7 };
}
/* Les places autour du feu, en laissant celles qu'un bâtiment occupe */
const SIEGES = [[1.15, -1.75], [-2.1, -1.5], [1.95, -1.25], [-2.45, -.1], [-1.95, 1.05], [-.95, 1.75], [.1, 1.9], [2.15, 1.2], [-.35, -2.25], [-3.1, -1.05], [.9, 1.65]];
export const sieges = S => { const l = SIEGES.filter(([x, z]) => S.c[S.k(x, z)]); return (l.length > 8 ? l : SIEGES).map(([x, z]) => ({ x, z, a: vers(x, z, 0, 0), geste: 'sol', outil: null })); };
