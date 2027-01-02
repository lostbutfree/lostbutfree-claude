/* Petite pâte à modeler : on empile des volumes simples peints, on les fond en une seule forme.
   Le 4e canal de couleur dit combien la pièce éclaire (1 = pas du tout). */
import * as T from '../assistant-bivouac88/lib/three-0.160.0.module.min.js';
import { grener } from './brut.js';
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
  /* Poser une pièce déjà peinte : elle garde ses couleurs */
  joindre(q, rot = [0, 0, 0], ech = [1, 1, 1]) { const d = this.p.length / 3, g = q.fin(); this.poser(g, 0, [0, 0, 0], rot, ech); for (let k = 0; k < q.c.length; k++) this.c[d * 4 + k] = q.c[k]; return this; }
  fin() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i); return g; }
}
export const TEMPS = { value: 0 }, VENT = { value: 1 };      // VENT : force du vent dans les arbres et l'herbe
export function lueur(m, vent, droit, grain) {
  m.onBeforeCompile = s => {
    s.uniforms.temps = TEMPS; s.uniforms.vent = VENT; s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * (1. - vColor.a);');
    if (droit) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');   // l'herbe reçoit la lumière pareil des deux côtés
    if (vent) s.vertexShader = 'uniform float temps, vent;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float souf = position.y * position.y * ${vent}; transformed.x -= souf * (vent - 1.) * .8; transformed.x += souf * vent * sin(temps * 1.7 + instanceMatrix[3].x * .45 + instanceMatrix[3].z) ;
      #endif`);
    if (grain) grener(s, grain);
    if (m.alphaToCoverage) s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a = smoothstep(alphaTest - .5 * fwidth(diffuseColor.a), alphaTest + .5 * fwidth(diffuseColor.a) + .001, diffuseColor.a); if (diffuseColor.a < .02) discard;');      // le bord du feuillage se fond, au lieu de faire des marches
  };
  m.customProgramCacheKey = () => 'l' + vent + !!droit + JSON.stringify(grain || 0); return m;
}
export const ARGILE = lueur(new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0 }), '0.', false, { e: [3.4, 3.4, 3.4], c: [.8, .2, 0], f: .34, b: .0035 });
/* La peau et les cheveux : un grain bien plus fin que la laine */
export const PEAU = lueur(new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: 0 }), '0.', false, { e: [7, 7, 7], c: [1, 0, 0], f: .14, b: .0004 });
export const MAT = lueur(new T.MeshLambertMaterial({ vertexColors: true }), '0.', false, { e: [.8, .8, .8], c: [1, 0, 0], f: .8, b: .05, gel: true });
export const SOL = lueur(new T.MeshLambertMaterial({ vertexColors: true }), '0.', false, { e: [.55, .55, .55], c: [.8, .2, 0], f: 1.1, b: .05, sol: true });
export const BOIS = lueur(new T.MeshLambertMaterial({ vertexColors: true }), '0.', false, { e: [.9, .22, .9], c: [.3, .7, 0], f: 1, b: .035, gel: true });      // planches et rondins debout
export const PLANCHE = lueur(new T.MeshLambertMaterial({ vertexColors: true }), '0.', false, { e: [.2, 1.3, .8], c: [.85, .15, 0], f: 1, b: .035, gel: true });      // et couchés
export const TOILE = lueur(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), '0.', false, { e: [1.5, 1.5, 1.5], c: [.9, .1, 0], f: .6, b: .015, gel: true });
export const ARBRE = lueur(new T.MeshLambertMaterial({ vertexColors: true }), '.0035', false, { e: [1.2, .3, 1.2], c: [.3, .7, 0], f: 1, b: .05 });
export const HERBE = lueur(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), '.5', true);
