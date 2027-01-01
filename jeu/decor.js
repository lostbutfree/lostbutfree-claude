/* Le monde autour du chemin : terrain, arbres, montagnes, ciel qui passe de l'après-midi à la nuit. */
import { T, Pate, ARGILE, MAT, ARBRE, HERBE, FEUILLE, TEMPS, plante } from './formes.js';
import { assis, aidan, animer } from './elfes.js';
const C = c => new T.Color(c);
export const DECALE = .62;                 // décalage d'un looping en profondeur, à l'entrée et à la sortie
/* Quatre moments : fin d'après-midi, heure dorée, crépuscule, nuit */
const cle = (t, haut, milieu, bas, soleil, force, ambiance, sol, fa, brume) => ({ t, haut: C(haut), milieu: C(milieu), bas: C(bas), soleil: C(soleil), force, ambiance: C(ambiance), sol: C(sol), fa, brume: C(brume) });
const DECORS = {
  foret: { heures: [cle(0, '#4f9fc4', '#a9d6cf', '#fbe6b0', '#ffe3ad', 2.5, '#cfe6f0', '#7c7a4c', 1.35, '#cfe0bf'), cle(.5, '#4b7fa8', '#efb877', '#ffd489', '#ffb765', 2.5, '#e8cfc0', '#77623f', 1.2, '#f0c48c'), cle(.85, '#33406e', '#b8607a', '#ff9a5e', '#ff8a5a', 1.5, '#a58fb5', '#54425a', 1.1, '#b56f78'), cle(1, '#0d1634', '#243a63', '#4b5c86', '#8fb0ff', .75, '#6b84bd', '#262c48', 1.05, '#2c3f66')],
    herbe: ['#7fae4a', '#5d8f3f', '#a3b94f'], terre: '#b98a55', roche: '#8d7a66', monts: ['#5f8f63', '#7ba383', '#9dbda6'], arbres: 'mixte', densite: 1 },
  cote: { heures: [cle(0, '#3f9fd6', '#9fdcea', '#f6efcf', '#fff0c8', 2.6, '#d3ecf5', '#8c8455', 1.4, '#cfe9e6'), cle(.5, '#4a86b8', '#f4c48f', '#ffdf9e', '#ffc070', 2.5, '#ecd6c4', '#846d45', 1.2, '#f3cf9f'), cle(.85, '#3a3f78', '#d0687c', '#ffa464', '#ff9060', 1.5, '#b094b8', '#5b455a', 1.1, '#c47a80'), cle(1, '#0b1838', '#1f4470', '#4a6c94', '#93b8ff', .75, '#6f8cc4', '#242f4a', 1.05, '#28476e')],
    herbe: ['#9db552', '#7c9c45', '#c9bd5c'], terre: '#d9b77c', roche: '#b59a78', monts: ['#7f9a6a', '#8fb0a8', '#aecbcd'], arbres: 'genets', densite: .75, mer: true },
  col: { heures: [cle(0, '#4a90c8', '#a8d0ea', '#f4ecdc', '#fff0d2', 2.3, '#dbe8fa', '#9aa6c4', 1.5, '#d5e3ee'), cle(.45, '#4f7fb5', '#f0b893', '#ffd6a0', '#ffc896', 2.1, '#e2dcee', '#8f90b0', 1.3, '#ecccc0'), cle(.8, '#2e3a70', '#a9608e', '#ff9c7a', '#ff9478', 1.35, '#a796c8', '#565070', 1.1, '#a8739a'), cle(1, '#081230', '#173a5e', '#3d6c86', '#9fc4ff', .8, '#7794cf', '#2b3654', 1.1, '#26476a')],
    herbe: ['#eef4fa', '#d6e3f0', '#8fa77a'], terre: '#b3aab0', roche: '#7f8593', monts: ['#6d83a0', '#8ea5c0', '#b5c8dc'], arbres: 'sapins', densite: .8, neige: true },
  volcan: { heures: [cle(0, '#43305f', '#b04e5c', '#ffb56a', '#ffc08a', 2.2, '#e0b3ad', '#7a463c', 1.45, '#b9695c'), cle(.5, '#2c2150', '#953853', '#ff8f4c', '#ff9f6a', 1.9, '#c497a6', '#74393a', 1.4, '#934853'), cle(.85, '#1b1538', '#5f264b', '#e65c31', '#ff835a', 1.3, '#9a82b0', '#642f30', 1.35, '#62304a'), cle(1, '#0d0b24', '#2d183c', '#963826', '#a9a0ff', .85, '#857ab5', '#582c2c', 1.35, '#37203a')],
    herbe: ['#5a4a4d', '#41363c', '#6e4f45'], terre: '#8d6a5c', roche: '#3d3239', monts: ['#4a2f3a', '#5c3644', '#6e4150'], arbres: 'morts', densite: .42, feu: true }
};
/* La clairière au fil des saisons : la forêt, autrement peinte */
{ const F = DECORS.foret, H = DECORS.col; [['#8fc255', '#69a046', '#b5cf62', ['#3f7f3a', '#b9dc62'], ['#c8688c', '#fbd3e0']], ['#7fae4a', '#5d8f3f', '#a3b94f', ['#2f6a30', '#93c04a'], ['#3d7a35', '#b4cf55']], ['#b0a04a', '#8c8a3f', '#c9a24f', ['#a8531c', '#f0a73a'], ['#9a3418', '#ee7a30']]].forEach(([a, b, c, t1, t2], i) => { DECORS['clairiere-' + i] = { ...F, herbe: [a, b, c], t1, t2, champ: true }; }); DECORS['clairiere-3'] = { ...H, arbres: 'sapins', champ: true }; }
const bruit = (x, z) => Math.sin(x * .13 + z * .31) * .5 + Math.sin(x * .047 - z * .17 + 2) * .8 + Math.sin(x * .31 + z * .07 + 5) * .22;

/* ---------- Modèles du décor ---------- */
function arbreMort(r) {
  const p = new Pate(), branche = (a, ang, l, e, n) => { const b = [a[0] + Math.sin(ang) * l, a[1] + Math.cos(ang) * l, a[2] + (r() - .5) * l * .5]; p.barre(a, b, e, '#3b2b2e', e * .6, 6); if (n) for (const s of [-1, 1]) branche(b, ang + s * (.35 + r() * .5), l * (.55 + r() * .2), e * .6, n - 1); else p.poser(new T.IcosahedronGeometry(1, 0), '#ff7a2a', b, [0, 0, 0], .05, .9); };
  branche([0, -.1, 0], (r() - .5) * .2, 1.25, .17, 3); return p.fin();
}
function cristal(r) { const p = new Pate(); for (let i = 0; i < 5; i++) p.poser(new T.ConeGeometry(.16 + r() * .1, .9 + r() * .8, 5), i % 2 ? '#ff8a3a' : '#d9482a', [(r() - .5) * .6, .3, (r() - .5) * .5], [(r() - .5) * .9, r() * 3, (r() - .5) * .9], 1, .45); return p.fin(); }
function caillou(r, c, neige) { const g = new T.IcosahedronGeometry(1, 1), P = g.attributes.position, m = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, .78 + r() * .35); const s = m.get(k); P.setXYZ(i, P.getX(i) * s, P.getY(i) * s * .75, P.getZ(i) * s); } g.computeVertexNormals(); return new Pate().poser(g, 0, [0, 0, 0], [0, 0, 0], 1, 0, (x, y) => neige && y > .35 ? '#f2f7fb' : C(c).multiplyScalar(.85 + y * .25).getStyle()).fin(); }
function touffe(r, c1, c2) { const P = [], K = [], I = [], a = C(c1), b = C(c2); for (let i = 0; i < 6; i++) { const t = r() * 6.3, d = r() * .13, x = Math.cos(t) * d, z = Math.sin(t) * d, h = .2 + r() * .26, w = .022 + r() * .014, px = (r() - .5) * .2, n = P.length / 3; P.push(x - w, 0, z, x + w, 0, z, x + px, h, z + (r() - .5) * .1); K.push(a.r, a.g, a.b, 1, a.r, a.g, a.b, 1, b.r, b.g, b.b, 1); I.push(n, n + 1, n + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : i % 3 === 2 ? .3 : 0), 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 4)); g.setIndex(I); return g; }
function fleur(r, c) { const p = new Pate(); for (let i = 0; i < 4; i++) { const x = (r() - .5) * .5, z = (r() - .5) * .4, h = .18 + r() * .2; p.barre([x, 0, z], [x, h, z], .008, '#5d8f3f', .006, 3).poser(new T.SphereGeometry(1, 6, 4), c, [x, h, z], [0, 0, 0], [.055, .035, .055]).poser(new T.SphereGeometry(1, 5, 3), '#fff0b8', [x, h + .03, z], [0, 0, 0], .022); } return p.fin(); }

const BRUIT_GLSL = 'float ha(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}';

export class Decor {
  constructor(scene, parcours, modeles) {
    this.p = parcours; this.s = scene; this.g = new T.Group(); scene.add(this.g); this.d = DECORS[parcours.decor]; this.r = parcours.hasard; this.modeles = modeles; this.jete = [];
    this.temps = {}; this.eclair = 0;
    // Hauteurs adoucies : loin du chemin, le relief oublie les petites bosses
    const { h } = parcours, N = h.length, doux = l => { const s = new Float64Array(N + 1), o = new Float32Array(N); for (let i = 0; i < N; i++) s[i + 1] = s[i] + h[i]; for (let i = 0; i < N; i++) { const a = Math.max(0, i - l), b = Math.min(N, i + l + 1); o[i] = (s[b] - s[a]) / (b - a); } return o; };
    this.h1 = doux(45); this.h2 = doux(190); this.mini = Math.min(...this.h2);
    if (!this.d.feu) { const x = parcours.fin + 20.5; this.etang = { x, z: -5, rx: 5.6, rz: 3.1, y: parcours.vu(x - 6) - .22 }; }      // l'étang du camp
    this.ciel(); this.soleils(); this.terrain(); this.plantes(); this.objets(); this.loin(); this.camp(); this.particules(); this.heure(0);
  }
  liss(t, x) { const u = Math.max(0, Math.min(t.length - 1.01, (x - this.p.debut) * 10)), i = u | 0; return t[i] + (t[i + 1] - t[i]) * (u - i); }
  /* Hauteur du sol à n'importe quelle profondeur z (0 = le chemin, négatif = derrière) */
  sol(x, z) {
    const a = Math.abs(z), h0 = this.p.vu(x); if (a < 1.15) return h0 - (a > .9 ? .03 : 0);
    for (const g of this.p.gouffres) if (x > g.x0 - 2 && x < g.x1 + 2) { const t = x < g.x0 ? (x - g.x0 + 2) / 2 : x > g.x1 ? (g.x1 + 2 - x) / 2 : 1, n = this.pente(x, z); return n + (h0 - .03 * a * (z > 0) - n) * t; }   // un gouffre traverse tout le paysage
    return this.pente(x, z);
  }
  pente(x, z) {
    const y = this.relief(x, z), e = this.etang; if (!e || Math.abs(x - e.x) > e.rx + 4) return y;
    const q = Math.hypot((x - e.x) / e.rx, (z - e.z) / e.rz); if (q > 1.7) return y; const t = Math.min(1, (1.7 - q) / .6), rive = y + (e.y + .14 - y) * t * t * (3 - 2 * t); return q < 1.08 ? rive - 1.1 * Math.min(1, (1.08 - q) * 2.6) : rive;
  }
  relief(x, z) {
    const a = Math.abs(z), h0 = this.p.vu(x);
    const k1 = Math.min(1, (a - 1.15) / 2.6), k2 = Math.min(1, Math.max(0, a - 4) / 14); let y = h0 + (this.liss(this.h1, x) - h0) * k1 * k1 * (3 - 2 * k1); y += (this.liss(this.h2, x) - y) * k2;
    const camp = this.d.champ ? Math.max(0, Math.min(1, 1.9 - Math.abs(x - this.p.fin - 2) / 15)) : Math.max(0, 1 - Math.abs(x - this.p.fin - 7) / 14), b = bruit(x, z);
    if (z > 0) return y - .05 * (a - 1.1) - Math.max(0, a - 2.2) ** 1.25 * .27 + b * .16 * k1;
    if (this.d.mer) return z < -11 ? y - (Math.min(1, (a - 11) / 9) ** .7) * (y - this.mini + 11) : y + b * .22 * k1 * (1 - camp) + Math.max(0, a - 4) * .03;
    return y + b * .28 * k1 * (1 - camp) + Math.max(0, a - 5 - camp * 5) ** 1.1 * (.055 + .05 * Math.sin(x * .035 + 1)) * (1 + b * .25);
  }
  terrain() {
    const Z = [-64, -46, -33, -24, -18, -13.5, -10, -7, -4.6, -2.9, -1.7, -1.12, -.45, .45, 1.12, 1.7, 2.8, 4.4, 7, 11, 17], dx = .25, { debut, bout } = this.p, LONG = 40, { herbe, terre, roche, neige, mer } = this.d;
    const H = herbe.map(C), TE = C(terre), TS = C(terre).multiplyScalar(.82), RO = C(roche), SA = C('#ead9a8'), BR = C('#ff5a1e'), c = new T.Color();
    for (let x0 = debut; x0 < bout - 1; x0 += LONG) {
      const n = Math.min(LONG, bout - 1 - x0) / dx | 0, P = [], K = [], I = [], m = Z.length;
      for (let i = 0; i <= n; i++) for (let k = 0; k < m; k++) {
        const x = x0 + i * dx, z = Z[k], b = bruit(x * 2.2, z * 3), y = this.sol(x, z), pente = Math.abs(this.sol(x + .3, z) - y) / .3;
        P.push(x, y, z); const a = Math.abs(z);
        if (a < 1) c.copy(TE).lerp(TS, .5 + .5 * Math.sin(x * 1.7 + z * 9) * Math.sin(x * .6)).lerp(RO, Math.min(.5, pente * .35)); else { c.copy(H[1]).lerp(H[0], .5 + b * .35).lerp(H[2], Math.max(0, bruit(x * .9, z) * .5 - .1)); if (a < 1.3) c.lerp(TE, .45); if (pente > .9 || z > 6) c.lerp(RO, Math.min(.85, z > 6 ? (z - 6) / 6 : pente * .4)); if (mer && z < -14) c.lerp(z < -30 ? SA : RO, .8); if (neige && a > 1.3) c.lerp(H[0], .35); }
        if (this.d.feu) { const e = this.p.eaux.find(e => x > e.x0 - 1.2 && x < e.x1 + 1.2); if (e) c.lerp(RO, .7).lerp(BR, Math.max(0, Math.min(.85, 1 - (y - e.y) / 2.4))); }
        K.push(c.r, c.g, c.b, 1); if (i < n && k < m - 1) { const q = i * m + k; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 4)); g.setIndex(I); g.computeVertexNormals();
      // Aux coutures, les normales viennent du relief lui-même
      const Nn = g.attributes.normal, e = .2; for (const i of [0, n]) for (let k = 0; k < m; k++) { const x = x0 + i * dx, z = Z[k], v = new T.Vector3(this.sol(x - e, z) - this.sol(x + e, z), 2 * e, this.sol(x, z - e) - this.sol(x, z + e)).normalize(); Nn.setXYZ(i * m + k, v.x, v.y, v.z); }
      const o = new T.Mesh(g, MAT); o.receiveShadow = true; this.g.add(o);
    }
  }
  /* Sème des copies d'une forme, par tronçons pour que la carte graphique ignore ce qui est hors champ */
  semer(geo, mat, liste, ombre) {
    const B = 45, paquets = new Map(); for (const q of liste) { const k = Math.floor(q[0] / B); paquets.has(k) ? paquets.get(k).push(q) : paquets.set(k, [q]); }
    const m = new T.Matrix4(), e = new T.Euler(), Q = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3(), c = new T.Color();
    for (const l of paquets.values()) { const o = new T.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, t, a, teinte], i) => { o.setMatrixAt(i, m.compose(v.set(x, y, z), Q.setFromEuler(e.set(0, a, 0)), s.set(t, t * (1 + .15 * Math.sin(x * 7)), t))); o.setColorAt(i, c.setScalar(teinte || 1)); }); o.castShadow = ombre; o.computeBoundingSphere(); this.g.add(o); }
  }
  libre(x, z) { if (this.d.champ && x > this.p.fin - 9.5 && x < this.p.fin + 12 && z > -9.6 && z < 3.5) return false; if (Math.abs(x - 11) < 1.6 && z < 0 && z > -3.2 || Math.abs(x - 11) < .9 && z > 0) return false; const e = this.etang; if (e && z < 1 && (Math.hypot((x - e.x) / (e.rx + .5), (z - e.z) / (e.rz + .4)) < 1 || Math.abs(x - e.x + e.rx + .9) < 1.5 && z > -7 || (Math.abs(x - e.x) < e.rx && z > e.z))) return false; return !this.p.gouffres.some(g => x > g.x0 - 1.5 && x < g.x1 + 1.5) && !this.p.objets.some(o => o.type === 'boucle' && Math.abs(x - o.x) < o.R + 1.5 && z > -5) && !(Math.abs(x - this.p.fin - 7) < 9 && z > -8 && z < 4) && !this.p.eaux.some(e => x > e.x0 - .6 && x < e.x1 + .6) && !this.p.objets.some(o => o.type === 'pont' && x > o.x - 1 && x < o.x + o.L + 1); }
  plantes() {
    const r = this.r, { debut, bout } = this.p, d = this.d, L = bout - debut, X = () => debut + 2 + r() * (L - 4), A = [[], [], [], []], lieu = (z, t) => { const x = X(); return this.libre(x, z) ? [x, this.sol(x, z) - .06 * t, z, t, r() * 6.3, .82 + r() * .32] : null; }, mets = (l, q) => q && l.push(q);
    if (d.arbres !== 'genets') for (let i = 0; i < L * 1.55 * d.densite; i++) { const u = r(), z = -3.4 - u * u * 42; mets(A[d.arbres === 'sapins' ? i % 2 : r() < (d.feu ? .75 : .6) ? i % 2 : 2 + i % 2], lieu(z, (.85 + r() * .75) * (z < -10 ? 1.25 : 1))); }
    else for (let i = 0; i < L * .05; i++) mets(A[2 + i % 2], lieu(-4 - r() * 6, .8 + r() * .5));
    const neige = d.neige, t1 = d.t1 || (d.mer ? ['#3f6a3e', '#9dbb5c'] : ['#356f33', '#a9cf50']), t2 = d.t2 || (d.mer ? ['#56783f', '#b6c463'] : ['#a84a1c', '#f5b93c']), sap = neige ? ['#2c5a52', '#5d8f80'] : ['#1c5236', '#5f9c55'];
    // Chaque essence : [forme de près, forme de loin]. De loin, moins de feuilles, mais plus grandes.
    const k = (n, l, o) => [plante(n, o), plante(l + '-loin', o)], S = { teintes: sap, neige }, ESS = d.feu ? [k('DeadTree_1', 'DeadTree_1', { fond: '#8d7a80' }), null, null, null] : [k('Pine_5', 'Pine_5', S), k('Pine_2', 'Pine_2', S), k('CommonTree_3', 'CommonTree_3', { teintes: t1 }), k('CommonTree_5', 'CommonTree_5', { teintes: t2 })];
    A.forEach((l, i) => { if (!l.length) return; if (!ESS[i]) { this.semer([0, arbreMort, cristal, cristal][i](r), ARBRE, l, true); return; } this.semer(ESS[i][0], FEUILLE, l.filter(q => q[2] > -13), true); this.semer(ESS[i][1], FEUILLE, l.filter(q => q[2] <= -13), true); });
    // Sous-bois : fougères, buissons, trèfles et fleurs du même pack
    const seme = (n, o, parM, z0, z1, t0, t1b, ombre = false) => { const l = []; for (let i = 0; i < L * parM; i++) { const s = r() < .35 ? 1 : -1; mets(l, lieu(s * (z0 + r() * (s > 0 ? Math.min(3.2, z1 - z0) : z1 - z0)), t0 + r() * (t1b - t0))); } this.semer(plante(n, o), FEUILLE, l, ombre); };
    if (!d.feu) { seme('Bush_Common', { teintes: neige ? sap : t1, neige }, neige ? .1 : .16, 2.6, 13, .7, 1.5, true); if (d.arbres === 'mixte') seme('Bush_Common', { teintes: t2 }, .07, 2.8, 12, .6, 1.2, true); }
    if (d.arbres === 'mixte') { seme('Fern_1', {}, .3, 1.7, 9, .7, 1.5); seme('Plant_1', {}, .16, 1.6, 6, .8, 1.3); seme('Clover_2', {}, .2, 1.5, 4, .7, 1.2); seme('Mushroom_Common', {}, .07, 1.6, 5, .7, 1.4); }
    if (!neige && !d.feu) { seme('Flower_3_Group', {}, .14, 1.6, 6, .8, 1.3); seme('Flower_4_Group', {}, .09, 1.7, 6, .8, 1.2); }
    if (d.arbres === 'genets') { const G = []; for (let i = 0; i < L * .95; i++) { const av = r() < .25; mets(G, lieu(av ? 2.2 + r() * 2.5 : -2.1 - r() * 8.5, (av ? .6 : 1) + r() * .8)); } G.forEach(q => { q[5] = .8 + r() * .35; }); for (const [k, t] of [[0, ['#4c7a33', '#ffd02e']], [1, ['#5d8a3c', '#e3c33a']], [2, ['#476f35', '#8fae4a']]]) this.semer(plante('Bush_Common', { teintes: t }), FEUILLE, G.filter((_, i) => i % 3 === k), true); }
    const R = [[], []]; for (let i = 0; i < L * .5; i++) { const av = r() < .35; mets(R[i % 2], lieu(av ? 1.9 + r() * 5 : -1.9 - r() * 14, .2 + r() * r() * 1.1)); } R.forEach((l, i) => this.semer(plante('Rock_Medium_' + (i + 1), { neige, fond: d.feu ? '#6d5a5e' : d.mer ? '#ffe9c4' : '#f0e4d4' }), FEUILLE, l, true));
    const H = [[], [], []]; for (let i = 0; i < L * (neige ? 1.6 : d.feu ? 2 : 7); i++) { const s = r() < .5 ? -1 : 1; mets(H[i % 3], lieu(s * (1.12 + r() * r() * (s > 0 ? 3.4 : 6)), .8 + r() * .8)); } H.forEach((l, i) => this.semer(touffe(r, neige ? '#8a9468' : d.feu ? '#4a2f2c' : d.herbe[1], d.feu ? '#e0743a' : neige ? '#c9cba0' : [d.herbe[0], d.herbe[2], '#c4d070'][i]), HERBE, l, false));
    if (!neige && !d.feu) ['#f6efe0', '#e06a7a', '#8f7fd0'].forEach(c => { const F = []; for (let i = 0; i < L * .22; i++) { const s = r() < .5 ? -1 : 1; mets(F, lieu(s * (1.4 + r() * 3.4), .9 + r() * .6)); } this.semer(fleur(r, c), MAT, F, false); });
    if (d.arbres === 'mixte') { const F = []; for (let i = 0; i < L * .09; i++) mets(F, lieu((r() < .5 ? -1 : 1) * (1.5 + r() * 1.3), .14 + r() * .16)); F.forEach(q => { q[1] += q[3] * .95; q[4] = (r() - .5) * 1.2; }); this.semer(this.modeles.champignon, MAT, F, true); }
  }
  objets() {
    const r = this.r, { sol, objets, eaux } = this.p, d = this.d, mesh = (p, mat = MAT) => { const m = new T.Mesh(p.fin(), mat); m.castShadow = m.receiveShadow = true; this.g.add(m); return m; };
    for (const o of objets) {
      if (o.type === 'boucle') { this.looping(o, mesh); continue; }
      const y = sol(o.x - (o.l || 0) / 2 - .1);
      if (o.type === 'tronc') { const R = o.r * 1.2, p = new Pate(); p.poser(new T.CylinderGeometry(R, R * 1.08, 3, 11), '#80593b', [o.x, y + R * .62, 0], [Math.PI / 2, 0, .1]); for (const z of [-1.51, 1.51]) p.poser(new T.CylinderGeometry(R * .9, R * .9, .03, 11), '#e0b27c', [o.x, y + R * .62, z], [Math.PI / 2, 0, 0]).poser(new T.TorusGeometry(R * .5, .014, 4, 14), '#b98550', [o.x, y + R * .62, z + .02 * Math.sign(z)]); p.poser(new T.SphereGeometry(1, 8, 6), d.neige ? '#f2f7fb' : '#6f9a45', [o.x, y + R * 1.5, -.6], [0, 0, 0], [R * .7, .05, .5]).barre([o.x, y + R, .8], [o.x + .12, y + R * 2.6, 1], .05, '#80593b', .03); mesh(p); }
      else if (o.type === 'rocher') { for (const [z, s] of [[-.8, 1], [0, 1.02], [.8, .95]]) { const m = new T.Mesh(caillou(r, d.roche, d.neige), MAT); m.position.set(o.x, y + .02, z); m.scale.set(o.l * .58 * s, o.H * 1.28 * s, .62); m.castShadow = m.receiveShadow = true; this.g.add(m); } }
      else { const p = new Pate(), n = Math.round(o.L / .3); for (let i = 0; i <= n; i++) { const x = o.x + o.L * i / n, k = .86 + r() * .25; p.poser(new T.BoxGeometry(.25, .07, 2.3 + r() * .15), C('#a9784a').multiplyScalar(k).getStyle(), [x, sol(x) - .045, 0], [0, (r() - .5) * .04, Math.atan((sol(x + .1) - sol(x - .1)) / .2)]); }
        for (const z of [-1.1, 1.1]) { let av = null; const k = Math.round(o.L / 3); for (let i = 0; i <= k; i++) { const x = o.x + o.L * i / k, h = z > 0 ? .34 : .8, a = [x, sol(x) + h, z]; p.barre([x, sol(x) - 1.3, z], a, .055, '#7a5236'); if (av) p.barre(av, a, .022, '#e6cf9c', .022, 5); av = a; } } mesh(p); }
    }
    this.eauMat = new T.MeshLambertMaterial({ color: d.neige ? '#a9d4e8' : '#5cb0c8', transparent: true, opacity: .82, emissive: '#2a6a80', emissiveIntensity: .25 });
    this.laveMat = new T.ShaderMaterial({ uniforms: { temps: TEMPS }, vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: BRUIT_GLSL + `varying vec3 w; uniform float temps; void main(){ vec2 p = w.xz * .9; float n = br(p + vec2(temps * .25, temps * .1)) * .6 + br(p * 2.3 - temps * .3) * .4; vec3 c = mix(vec3(.55, .05, .01), vec3(1., .33, .03), smoothstep(.25, .55, n)); c = mix(c, vec3(1., .85, .35), smoothstep(.6, .82, n)); gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
      }` });
    for (const e of eaux) if (e.lave) { const g = new T.PlaneGeometry(e.x1 - e.x0 + 1, 80).rotateX(-Math.PI / 2).translate((e.x0 + e.x1) / 2, e.y, -24); this.g.add(new T.Mesh(g, this.laveMat)); } else { const g = new T.PlaneGeometry(e.x1 - e.x0 + .5, 17).rotateX(-Math.PI / 2).translate((e.x0 + e.x1) / 2, e.y - .06, -3.2); this.g.add(new T.Mesh(g, this.eauMat)); const p = new Pate(); for (let i = 0; i < 9; i++) p.poser(new T.IcosahedronGeometry(1, 1), d.roche, [(i % 2 ? e.x0 - .1 : e.x1 + .1) + (r() - .5) * .3, e.y - .02, -6 + i * 1.15 + (Math.abs(-6 + i * 1.15) < 1.3 ? 2.6 : 0)], [r(), r(), 0], [.2 + r() * .2, .13 + r() * .1, .2]); mesh(p); }
  }
  /* Un anneau de planches qui se décale en profondeur, pour que l'entrée et la sortie ne se touchent pas */
  looping(o, mesh) {
    const p = new Pate(), N = Math.round(o.R * 15), y0 = this.p.sol(o.x) + o.R, P = (t, r, dz) => [o.x + r * Math.sin(t), y0 - r * Math.cos(t), DECALE * (1 - t / Math.PI) + dz]; let av = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N * 2 * Math.PI; p.poser(new T.BoxGeometry(2 * Math.PI * o.R / N * .86, .07, 1.05), i % 2 ? '#b57a45' : '#9a6339', P(t, o.R + .04, 0), [0, 0, t]);
      const r = [-.56, .56].map(z => P(t, o.R - .03, z)); if (av) r.forEach((q, k) => p.barre(av[k], q, .05, '#d9482f', .05, 6)); av = r;
      if (i % 5 === 0) for (const z of [-.64, .64]) p.poser(new T.SphereGeometry(1, 7, 5), '#ffe08a', P(t, o.R + .02, z), [0, 0, 0], .075, .95);
    }
    for (const s of [-1, 1]) { const x = o.x + s * (o.R + .55), y = this.sol(x, -1.7); p.barre([x, y - .4, -1.7], [o.x + s * o.R * .72, y0 + o.R * .72, -1.25], .11, '#5b3d2c', .08).barre([x, y - .4, -1.7], [o.x + s * o.R, y0, -1.25], .08, '#5b3d2c', .06); }
    mesh(p);
  }
  loin() {
    const r = this.r, d = this.d, L = this.p.bout - this.p.debut; this.monts = [];
    (d.mer ? [[-170, 10, 6, 46], [-250, 20, 9, 60]] : d.feu ? [[-85, 6, 6, 26], [-165, 14, 12, 40], [-240, 24, 18, 60]] : d.neige ? [[-85, 9, 7, 30], [-150, 22, 15, 46], [-235, 36, 24, 62]] : [[-85, 9, 6, 34], [-150, 21, 10, 52], [-235, 40, 18, 74]]).forEach(([z, H, V, W], k) => {
      const P = [], K = [], I = [], a = r() * 9, n = Math.ceil((L + 700) / 3), pointu = !d.mer && (d.neige || k === 2), base = C(d.monts[d.mer ? k + 1 : k]), pied = C('#ffffff'), c = new T.Color();
      for (let i = 0; i <= n; i++) { const x = this.p.debut - 350 + i * 3, u = x / W + a, dent = pointu ? (1 - Math.abs((u % 1 + 1) % 1 * 2 - 1)) * .8 + (1 - Math.abs(((u * 2.7 + .3) % 1 + 1) % 1 * 2 - 1)) * .3 : .5 + .5 * Math.sin(u * 2) * Math.cos(u * .73); let y = H * .55 + V * dent * 1.4 + Math.sin(u * 9) * V * .05; if (d.mer) y = Math.sin(u * 1.3) * Math.cos(u * .41) > .1 ? (Math.sin(u * 1.3) * Math.cos(u * .41) - .1) * H * 1.6 : -3;
        [y, y * .72 - 1, -40].forEach((Y, j) => { P.push(x, Y, z); c.copy(base); if (j === 0 && pointu && !d.feu && y > H * (d.neige ? .8 : 1)) c.lerp(pied, .75); if (j === 2) c.lerp(pied, .25); K.push(c.r, c.g, c.b); }); if (i < n) for (let j = 0; j < 2; j++) { const q = i * 3 + j; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I);
      const m = new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }), voile = { value: new T.Color() }, dose = { value: d.mer ? .45 + k * .22 : .3 + k * .23 }, nuit = { value: new T.Color(1, 1, 1) };
      m.onBeforeCompile = s => { Object.assign(s.uniforms, { voile, dose, nuit }); s.fragmentShader = 'uniform vec3 voile, nuit; uniform float dose;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb * nuit, voile, dose);'); };
      const o = new T.Mesh(g, m); o.renderOrder = -5; o.frustumCulled = false; this.s.add(o); this.jete.push(o); this.monts.push({ o, voile, nuit, dose, dose0: dose.value });
    });
    if (d.feu) {      // le volcan, au bout de la route
      const H = 62, x = this.p.fin - 30, p = new Pate(); p.poser(new T.CylinderGeometry(9, 62, H, 40, 14, true), 0, [0, H / 2 - 12, 0], [0, 0, 0], 1, 0, (X, Y, Z) => C('#3a2530').lerp(C('#6d3a3c'), Math.max(0, Y / H)).getStyle());
      for (let i = 0; i < 6; i++) { const a = .5 + i * .42, r0 = 8.6; for (let k = 0; k < 9; k++) { const f = j => { const y = H - 12 - j * 3.4, R = r0 + (H - 12 - y) * 53 / H, b = a + Math.sin(j * .9 + i) * .05; return [Math.cos(b) * R * 1.01, y, Math.sin(b) * R * 1.01]; }; if (k < 4 + i * 7 % 5) p.barre(f(k), f(k + 1), .9 - k * .07, '#ff6a22', .84 - k * .07, 6); } }
      p.poser(new T.CylinderGeometry(9, 9, .5, 30), '#ffb044', [0, H - 12.4, 0]); const m = new T.Mesh(p.fin(), new T.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.set(x, this.p.sol(this.p.fin) - 4, -150); m.renderOrder = -4; this.g.add(m); this.cratere = m;
    }
    if (d.mer) {
      this.mer = new T.Mesh(new T.PlaneGeometry(L + 900, 460, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { temps: TEMPS, fond: { value: C('#1f7f9c') }, ciel: { value: new T.Color() }, sol: { value: new T.Color() }, sx: { value: 0 } },
        vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
        fragmentShader: BRUIT_GLSL + `varying vec3 w; uniform float temps, sx; uniform vec3 fond, ciel, sol; void main(){ float l = smoothstep(-20., -240., w.z); float v = br(vec2(w.x * .25 + temps * .25, w.z * .9 - temps * .5)) * .6 + br(vec2(w.x * .6 - temps * .3, w.z * 2.2)) * .4; vec3 c = mix(fond, ciel, l * .85 + .1); c += (v - .5) * .12 * (1. - l * .6); float r = exp(-abs(w.x - sx) / (10. + l * 26.)); c += sol * r * smoothstep(.5, .8, v) * .9; c = mix(c, vec3(.95, .97, .95), smoothstep(-24. - v * 4., -20., w.z) * .45); gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n
        }` }));
      this.mer.position.set((this.p.debut + this.p.bout) / 2, this.mini - 9, -248); this.g.add(this.mer);
      // Un phare sur la pointe, pour savoir où l'on va
      const p = new Pate(), x = this.p.fin + 34, y = this.sol(x, -9) - .3; p.poser(new T.CylinderGeometry(.9, 1.35, 8, 14), 0, [x, y + 4, -9], [0, 0, 0], 1, 0, (X, Y) => ((Y - y) / 1.7 | 0) % 2 ? '#d1543f' : '#f6eddc'); for (let i = 0; i < 3; i++) p.poser(new T.CylinderGeometry(1.32 - i * .11, 1.35 - i * .11, 1.34, 14), i % 2 ? '#f6eddc' : '#d1543f', [x, y + .7 + i * 2.7, -9]); p.poser(new T.CylinderGeometry(1.15, 1.15, .2, 14), '#3a3f46', [x, y + 8.1, -9]).poser(new T.CylinderGeometry(.55, .55, 1, 10), '#ffe9a0', [x, y + 8.7, -9], [0, 0, 0], 1, .9).poser(new T.ConeGeometry(.85, .8, 12), '#b2452f', [x, y + 9.6, -9]); const m = new T.Mesh(p.fin(), MAT); m.castShadow = true; this.g.add(m);
    }
  }
  ciel() {
    const u = this.u = { haut: { value: new T.Color() }, milieu: { value: new T.Color() }, bas: { value: new T.Color() }, soleil: { value: new T.Vector3(.3, .7, 1) }, feu: { value: new T.Color() }, nuit: { value: 0 }, ratio: { value: 1 }, temps: TEMPS, aurore: { value: this.d.neige ? 1 : 0 }, dx: { value: 0 } };
    this.voute = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: BRUIT_GLSL + `varying vec2 v; uniform vec3 haut, milieu, bas, soleil, feu; uniform float nuit, ratio, temps, aurore, dx;
      void main(){ float y = v.y; vec3 c = mix(bas, milieu, smoothstep(.5, .74, y)); c = mix(c, haut, smoothstep(.68, 1.08, y)); vec2 p = vec2((v.x - soleil.x) * ratio, v.y - soleil.y); float d = length(p);
        c += feu * (exp(-d * 5.) * .55 + exp(-d * 16.) * .5) * soleil.z; c = mix(c, vec3(1., .96, .82), smoothstep(.052, .047, d) * soleil.z);
        vec2 q = vec2((v.x + dx * .02) * ratio, v.y) * 62.; vec2 i = floor(q); float h = ha(i); vec2 o = fract(q) - .5 - (vec2(ha(i + 7.), ha(i + 13.)) - .5) * .7; c += vec3(.95, .95, 1.) * smoothstep(.09 * h, 0., length(o)) * step(.8, h) * nuit * (.6 + .4 * sin(temps * 2. + h * 90.)) * smoothstep(.35, .7, y);
        if (aurore * nuit > .01) { float X = (v.x + dx * .01) * ratio * 2.2; float w = br(vec2(X + temps * .06, 1.)) * .32 + .5; float b = br(vec2(X * 5. + temps * .25, 3.)); float a = smoothstep(w, w + .05, y) * exp(-(y - w) * (4.5 + b * 4.)) * (.35 + .65 * b); c += mix(vec3(.15, .95, .6), vec3(.55, .3, .9), smoothstep(0., .35, y - w)) * a * .55 * aurore * nuit; }
        c += (ha(v * 913.) - .5) * .012; gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n
      }` })); this.voute.frustumCulled = false; this.voute.renderOrder = -10; this.s.add(this.voute); this.jete.push(this.voute);
    this.lune = new T.Mesh(this.modeles.lune, new T.MeshBasicMaterial({ vertexColors: true, fog: false })); this.lune.renderOrder = -8; this.s.add(this.lune); this.jete.push(this.lune);
    // Nuages en pâte douce
    const k = document.createElement('canvas'); k.width = 256; k.height = 128; const x = k.getContext('2d'); for (const [a, b, c] of [[70, 84, 34], [110, 62, 44], [156, 70, 38], [192, 88, 28], [128, 92, 34]]) { const g = x.createRadialGradient(a, b - 6, c * .35, a, b, c); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); }
    this.nuageMat = new T.SpriteMaterial({ map: new T.CanvasTexture(k), fog: false, depthWrite: false, transparent: true, opacity: .8 }); this.nuages = [];
    for (let i = 0; i < 9; i++) { const s = new T.Sprite(this.nuageMat), t = 34 + this.r() * 46; s.scale.set(t, t * .42, 1); s.renderOrder = -7; this.s.add(s); this.jete.push(s); this.nuages.push({ s, x: this.r() * 360, y: 24 + this.r() * 44, v: .5 + this.r() }); }
  }
  soleils() {
    this.sol1 = new T.DirectionalLight('#fff', 2); this.sol1.castShadow = true; this.sol1.shadow.mapSize.set(1024, 1024); const c = this.sol1.shadow.camera; c.left = -17; c.right = 17; c.top = 15; c.bottom = -12; c.near = 1; c.far = 70; this.sol1.shadow.bias = -.0012; this.sol1.shadow.normalBias = .03;
    this.hemi = new T.HemisphereLight('#fff', '#fff', 1); this.s.fog = new T.Fog('#fff', 30, 130); this.s.add(this.sol1, this.sol1.target, this.hemi); this.jete.push(this.sol1, this.sol1.target, this.hemi);
  }
  camp() {
    const x = this.p.fin + 6.3, M = this.modeles, pose = (g, X, z, t, a = 0, h = 0) => { const m = new T.Mesh(g, ARGILE); m.position.set(X, this.sol(X, z) + h, z); m.scale.setScalar(t); m.rotation.y = a; m.castShadow = true; this.g.add(m); return m; };
    this.tente = pose(M.tente, x + 3.1, -3.4, 1.75, -.35, 1.15); this.tente0 = this.tente.position.y; this.feu = pose(M.feu, x, -.55, .42, .2, .33); this.feu.castShadow = false;
    const p = new Pate(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; p.poser(new T.IcosahedronGeometry(1, 1), '#8d857c', [x + Math.cos(a) * .56, this.sol(x, -.55) + .05, -.55 + Math.sin(a) * .5], [a, a, 0], [.14, .1, .12]); }
    p.barre([x - 2.6, this.sol(x - 2, -2.4) + .2, -2.3], [x - .9, this.sol(x - 1, -2.4) + .2, -2.75], .2, '#80593b').barre([x + .9, this.sol(x + 1, -.6) + .16, -2.4], [x + 1.7, this.sol(x + 1.6, -.6) + .16, -1.5], .17, '#80593b'); const m = new T.Mesh(p.fin(), MAT); m.castShadow = m.receiveShadow = true; this.g.add(m);
    if (!this.d.neige && !this.d.feu) { const a = new T.Mesh(plante('TwistedTree_5', { teintes: this.d.t2 || (this.d.mer ? ['#5f7d3c', '#c3c95e'] : ['#a3321c', '#f08a32']) }), FEUILLE); a.position.set(x + 7.4, this.sol(x + 7.4, -6.5) - .15, -6.5); a.rotation.y = 2.4; a.castShadow = true; this.g.add(a); }      // le grand arbre qui veille sur le bivouac
    for (const [X, z, h] of [[x - 3.4, -1.9, 0], [x + 5.4, -1.8, 0]]) pose(M.lanterne, X, z, .26, -.3, .24 + h);
    this.aidan = aidan(); this.aidan.g.position.set(x + 2.35, this.sol(x + 2.35, -.35), -.35); this.aidan.g.rotation.y = -.8; this.g.add(this.aidan.g);
    if (this.etang) this.bord(pose);
    this.flamme = new T.PointLight('#ff9a3c', 0, 17, 1.3); this.flamme.position.set(x, this.sol(x, -.5) + 1.1, .5); this.s.add(this.flamme); this.jete.push(this.flamme); this.places = [[-1.9, -2.2, .5], [-1.15, -2.45, .3], [1.0, -2.3, -.35], [1.75, -1.35, -.9], [-.1, -3.1, 0], [-2.7, -1.5, .8], [-3.25, -2.5, .6], [-1, -3.5, .2], [.8, -3.5, -.1]].map(([a, z, r]) => [x + a, z, r]); this.xfeu = x;
  }
  /* Au bord de l'eau : la surface, des roseaux, des nénuphars, et une lanterne pour pêcher le soir */
  bord(pose) {
    const e = this.etang, r = this.r, p = new Pate(), m = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: this.d.neige ? '#7fb6cf' : '#3f9ab4', emissive: '#1d5a70', emissiveIntensity: .4, transparent: true, opacity: .9 })); m.scale.set(e.rx * 1.06, 1, e.rz * 1.06); m.position.set(e.x, e.y, e.z); this.g.add(m); this.eauEtang = m.material;
    for (let i = 0; i < 46; i++) { const a = .5 + r() * 2.9 + Math.PI, k = .97 + r() * .12, x = e.x + Math.cos(a) * e.rx * k, z = e.z + Math.sin(a) * e.rz * k, h = .5 + r() * .7, w = (r() - .5) * .25; p.barre([x, e.y - .2, z], [x + w, e.y + h, z], .016, '#6f9a45', .008, 4); if (i % 3 === 0) p.barre([x + w, e.y + h - .05, z], [x + w * 1.15, e.y + h + .17, z], .035, '#7a4b2a', .03, 6); }
    if (!this.d.neige) for (let i = 0; i < 9; i++) { const a = r() * 6.3, k = .45 + r() * .4, x = e.x + 1 + Math.cos(a) * e.rx * k * .8, z = e.z - Math.abs(Math.sin(a)) * e.rz * k; p.poser(new T.CylinderGeometry(1, 1, .03, 12), '#5d9a4a', [x, e.y + .03, z], [0, 0, 0], [.24 + r() * .14, 1, .2 + r() * .1]); if (i % 3 === 0) p.poser(new T.ConeGeometry(.09, .14, 7), '#f4b8c8', [x, e.y + .11, z]); }
    for (let i = 0; i < 12; i++) { const a = Math.PI * (.1 + i / 14), x = e.x + Math.cos(a) * e.rx * 1.1, z = e.z + Math.sin(a) * e.rz * 1.1; p.poser(new T.IcosahedronGeometry(1, 1), this.d.roche, [x, e.y + .02, z], [r() * 3, r() * 3, 0], [.16 + r() * .2, .1 + r() * .08, .16]); }
    const o = new T.Mesh(p.fin(), MAT); o.castShadow = true; this.g.add(o); pose(this.modeles.lanterne, e.x - e.rx - 1.7, -5, .3, -.3, .28);
  }
  /* n : sardines plantées sur 4. Sans tente montée, la toile reste par terre. */
  monter(n) { const k = .12 + .22 * n; this.tente.scale.y = 1.75 * k; this.tente.position.y = this.tente0 - 1.15 * (1 - k); }
  asseoir(copains) {          // ceux qu'on a ramenés s'installent autour du feu
    this.assis = copains.slice(0, this.places.length).map((n, i) => { const [x, z, a] = this.places[i], { g, t } = assis(this.modeles, n); g.position.set(x, this.sol(x, z) + (z < -2 && i < 5 ? .3 : .02), z); g.rotation.y = a; g.scale.setScalar(.01); this.g.add(g); return { g, t, d: i * .28 }; }); this.depuis = 0;
  }
  particules() {
    // Ce qui flotte dans l'air : feuilles, pollen ou neige, toujours autour de la caméra
    const n = this.d.neige ? 420 : this.d.feu ? 170 : 110, P = new Float32Array(n * 3).map(() => Math.random()), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3));
    this.air = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { temps: TEMPS, cam: { value: new T.Vector3() }, px: { value: 1 }, teinte: { value: new T.Color() }, chute: { value: this.d.neige ? 1.5 : this.d.feu ? -1.1 : .35 }, taille: { value: this.d.neige ? .085 : .06 } },
      vertexShader: 'uniform float temps, px, chute, taille; uniform vec3 cam; varying float a; void main(){ vec3 B = vec3(34., 18., 18.); vec3 p = position * B; p.x += sin(temps * .7 + position.z * 30.) * .8 - temps * 1.1; p.y -= temps * chute * (.6 + position.x); p = mod(p - vec3(cam.x, cam.y, 0.), B) - B * .5; p += vec3(cam.x, cam.y, -3.); vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = px * taille * (.5 + position.y) / -m.z; a = .55 + .4 * sin(temps * 2. + position.x * 40.); }',
      fragmentShader: 'uniform vec3 teinte; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(teinte, smoothstep(.5, .2, d) * a);\n#include <colorspace_fragment>\n }' })); this.air.frustumCulled = false; this.s.add(this.air); this.jete.push(this.air);
    // Les lucioles à ramasser
    const L = this.p.lucioles, q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(L.flatMap(l => [l.x, l.y, 0]), 3)); this.pris = new T.Float32BufferAttribute(new Float32Array(L.length), 1); q.setAttribute('pris', this.pris);
    this.luc = new T.Points(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { temps: TEMPS, px: this.air.material.uniforms.px }, vertexShader: 'attribute float pris; uniform float temps, px; varying float a; void main(){ vec3 p = position; p.y += sin(temps * 2.4 + position.x) * .09 + pris * 1.2; a = 1. - pris; vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = px * (1. + .12 * sin(temps * 5. + position.x * 3.) + pris * .9) / -m.z * step(pris, .99); }',
      fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; float h = pow(max(0., 1. - d), 2.2); vec3 c = mix(vec3(1., .62, .08), vec3(1., 1., .8), smoothstep(.5, .1, d)); gl_FragColor = vec4(c, (h * .8 + smoothstep(.26, .2, d)) * a);\n#include <colorspace_fragment>\n }' })); this.luc.frustumCulled = false; this.g.add(this.luc);
  }
  heure(n) {
    const K = this.d.heures; let i = 0; while (i < K.length - 2 && n > K[i + 1].t) i++; const a = K[i], b = K[i + 1], t = Math.max(0, Math.min(1, (n - a.t) / (b.t - a.t))), m = (c, k) => c.copy(a[k]).lerp(b[k], t), nuit = this.nuit = Math.max(0, Math.min(1, (n - .78) / .22));
    m(this.u.haut.value, 'haut'); m(this.u.milieu.value, 'milieu'); m(this.u.bas.value, 'bas'); m(this.sol1.color, 'soleil'); this.sol1.intensity = a.force + (b.force - a.force) * t; m(this.hemi.color, 'ambiance'); m(this.hemi.groundColor, 'sol'); this.hemi.intensity = (a.fa + (b.fa - a.fa) * t) * 1.15; m(this.s.fog.color, 'brume');
    this.u.feu.value.copy(this.sol1.color); this.u.nuit.value = nuit; this.u.soleil.value.set(.68 + n * .06, .93 - n * .36, Math.max(0, 1 - Math.max(0, n - .86) / .12)); this.hauteur = Math.max(.34, 1 - n * .62);
    const { gris = 0, brume = 0 } = this.temps, E = this.eclair; if (gris || E) {      // temps couvert : tout tire vers le gris, et un éclair blanchit la scène
      const G = C(this.d.neige ? '#c3ccd8' : '#98a5ac').lerp(C('#1c2536'), nuit * .85), k = gris * .88; this.u.haut.value.lerp(G.clone().multiplyScalar(.72), k); this.u.milieu.value.lerp(G, k); this.u.bas.value.lerp(G.clone().multiplyScalar(1.12), k); this.s.fog.color.lerp(G, k); this.sol1.intensity *= 1 - gris * .62; this.hemi.intensity *= 1 - gris * .12; this.u.soleil.value.z *= 1 - Math.min(1, gris * 1.5); this.u.nuit.value *= 1 - gris;
      if (E) { const B = C('#dfe8ff'); for (const c of [this.u.haut.value, this.u.milieu.value, this.u.bas.value]) c.lerp(B, E * .6); this.hemi.intensity += E * 2.2; }
    }
    for (const k of this.monts) k.dose.value = k.dose0 + (1 - k.dose0) * brume * .9;
    for (const k of this.monts) { k.voile.value.copy(this.u.bas.value).lerp(this.s.fog.color, .5); k.nuit.value.copy(this.hemi.color).multiplyScalar(.95 - nuit * .45); } this.nuageMat.color.copy(this.u.bas.value).lerp(C('#ffffff'), .5 * (1 - nuit)); this.nuageMat.color.multiplyScalar(1 - (this.temps.gris || 0) * .42); this.nuageMat.opacity = .85 - nuit * .55;
    this.air.material.uniforms.teinte.value.copy(this.d.neige ? C('#ffffff') : this.d.feu ? C('#ff9a3c') : this.sol1.color); if (this.mer) { const u = this.mer.material.uniforms; u.ciel.value.copy(this.u.bas.value).lerp(this.u.milieu.value, .4); u.sol.value.copy(this.sol1.color).multiplyScalar(1 - nuit * .5); u.fond.value.set('#1f7f9c').multiply(C('#ffffff').lerp(C('#31476e'), nuit)).lerp(this.u.haut.value, .2); }
  }
  suivre(cam, x, y, dt, ratio) {
    this.u.ratio.value = ratio; this.u.dx.value = cam.position.x * .02; const s = this.sol1; s.target.position.set(x + 2, y, -2); s.position.set(x - 9, y + 8 + 17 * this.hauteur, 15); if (this.mer) this.mer.material.uniforms.sx.value = cam.position.x + 60 * ratio / 1.8;
    this.monts.forEach(({ o }, i) => { o.position.y = cam.position.y * (.93 + i * .03) - (this.d.mer ? 0 : 7) + (this.d.mer ? this.mini * .0 : 0); if (this.d.mer) o.position.y = this.mer.position.y + 1; });
    this.nuages.forEach(n => { n.x += dt * n.v; const X = cam.position.x * .82 + ((n.x + cam.position.x * .18 * -1) % 360 + 360) % 360 - 180; n.s.position.set(X, cam.position.y * .95 + n.y, -215); });
    const a = Math.max(0, this.nuit - .3) / .7; this.lune.visible = a > 0; this.lune.position.set(cam.position.x + Math.min(20, 18 * ratio), cam.position.y + 26 + a * 14, -160); this.lune.scale.setScalar(8.5); this.lune.material.color.setScalar(.55 + .5 * a);
    this.air.material.uniforms.cam.value.copy(cam.position); const t = TEMPS.value, f = Math.max(.25, this.nuit); this.flamme.intensity = (16 + 26 * f) * (.85 + .1 * Math.sin(t * 11) + .07 * Math.sin(t * 23)); this.feu.scale.set(.42, .42 * (1 + .07 * Math.sin(t * 9) + .05 * Math.sin(t * 17)), .42);
    animer(this.aidan, t, Math.max(0, 1 - Math.abs(x - this.xfeu + 6) / 5)); if (this.mienne) this.mienne.t.rotation.z = Math.sin(t * 1.6) * .05;
    if (this.assis) { this.depuis += dt; for (const q of this.assis) { const e = Math.max(0, Math.min(1, (this.depuis - q.d) * 2.6)), k = e < 1 ? e * (1 + Math.sin(e * Math.PI) * .35) : 1; q.g.scale.setScalar(Math.max(.01, k)); q.t.rotation.z = Math.sin(t * 1.8 + q.d * 9) * .08; q.t.position.y = .78 + Math.abs(Math.sin(t * 2.2 + q.d * 7)) * .02; } }
    const P = this.pris.array; let bouge = false; for (let i = 0; i < P.length; i++) if (P[i] > 0 && P[i] < 1) { P[i] = Math.min(1, P[i] + dt * 3); bouge = true; } if (bouge) this.pris.needsUpdate = true;
  }
  ombres(oui) { this.sol1.castShadow = oui; }
  fermer() { this.s.remove(this.g, ...this.jete); const partage = new Set(Object.values(this.modeles)); this.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !partage.has(o.geometry)) o.geometry.dispose(); }); this.jete.forEach(o => { if (o.geometry && !partage.has(o.geometry) && !o.isSprite) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); }); this.nuageMat.map.dispose(); }
}
