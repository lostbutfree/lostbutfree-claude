/* Petite pâte à modeler : on empile des volumes simples peints, on les fond en une seule forme.
   Le 4e canal de couleur dit combien la pièce éclaire (1 = pas du tout). */
import * as T from '../assistant-bivouac88/lib/three-0.160.0.module.min.js';
export { T };
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
export class Pate {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  poser(g, couleur, pos = [0, 0, 0], rot = [0, 0, 0], ech = 1, lueur = 0, peindre = null) {
    S.set(...(Array.isArray(ech) ? ech : [ech, ech, ech])); M.compose(V.set(...pos), Q.setFromEuler(E.set(...rot)), S);
    return this.brut(g, couleur, M, lueur, peindre);
  }
  brut(g, couleur, m, lueur = 0, peindre = null) {
    g = g.clone().applyMatrix4(m); const P = g.attributes.position, N = g.attributes.normal, d = this.p.length / 3;
    for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); C.set(peindre ? peindre(P.getX(k), P.getY(k), P.getZ(k)) : couleur); this.c.push(C.r, C.g, C.b, 1 - lueur); }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(d + g.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(d + k);
    return this;
  }
  barre(a, b, r, couleur, r2 = r, seg = 7) {                       // un tube d'un point à un autre
    const A = new T.Vector3(...a), B = new T.Vector3(...b), D = B.clone().sub(A), L = D.length();
    const m = new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize()), new T.Vector3(1, 1, 1));
    return this.brut(new T.CylinderGeometry(r2, r, L, seg), couleur, m);
  }
  fin() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); return g; }
}
export const TEMPS = { value: 0 }, VENT = { value: 1 };      // VENT : force du vent dans les arbres et l'herbe
function lueur(m, vent, droit) {
  m.onBeforeCompile = s => {
    s.uniforms.temps = TEMPS; s.uniforms.vent = VENT; s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * (1. - vColor.a);');
    if (droit) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');   // l'herbe reçoit la lumière pareil des deux côtés
    if (vent) s.vertexShader = 'uniform float temps, vent;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float souf = position.y * position.y * ${vent}; transformed.x -= souf * (vent - 1.) * .8; transformed.x += souf * vent * sin(temps * 1.7 + instanceMatrix[3].x * .45 + instanceMatrix[3].z) ;
      #endif`);
  };
  m.customProgramCacheKey = () => 'l' + vent + !!droit; return m;
}
export const ARGILE = lueur(new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: 0 }), '0.');
export const MAT = lueur(new T.MeshLambertMaterial({ vertexColors: true }), '0.');
export const ARBRE = lueur(new T.MeshLambertMaterial({ vertexColors: true }), '.0035');
export const HERBE = lueur(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), '.5', true);

/* nature.bin et nature.webp : une partie du « Stylized Nature MegaKit » de Quaternius (CC0), allégée par exporter-nature.py.
   L'écorce a sa couleur, le feuillage est blanc : plante() le teint selon la route. */
export const FEUILLE = lueur(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, alphaTest: .5 }), '.0035', true);
let NATURE = null;
export async function nature() {
  const im = new Image(); im.src = 'nature.webp?v=1'; const [r] = await Promise.all([fetch('nature.bin?v=1'), im.decode()]); if (!r.ok) throw new Error('nature.bin'); const b = await r.arrayBuffer();
  const t = new T.Texture(im); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; FEUILLE.map = t; const n = new DataView(b).getUint32(0, true); NATURE = { b, d: 4 + n, h: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) };
}
const c1 = new T.Color(), c2 = new T.Color();
/* teintes : bas et haut du feuillage. neige : blanchit ce qui regarde le ciel. fond : multiplie l'écorce ou la roche. */
export function plante(nom, { teintes = null, neige = false, fond = null } = {}) {
  const { b, h } = NATURE, [debut, v, t, feuilles, e] = h[nom], d = NATURE.d + debut, P = new Int16Array(b, d, v * 4), N = new Int8Array(b, d + v * 8, v * 4), K = new Uint8Array(b, d + v * 12, v * 4), U = new Uint16Array(b, d + v * 16, v * 2), p = new Float32Array(v * 3), q = new Float32Array(v * 3), c = new Float32Array(v * 4); let haut = 0;
  for (let i = 0; i < v; i++) for (let k = 0; k < 3; k++) { p[i * 3 + k] = P[i * 4 + k] / 32767 * e; q[i * 3 + k] = N[i * 4 + k] / 127; if (k === 1) haut = Math.max(haut, p[i * 3 + 1]); }
  for (let i = 0; i < v; i++) {
    const f = i >= feuilles, y = p[i * 3 + 1] / haut; c1.setRGB(K[i * 4] / 255, K[i * 4 + 1] / 255, K[i * 4 + 2] / 255, T.SRGBColorSpace);
    if (f && teintes) c1.multiply(c2.set(teintes[0]).lerp(c2.clone().set(teintes[1]), Math.max(0, Math.min(1, (y - .3) * 1.5)))); else if (!f && fond) c1.multiply(c2.set(fond));
    if (neige && q[i * 3 + 1] > (f ? .3 : .55)) c1.lerp(c2.set('#f3f8fc'), f ? Math.min(.95, Math.max(0, q[i * 3 + 1] - .42 + .34 * Math.sin(p[i * 3] * 9 + p[i * 3 + 1] * 7) * Math.sin(p[i * 3 + 2] * 8)) * 2) : .9);
    c.set([c1.r, c1.g, c1.b, 1], i * 4);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('color', new T.BufferAttribute(c, 4)); g.setAttribute('uv', new T.BufferAttribute(U.slice(), 2, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(d + v * 20, d + v * 20 + t * 2)), 1)); return g;
}

/* copains.bin : les avatars 3D du site, allégés pour le jeu (voir essais/LISEZ-MOI.md) */
export async function copains() {
  const b = await (await fetch('copains.bin?v=1')).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = {};
  for (const [nom, [debut, v, t]] of Object.entries(h.modeles)) {
    let d = 4 + n + debut; const P = new Int16Array(b, d, v * 4), N = new Int8Array(b, d + v * 8, v * 4), K = new Uint8Array(b, d + v * 12, v * 4), p = new Float32Array(v * 3), q = new Float32Array(v * 3), c = new Float32Array(v * 4);
    for (let i = 0; i < v; i++) { for (let k = 0; k < 3; k++) { p[i * 3 + k] = P[i * 4 + k] / 32767 * h.echelle; q[i * 3 + k] = N[i * 4 + k] / 127; c[i * 4 + k] = (K[i * 4 + k] / 255) ** 2.2; } c[i * 4 + 3] = K[i * 4 + 3] / 255; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); g.setAttribute('color', new T.BufferAttribute(c, 4)); g.setIndex(new T.BufferAttribute(new Uint16Array(b.slice(d + v * 16, d + v * 16 + t * 2)), 1)); o[nom] = g;
  }
  return o;
}
