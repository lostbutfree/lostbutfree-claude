/* La nature et les bruits du vélo, calculés un par un : aucun enregistrement, rien à télécharger.
   Chaque voix rend un ou deux canaux à 32 kHz. Le calcul se fait dans un fil à part (voix.js), jamais pendant une image du jeu. */
export const HZ = 32000;
const P2 = Math.PI * 2;
/* Un hasard qui se répète : une voix est toujours la même d'une visite à l'autre */
export function hasard(g) { return () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const vide = s => new Float32Array(Math.round(s * HZ));
/* Un filtre à deux pôles : bas, haut ou bande */
function filtre(genre, f, q = .707) {
  const w = P2 * Math.min(f, HZ * .45) / HZ, c = Math.cos(w), a = Math.sin(w) / (2 * q), n = 1 + a; let b0, b1, b2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  if (genre === 'bas') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (genre === 'haut') { b1 = -1 - c; b0 = b2 = -b1 / 2; } else { b0 = a; b1 = 0; b2 = -a; }
  return x => { const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - a) * y2) / n; x2 = x1; x1 = x; y2 = y1; return y1 = y; };
}
/* Bruit rose : celui de l'eau et du vent, plus doux qu'un souffle de radio */
function rose(r) { let a = 0, b = 0, c = 0; return () => { const w = r() * 2 - 1; a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; return (a + b + c + w * .1848) * .16; }; }
function norme(d, v = .9) { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m) for (let i = 0; i < d.length; i++) d[i] *= v / m; return d; }
/* Une boucle sans couture : la fin se fond dans le début */
function boucle(d, s = .6) { const n = Math.round(s * HZ), L = d.length - n, o = d.slice(0, L); for (let i = 0; i < n; i++) { const k = i / n; o[i] = d[i] * Math.sin(k * Math.PI / 2) + d[L + i] * Math.cos(k * Math.PI / 2); } return o; }
const passe = (d, ...F) => { for (const f of F) for (let i = 0; i < d.length; i++) d[i] = f(d[i]); return d; };
/* Un sifflement : des points [temps, hauteur, force] reliés en douceur. h = harmoniques, trem = battement d'ailes dans la voix */
function siffle(d, t0, pts, { h = [1, .12, .03], a = .5, air = .02, trem = 0, prof = 0, vib = 0, large = 0, r }) {
  const fin = pts[pts.length - 1][0], n = Math.round(fin * HZ), o = Math.round(t0 * HZ); let ph = r() * P2, k = 0, derive = 0;
  for (let i = 0; i < n && o + i < d.length; i++) {
    const t = i / HZ; while (k < pts.length - 2 && t > pts[k + 1][0]) k++; const p = pts[k], q = pts[k + 1], u = Math.max(0, Math.min(1, (t - p[0]) / (q[0] - p[0]))), s = u * u * (3 - 2 * u);
    derive += (r() - .5) * .0016 - derive * .004; const f = (p[1] + (q[1] - p[1]) * s) * (1 + derive + (vib ? large * Math.sin(P2 * vib * t) : 0)), v = (p[2] + (q[2] - p[2]) * s) * a * (trem ? 1 - prof * (.5 - .5 * Math.cos(P2 * trem * t)) : 1);
    ph += P2 * f / HZ; let x = 0; for (let j = 0; j < h.length; j++) if (f * (j + 1) < HZ * .45) x += h[j] * Math.sin(ph * (j + 1)); d[o + i] += v * (x + (r() - .5) * air);
  }
}
/* Des résonances frappées : bois, métal, cloche, goutte. M = [hauteur, force, durée] */
function frappe(d, t0, M, a = 1) { const o = Math.round(t0 * HZ); for (const [f, v, s] of M) { const n = Math.min(d.length - o, Math.round(s * 5 * HZ)), w = P2 * f / HZ, k = Math.exp(-1 / (s * HZ)); let e = a * v; for (let i = 0; i < n; i++) { d[o + i] += e * Math.sin(w * i) * Math.min(1, i / 24); e *= k; } } }
function grain(d, t0, s, a, r, f) { const o = Math.round(t0 * HZ), n = Math.round(s * 6 * HZ), k = Math.exp(-1 / (s * HZ)); let e = a; for (let i = 0; i < n && o + i < d.length; i++) { d[o + i] += f((r() * 2 - 1) * e) * Math.min(1, i / 8); e *= k; } }

/* ---------- Oiseaux ---------- */
const note = (d, t, s, f0, f1, v, o) => siffle(d, t, [[0, f0, 0], [s * .18, f0 + (f1 - f0) * .2, v], [s * .7, f0 + (f1 - f0) * .75, v * .85], [s, f1, 0]], o);
const OISEAUX = {
  mesange(r) { const d = vide(2.3), n = 4 + (r() * 3 | 0), A = 4300 + r() * 500, B = A * .74; for (let i = 0; i < n; i++) { const t = .03 + i * .34; note(d, t, .13, A * 1.03, A, .9, { r, h: [1, .06] }); note(d, t + .155, .15, B, B * .98, .75, { r, h: [1, .08] }); } return d; },
  merle(r) {
    const d = vide(3), G = [1750, 1980, 2230, 2480, 2640, 2960]; let t = .04; const n = 4 + (r() * 3 | 0);
    for (let i = 0; i < n && t < 1.9; i++) { const f = G[r() * G.length | 0], g = G[r() * G.length | 0], s = .13 + r() * .22; siffle(d, t, [[0, f * .96, 0], [.03, f, .9], [s * .55, (f + g) / 2, .8], [s * .9, g, .85], [s + .03, g * .97, 0]], { r, h: [1, .1, .05], vib: r() < .4 ? 22 : 0, large: .018 }); t += s + .03 + r() * .1; }
    for (let i = 0, k = 5 + r() * 5 | 0; i < k; i++) note(d, t + i * .055, .045, 4200 + r() * 2400, 3600 + r() * 2600, .22, { r, h: [1, .2] }); return d;
  },
  pinson(r) { const d = vide(2.5); let t = .03; for (const [n, f, s, e] of [[5, 5000, .07, .15], [6, 4100, .06, .115], [7, 3300, .05, .085]]) for (let i = 0; i < n; i++) { const k = .92 + r() * .1; note(d, t, s, f * 1.18 * k, f * .78 * k, .5 + t * .25, { r, h: [1, .08] }); t += e * (.96 + r() * .08); } note(d, t, .09, 2700, 4800, .9, { r }); note(d, t + .1, .2, 5200, 2400, .8, { r, h: [1, .1] }); return d; },
  rougegorge(r) { const d = vide(2.9); let t = .03; for (let i = 0; i < 4; i++) { const f = 3400 + r() * 2900, n = 3 + r() * 7 | 0; if (r() < .5) { for (let j = 0; j < n; j++) { note(d, t, .04, f * 1.12, f * .9, .5, { r, h: [1, .05] }); t += .052; } } else { const s = .2 + r() * .25, g = 2700 + r() * 3200; siffle(d, t, [[0, f, 0], [.03, f, .55], [s * .6, g, .5], [s, g * 1.1, 0]], { r, h: [1, .05], trem: 32, prof: .5 }); t += s; } t += .03 + r() * .09; } return d; },
  coucou(r) { const d = vide(1.3), f = 655 + r() * 30; note(d, .03, .2, f * 1.02, f, .9, { r, h: [1, .1, .05], air: .06 }); note(d, .33, .34, f * .8, f * .775, .85, { r, h: [1, .08, .04], air: .06 }); return d; },
  ramier(r) { const d = vide(3.2), f = 455 + r() * 30; let t = .05; for (const [s, k, v, e] of [[.22, .96, .6, .32], [.5, 1.04, 1, .62], [.38, 1, .8, .52], [.18, .95, .6, .26], [.24, .97, .6, .4]]) { siffle(d, t, [[0, f * k * .94, 0], [s * .3, f * k, v], [s * .7, f * k, v * .9], [s, f * k * .95, 0]], { r, h: [1, .22, .07], air: .1, trem: 27, prof: .18 }); t += e; } return passe(d, filtre('bas', 1300)); },
  alouette(r) { const d = vide(4.2); let t = .05; while (t < 3.9) { const f = 3000 + r() * 2900, n = 2 + r() * 5 | 0, s = .035 + r() * .05, g = .8 + r() * .45; for (let j = 0; j < n && t < 4; j++) { note(d, t, s, f, f * g, .5 * Math.min(1, t * 2, (4.15 - t) * 2), { r, h: [1, .05] }); t += s + .012 + r() * .01; } t += .01 + r() * .035; } return d; },
  buse(r) { const d = vide(1.6), f = 2650 + r() * 250; siffle(d, .04, [[0, f * .85, 0], [.09, f, .9], [.35, f * .97, .8], [.85, f * .74, .5], [1.15, f * .68, 0]], { r, h: [1, .35, .2, .08], air: .25, trem: 74, prof: .25 }); return d; },
  /* La corneille : une corde rauque dans une gorge, deux à quatre fois */
  corneille(r) {
    const d = vide(2.3), n = 2 + (r() * 3 | 0), F = 500 + r() * 60; let ph = 0, jit = 0;
    for (let c = 0; c < n; c++) { const o = Math.round((.04 + c * .5) * HZ), L = Math.round((.26 + r() * .05) * HZ); for (let i = 0; i < L; i++) { const u = i / L; jit += (r() - .5) * .09 - jit * .03; ph += F * (1.06 - .2 * u * u + jit * .22) / HZ; ph %= 1; const e = Math.sin(Math.PI * Math.pow(u, .6)) ** .8; d[o + i] += e * ((1 - 2 * ph) * .6 + (r() * 2 - 1) * .5 * (.5 + .5 * (ph < .4 ? 1 : 0))); } }
    const a = filtre('bande', 1250, 2.2), b = filtre('bande', 1900, 3), e = filtre('bande', 3100, 3); for (let i = 0; i < d.length; i++) d[i] = a(d[i]) + b(d[i]) * .7 + e(d[i]) * .25; return d;
  },
  mouette(r) { const d = vide(3), n = 3 + (r() * 3 | 0); let t = .04; for (let i = 0; i < n; i++) { const f = 1150 + r() * 160 - i * 35, s = i ? .3 : .55; siffle(d, t, [[0, f * .8, 0], [.05, f * 1.15, .8], [s * .5, f * 1.22, .9], [s, f * .82, 0]], { r, h: [.7, 1, .6, .35, .2], air: .25, trem: 92, prof: .22 }); t += s + .1; } return d; },
  /* La hulotte : un appel, un silence, puis la longue note qui tremble */
  hulotte(r) { const d = vide(4.6), f = 790 + r() * 60; siffle(d, .05, [[0, f * .9, 0], [.15, f, .8], [.6, f * .97, .7], [.85, f * .86, 0]], { r, h: [1, .07, .03], air: .05 }); note(d, 2.1, .1, f * .84, f * .86, .35, { r, h: [1, .05] }); siffle(d, 2.5, [[0, f * .86, 0], [.25, f * .96, .7], [.7, f, .9], [1.5, f * .96, .7], [1.95, f * .86, 0]], { r, h: [1, .07, .03], air: .05, trem: 13, prof: .55 }); return d; },
  loup(r) { const d = vide(5.4), f = 330 + r() * 50; siffle(d, .05, [[0, f * .8, 0], [.5, f * 1.5, .6], [1.1, f * 1.72, .9], [3, f * 1.64, .85], [4, f * 1.35, .6], [5.1, f * .9, 0]], { r, h: [1, .4, .2, .08], air: .05, vib: 4.2, large: .009 }); return d; },
};

/* ---------- Mares, prés, nuits ---------- */
/* Une grenouille : un paquet d'impulsions dans deux résonances */
function coasse(d, t, n, e, f, g, a, r) { for (let i = 0; i < n; i++) { const v = a * Math.min(1, .35 + i / 3) * (i > n - 2 ? .6 : 1) * (.85 + r() * .3); frappe(d, t + i * e * (.97 + r() * .06), [[f, v, .004], [f * 1.9, v * .3, .0025], [g, v * .55, .0028]]); } }
const MARE = {
  rainette(r) { const d = vide(3.6), n = 7 + (r() * 6 | 0), f = 880 + r() * 160; for (let i = 0; i < n; i++) coasse(d, .03 + i * .26, 8, .0085, f, f * 2.6, .7 * Math.min(1, .4 + i * .2), r); return d; },
  verte(r) { const d = vide(2), f = 620 + r() * 140, n = 15 + r() * 9 | 0; let t = .03; for (let i = 0; i < n; i++) { const k = Math.sin(Math.PI * (i + 1) / (n + 1)); coasse(d, t, 4, .006, f * (1 + .25 * k), f * 2.5, .35 + .55 * k, r); t += .062 - .012 * k; } return d; },
  /* L'alyte : une petite note de flûte, toute seule dans la nuit */
  alyte(r) { const d = vide(.7); note(d, .02, .17, 1280 + r() * 120, 1270 + r() * 120, .9, { r, h: [1, .03], air: .01 }); return d; },
  goutte(r) { const d = vide(1), f = 700 + r() * 900; siffle(d, .01, [[0, f, .9], [.02, f * 1.25, .6], [.09, f * 1.6, 0]], { r, h: [1, .1], air: 0 }); frappe(d, .008, [[f * 2.7, .25, .012]]); if (r() < .5) siffle(d, .16 + r() * .1, [[0, f * 1.4, .3], [.06, f * 2, 0]], { r, h: [1], air: 0 }); return d; },
};
/* Le chœur de la mare : cinq voix, chacune à son rythme */
function choeur(r) { return [0, 1].map(c => { const d = vide(12.6), q = hasard(77 + c * 9); for (let k = 0; k < 4; k++) { const f = 800 + q() * 260, v = .15 + q() * .4; let t = q() * 2; while (t < 11.5) { const n = 4 + q() * 9 | 0; for (let i = 0; i < n && t < 12; i++) { coasse(d, t, 7, .0085, f, f * 2.6, v, q); t += .24 + k * .013; } t += .7 + q() * 2.6; } } return boucle(d); }); }
/* Les grillons : trois stridulations par seconde, aucun n'est tout à fait d'accord avec l'autre */
function grillons() { return [0, 1].map(c => { const d = vide(9.6), q = hasard(31 + c * 7); for (let k = 0; k < 3; k++) { const f = 4200 + k * 260 + q() * 200, v = [.5, .26, .14][k], e = .31 + k * .043 + q() * .02; for (let t = q() * .3; t < 9.4; t += e * (.97 + q() * .06)) { if (q() < .06) { t += .6 + q(); continue; } for (let i = 0; i < 3; i++) siffle(d, t + i * .032, [[0, f * .99, 0], [.007, f, v], [.015, f * .995, v * .8], [.024, f * .985, 0]], { r: q, h: [1], air: .03 }); } } return boucle(d); }); }
/* Les sauterelles des blés : un frottement sec, en vagues */
function sauterelles() { return [0, 1].map(c => { const d = vide(8.6), q = hasard(57 + c), F = filtre('bande', 8200, 2.4), G = filtre('bande', 6100, 4); for (let i = 0; i < d.length; i++) { const t = i / HZ, a = Math.max(0, Math.sin(P2 * (t * .23 + c * .4))) ** .5, b = Math.max(0, Math.sin(P2 * (t * .31 + .3 + c * .2))), w = q() * 2 - 1, p = (t * 17) % 1; d[i] = F(w) * a * (p < .6 ? 1 : .15) + G(w) * .7 * b * ((t * 41) % 1 < .5 ? 1 : .2); } return boucle(d); }); }

/* ---------- Eau, vent, feu ---------- */
/* Le ruisseau : des centaines de bulles qui chantent sur un fond d'eau */
function ruisseau() {
  return [0, 1].map(c => { const d = vide(8.6), q = hasard(5 + c * 3), N = rose(q), b = filtre('bande', 900, .5), h = filtre('haut', 1900); for (let i = 0; i < d.length; i++) { const x = N(), t = i / HZ; d[i] = (b(x) * .55 + h(x) * .2) * (.85 + .15 * Math.sin(P2 * t * .37 + c)); }
    for (let i = 0; i < 620; i++) { const f = 380 * Math.pow(6, q() ** 1.2), s = .01 + q() * .045, v = .03 + .2 * q() ** 3; siffle(d, q() * 8.4, [[0, f, 0], [s * .15, f * 1.02, v], [s, f * (1.1 + q() * .5), 0]], { r: q, h: [1], air: 0, a: 1 }); } return boucle(d); });
}
function vent(grave) { return [0, 1].map(c => { const d = vide(10.8), q = hasard(91 + c + (grave ? 40 : 0)), N = rose(q); for (let i = 0; i < d.length; i++) d[i] = N(); return boucle(grave ? passe(d, filtre('bas', 420), filtre('haut', 45)) : passe(d, filtre('haut', 1100, .5), filtre('bas', 6500)), .8); }); }
function mer() { return [0, 1].map(c => { const d = vide(18.8), q = hasard(61), z = hasard(8 + c), N = rose(z), b = filtre('bas', 520), m = filtre('bande', 1100, .5), h = filtre('haut', 2600); const V = [[0, 1], [6.1, .75], [11.8, .9], [18, 1]].map(([t, v]) => [t + q() * .2, v]); for (let i = 0; i < d.length; i++) { const t = i / HZ - c * .25, x = N(); let a = 0, e = 0; for (const [u, v] of V) { const s = t - u; if (s > -2.6 && s < 0) a += v * (1 + s / 2.6) ** 2; else if (s >= 0) { a += v * Math.exp(-s / 1.1); e += v * Math.min(1, s * 5) * Math.exp(-s / 1.9); } } d[i] = b(x) * (.35 + a * 1.1) + m(x) * (.08 + a * .5) + h(x) * (.03 + e * .5); } return boucle(d, .8); }); }
function pluie() { return [0, 1].map(c => { const d = vide(6.6), q = hasard(15 + c), N = rose(q), h = filtre('haut', 1300, .5); for (let i = 0; i < d.length; i++) d[i] = h(N()) * .5; for (let i = 0; i < 900; i++) { const f = 900 + q() * 3600; frappe(d, q() * 6.4, [[f, .05 + .22 * q() ** 4, .002 + q() * .004]]); } return boucle(d); }); }
/* Le feu : un souffle bas qui bat, et des craquements de toutes les tailles */
function feu() { return [0, 1].map(c => { const d = vide(8.6), q = hasard(23 + c), N = rose(q), b = filtre('bas', 240), m = filtre('bande', 650, .6); let e = .5; for (let i = 0; i < d.length; i++) { if (i % 800 === 0) e += (q() - e) * .25; const x = N(); d[i] = b(x) * (.5 + e * .9) + m(x) * .14 * e; } for (let i = 0; i < 190; i++) { const k = q() ** 5, F = filtre('bande', 900 + q() * 3800, 1 + q() * 2); grain(d, q() * 8.4, .0008 + k * .006, .35 + k * 2.2, q, F); } return boucle(d); }); }
/* Le ventre de la terre : volcan, forge, vide */
function gronde() { return [0, 1].map(c => { const d = vide(9.6), q = hasard(44 + c), N = rose(q), b = filtre('bas', 95), h = filtre('bande', 210, 1.2); for (let i = 0; i < d.length; i++) { const t = i / HZ, x = N(); d[i] = b(x) * (1.1 + .5 * Math.sin(P2 * t * .11 + c)) + h(x) * .2 * (1 + Math.sin(P2 * t * .23)); } return boucle(d); }); }
/* Le vide : deux longues notes sourdes qui battent l'une contre l'autre */
function silence() { return [0, 1].map(c => { const d = vide(12.6); for (let i = 0; i < d.length; i++) { const t = i / HZ; d[i] = .5 * Math.sin(P2 * 55 * t) * (.6 + .4 * Math.sin(P2 * t / 12)) + .35 * Math.sin(P2 * (82.5 + c * .25) * t) * (.5 + .5 * Math.sin(P2 * t / 6 + c)) + .08 * Math.sin(P2 * (220.25 + c * .5) * t) * (.5 + .5 * Math.sin(P2 * t / 4)); } return boucle(d); }); }

/* ---------- Le vélo ---------- */
/* Les pneus sur la terre : un grondement doux et des graviers. Le jeu accélère la boucle avec la vitesse */
function pneus() { const d = vide(4.5), q = hasard(3), N = rose(q), b = filtre('bande', 330, .6), h = filtre('bande', 1500, .7); for (let i = 0; i < d.length; i++) { const x = N(); d[i] = b(x) * .8 + h(x) * .13; } for (let i = 0; i < 330; i++) grain(d, q() * 4.3, .0012 + q() * .003, .1 + .5 * q() ** 3, q, filtre('bande', 700 + q() * 2600, 1.5)); return [boucle(d, .4)]; }
/* La roue libre : vingt cliquets par seconde, jamais deux identiques */
function cliquet() { const n = 20, d = vide(1), q = hasard(12); for (let i = 0; i < n; i++) { const v = .55 + q() * .4; frappe(d, i / n, [[3050 + q() * 120, v, .0016], [4700 + q() * 200, v * .55, .0011], [1450, v * .25, .002]]); grain(d, i / n, .0006, v * .5, q, filtre('haut', 2500)); } return [d]; }
function chaine() { const d = vide(1), q = hasard(18); for (let i = 0; i < 26; i++) { const v = .2 + q() * .25, t = (i + q() * .12) / 26; grain(d, t, .003, v * 1.6, q, filtre('bande', 2100 + q() * 900, 2)); frappe(d, t, [[2600 + q() * 300, v * .22, .002]]); } return [d]; }

/* ---------- Les gestes ---------- */
const un = f => r => [f(r)];
/* L'air qui passe : une bande qui monte puis redescend */
function air(s, f0, f1, v = 1, t0 = 0, d = vide(s + t0 + .05), r = hasard(9)) { const N = rose(r), o = Math.round(t0 * HZ), n = Math.round(s * HZ); let F, G; for (let i = 0; i < n; i++) { const u = i / n; if (i % 64 === 0) { const f = f0 + (f1 - f0) * Math.sin(Math.PI * u), A = Math.sin(P2 * f / HZ) / 2.4, c = Math.cos(P2 * f / HZ); F = { a: A, c }; } G = G || [0, 0, 0, 0]; const x = N(), y = (F.a * x - F.a * G[1] + 2 * F.c * G[2] - (1 - F.a) * G[3]) / (1 + F.a); G = [x, G[0], y, G[2]]; d[o + i] += y * v * Math.sin(Math.PI * u) ** 2; } return d; }
const KALIMBA = (f, s = .5) => [[f, 1, s], [f * 2.01, .12, s * .4], [f * 5.42, .22, .045], [f * 8.9, .08, .02]];
const GESTES = {
  kalimba: un(r => { const d = vide(2); frappe(d, .002, KALIMBA(392, .42)); grain(d, .001, .002, .25, r, filtre('bande', 1800, 1)); return d; }),
  /* Une corde pincée, calculée comme une vraie corde qui s'amortit */
  guitare: un(r => { const d = vide(3.6), n = Math.round(HZ / 196), B = new Float32Array(n), F = filtre('bas', 2600); for (let i = 0; i < n; i++) B[i] = F(r() * 2 - 1); const C = B.slice(), p = n * .19 | 0; for (let i = 0; i < n; i++) B[i] = C[i] - C[(i + n - p) % n]; let y = 0; for (let i = 0; i < d.length; i++) { const k = i % n, x = B[k]; d[i] = x; B[k] = .9972 * (.56 * x + .44 * y); y = x; } const a = filtre('bande', 105, 2), b = filtre('bande', 215, 2.4); for (let i = 0; i < d.length; i++) { const x = d[i]; d[i] = (x * .7 + a(x) * .5 + b(x) * .5) * Math.min(1, i / 40, (d.length - i) / 6000); } return d; }),
  saut: un(r => { const d = air(.34, 380, 1150, 1.1); frappe(d, 0, [[95, .22, .05], [180, .1, .03]]); return d; }),
  reception: un(r => { const d = vide(.7); siffle(d, 0, [[0, 118, .95], [.05, 72, .7], [.2, 46, 0]], { r, h: [1, .2], air: 0, a: 1 }); grain(d, 0, .022, 1.1, r, filtre('bas', 900)); for (let i = 0; i < 16; i++) grain(d, .02 + r() * .28, .002, .12 + r() * .22, r, filtre('bande', 900 + r() * 2500, 1.4)); frappe(d, .015, [[1240, .06, .03], [2130, .05, .02]]); return d; }),
  plouf: un(r => { const d = vide(1.3), N = rose(r), h = filtre('bande', 1500, .4); siffle(d, 0, [[0, 210, .8], [.08, 110, .5], [.2, 70, 0]], { r, h: [1], air: 0 }); for (let i = 0; i < d.length; i++) { const t = i / HZ; d[i] += h(N()) * 1.6 * Math.min(1, t * 60) * Math.exp(-t / .16); } for (let i = 0; i < 34; i++) { const f = 350 + r() * 1300, s = .015 + r() * .05; siffle(d, .06 + r() * r() * 1, [[0, f, .28 * r()], [s, f * 1.5, 0]], { r, h: [1], air: 0 }); } return d; }),
  chute: un(r => { const d = vide(1.7); siffle(d, 0, [[0, 130, .9], [.06, 70, .7], [.22, 42, 0]], { r, h: [1, .3], air: 0, a: 1 }); grain(d, 0, .05, 1, r, filtre('bas', 1400)); for (const [t, v] of [[.03, .5], [.19, .35], [.3, .2], [.44, .13]]) { frappe(d, t, [[820 + r() * 90, v * .5, .05], [1530 + r() * 120, v * .45, .07], [2710 + r() * 200, v * .4, .05], [4120, v * .25, .03]]); grain(d, t, .008, v, r, filtre('bande', 1900, .8)); } for (let i = 0, t = .55, e = .05; t < 1.6; i++, t += e, e *= 1.09) frappe(d, t, [[3050, .14 * (1.7 - t), .0018], [4700, .07, .001]]); for (let i = 0; i < 24; i++) grain(d, .08 + r() * .7, .0025, .1 + r() * .18, r, filtre('bande', 800 + r() * 2400, 1.3)); return d; }),
  salto: un(r => { const d = vide(1.9); air(.42, 420, 1500, .9, 0, d, r); air(.4, 420, 1700, .7, .24, d, r); [1, 1.5, 2].forEach((k, i) => frappe(d, .36 + i * .085, KALIMBA(587 * k / 1, .3), .24)); return d; }),
  boost: un(r => { const d = vide(1.5); air(1.3, 260, 2300, 1.5, 0, d, r); siffle(d, 0, [[0, 60, 0], [.1, 75, .5], [.5, 110, .3], [1, 90, 0]], { r, h: [1, .5, .2], air: 0 }); return d; }),
  lave: un(r => { const d = vide(1.5), N = rose(r), h = filtre('haut', 2400), b = filtre('bas', 260); for (let i = 0; i < d.length; i++) { const t = i / HZ, x = N(); d[i] = h(x) * .9 * Math.min(1, t * 30) * Math.exp(-t / .35) + b(x) * 1.3 * Math.exp(-t / .25); } for (let i = 0; i < 9; i++) { const f = 110 + r() * 160, t = r() * .9; siffle(d, t, [[0, f, .5], [.09, f * 1.6, 0]], { r, h: [1, .2], air: 0 }); } return d; }),
  /* Le tonnerre : il craque, puis il roule au loin */
  tonnerre: r => [0, 1].map(c => { const d = vide(6.5), q = hasard(71), z = hasard(72 + c), N = rose(z), b = filtre('bas', 130), m = filtre('bas', 620), h = filtre('haut', 900), C = []; for (let t = 0; t < 4.6; t += .1 + q() * .55) C.push([t, (.3 + q() * .7) * Math.exp(-t / 2.2)]); for (let i = 0; i < d.length; i++) { const t = i / HZ, x = N(); let e = 0; for (const [u, v] of C) if (t > u) e += v * Math.min(1, (t - u) * 30) * Math.exp(-(t - u) / .42); d[i] = b(x) * 2.6 * e + m(x) * .7 * e * Math.exp(-t / 1.1) + h(x) * .55 * Math.exp(-t / .09) * (z() < .5 ? 1 : .2); } return passe(d, filtre('haut', 28)); }),
  maillet: un(r => { const d = vide(.6); frappe(d, 0, [[310, .9, .035], [735, .5, .022], [1380, .25, .012]]); grain(d, 0, .004, .7, r, filtre('bande', 1500, .8)); return d; }),
  clou: un(r => { const d = vide(1); frappe(d, 0, [[1180, .5, .09], [2960, .4, .12], [4730, .22, .06], [260, .6, .025]]); grain(d, 0, .002, .6, r, filtre('haut', 1800)); return d; }),
  casse: un(r => { const d = vide(.7); for (const [t, v] of [[0, 1], [.018, .5], [.05, .35], [.12, .18]]) { grain(d, t, .004, v * 1.3, r, filtre('bande', 1900 + r() * 900, .9)); frappe(d, t, [[540, v * .35, .02], [1210, v * .25, .012]]); } return d; }),
  miam: un(r => { const d = vide(.9); for (const t of [0, .2, .39]) for (let i = 0; i < 7; i++) grain(d, t + r() * .08, .0035, .3 + r() * .5, r, filtre('bande', 800 + r() * 1500, 1.4)); return d; }),
  lancer: un(r => air(.42, 600, 2600, .9)),
  /* Le grelot au bout de la canne */
  grelot: un(r => { const d = vide(1.1); for (const t of [0, .07, .15, .21, .33]) frappe(d, t, [[3350, .5, .09], [5210, .35, .07], [6900, .2, .04]], 1 - t * 1.6); return d; }),
  sonnette: un(r => { const d = vide(2.2); for (const [t, v] of [[0, .8], [.055, .4], [.11, .5], [.165, .35], [.34, 1]]) frappe(d, t, [[2140, v * .6, .42], [2152, v * .4, .38], [4390, v * .3, .2], [6480, v * .16, .09]]); return d; }),
  compte: un(r => { const d = vide(.5); frappe(d, 0, [[780, .9, .03], [1950, .3, .014]]); grain(d, 0, .0015, .5, r, filtre('bande', 2400, 1)); return d; }),
};

/* Tout ce qu'il y a à calculer : nom → fabrique. Les oiseaux ont trois chants chacun */
export const VOIX = {};
for (const [n, f] of Object.entries({ vent: () => vent(true), feuilles: () => vent(false), pneus, cliquet, chaine, ruisseau, feu, pluie, mer, choeur, grillons, sauterelles, gronde, silence, ...GESTES })) VOIX[n] = f;
for (const [n, f] of Object.entries({ ...OISEAUX, ...MARE })) for (let i = 0; i < 3; i++) VOIX[n + i] = r => [f(r)];
export const fabriquer = nom => { const l = VOIX[nom](hasard([...nom].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7))); const m = Math.max(...l.map(d => d.reduce((a, x) => Math.max(a, Math.abs(x)), 0))) || 1; for (const d of l) for (let i = 0; i < d.length; i++) d[i] *= .9 / m; return l; };
