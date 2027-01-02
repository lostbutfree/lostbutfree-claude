/* Arbres, fougères et buissons : des branches dessinées aiguille par aiguille au chargement, posées sur de vrais troncs. */
import { T, lueur } from './formes.js';
const C = c => new T.Color(c), N = 1024, M = N / 2;
export const RAMURE = lueur(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, alphaTest: .38, alphaToCoverage: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }), '.0022', true, { e: [1.6, .45, 1.6], c: [.25, .75, 0], f: .9, b: .05 });
/* Quatre dessins : branche de sapin, rameau de feuilles, fougère, brindilles nues. Un carré blanc dans le coin sert à l'écorce. */
function planche() {
  const k = document.createElement('canvas'); k.width = k.height = N; const x = k.getContext('2d', { willReadFrequently: true }); let g = 7; const r = () => (g = g * 16807 % 2147483647) / 2147483647, gris = (a, b) => { const v = a + r() * (b - a) | 0; return `rgb(${v},${v},${v})`; }; x.lineCap = 'round';
  const trait = (a, b, c, d, w, t) => { x.lineWidth = w; x.strokeStyle = t; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  const aiguilles = (a, b, c, d, L) => { const l = Math.hypot(c - a, d - b), q = Math.atan2(d - b, c - a); trait(a, b, c, d, 3, '#5a5a5a'); for (let i = 0; i < l / 1.5; i++) { const t = r(), X = a + (c - a) * t, Y = b + (d - b) * t, s = r() < .5 ? -1 : 1, w = q + s * (.35 + r() * .75), m = L * (.6 + r() * .5) * (1 - t * .35); trait(X, Y, X + Math.cos(w) * m, Y + Math.sin(w) * m, 1.7, gris(95, 250)); } };
  // La branche de sapin : la base en bas, la pointe en haut
  x.save(); x.beginPath(); x.rect(0, 0, M, M); x.clip(); aiguilles(M / 2, M - 4, M / 2, 30, 24); for (let i = 0; i < 17; i++) { const t = .04 + i / 18, Y = M - 8 - t * (M - 50); for (const s of [-1, 1]) { const l = (1 - t) * 205 * (.75 + r() * .4) + 22, a = .5 + r() * .25; aiguilles(M / 2, Y, M / 2 + s * Math.cos(a) * l, Y - Math.sin(a) * l, 19); } } x.restore();
  const feuille = (X, Y, a, l, w, t) => { x.fillStyle = t; x.beginPath(); x.moveTo(X, Y); const c = Math.cos(a), s = Math.sin(a), p = (u, v) => [X + c * u - s * v, Y + s * u + c * v]; x.quadraticCurveTo(...p(l * .4, w), ...p(l, 0)); x.quadraticCurveTo(...p(l * .4, -w), X, Y); x.fill(); };
  // Rameau de feuilles, et le même sans feuilles
  const rameau = (ox, oy, nu) => { x.save(); x.beginPath(); x.rect(ox + 2, oy + 2, M - 4, M - 4); x.clip(); const b = (X, Y, a, l, w, n) => { const c = X + Math.cos(a) * l, d = Y + Math.sin(a) * l; trait(X, Y, c, d, w, gris(70, 110)); if (!nu && n < 3) for (let i = 0; i < 9; i++) { const t = r(); feuille(X + (c - X) * t, Y + (d - Y) * t, a + (r() - .5) * 2.8, 20 + r() * 17, 7 + r() * 4, gris(110, 250)); } if (n) for (let i = 0; i < 3; i++) { const t = .45 + i * .27; b(X + (c - X) * t, Y + (d - Y) * t, a + (i === 2 ? (r() - .5) * .5 : (i ? 1 : -1) * (.45 + r() * .45)), l * (.56 + r() * .16), w * .6, n - 1); } }; b(ox + M / 2, oy + M - 6, -Math.PI / 2, M * .36, nu ? 7 : 6, nu ? 5 : 4); x.restore(); }; rameau(M, 0, false); rameau(M, M, true);
  // La fougère
  x.save(); x.beginPath(); x.rect(0, M, M, M); x.clip(); trait(M / 2, N - 4, M / 2, M + 16, 4, '#777'); for (let i = 0; i < 30; i++) { const t = i / 30, Y = N - 30 - t * (M - 56), L = Math.sin(Math.min(1, t * 3 + .35) * 1.57) * (1 - t) * 215 + 8; for (const s of [-1, 1]) { const a = -.22 - r() * .12, X1 = M / 2 + s * Math.cos(a) * L, Y1 = Y + Math.sin(a) * L; trait(M / 2, Y, X1, Y1, 2, '#888'); for (let j = 2; j < L / 7; j++) { const u = j * 7 / L, l = 15 * (1 - u * .7); for (const q of [-1, 1]) feuille(M / 2 + (X1 - M / 2) * u, Y + (Y1 - Y) * u, (s > 0 ? 0 : Math.PI) + q * 1.15 * s, l, 3.4, gris(120, 245)); } } } x.restore();
  x.fillStyle = '#fff'; x.fillRect(N - 40, 0, 40, 40);
  const I = x.getImageData(0, 0, N, N).data; for (let i = 0; i < I.length; i += 4) if (I[i + 3] < 8) { I[i] = I[i + 1] = I[i + 2] = 150; }      // sans quoi un liseré noir entoure chaque aiguille
  const t = new T.DataTexture(new Uint8Array(I.buffer), N, N); t.colorSpace = T.SRGBColorSpace; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const COIN = [[0, 0], [.5, 0], [0, .5], [.5, .5]];
class Plant {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  pt(p, n, c, u, v) { this.p.push(...p); this.n.push(...n); this.c.push(c.r, c.g, c.b, 1); this.u.push(u, v); return this.p.length / 3 - 1; }
  /* Une branche plate en deux plis. a : départ, d : direction au sol, l : longueur, chute : de combien elle tombe */
  branche(cell, a, d, l, w, monte, chute, c0, c1, roule = 0) {
    const [U, V] = COIN[cell], cx = Math.cos(d), cz = Math.sin(d), t = [-cz * Math.cos(roule), Math.sin(roule), cx * Math.cos(roule)], n = [cx * .45, .85, cz * .45], P = [0, .5, 1].map(k => [a[0] + cx * l * k, a[1] + monte * l * k - chute * l * k * k, a[2] + cz * l * k]), id = [];
    P.forEach((q, k) => { const c = C(0).copy(c0).lerp(c1, k / 2); for (const s of [-1, 1]) id.push(this.pt([q[0] + t[0] * s * w / 2, q[1] + t[1] * s * w / 2, q[2] + t[2] * s * w / 2], n, c, U + .25 + s * .245, V + .495 - k * .245)); });
    for (const k of [0, 2]) this.i.push(id[k], id[k + 1], id[k + 2], id[k + 1], id[k + 3], id[k + 2]);
  }
  tige(a, b, r0, r1, c, s = 6) {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), e = new T.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), f = d.clone().cross(e), q = this.p.length / 3;
    for (let i = 0; i <= s; i++) { const w = i / s * 6.2832, x = Math.cos(w), y = Math.sin(w), n = [e.x * x + f.x * y, e.y * x + f.y * y, e.z * x + f.z * y]; this.pt(a.map((v, k) => v + n[k] * r0), n, c, .99, .01); this.pt(b.map((v, k) => v + n[k] * r1), n, c, .99, .01); }
    for (let i = 0; i < s; i++) { const k = q + i * 2; this.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  fin() { if (!RAMURE.map) { RAMURE.map = planche(); RAMURE.needsUpdate = true; } const g = new T.BufferGeometry(); for (const [n, l, t] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 4], ['uv', this.u, 2]]) g.setAttribute(n, new T.Float32BufferAttribute(l, t)); g.setIndex(this.i); return g; }
}
const NEIGE = C('#dfe5ea');
export function sapin(r, { h = 6, teintes, neige, loin }) {
  const p = new Plant(), b = C('#51443a'), t0 = C(teintes[0]), t1 = C(teintes[1]), n = loin ? 11 : 21, px = (r() - .5) * .25, lx = y => px * (y / h) ** 2;
  for (let k = 0; k < 3; k++) { const a = k / 3 * h, c = (k + 1) / 3 * h; p.tige([lx(a), a - .1, 0], [lx(c), c - .1, 0], .022 * h * (1 - k / 3.1) + .012, .022 * h * (1 - (k + 1) / 3.1) + .01, b, 7); }
  for (let k = 0; k < 7 && !loin; k++) { const a = r() * 6.3, y = h * (.08 + r() * .2), l = .15 + r() * .5; p.tige([lx(y), y, 0], [lx(y) + Math.cos(a) * l, y - .04, Math.sin(a) * l], .016, .006, b, 3); }      // le bois mort du bas
  for (let i = 0; i < n; i++) { const t = (i + r() * .5) / n, y = h * (.15 + t * .84), m = loin ? 5 : 6; for (let k = 0; k < m; k++) { const a = (k + r() * .8) / m * 6.283 + i * 2.4, l = ((1 - t) ** .8 * .26 * h + .14) * (.7 + r() * .45), v = .72 + r() * .45, c1 = C(0).copy(t0).lerp(t1, r()).multiplyScalar(v); if (neige) c1.lerp(NEIGE, .35 + r() * .55); p.branche(0, [lx(y), y, 0], a, l, l * (loin ? 1.25 : .95), .1 + t * .55, .42, C(0).copy(t0).multiplyScalar(.28), c1, (r() - .5) * .9); } }
  p.branche(0, [px, h * .93, 0], 0, .01, .4, 60, 0, t0, t1); return p.fin();
}
/* nu : sans une feuille. tordu : plus noueux */
export function feuillu(r, { h = 6, teintes, neige, loin, nu, tordu = 0, ecorce = '#5b5148' }) {
  const p = new Plant(), b = C(ecorce), t0 = C((teintes || ['#333'])[0]), t1 = C((teintes || ['#333'])[1]);
  const pousse = (a, d, l, e, n) => {
    const q = d.clone().add(new T.Vector3((r() - .5) * (.3 + tordu), .1, (r() - .5) * (.3 + tordu))).normalize(), m = a.clone().addScaledVector(d, l * .5), f = m.clone().addScaledVector(q, l * .5); p.tige(a.toArray(), m.toArray(), e, e * .84, b, n > 2 ? 7 : 4); p.tige(m.toArray(), f.toArray(), e * .84, e * .66, b, n > 2 ? 7 : 4);
    if (n < 3) for (let i = 0; i < (loin ? 2 : nu ? 2 : 4); i++) { const w = r() * 6.3, o = a.clone().lerp(f, .3 + r() * .7), L = h * (.13 + r() * .08) * (loin ? 1.5 : 1), c = nu ? C(0).copy(b).multiplyScalar(1.1) : C(0).copy(t0).lerp(t1, r()).multiplyScalar(.75 + r() * .45); if (neige) c.lerp(NEIGE, .5); p.branche(nu ? 3 : 1, o.toArray(), w, L, L * .95, .55 + r() * .5, .5, C(0).copy(c).multiplyScalar(.5), c, (r() - .5) * 1.8); }
    if (n) for (let i = 0; i < (n > 3 ? 3 : 2); i++) { const w = r() * 6.3 + i * 2.4, o = .45 + r() * .4; pousse(f, q.clone().multiplyScalar(Math.cos(o)).add(new T.Vector3(Math.cos(w) * Math.sin(o), .12, Math.sin(w) * Math.sin(o))).normalize(), l * (.62 + r() * .18), e * .62, n - 1); }
  };
  pousse(new T.Vector3(0, -.1, 0), new T.Vector3((r() - .5) * .16, 1, (r() - .5) * .16).normalize(), h * .36, h * .026, 4 - !!loin); return p.fin();
}
export function fougere(r, c0, c1) { const p = new Plant(); for (let i = 0; i < 9; i++) { const l = .55 + r() * .4, c = C(c0).lerp(C(c1), r()); p.branche(2, [(r() - .5) * .08, 0, (r() - .5) * .08], i / 9 * 6.3 + r() * .5, l, l * .62, .95 + r() * .4, 1, C(0).copy(c).multiplyScalar(.45), c, (r() - .5) * .5); } return p.fin(); }
export function buisson(r, { teintes, neige, nu }) { const p = new Plant(), t0 = C(teintes[0]), t1 = C(teintes[1]); for (let i = 0; i < 34; i++) { const a = r() * 6.3, d = r() * .4, y = r() * .42, l = .22 + r() * .3, c = C(0).copy(t0).lerp(t1, r()).multiplyScalar(.7 + r() * .5); if (neige) c.lerp(NEIGE, .5); p.branche(nu || i % 5 === 0 ? 3 : 1, [Math.cos(a) * d, y, Math.sin(a) * d], a, l, l * .9, .5 + r() * 1.1, .5, C(0).copy(c).multiplyScalar(.35), c, (r() - .5) * 1.6); } return p.fin(); }
