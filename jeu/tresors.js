/* Les trésors : des modèles de la bibliothèque de Tito, géants ou déplacés, pour les courses qui n'ont plus toute leur tête.
   Chacun n'est chargé que par la route qui s'en sert ; le décor marche sans, et ils apparaissent quand ils sont prêts. */
import { T } from './formes.js';
const ICI = new URL('tresors/', import.meta.url), VUS = new Map();
async function lire(nom) {
  const [b, t] = await Promise.all([fetch(new URL(nom + '.bin', ICI)).then(r => { if (!r.ok) throw new Error(nom); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }), new T.TextureLoader().loadAsync(new URL(nom + '.webp', ICI).href)]);
  const q = new DataView(b), k = q.getUint32(0, true), n = k & 0xffffff, i = q.getUint32(4, true), g = new T.BufferGeometry(); let o = 8; const P = new Int16Array(b, o, n * 3); o += n * 6; const U = new Uint16Array(b, o, n * 2); o += n * 4; const I = new Uint16Array(b, o, i); o += i * 2; const N = new Int8Array(b, o, n * 3);
  g.setAttribute('position', new T.BufferAttribute(P, 3, true)); g.setAttribute('uv', new T.BufferAttribute(U, 2, true)); g.setAttribute('normal', new T.BufferAttribute(N, 3, true)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere();
  t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return { g, t, side: k >> 24 ? T.FrontSide : T.DoubleSide };
}
/* lueur : ce qui brille tout seul (planètes, robots), de 0 à 1 */
export async function tresor(nom, lueur = 0) {
  if (!VUS.has(nom)) { const p = lire(nom); VUS.set(nom, p); p.catch(() => VUS.delete(nom)); }
  const { g, t, side } = await VUS.get(nom), m = new T.MeshLambertMaterial({ map: t, side, alphaTest: .3 }); if (lueur) { m.emissive.set('#ffffff').multiplyScalar(lueur); m.emissiveMap = t; } return new T.Mesh(g, m);
}
