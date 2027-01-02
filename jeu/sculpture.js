/* Sculpter : on pose des volumes, ils fondent les uns dans les autres comme de la vraie matière, puis on en tire une peau lisse.
   Chaque volume est une distance (négative dedans) ; la peau est tirée par « surface nets » sur une grille de pas donné. */
import { T } from './formes.js';
const lisse = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export class Statue {
  constructor() { this.v = []; this.min = [9, 9, 9]; this.max = [-9, -9, -9]; }
  borner(p, r) { for (let i = 0; i < 3; i++) { this.min[i] = Math.min(this.min[i], p[i] - r); this.max[i] = Math.max(this.max[i], p[i] + r); } }
  /* k : sur quelle épaisseur le volume se fond dans les autres */
  boule(p, r, k = .04) { if (!Array.isArray(r)) r = [r, r, r]; for (let i = 0; i < 3; i++) { this.min[i] = Math.min(this.min[i], p[i] - r[i]); this.max[i] = Math.max(this.max[i], p[i] + r[i]); } this.v.push([0, ...p, ...r, k]); return this; }
  creux(p, r, k = .03) { if (!Array.isArray(r)) r = [r, r, r]; this.v.push([2, ...p, ...r, k]); return this; }
  tige(a, b, r1, r2 = r1, k = .04) { this.borner(a, r1); this.borner(b, r2); this.v.push([1, ...a, ...b, k, r1, r2]); return this; }
  ligne(pts, r, k = .03) { for (let i = 1; i < pts.length; i++) this.tige(pts[i - 1], pts[i], r, r, k); return this; }
  /* f(x, y, z) : plis, mèches, fourrure */
  relief(f, ampleur) { this.f = f; this.amp = ampleur; return this; }
  d(x, y, z) {
    let D = 9; for (const v of this.v) {
      let e; if (v[0] === 1) { const bx = v[4] - v[1], by = v[5] - v[2], bz = v[6] - v[3], px = x - v[1], py = y - v[2], pz = z - v[3], t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))), dx = px - bx * t, dy = py - by * t, dz = pz - bz * t; e = Math.sqrt(dx * dx + dy * dy + dz * dz) - v[8] - (v[9] - v[8]) * t; D = D === 9 ? e : lisse(D, e, v[7]); continue; }
      const px = (x - v[1]) / v[4], py = (y - v[2]) / v[5], pz = (z - v[3]) / v[6], a = Math.sqrt(px * px + py * py + pz * pz), qx = px / v[4], qy = py / v[5], qz = pz / v[6], b = Math.sqrt(qx * qx + qy * qy + qz * qz); e = b > 1e-6 ? a * (a - 1) / b : -Math.min(v[4], v[5], v[6]);
      D = v[0] === 2 ? -lisse(-D, e, v[7]) : D === 9 ? e : lisse(D, e, v[7]);
    }
    return this.f ? D + this.f(x, y, z) : D;
  }
  peau(pas = .02) {
    const m = pas * 1.5 + (this.amp || 0), o = this.min.map(a => a - m), n = this.max.map((a, i) => Math.ceil((a + m - o[i]) / pas) + 1), [X, Y, Z] = n, G = new Float32Array(X * Y * Z).fill(1), id = (i, j, k) => i + X * (j + Y * k), P = [], I = [], N = [], ou = new Int32Array(X * Y * Z).fill(-1), B = 4, loin = pas * B * .88 + .02 + (this.amp || 0);
    // De gros blocs d'abord : on ne calcule finement que près de la peau
    for (let K = 0; K < Z; K += B) for (let J = 0; J < Y; J += B) for (let H = 0; H < X; H += B) { const c = this.d(o[0] + (H + 1.5) * pas, o[1] + (J + 1.5) * pas, o[2] + (K + 1.5) * pas), vide = Math.abs(c) > loin * 1.6; for (let k = K; k < Math.min(Z, K + B); k++) for (let j = J; j < Math.min(Y, J + B); j++) for (let i = H; i < Math.min(X, H + B); i++) G[id(i, j, k)] = vide ? c : this.d(o[0] + i * pas, o[1] + j * pas, o[2] + k * pas); }
    const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
    const e = pas * .3; for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
      const c = []; let s = 0; for (let a = 0; a < 8; a++) { c.push(G[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))]); if (c[a] < 0) s++; } if (!s || s === 8) continue;
      let x = 0, y = 0, z = 0, q = 0; for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; q++; }
      x = o[0] + (i + x / q) * pas; y = o[1] + (j + y / q) * pas; z = o[2] + (k + z / q) * pas; let gx = this.d(x + e, y, z) - this.d(x - e, y, z), gy = this.d(x, y + e, z) - this.d(x, y - e, z), gz = this.d(x, y, z + e) - this.d(x, y, z - e); const g = Math.hypot(gx, gy, gz) || 1; gx /= g; gy /= g; gz /= g;
      ou[id(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(gx, gy, gz);
    }
    for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const a = G[id(i, j, k)] < 0; for (const [b, A, C] of [[G[id(i + 1, j, k)] < 0, [0, 1, 0], [0, 0, 1]], [G[id(i, j + 1, k)] < 0, [0, 0, 1], [1, 0, 0]], [G[id(i, j, k + 1)] < 0, [1, 0, 0], [0, 1, 0]]]) { if (a === b) continue; const f = (u, v) => ou[id(i - A[0] * u - C[0] * v, j - A[1] * u - C[1] * v, k - A[2] * u - C[2] * v)], p = f(1, 1), q = f(0, 1), r = f(0, 0), s = f(1, 0); if (Math.min(p, q, r, s) < 0) continue; if (a) I.push(p, q, r, p, r, s); else I.push(p, r, q, p, s, r); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
}
