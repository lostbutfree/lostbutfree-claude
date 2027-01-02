/* Le monde autour du chemin : terrain, arbres, montagnes, ciel qui passe de l'après-midi à la nuit. */
import { T, Pate, ARGILE, MAT, SOL, BOIS, PLANCHE, TOILE, ARBRE, HERBE, TEMPS } from './formes.js';
import { GEL } from './brut.js';
import { RAMURE, sapin, feuillu, fougere, buisson } from './foret.js';
import { objet, ajouter } from './objets.js';
import { assis, aidan, animer } from './elfes.js';
import { PAYSAGES, Delires, fond } from './delires.js';
import { choisir, gene, poser, habiller } from './sites.js';
const C = c => new T.Color(c);
export const DECALE = .62;                 // décalage d'un looping en profondeur, à l'entrée et à la sortie
/* Quatre moments : fin d'après-midi, heure dorée, crépuscule, nuit */
const cle = (t, haut, milieu, bas, soleil, force, ambiance, sol, fa, brume) => ({ t, haut: C(haut), milieu: C(milieu), bas: C(bas), soleil: C(soleil), force, ambiance: C(ambiance), sol: C(sol), fa, brume: C(brume) });
const DECORS = {
  foret: { clair: 1.2, heures: [cle(0, '#5f7482', '#98a3a5', '#c8c2ae', '#f0dcb8', 3.3, '#aab8bd', '#4a4332', 1.25, '#a3a899'), cle(.5, '#4f606d', '#a09482', '#d2a873', '#eaa868', 3.2, '#a79f97', '#40382a', 1.15, '#a59477'), cle(.85, '#2a3441', '#5d5856', '#b98258', '#e0a06c', 2.3, '#8b93a0', '#38332e', 1.55, '#655c54'), cle(1, '#080c14', '#121a26', '#26313f', '#8ba4c8', .95, '#4b5b76', '#15171d', 1.15, '#141b25')],
    herbe: ['#67663c', '#484a2c', '#7d7046'], terre: '#6d5742', roche: '#6c6a65', monts: ['#3c4538', '#55605a', '#77817e'], t1: ['#2c3a22', '#6b7440'], t2: ['#4a3a1e', '#8a6a2c'], arbres: 'mixte', densite: 1 },
  cote: { heures: [cle(0, '#56707f', '#93a5ac', '#cdcbbb', '#f3e4c6', 3.4, '#b2c0c6', '#55503a', 1.3, '#adb6b2'), cle(.5, '#4c5f6d', '#a8988a', '#d8ae7c', '#ecac6e', 3.2, '#aaa39c', '#483f2e', 1.15, '#ab9c86'), cle(.85, '#262f3e', '#5f5354', '#b26d44', '#d87e48', 1.9, '#727684', '#302b2a', 1.1, '#63574f'), cle(1, '#080d16', '#131d2b', '#2a3747', '#8ca8cc', .95, '#4d5f7c', '#15181f', 1.15, '#151e2a')],
    herbe: ['#767245', '#555833', '#8f8352'], terre: '#8a7557', roche: '#77736a', monts: ['#4a5348', '#606c68', '#818d8d'], arbres: 'genets', densite: .75, mer: true },
  col: { heures: [cle(0, '#5b6f80', '#98a8b3', '#ccd0cf', '#f2e8d6', 2.5, '#a9b8c6', '#666f7c', 1.25, '#aab4bb'), cle(.45, '#4d5f70', '#a59c9a', '#d3b08c', '#ecb482', 2.3, '#a8a8b0', '#565a66', 1.1, '#aba39d'), cle(.8, '#232c3a', '#5b5560', '#b27654', '#d8865a', 1.5, '#747a8c', '#383a46', 1.05, '#665f63'), cle(1, '#060b14', '#101a29', '#243344', '#93b0d8', .95, '#50637f', '#1a202b', 1.15, '#131c28')],
    herbe: ['#c3cad0', '#a3adb6', '#6f7458'], terre: '#7f7c7d', roche: '#5e6268', monts: ['#4a535e', '#67727d', '#8d979f'], arbres: 'sapins', densite: .8, neige: true },
  volcan: { clair: 1.5, heures: [cle(0, '#2e2a33', '#6a4f4c', '#b67e58', '#e0a47c', 2.6, '#96888a', '#463430', 1.3, '#6f5b56'), cle(.5, '#211e28', '#573c3c', '#b0643c', '#dc8c5c', 2.3, '#877a80', '#42302c', 1.2, '#5a4644'), cle(.85, '#14131b', '#38262a', '#96472a', '#d06c44', 1.7, '#6b6472', '#38282a', 1.2, '#3c2c2f'), cle(1, '#08080f', '#1b1319', '#5c2a1c', '#9c98c0', 1, '#575266', '#2c2022', 1.25, '#211820')],
    herbe: ['#3a3434', '#2a2728', '#4a3c36'], terre: '#5b4a42', roche: '#302c2f', monts: ['#2c2428', '#3a2f33', '#4c3e41'], arbres: 'morts', densite: .42, feu: true }
};
/* La clairière au fil des saisons : la forêt, autrement peinte */
{ const F = DECORS.foret, H = DECORS.col; [['#69713e', '#4a542e', '#7f7d48', ['#34441f', '#7d8a45'], ['#4c5226', '#93934e']], ['#6f6b3d', '#4f502e', '#877a4a', ['#2c3a22', '#66703c'], ['#343f22', '#75753f']], ['#6b5a36', '#50442b', '#7e6238', ['#6b4218', '#c48a38'], ['#5f3416', '#b0662c']]].forEach(([a, b, c, t1, t2], i) => { DECORS['clairiere-' + i] = { ...F, herbe: [a, b, c], t1, t2, champ: true }; }); DECORS['clairiere-3'] = { ...H, arbres: 'sapins', champ: true }; }
/* Les courses en plus : le paysage d'à côté, repeint (delires.js) */
for (const [k, { base, heures, ...d }] of Object.entries(PAYSAGES)) DECORS[k] = { ...DECORS[base], ...(heures ? { heures: heures.map(h => cle(...h)) } : {}), ...d };
const bruit = (x, z) => Math.sin(x * .13 + z * .31) * .5 + Math.sin(x * .047 - z * .17 + 2) * .8 + Math.sin(x * .31 + z * .07 + 5) * .22;

/* ---------- Modèles du décor ---------- */
function caillou(r, c, neige) { const g = new T.IcosahedronGeometry(1, 2), P = g.attributes.position, m = new Map(), a = r() * 9; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, .7 + r() * .12 + .28 * Math.abs(Math.sin(P.getX(i) * 2.3 + a) * Math.cos(P.getZ(i) * 2.1 - a)) + .1 * Math.sin(P.getY(i) * 4 + a)); const s = m.get(k); P.setXYZ(i, P.getX(i) * s, P.getY(i) * s * .75, P.getZ(i) * s); } g.computeVertexNormals(); return new Pate().poser(g, 0, [0, 0, 0], [0, 0, 0], 1, 0, (x, y) => neige && y > .35 ? '#cdd4d9' : C(c).multiplyScalar(.85 + y * .25).getStyle()).fin(); }
function touffe(r, c1, c2) { const P = [], K = [], I = [], a = C(c1), b = C(c2); for (let i = 0; i < 13; i++) { const t = r() * 6.3, d = r() * .17, x = Math.cos(t) * d, z = Math.sin(t) * d, h = .16 + r() * r() * .5, w = .008 + r() * .009, px = (r() - .5) * .34, n = P.length / 3; P.push(x - w, 0, z, x + w, 0, z, x + px, h, z + (r() - .5) * .1); K.push(a.r, a.g, a.b, 1, a.r, a.g, a.b, 1, b.r, b.g, b.b, 1); I.push(n, n + 1, n + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : i % 3 === 2 ? .3 : 0), 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 4)); g.setIndex(I); return g; }

/* Une canadienne en grosse toile, rapiécée, avec ses deux mâts et ses cordes. Le bas est à -.657, comme l'attend monter(). */
function tente() {
  const p = new Pate(), b = -.657, H = .86, L = .62, W = .66, pan = (s, c) => { const g = new T.PlaneGeometry(1, 1, 8, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) * 2, v = P.getY(i) + .5; P.setXYZ(i, s * (W * (1 - v) - Math.sin(v * 3.14) * .05 * (1 - u * u * .6)), b + H * v - (1 - u * u) * .045 * v, u * L); } g.computeVertexNormals(); p.poser(g, c); };
  pan(1, '#57533f'); pan(-1, '#4f4b39'); const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute([-W, b, -L, W, b, -L, 0, b + H, -L, -W, b, L, -W * .22, b, L + .02, 0, b + H, L, W, b, L, 0, b + H, L, W * .62, b, L + .16], 3)); f.computeVertexNormals(); p.poser(f, '#46432f'); p.poser(new T.PlaneGeometry(W * 1.9, L * 1.9).rotateX(-Math.PI / 2), '#1d1a16', [0, b + .012, 0]);
  p.poser(new T.PlaneGeometry(.2, .16), '#7a6a4a', [W * .52, b + .4, .2], [-.3, Math.PI / 2 - .1, 0]); for (const z of [-L, L]) { p.barre([0, b, z], [0, b + H + .07, z], .016, '#3a2e24', .014, 6).barre([0, b + H + .03, z], [0, b, z * 1.95], .005, '#8d8266', .005, 4); for (const s of [-1, 1]) p.barre([s * W * .5, b + H * .5, z], [s * W * 1.45, b, z * 1.2], .005, '#8d8266', .005, 4); } return p.fin();
}
/* Une lampe-tempête */
const lanterne = () => objet('lanterne');
/* Le feu : des bûches noircies, et deux nappes de flammes calculées */
function feu() {
  const g = new T.Group(), p = new Pate(); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .2; p.barre([Math.cos(a) * .42, .05, Math.sin(a) * .36], [Math.cos(a + 3) * .06, .3, Math.sin(a + 3) * .06], .055, i % 2 ? '#1c1714' : '#2e231b', .04, 7); } p.poser(new T.SphereGeometry(1, 10, 6), '#ff5a14', [0, .03, 0], [0, 0, 0], [.27, .07, .24], .75); g.add(new T.Mesh(p.fin(), BOIS));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { temps: TEMPS }, vertexShader: 'varying vec2 v; varying float s; void main(){ v = uv; s = modelMatrix[3].x + position.z * 9.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: BRUIT_GLSL + `varying vec2 v; varying float s; uniform float temps; void main(){ vec2 p = vec2((v.x - .5) * 2., v.y); float t = temps * 1.5; p.x += (br(vec2(p.x * 2. + s, p.y * 2.6 - t * 1.6)) - .5) * .75 * p.y; float n = br(vec2(p.x * 4.5 + s, p.y * 3.4 - t * 2.4)) * .6 + br(vec2(p.x * 10., p.y * 7. - t * 4.)) * .4; float f = (1. - abs(p.x) * (1.25 + p.y * 1.9)) * (1.08 - p.y) - (1. - n) * (.2 + p.y * .95); f *= smoothstep(0., .1, p.y); float a = smoothstep(.0, .32, f); vec3 c = mix(vec3(.75, .1, .01), vec3(1., .42, .06), smoothstep(.05, .35, f)); c = mix(c, vec3(1., .82, .42), smoothstep(.34, .7, f)); gl_FragColor = vec4(c * a * 1.25, a);\n#include <colorspace_fragment>\n }` });
  for (const [z, l, h] of [[0, 1.05, 1.35], [.12, .8, 1]]) { const q = new T.Mesh(new T.PlaneGeometry(l, h).translate(0, h / 2 + .03, z), m); q.renderOrder = 3; g.add(q); } return g;
}

const BRUIT_GLSL = 'float ha(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}';

/* Le tour du feu : les troncs (x, z d'un bout à l'autre, grosseur), puis les sièges (tronc et place dessus, ou par terre en x, z), dans l'ordre où ils se remplissent */
const TRONCS = [[-3.05, -1.95, -.95, -2.75, .2], [-.6, -3.1, .95, -3.1, .2], [1.2, -2.6, 2.1, -1.55, .19]], PLACES = [[1, .25], [2, .25], [1, .75], [0, .83], [2, .77], [0, .5], ['sol', 1.2, 1.15], [0, .17], ['sol', -1.15, .75]];
export class Decor {
  constructor(scene, parcours) {
    this.p = parcours; this.s = scene; this.g = new T.Group(); scene.add(this.g); this.d = DECORS[parcours.decor]; this.r = parcours.hasard; this.jete = [];
    this.temps = {}; this.eclair = 0; GEL.value = this.d.neige ? 1 : 0;
    // Hauteurs adoucies : loin du chemin, le relief oublie les petites bosses
    const { h } = parcours, N = h.length, doux = l => { const s = new Float64Array(N + 1), o = new Float32Array(N); for (let i = 0; i < N; i++) s[i + 1] = s[i] + h[i]; for (let i = 0; i < N; i++) { const a = Math.max(0, i - l), b = Math.min(N, i + l + 1); o[i] = (s[b] - s[a]) / (b - a); } return o; };
    this.h1 = doux(45); this.h2 = doux(190); this.mini = Math.min(...this.h2);
    if (!this.d.feu && !this.d.sec) { const x = parcours.fin + 20.5; this.etang = { x, z: -5, rx: 5.6, rz: 3.1, y: parcours.vu(x - 6) - .22 }; }      // l'étang du camp
    this.sites = choisir(this); this.ciel(); this.soleils(); this.terrain(); this.plantes(); this.lieux = poser(this); this.objets(); this.delires = parcours.effets.length || parcours.dangers.length || this.d.geants || parcours.objets.some(o => o.type === 'botte') ? new Delires(this) : null; this.loin(); this.camp(); this.particules(); this.heure(0);
  }
  liss(t, x) { const u = Math.max(0, Math.min(t.length - 1.01, (x - this.p.debut) * 10)), i = u | 0; return t[i] + (t[i + 1] - t[i]) * (u - i); }
  /* Hauteur du sol à n'importe quelle profondeur z (0 = le chemin, négatif = derrière) */
  sol(x, z) {
    const a = Math.abs(z), h0 = this.p.vu(x); if (a < 1.15) return h0 - (a > .9 ? .03 : 0);
    for (const g of this.p.gouffres) if (x > g.x0 - 2 && x < g.x1 + 2) { const t = x < g.x0 ? (x - g.x0 + 2) / 2 : x > g.x1 ? (g.x1 + 2 - x) / 2 : 1, n = this.pente(x, z); const y = n + (h0 - .03 * a * (z > 0) - n) * t; return this.d.ile ? Math.min(n, y) : y; }   // un gouffre traverse tout le paysage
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
  /* La lave (ou le vide) d'un trou : à plat derrière, puis elle descend avec le talus devant le chemin, sans déborder de ses berges */
  coulee(e) {
    const P = [], I = [], Z = [-64, 1.5, 2.2, 2.8, 3.6, 4.4, 5.7, 7, 9, 11, 14, 16], m = (e.x0 + e.x1) / 2;
    Z.forEach((z, i) => { const y = z < 2 ? e.y : Math.min(e.y, this.sol(m, z) + .45), marge = z < 2 ? .5 : .12; P.push(e.x0 - marge, y, z, e.x1 + marge, y, z); if (i) { const q = i * 2; I.push(q - 2, q, q - 1, q - 1, q, q + 1); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  terrain() {
    const Z = [-64, -46, -33, -24, -18, -13.5, -10, -7, -4.6, -2.9, -1.7, -1.12, -.45, .45, 1.12, 1.7, 2.8, 4.4, 7, 11, 17], dx = .25, { debut, bout } = this.p, LONG = 40, { herbe, terre, roche, neige, mer } = this.d;
    const H = herbe.map(C), TE = C(terre), TS = C(terre).multiplyScalar(.82), RO = C(roche), SA = C('#a89a78'), BR = C('#c23c10'), c = new T.Color();
    for (let x0 = debut; x0 < bout - 1; x0 += LONG) {
      const n = Math.min(LONG, bout - 1 - x0) / dx | 0, P = [], K = [], I = [], m = Z.length;
      for (let i = 0; i <= n; i++) for (let k = 0; k < m; k++) {
        const x = x0 + i * dx, z = Z[k], b = bruit(x * 2.2, z * 3), y = this.sol(x, z), pente = Math.abs(this.sol(x + .3, z) - y) / .3;
        P.push(x, y, z); const a = Math.abs(z);
        if (a < 1) c.copy(TE).lerp(TS, .5 + .5 * Math.sin(x * 1.7 + z * 9) * Math.sin(x * .6)).lerp(RO, Math.min(.5, pente * .35)); else { c.copy(H[1]).lerp(H[0], .5 + b * .35).lerp(H[2], Math.max(0, bruit(x * .9, z) * .5 - .1)); if (a < 1.3) c.lerp(TE, .45); if (pente > .9 || z > 6) c.lerp(RO, Math.min(.85, z > 6 ? (z - 6) / 6 : pente * .4)); if (mer && z < -14) c.lerp(z < -30 ? SA : RO, .8); if (neige && a > 1.3) c.lerp(H[0], .35); }
        if (this.d.feu) { const e = this.p.eaux.find(e => x > e.x0 - 1.2 && x < e.x1 + 1.2); if (e) { const q = Math.exp(-Math.max(0, e.x0 - x, x - e.x1) * 3.2) * (.7 + .3 * b); c.lerp(RO, .82).lerp(BR, Math.min(.8, q * .8)); }; }
        K.push(c.r, c.g, c.b, 1); if (i < n && k < m - 1) { const q = i * m + k; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 4)); g.setIndex(I); g.computeVertexNormals();
      // Aux coutures, les normales viennent du relief lui-même
      const Nn = g.attributes.normal, e = .2; for (const i of [0, n]) for (let k = 0; k < m; k++) { const x = x0 + i * dx, z = Z[k], v = new T.Vector3(this.sol(x - e, z) - this.sol(x + e, z), 2 * e, this.sol(x, z - e) - this.sol(x, z + e)).normalize(); Nn.setXYZ(i * m + k, v.x, v.y, v.z); }
      const o = new T.Mesh(g, SOL); o.receiveShadow = true; this.g.add(o);
    }
  }
  /* Sème des copies d'une forme, par tronçons pour que la carte graphique ignore ce qui est hors champ */
  semer(geo, mat, liste, ombre) {
    const B = 45, paquets = new Map(); for (const q of liste) { const k = Math.floor(q[0] / B); paquets.has(k) ? paquets.get(k).push(q) : paquets.set(k, [q]); }
    const m = new T.Matrix4(), e = new T.Euler(), Q = new T.Quaternion(), s = new T.Vector3(), v = new T.Vector3(), c = new T.Color();
    for (const l of paquets.values()) { const o = new T.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, t, a, teinte], i) => { o.setMatrixAt(i, m.compose(v.set(x, y, z), Q.setFromEuler(e.set(0, a, 0)), s.set(t, t * (1 + .15 * Math.sin(x * 7)), t))); o.setColorAt(i, c.setScalar(teinte || 1)); }); o.castShadow = ombre; o.computeBoundingSphere(); this.g.add(o); }
  }
  libre(x, z) { if (this.d.champ && x > this.p.fin - 9.5 && x < this.p.fin + 12 && z > -9.6 && z < 3.5) return false; if (Math.abs(x - 11) < 1.6 && z < 0 && z > -3.2 || Math.abs(x - 11) < .9 && z > 0) return false; const e = this.etang; if (e && z < 1 && (Math.hypot((x - e.x) / (e.rx + .5), (z - e.z) / (e.rz + .4)) < 1 || Math.abs(x - e.x + e.rx + .9) < 1.5 && z > -7 || (Math.abs(x - e.x) < e.rx && z > e.z))) return false; return !this.p.gouffres.some(g => x > g.x0 - 1.5 && x < g.x1 + 1.5) && !this.p.objets.some(o => o.type === 'boucle' && Math.abs(x - o.x) < o.R + 1.5 && z > -5) && !(z > -1.6 && this.p.objets.some(o => o.H && Math.abs(x - o.x) < (o.l || .5) * .5 + (z > 0 ? 1.1 : .7))) && !(Math.abs(x - this.p.fin - 7) < 9 && z > -8 && z < 4) && !this.p.eaux.some(e => x > e.x0 - .6 && x < e.x1 + .6) && !this.p.objets.some(o => o.type === 'pont' && x > o.x - 1 && x < o.x + o.L + 1); }
  plantes() {
    const r = this.r, { debut, bout } = this.p, d = this.d, L = bout - debut, X = () => debut + 2 + r() * (L - 4), A = [[], [], [], []], lieu = (z, t, haut) => { const x = X(), q = this.libre(x, z) ? [x, this.sol(x, z) - .06 * t, z, t, r() * 6.3, .82 + r() * .32] : null; return q && gene(this.sites, x, z, haut) ? null : q; }, mets = (l, q) => q && l.push(q);
    if (d.arbres === 'aucun') ; else if (d.arbres !== 'genets') for (let i = 0; i < L * 1.5 * d.densite; i++) { const u = r(), z = -3.6 - u * u * 42; mets(A[d.arbres === 'sapins' ? (r() < .12 ? 3 : i % 2) : (d.feu || d.mort) ? i % 2 : r() < .58 ? i % 2 : r() < .7 ? 2 : 3], lieu(z, (.8 + r() * .7) * (z < -10 ? 1.25 : 1), true)); }
    else for (let i = 0; i < L * .07; i++) mets(A[2 + i % 2], lieu(-4 - r() * 6, .55 + r() * .35, true));
    if (d.pele) { const R = [[], []]; for (let i = 0; i < L * .6; i++) { const av = r() < .35; mets(R[i % 2], lieu(av ? 1.9 + r() * 5 : -1.9 - r() * 14, .15 + r() * r() * .9)); } R.forEach(l => this.semer(caillou(r, d.roche), MAT, l, true)); return; }
    const neige = d.neige, t1 = d.t1 || ['#39452a', '#727a48'], t2 = d.t2 || ['#4a4a2a', '#837c4a'], sap = neige ? ['#232e2c', '#4b5a54'] : ['#1a2620', '#445236'];
    // Chaque essence : [forme de près, forme de loin]. De loin, moins de branches, mais plus grandes.
    const k = (f, o) => [f(r, o), f(r, { ...o, loin: true })], S = { teintes: sap, neige }, nu = { nu: true, neige, ecorce: (d.feu || d.mort) ? '#2b2526' : '#625a51' };
    const ESS = (d.feu || d.mort) ? [k(feuillu, { h: 5, ...nu, tordu: .5 }), k(feuillu, { h: 3.6, ...nu, tordu: .8 })] : [k(sapin, { h: 7.4, ...S }), k(sapin, { h: 5.6, ...S }), k(feuillu, { h: 6.6, teintes: r() < .5 ? t1 : t2, neige }), k(feuillu, { h: 5.8, ...nu, tordu: .25 })];
    if (d.parasols) ESS[2][0] = objet('arbre');
    A.forEach((l, i) => { if (!l.length) return; this.semer(ESS[i][0], RAMURE, l.filter(q => q[2] > -13), true); this.semer(ESS[i][1], RAMURE, l.filter(q => q[2] <= -13), true); });
    // Sous-bois : fougères roussies, ronces, bois mort et souches
    const seme = (g, parM, z0, z1, t0, t1b, ombre = false, mat = RAMURE) => { const l = []; for (let i = 0; i < L * parM; i++) { const s = r() < .35 ? 1 : -1; mets(l, lieu(s * (z0 + r() * (s > 0 ? Math.min(3.2, z1 - z0) : z1 - z0)), t0 + r() * (t1b - t0), ombre)); } this.semer(g, mat, l, ombre); };
    if (!(d.feu || d.mort)) { seme(buisson(r, { teintes: neige ? sap : t1, neige }), neige ? .08 : .16, 2.8, 13, .7, 1.5, true); seme(buisson(r, { teintes: ['#3a3128', '#5b4a38'], neige, nu: true }), .14, 2.2, 12, .6, 1.3, true); }
    if (d.arbres === 'mixte') { seme(fougere(r, '#4b5a2c', '#6f7238'), .3, 1.8, 10, .7, 1.4); seme(fougere(r, '#6b4a26', '#8a6a3a'), .26, 1.7, 10, .6, 1.3); }
    { const p = new Pate(), q = new Pate(), E1 = (d.feu || d.mort) ? '#2b2526' : '#4d4239'; p.barre([-1.3, .12, 0], [1.2, .17, .15], .17, E1, .12, 9).barre([.5, .2, .1], [.95, .62, -.2], .05, E1, .02, 5).barre([-.3, .2, .05], [-.1, .55, .35], .04, E1, .015, 5); q.poser(new T.CylinderGeometry(.2, .3, .42, 9), E1, [0, .16, 0], [.05, 0, .06]).poser(new T.CylinderGeometry(.18, .19, .03, 9), '#7d6a50', [0, .375, 0], [.12, 0, .1]); for (let i = 0; i < 5; i++) { const a = i * 1.3; q.barre([Math.cos(a) * .18, .12, Math.sin(a) * .18], [Math.cos(a) * .55, -.06, Math.sin(a) * .55], .07, E1, .03, 5); } const g1 = p.fin(), g2 = q.fin(); seme(g1, .07, 2.6, 11, .7, 1.3, true, ARBRE); seme(g2, .07, 2, 9, .7, 1.3, true, ARBRE); }
    if (d.arbres === 'genets') { const G = []; for (let i = 0; i < L * .95; i++) { const av = r() < .25; mets(G, lieu(av ? 2.2 + r() * 2.5 : -2.1 - r() * 8.5, (av ? .6 : 1) + r() * .7, true)); } for (const [k, t] of [[0, ['#4b5630', '#b39a3a']], [1, ['#4b5630', '#8f8440']], [2, ['#3e4a2c', '#666f42']]]) this.semer(buisson(r, { teintes: t }), RAMURE, G.filter((_, i) => i % 3 === k), true); }
    const R = [[], []]; for (let i = 0; i < L * .5; i++) { const av = r() < .35; mets(R[i % 2], lieu(av ? 1.9 + r() * 5 : -1.9 - r() * 14, .2 + r() * r() * 1.1)); } R.forEach((l, i) => this.semer(caillou(r, d.roche, neige), MAT, l, true));
    const H = [[], [], []]; for (let i = 0; i < L * (neige ? 1.6 : d.feu || d.mort ? 2 : d.epis ? 15 : 7); i++) { const s = r() < .5 ? -1 : 1; mets(H[i % 3], lieu(s * (1.12 + r() * r() * (s > 0 ? 3.4 : d.epis ? 11 : 6)), (.8 + r() * .8) * (d.epis || 1))); } H.forEach((l, i) => this.semer(touffe(r, neige ? '#5e5a42' : (d.feu || d.mort) ? '#2c2524' : d.herbe[1], (d.feu || d.mort) ? '#6e4a36' : neige ? '#a59c78' : [d.herbe[0], d.herbe[2], '#a3946a'][i]), HERBE, l, false));
  }
  objets() {
    const r = this.r, { sol, objets, eaux } = this.p, d = this.d, mesh = (p, mat = MAT) => { const m = new T.Mesh(p.fin(), mat); m.castShadow = m.receiveShadow = true; this.g.add(m); return m; };
    for (const o of objets) {
      if (o.type === 'boucle') { this.looping(o, mesh); continue; } if (['botte', 'champi', 'canon'].includes(o.type)) continue;      // delires.js
      const y = sol(o.x - (o.l || 0) / 2 - .1);
      if (o.type === 'tronc') { const R = o.r * 1.2, p = new Pate(); p.poser(new T.CylinderGeometry(R, R * 1.08, 3, 11), '#4d4036', [o.x, y + R * .62, 0], [Math.PI / 2, 0, .1]); for (const z of [-1.51, 1.51]) p.poser(new T.CylinderGeometry(R * .9, R * .9, .03, 11), '#8a7153', [o.x, y + R * .62, z], [Math.PI / 2, 0, 0]).poser(new T.TorusGeometry(R * .5, .014, 4, 14), '#5d4a36', [o.x, y + R * .62, z + .02 * Math.sign(z)]); p.poser(new T.SphereGeometry(1, 8, 6), d.neige ? '#cfd6da' : '#454d2c', [o.x, y + R * 1.5, -.6], [0, 0, 0], [R * .7, .05, .5]).barre([o.x, y + R, .8], [o.x + .12, y + R * 2.6, 1], .05, '#4d4036', .03); mesh(p, BOIS); }
      else if (o.type === 'rocher') { for (const [z, s] of [[-.8, 1], [0, 1.02], [.8, .95]]) { const m = new T.Mesh(caillou(r, d.roche, d.neige), MAT); m.position.set(o.x, y + .02, z); m.scale.set(o.l * .58 * s, o.H * 1.28 * s, .62); m.castShadow = m.receiveShadow = true; this.g.add(m); } }
      else { const p = new Pate(), n = Math.round(o.L / .3); for (let i = 0; i <= n; i++) { const x = o.x + o.L * i / n, k = .86 + r() * .25; p.poser(new T.BoxGeometry(.25, .07, 2.3 + r() * .15), C('#6b5a48').multiplyScalar(k).getStyle(), [x, sol(x) - .045, 0], [0, (r() - .5) * .04, Math.atan((sol(x + .1) - sol(x - .1)) / .2)]); }
        for (const z of [-1.1, 1.1]) { let av = null; const k = Math.round(o.L / 3); for (let i = 0; i <= k; i++) { const x = o.x + o.L * i / k, h = z > 0 ? .34 : .8, a = [x, sol(x) + h, z]; p.barre([x, sol(x) - 1.3, z], a, .055, '#4b3d32'); if (av) p.barre(av, a, .022, '#857659', .022, 5); av = a; } } mesh(p); }
    }
    /* Les modules du terrain d'essai : des planches sur des poteaux, et un liseré clair au bout de la rampe */
    for (const b of this.p.bois || []) { const p = new Pate(), pas = .2, raide = x => (sol(x + .05) - sol(x - .05)) / .1; let bord = null; for (let x = b.x0; x < b.x1; x += pas) { const m = x + pas / 2, q = raide(m); if (Math.abs(q) > 1.4) { bord = null; continue; } p.poser(new T.BoxGeometry(pas * Math.hypot(1, q) * .96, .06, 2.5), C(raide(m + .3) < -1.4 || raide(m + .1) < -1.4 ? '#c9813a' : '#8c7355').multiplyScalar(.85 + r() * .25).getStyle(), [m, sol(m) - .035, 0], [0, 0, Math.atan(q)]); }
      for (const z of [-1.2, 1.2]) { let av = null; for (let x = b.x0 + .1; x < b.x1; x += .6) { if (Math.abs(raide(x)) > 1.4) continue; const a = [x, sol(x) - .12, z]; if (av) p.barre(av, a, .05, '#4b3d32', .05, 5); av = a; const bas = this.p.vu(x) - .2; if (a[1] - bas > .35) p.barre([x, bas, z], a, .05, '#4b3d32', .05, 6); } } mesh(p, BOIS); }
    for (const z of this.p.zones || []) { const p = new Pate(), y = this.sol(z.x, -1.9); p.barre([z.x, y - .2, -1.9], [z.x + .03, y + 2.5, -1.9], .05, '#4b3d32', .035, 6); for (let i = 0; i < 5; i++) p.poser(new T.BoxGeometry(.2, .46 - i * .08, .02), i % 2 ? '#8a3f14' : '#d19a45', [z.x + .14 + i * .19, y + 2.2, -1.9 + Math.sin(i * .9) * .05], [0, Math.cos(i * .9) * .3, 0]); mesh(p, BOIS); }
    this.eauMat = new T.MeshLambertMaterial({ color: d.neige ? '#55656e' : '#2f3d3a', transparent: true, opacity: .88, emissive: '#18242a', emissiveIntensity: .4 });
    this.laveMat = new T.ShaderMaterial({ uniforms: { temps: TEMPS }, vertexShader: 'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: BRUIT_GLSL + `varying vec3 w; uniform float temps; void main(){ vec2 p = w.xz * .9; float n = br(p + vec2(temps * .25, temps * .1)) * .6 + br(p * 2.3 - temps * .3) * .4; vec3 c = mix(vec3(.55, .05, .01), vec3(1., .33, .03), smoothstep(.25, .55, n)); c = mix(c, vec3(1., .85, .35), smoothstep(.6, .82, n)); gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
      }` });
    for (const e of eaux) if (e.lave) { const g = this.coulee(e); this.g.add(new T.Mesh(g, (e.genre || 'lave') === 'lave' ? this.laveMat : this.fonds || (this.fonds = fond(e.genre, d)))); } else { const g = new T.PlaneGeometry(e.x1 - e.x0 + .5, 17).rotateX(-Math.PI / 2).translate((e.x0 + e.x1) / 2, e.y - .06, -3.2); this.g.add(new T.Mesh(g, this.eauMat)); const p = new Pate(); for (let i = 0; i < 9; i++) p.poser(new T.IcosahedronGeometry(1, 1), d.roche, [(i % 2 ? e.x0 - .1 : e.x1 + .1) + (r() - .5) * .3, e.y - .02, -6 + i * 1.15 + (Math.abs(-6 + i * 1.15) < 1.3 ? 2.6 : 0)], [r(), r(), 0], [.2 + r() * .2, .13 + r() * .1, .2]); mesh(p); }
  }
  /* Un anneau de planches qui se décale en profondeur, pour que l'entrée et la sortie ne se touchent pas */
  looping(o, mesh) {
    const p = new Pate(), N = Math.round(o.R * 15), y0 = this.p.sol(o.x) + o.R, P = (t, r, dz) => [o.x + r * Math.sin(t), y0 - r * Math.cos(t), DECALE * (1 - t / Math.PI) + dz]; let av = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N * 2 * Math.PI; p.poser(new T.BoxGeometry(2 * Math.PI * o.R / N * .86, .07, 1.05), i % 2 ? '#6f5a45' : '#5b4938', P(t, o.R + .04, 0), [0, 0, t]);
      const r = [-.56, .56].map(z => P(t, o.R - .03, z)); if (av) r.forEach((q, k) => p.barre(av[k], q, .05, '#6a3a2a', .05, 6)); av = r;
      if (i % 5 === 0) for (const z of [-.64, .64]) p.poser(new T.SphereGeometry(1, 7, 5), '#ffe08a', P(t, o.R + .02, z), [0, 0, 0], .075, .95);
    }
    for (const s of [-1, 1]) { const x = o.x + s * (o.R + .55), y = this.sol(x, -1.7); p.barre([x, y - .4, -1.7], [o.x + s * o.R * .72, y0 + o.R * .72, -1.25], .11, '#5b3d2c', .08).barre([x, y - .4, -1.7], [o.x + s * o.R, y0, -1.25], .08, '#5b3d2c', .06); }
    if (o.R > 4.6) for (const s of [-1, 1]) for (const k of [-.45, .5, .87]) {      // les géants tiennent sur une vraie charpente
      const x = o.x + s * o.R * Math.sqrt(1 - k * k), y = y0 + o.R * k, X = o.x + s * (o.R + .8 + (1 - k) * 1.2); p.barre([X, this.sol(X, -2.6) - .6, -2.6], [x, y, -1.3], .17, '#4b3424', .12).barre([x, y, -1.3], [x, y, .5], .09, '#4b3424', .09);
    }
    mesh(p);
  }
  loin() {
    const r = this.r, d = this.d, L = this.p.bout - this.p.debut; this.monts = [];
    (d.mer ? [[-170, 10, 6, 46], [-250, 20, 9, 60]] : d.feu ? [[-85, 6, 6, 26], [-165, 14, 12, 40], [-240, 24, 18, 60]] : d.neige ? [[-85, 9, 7, 30], [-150, 22, 15, 46], [-235, 36, 24, 62]] : [[-85, 9, 6, 34], [-150, 21, 10, 52], [-235, 40, 18, 74]]).forEach(([z, H, V, W], k) => {
      const P = [], K = [], I = [], a = r() * 9, n = Math.ceil((L + 700) / 3), pointu = !d.mer && (d.neige || k === 2), base = C(d.monts[d.mer ? k + 1 : k]), pied = C('#aab2b8'), c = new T.Color();
      for (let i = 0; i <= n; i++) { const x = this.p.debut - 350 + i * 3, u = x / W + a, dent = pointu ? (1 - Math.abs((u % 1 + 1) % 1 * 2 - 1)) * .8 + (1 - Math.abs(((u * 2.7 + .3) % 1 + 1) % 1 * 2 - 1)) * .3 : .5 + .5 * Math.sin(u * 2) * Math.cos(u * .73); let y = H * .55 + V * dent * 1.4 + Math.sin(u * 9) * V * .05 + (Math.sin(x * .21 + k) + Math.sin(x * .47 + 2) * .6 + Math.sin(x * 1.1) * .35) * V * .035; if (d.mer) y = Math.sin(u * 1.3) * Math.cos(u * .41) > .1 ? (Math.sin(u * 1.3) * Math.cos(u * .41) - .1) * H * 1.6 : -3;
        [y, y * .72 - 1, -40].forEach((Y, j) => { P.push(x, Y, z); c.copy(base); if (j === 0 && pointu && !d.feu && y > H * (d.neige ? .8 : 1)) c.lerp(pied, .75); if (j === 2) c.lerp(pied, .25); K.push(c.r, c.g, c.b); }); if (i < n) for (let j = 0; j < 2; j++) { const q = i * 3 + j; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I);
      const m = new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }), voile = { value: new T.Color() }, dose = { value: d.mer ? .45 + k * .22 : .3 + k * .23 }, nuit = { value: new T.Color(1, 1, 1) };
      m.onBeforeCompile = s => { Object.assign(s.uniforms, { voile, dose, nuit }); s.vertexShader = 'varying vec3 vMo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMo = position;'); s.fragmentShader = BRUIT_GLSL + '\nvarying vec3 vMo; uniform vec3 voile, nuit; uniform float dose;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float rb = br(vMo.xy * vec2(.35, .22)) * .5 + br(vMo.xy * vec2(1.1, .5)) * .3 + br(vMo.xy * vec2(3., 1.4)) * .2; diffuseColor.rgb *= .55 + rb * .95;\n diffuseColor.rgb = mix(diffuseColor.rgb * nuit, voile, dose);'); };
      const o = new T.Mesh(g, m); o.renderOrder = -5; o.frustumCulled = false; this.s.add(o); this.jete.push(o); this.monts.push({ o, voile, nuit, dose, dose0: dose.value });
    });
    if (d.feu) {      // le volcan, au bout de la route
      const H = 62, x = this.p.fin - 30, p = new Pate(); p.poser(new T.CylinderGeometry(9, 62, H, 40, 14, true), 0, [0, H / 2 - 12, 0], [0, 0, 0], 1, 0, (X, Y, Z) => C('#1e1a1d').lerp(C('#45302e'), Math.max(0, Y / H)).getStyle());
      for (let i = 0; i < 6; i++) { const a = .5 + i * .42, r0 = 8.6; for (let k = 0; k < 9; k++) { const f = j => { const y = H - 12 - j * 3.4, R = r0 + (H - 12 - y) * 53 / H, b = a + Math.sin(j * .9 + i) * .05; return [Math.cos(b) * R * 1.01, y, Math.sin(b) * R * 1.01]; }; if (k < 4 + i * 7 % 5) p.barre(f(k), f(k + 1), .9 - k * .07, '#ff6a22', .84 - k * .07, 6); } }
      p.poser(new T.CylinderGeometry(9, 9, .5, 30), '#ffb044', [0, H - 12.4, 0]); const m = new T.Mesh(p.fin(), new T.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.set(x, this.p.sol(this.p.fin) - 4, -150); m.renderOrder = -4; this.g.add(m); this.cratere = m;
    }
    if (d.mer) {
      this.mer = new T.Mesh(new T.PlaneGeometry(L + 900, 460, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { temps: TEMPS, fond: { value: C('#2a444c') }, ciel: { value: new T.Color() }, sol: { value: new T.Color() }, sx: { value: 0 } },
        vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
        fragmentShader: BRUIT_GLSL + `varying vec3 w; uniform float temps, sx; uniform vec3 fond, ciel, sol; void main(){ float l = smoothstep(-20., -240., w.z); float v = br(vec2(w.x * .25 + temps * .25, w.z * .9 - temps * .5)) * .6 + br(vec2(w.x * .6 - temps * .3, w.z * 2.2)) * .4; vec3 c = mix(fond, ciel, l * .85 + .1); c += (v - .5) * .12 * (1. - l * .6); float r = exp(-abs(w.x - sx) / (10. + l * 26.)); c += sol * r * smoothstep(.5, .8, v) * .9; c = mix(c, vec3(.7, .73, .72), smoothstep(-24. - v * 4., -20., w.z) * .35); c *= .62; gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n
        }` }));
      this.mer.position.set((this.p.debut + this.p.bout) / 2, this.mini - 9, -248); this.g.add(this.mer);
      if (d.ile) return;
      // Un phare sur la pointe, pour savoir où l'on va
      const p = new Pate(), x = this.p.fin + 34, y = this.sol(x, -9) - .3; p.poser(new T.CylinderGeometry(.9, 1.35, 8, 14), 0, [x, y + 4, -9], [0, 0, 0], 1, 0, (X, Y) => ((Y - y) / 1.7 | 0) % 2 ? '#8a3b2e' : '#b9b09d'); for (let i = 0; i < 3; i++) p.poser(new T.CylinderGeometry(1.32 - i * .11, 1.35 - i * .11, 1.34, 14), i % 2 ? '#b9b09d' : '#8a3b2e', [x, y + .7 + i * 2.7, -9]); p.poser(new T.CylinderGeometry(1.15, 1.15, .2, 14), '#3a3f46', [x, y + 8.1, -9]).poser(new T.CylinderGeometry(.55, .55, 1, 10), '#ffe9a0', [x, y + 8.7, -9], [0, 0, 0], 1, .9).poser(new T.ConeGeometry(.85, .8, 12), '#b2452f', [x, y + 9.6, -9]); const m = new T.Mesh(p.fin(), MAT); m.castShadow = true; this.g.add(m);
    }
  }
  ciel() {
    const u = this.u = { haut: { value: new T.Color() }, milieu: { value: new T.Color() }, bas: { value: new T.Color() }, soleil: { value: new T.Vector3(.3, .7, 1) }, feu: { value: new T.Color() }, nuit: { value: 0 }, ratio: { value: 1 }, temps: TEMPS, aurore: { value: this.d.neige ? 1 : 0 }, dx: { value: 0 }, couvert: { value: .35 }, roulis: { value: 0 } };
    this.voute = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; uniform float roulis, ratio; void main(){ vec2 q = (uv - .5) * vec2(ratio, 1.); float c = cos(roulis), s = sin(roulis); v = vec2(q.x * c - q.y * s, q.x * s + q.y * c) / vec2(ratio, 1.) + .5; if (roulis == 0.) v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: BRUIT_GLSL + `varying vec2 v; uniform vec3 haut, milieu, bas, soleil, feu; uniform float nuit, ratio, temps, aurore, dx, couvert;
      void main(){ float y = v.y; vec3 c = mix(bas, milieu, smoothstep(.5, .74, y)); c = mix(c, haut, smoothstep(.68, 1.08, y)); vec2 p = vec2((v.x - soleil.x) * ratio, v.y - soleil.y); float d = length(p);
        c += feu * (exp(-d * 5.) * .55 + exp(-d * 16.) * .5) * soleil.z; c += vec3(1., .9, .7) * smoothstep(.034, .022, d) * soleil.z * 1.6; vec2 L = vec2((v.x - .8) * ratio, v.y - .86); float dl = length(L); c += (vec3(.72, .76, .8) * smoothstep(.03, .0275, dl) * (.55 + .6 * br(L * 90.)) + vec3(.1, .13, .17) * exp(-dl * 14.)) * nuit;
        vec2 q = vec2((v.x + dx * .02) * ratio, v.y) * 62.; vec2 i = floor(q); float h = ha(i); vec2 o = fract(q) - .5 - (vec2(ha(i + 7.), ha(i + 13.)) - .5) * .7; c += vec3(.95, .95, 1.) * smoothstep(.09 * h, 0., length(o)) * step(.8, h) * nuit * (.6 + .4 * sin(temps * 2. + h * 90.)) * smoothstep(.35, .7, y);
        if (aurore * nuit > .01) { float X = (v.x + dx * .01) * ratio * 2.2; float w = br(vec2(X + temps * .06, 1.)) * .32 + .5; float b = br(vec2(X * 5. + temps * .25, 3.)); float a = smoothstep(w, w + .05, y) * exp(-(y - w) * (4.5 + b * 4.)) * (.35 + .65 * b); c += mix(vec3(.2, .6, .42), vec3(.34, .26, .5), smoothstep(0., .35, y - w)) * a * .32 * aurore * nuit; }
        vec2 w = vec2((v.x + dx * .05) * ratio * 2.1 + temps * .004, v.y * 5.5); float N = br(w) * .5 + br(w * 2.3 + 4.) * .27 + br(w * 5.1 - temps * .006) * .15 + br(w * 11.) * .08; float nu = smoothstep(.44 - couvert * .3, .78 - couvert * .2, N) * smoothstep(.42, .62, y);
        c = mix(c, mix(milieu * .62, bas * .95 + feu * .05 * soleil.z, smoothstep(.75, .42, N)), nu * (.72 - nuit * .12)); c *= .66; c += (ha(v * 913.) - .5) * .014; gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n
      }` })); this.voute.frustumCulled = false; this.voute.renderOrder = -10; this.s.add(this.voute); this.jete.push(this.voute);
  }
  soleils() {
    this.sol1 = new T.DirectionalLight('#fff', 2); this.sol1.castShadow = true; this.sol1.shadow.mapSize.set(1024, 1024); const c = this.sol1.shadow.camera; const large = /^clairiere/.test(this.p.id); if (large) this.sol1.shadow.mapSize.set(2048, 2048); c.left = large ? -24 : -17; c.right = large ? 24 : 17; c.top = large ? 30 : 15; c.bottom = large ? -14 : -12; c.near = 1; c.far = large ? 110 : 70; this.sol1.shadow.bias = -.0012; this.sol1.shadow.normalBias = .03;
    this.hemi = new T.HemisphereLight('#fff', '#fff', 1); this.s.fog = new T.Fog('#fff', 30, 130); this.s.add(this.sol1, this.sol1.target, this.hemi); this.jete.push(this.sol1, this.sol1.target, this.hemi);
  }
  camp() {
    const x = this.p.fin + 6.3, pose = (g, X, z, t, a = 0, h = 0, mat = ARGILE) => { const m = new T.Mesh(g, mat); m.position.set(X, this.sol(X, z) + h, z); m.scale.setScalar(t); m.rotation.y = a; m.castShadow = true; this.g.add(m); return m; };
    this.tente = pose(tente(), x + 3.1, -3.4, 1.75, -.35, 1.15, TOILE); this.tente0 = this.tente.position.y; this.feu = feu(); this.feu.position.set(x, this.sol(x, -.55), -.55); this.g.add(this.feu);
    const p = new Pate(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; p.poser(new T.IcosahedronGeometry(1, 1), '#55524e', [x + Math.cos(a) * .56, this.sol(x, -.55) + .05, -.55 + Math.sin(a) * .5], [a, a, 0], [.14, .1, .12]); }
    const troncs = TRONCS.map(([X, z, X2, z2, r]) => [[x + X, this.sol(x + X, z) + r, z], [x + X2, this.sol(x + X2, z2) + r, z2], r]); for (const [a, b, r] of troncs) p.barre(a, b, r, '#4d4036');
    const m = new T.Mesh(p.fin(), PLANCHE); m.castShadow = m.receiveShadow = true; this.g.add(m);
    if (!this.d.neige && !this.d.feu) { const a = new T.Mesh(feuillu(this.r, { h: 7.5, teintes: this.d.t2 || ['#4a4a2a', '#837c4a'], tordu: .55 }), RAMURE); a.position.set(x + 7.4, this.sol(x + 7.4, -6.5) - .15, -6.5); a.rotation.y = 2.4; a.castShadow = true; this.g.add(a); }      // le grand arbre qui veille sur le bivouac
    for (const [X, z, h] of [[x - 3.4, -1.9, 0], [x + 4.2, -1.5, 0]]) pose(lanterne(), X, z, 1, -.3, h - .04);
    this.aidan = aidan(); this.aidan.g.position.set(x + 2.35, this.sol(x + 2.35, -.35), -.35); this.aidan.g.rotation.y = -.8; this.g.add(this.aidan.g);
    // Les affaires du bivouac : la clairière, elle, a les siennes
    this.affaires = new T.Group(); this.g.add(this.affaires); for (const [n, X, z, t, a] of [['coffre', x - 1.9, 2.45, 1, .3], ['bois', x + 3.3, 1.95, .75, .6], ['rochers', x - 6, -4.6, 2, 2.2]]) habiller(this.affaires, n, t, { x: X, y: this.sol(X, z) - .02, z, a, c: n === 'rochers' ? '#a09a8e' : undefined });
    if (this.etang) this.bord(pose);
    this.flamme = new T.PointLight('#ff9a3c', 0, 17, 1.3); this.flamme.position.set(x, this.sol(x, -.5) + 1.1, .5); this.s.add(this.flamme); this.jete.push(this.flamme); this.xfeu = x;
    // Chacun a son siège : sur un tronc (sa hauteur vient du tronc), ou par terre de l'autre côté du feu. Personne en l'air, personne caché.
    this.places = PLACES.map(([n, k, z]) => { let X, y, Z, a; if (n === 'sol') { X = x + k; Z = z; y = this.sol(X, Z) + .02; } else { const [p, q, r] = troncs[n]; X = p[0] + (q[0] - p[0]) * k; Z = p[2] + (q[2] - p[2]) * k + .05; y = p[1] + (q[1] - p[1]) * k + r - .1; } a = Math.atan2(x - X, -.55 - Z) * (n === 'sol' ? .9 : .65); return { x: X, y, z: Z, a, pose: n === 'sol' ? 'sol' : 'banc' }; });
  }
  /* Au bord de l'eau : la surface, des roseaux, des nénuphars, et une lanterne pour pêcher le soir */
  bord(pose) {
    const e = this.etang, r = this.r, p = new Pate(), m = new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: this.d.neige ? '#64747c' : '#27322f', emissive: '#1a2429', emissiveIntensity: .5, transparent: true, opacity: .93 })); m.scale.set(e.rx * 1.06, 1, e.rz * 1.06); m.position.set(e.x, e.y, e.z); this.g.add(m); this.eauEtang = m.material;
    for (let i = 0; i < 46; i++) { const a = .5 + r() * 2.9 + Math.PI, k = .97 + r() * .12, x = e.x + Math.cos(a) * e.rx * k, z = e.z + Math.sin(a) * e.rz * k, h = .5 + r() * .7, w = (r() - .5) * .25; p.barre([x, e.y - .2, z], [x + w, e.y + h, z], .016, '#6a6a3c', .008, 4); if (i % 3 === 0) p.barre([x + w, e.y + h - .05, z], [x + w * 1.15, e.y + h + .17, z], .035, '#4b3322', .03, 6); }
    if (!this.d.neige) for (let i = 0; i < 9; i++) { const a = r() * 6.3, k = .45 + r() * .4, x = e.x + 1 + Math.cos(a) * e.rx * k * .8, z = e.z - Math.abs(Math.sin(a)) * e.rz * k; if (i % 3) p.poser(new T.CylinderGeometry(1, 1, .03, 12), '#444e2c', [x, e.y + .03, z], [0, 0, 0], [.24 + r() * .14, 1, .2 + r() * .1]); else ajouter(p, 'nenuphar', [x, e.y + .01, z], [0, r() * 6.3, 0], .9 + r() * .4); }
    for (let i = 0; i < 12; i++) { const a = Math.PI * (.1 + i / 14), x = e.x + Math.cos(a) * e.rx * 1.1, z = e.z + Math.sin(a) * e.rz * 1.1; p.poser(new T.IcosahedronGeometry(1, 1), this.d.roche, [x, e.y + .02, z], [r() * 3, r() * 3, 0], [.16 + r() * .2, .1 + r() * .08, .16]); }
    const o = new T.Mesh(p.fin(), MAT); o.castShadow = true; this.g.add(o); pose(lanterne(), e.x - e.rx - 1.7, -5, 1.1, -.3, -.04);
  }
  /* n : sardines plantées sur 4. Sans tente montée, la toile reste par terre. */
  monter(n) { const k = .12 + .22 * n; this.tente.scale.y = 1.75 * k; this.tente.position.y = this.tente0 - 1.15 * (1 - k); }
  asseoir(copains) {          // ceux qu'on a ramenés s'installent autour du feu
    this.assis = copains.slice(0, this.places.length).map((n, i) => { const { x, y: h, z, a, pose } = this.places[i], { g, t, y } = assis(n, pose); g.position.set(x, h, z); g.rotation.y = a; g.scale.setScalar(.01); this.g.add(g); return { g, t, y, d: i * .28 }; }); this.depuis = 0;
  }
  particules() {
    // Ce qui flotte dans l'air : feuilles, pollen ou neige, toujours autour de la caméra
    const n = this.d.neige ? 420 : this.d.feu ? 170 : 110, P = new Float32Array(n * 3).map(() => Math.random()), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3));
    this.air = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { temps: TEMPS, cam: { value: new T.Vector3() }, px: { value: 1 }, teinte: { value: new T.Color() }, chute: { value: this.d.neige ? 1.5 : this.d.feu ? -1.1 : .35 }, taille: { value: this.d.neige ? .085 : .06 } },
      vertexShader: 'uniform float temps, px, chute, taille; uniform vec3 cam; varying float a; void main(){ vec3 B = vec3(34., 18., 18.); vec3 p = position * B; p.x += sin(temps * .7 + position.z * 30.) * .8 - temps * 1.1; p.y -= temps * chute * (.6 + position.x); p = mod(p - vec3(cam.x, cam.y, 0.), B) - B * .5; p += vec3(cam.x, cam.y, -3.); vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = px * taille * (.5 + position.y) / -m.z; a = .55 + .4 * sin(temps * 2. + position.x * 40.); }',
      fragmentShader: 'uniform vec3 teinte; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(teinte, smoothstep(.5, .2, d) * a);\n#include <colorspace_fragment>\n }' })); this.air.frustumCulled = false; this.s.add(this.air); this.jete.push(this.air);
    // Les lucioles à ramasser
    const L = this.p.lucioles, q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(L.flatMap(l => [l.x, l.y, 0]), 3)); this.pris = new T.Float32BufferAttribute(new Float32Array(L.length), 1); q.setAttribute('pris', this.pris);
    this.luc = new T.Points(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { temps: TEMPS, px: this.air.material.uniforms.px }, vertexShader: 'attribute float pris; uniform float temps, px; varying float a; void main(){ vec3 p = position; p.y += sin(temps * 2.4 + position.x) * .09 + pris * 1.2; a = 1. - pris; vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = px * (.72 + .1 * sin(temps * 5. + position.x * 3.) + pris * .9) / -m.z * step(pris, .99); }',
      fragmentShader: 'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; float h = pow(max(0., 1. - d), 2.2); vec3 c = mix(vec3(.9, .42, .05), vec3(1., .86, .45), smoothstep(.32, .05, d)); gl_FragColor = vec4(c, (h * .75 + smoothstep(.17, .1, d)) * a);\n#include <colorspace_fragment>\n }' })); this.luc.frustumCulled = false; this.g.add(this.luc);
  }
  heure(n) {
    const K = this.d.heures; let i = 0; while (i < K.length - 2 && n > K[i + 1].t) i++; const a = K[i], b = K[i + 1], t = Math.max(0, Math.min(1, (n - a.t) / (b.t - a.t))), m = (c, k) => c.copy(a[k]).lerp(b[k], t), nuit = this.nuit = Math.max(0, Math.min(1, (n - .78) / .22)), etoiles = Math.max(nuit, this.d.etoiles || 0);
    m(this.u.haut.value, 'haut'); m(this.u.milieu.value, 'milieu'); m(this.u.bas.value, 'bas'); m(this.sol1.color, 'soleil'); this.sol1.intensity = a.force + (b.force - a.force) * t; m(this.hemi.color, 'ambiance'); m(this.hemi.groundColor, 'sol'); this.hemi.intensity = (a.fa + (b.fa - a.fa) * t) * 1.15 * (this.d.clair || 1); m(this.s.fog.color, 'brume');
    this.lieux.nuit(nuit); this.u.feu.value.copy(this.sol1.color); this.u.nuit.value = etoiles; this.u.soleil.value.set(.68 + n * .06, .93 - n * .36, Math.max(0, 1 - Math.max(0, n - .86) / .12)); this.hauteur = Math.max(.34, 1 - n * .62);
    const { gris = 0, brume = 0 } = this.temps, E = this.eclair; if (gris || E) {      // temps couvert : tout tire vers le gris, et un éclair blanchit la scène
      const G = C(this.d.neige ? '#c3ccd8' : '#98a5ac').lerp(C('#1c2536'), nuit * .85), k = gris * .88; this.u.haut.value.lerp(G.clone().multiplyScalar(.72), k); this.u.milieu.value.lerp(G, k); this.u.bas.value.lerp(G.clone().multiplyScalar(1.12), k); this.s.fog.color.lerp(G, k); this.sol1.intensity *= 1 - gris * .62; this.hemi.intensity *= 1 - gris * .12; this.u.soleil.value.z *= 1 - Math.min(1, gris * 1.5); this.u.nuit.value *= 1 - gris;
      if (E) { const B = C('#dfe8ff'); for (const c of [this.u.haut.value, this.u.milieu.value, this.u.bas.value]) c.lerp(B, E * .6); this.hemi.intensity += E * 2.2; }
    }
    for (const k of this.monts) k.dose.value = k.dose0 + (1 - k.dose0) * brume * .9;
    for (const k of this.monts) { k.voile.value.copy(this.u.bas.value).lerp(this.s.fog.color, .6).multiplyScalar(.66); k.nuit.value.copy(this.hemi.color).multiplyScalar(.95 - nuit * .45); } this.u.couvert.value = .35 + (this.temps.gris || 0) * .65;
    this.air.material.uniforms.teinte.value.copy(this.d.neige ? C('#ffffff') : this.d.air ? C(this.d.air) : this.d.feu ? C('#ff9a3c') : this.sol1.color); if (this.mer) { const u = this.mer.material.uniforms; u.ciel.value.copy(this.u.bas.value).lerp(this.u.milieu.value, .4); u.sol.value.copy(this.sol1.color).multiplyScalar(1 - nuit * .5); u.fond.value.set(this.d.fond || '#2a444c').multiply(C('#ffffff').lerp(C('#31476e'), nuit)).lerp(this.u.haut.value, .2); }
  }
  suivre(cam, x, y, dt, ratio) {
    this.u.ratio.value = ratio; this.u.dx.value = cam.position.x * .02; const s = this.sol1; s.target.position.set(x + 2, y, -2); s.position.set(x - 9, y + 8 + 17 * this.hauteur, 15); if (this.mer) this.mer.material.uniforms.sx.value = cam.position.x + 60 * ratio / 1.8;
    this.monts.forEach(({ o }, i) => { o.position.y = cam.position.y * (.93 + i * .03) - (this.d.mer ? 0 : 7) + (this.d.mer ? this.mini * .0 : 0); if (this.d.mer) o.position.y = this.mer.position.y + 1; });
    this.air.material.uniforms.cam.value.copy(cam.position); const t = TEMPS.value, f = Math.max(.25, this.nuit); this.flamme.intensity = (16 + 26 * f) * (.85 + .1 * Math.sin(t * 11) + .07 * Math.sin(t * 23)); 
    animer(this.aidan, t, Math.max(0, 1 - Math.abs(x - this.xfeu + 6) / 5)); if (this.mienne) this.mienne.t.rotation.z = Math.sin(t * 1.6) * .05;
    if (this.assis) { this.depuis += dt; for (const q of this.assis) { const e = Math.max(0, Math.min(1, (this.depuis - q.d) * 2.6)), k = e; q.g.scale.setScalar(Math.max(.01, k)); q.t.rotation.z = Math.sin(t * .9 + q.d * 9) * .04; q.t.rotation.y = Math.sin(t * .4 + q.d * 7) * .25; } }
    const P = this.pris.array; let bouge = false; for (let i = 0; i < P.length; i++) if (P[i] > 0 && P[i] < 1) { P[i] = Math.min(1, P[i] + dt * 3); bouge = true; } if (bouge) this.pris.needsUpdate = true;
  }
  /* t : le temps de la course. roulis : de combien l'image est penchée */
  bouger(t, x, dt, cam, roulis) { this.u.roulis.value = roulis; if (this.delires) { this.delires.bouger(t, x, dt); this.delires.suivre(cam); } }
  ombres(oui) { this.sol1.castShadow = oui; }
  fermer() { this.lieux.fermer(); if (this.delires) this.delires.fermer(); if (this.fonds) this.fonds.dispose(); this.s.remove(this.g, ...this.jete); this.g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.skeleton) o.skeleton.dispose(); if (o.geometry) o.geometry.dispose(); }); this.jete.forEach(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); }); }
}
