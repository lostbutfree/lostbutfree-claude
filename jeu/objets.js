/* Les objets venus de la bibliothèque de Tito, allégés et repeints par la fabrique rangée hors du site (voir essais/LISEZ-MOI.md).
   Tout est lu une fois, avant le premier écran. */
import { T } from './formes.js';
const O = {};
export async function chargerObjets() {
  const r = await fetch(new URL('objets.bin', import.meta.url)); if (!r.ok) throw new Error('objets'); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), t = new DataView(b).getUint32(0, true), c = new T.Color(), plein = n => n + (4 - n % 4) % 4;
  for (const [nom, { o, n, i, e }] of Object.entries(JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, t))))) {
    let d = 4 + t + o; const P = new Int16Array(b, d, n * 3); d += plein(n * 6); const I = new Uint16Array(b, d, i); d += plein(i * 2); const N = new Int8Array(b, d, n * 3); d += plein(n * 3); const K = new Uint8Array(b, d, n * 4), C = new Float32Array(n * 4), g = new T.BufferGeometry();
    for (let k = 0; k < n * 4; k += 4) { c.setRGB(K[k] / 255, K[k + 1] / 255, K[k + 2] / 255, T.SRGBColorSpace); C.set([c.r, c.g, c.b, K[k + 3] / 255], k); }
    g.setAttribute('position', new T.BufferAttribute(Float32Array.from(P, v => v / 32767 * e), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(N, v => v / 127), 3)); g.setAttribute('color', new T.BufferAttribute(C, 4));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2).map((_, k) => k % 2 ? .01 : .99), 2)); g.setIndex(new T.BufferAttribute(I, 1)); O[nom] = g;      // uv : le coin plein de la planche des feuillages
  }
}
/* Une copie à part, que le décor pourra jeter avec le reste */
export const objet = nom => O[nom].clone();
/* L'ajouter à une forme en cours : il garde ses couleurs */
export function ajouter(p, nom, pos, rot = [0, 0, 0], ech = 1) { const d = p.p.length / 3, C = O[nom].attributes.color.array; p.poser(O[nom], 0, pos, rot, ech); for (let k = 0; k < C.length; k++) p.c[d * 4 + k] = C[k]; return p; }
