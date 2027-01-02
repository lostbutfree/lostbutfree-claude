/* Les gens : de vrais corps humains, tirés des données libres de MakeHuman (CC0), avec un squelette de 19 os.
   Le fichier gens/gens.bin et les images viennent de la fabrique rangée hors du site (voir essais/LISEZ-MOI.md). */
import { T } from './formes.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), ICI = new URL('gens/', import.meta.url);
export const TAILLE = .083;                       // du décimètre de la source aux mètres du jeu
let D = null, BIN = null; const FAITS = new Map(), MAT = new Map(), NOS = {};
const QUI = ['tito', 'renard', 'hibou', 'ours', 'cerf', 'grenouille', 'raton', 'loutre', 'herisson', 'abeille', 'niamh', 'aidan'];
/* Tout est lu une fois, avant le premier écran ; les images partent en même temps que les corps */
export async function charger() {
  const images = Promise.all(['poils', ...QUI].map(async n => matiere(n, await image(n + '.webp'))));
  const r = await fetch(new URL('gens.bin', ICI)); if (!r.ok) throw new Error('gens'); const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true);
  D = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); BIN = new Uint8Array(b, 4 + n); D.os.forEach(([k], i) => { NOS[k] = i; });
  await images;
}
const image = async nom => { const t = await new T.TextureLoader().loadAsync(new URL(nom, ICI).href); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; };
const plans = (o, n, k) => { const q = new Int16Array(n * k), m = n * k; for (let c = 0; c < k; c++) { let s = 0; for (let i = 0; i < n; i++) { const j = c * n + i; s = s + (BIN[o + j] | BIN[o + m + j] << 8) & 65535; q[i * k + c] = s; } } return q; };
/* Les morceaux d'une personne, réunis en une seule forme */
function forme(l) {
  const n = l.reduce((a, m) => a + m.k, 0), t = l.reduce((a, m) => a + m.t, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Uint16Array(n * 2), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), C = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(t) : new Uint16Array(t); let a = 0, b = 0;
  for (const m of l) {
    const p = plans(m.P, m.n, 3), s = new Uint16Array(plans(m.S, m.k, 1).buffer), u = new Uint16Array(plans(m.U, m.k, 2).buffer), x = new Uint16Array(plans(m.I, m.t, 1).buffer), q = new Float32Array(m.n * 3);
    // les normales se calculent sur la forme d'origine : aucune couture visible
    for (let i = 0; i < m.t; i += 3) { const A = s[x[i]] * 3, B = s[x[i + 1]] * 3, E = s[x[i + 2]] * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[E] - p[A], vy = p[E + 1] - p[A + 1], vz = p[E + 2] - p[A + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const k of [A, B, E]) { q[k] += nx; q[k + 1] += ny; q[k + 2] += nz; } I[b + i] = x[i] + a; I[b + i + 1] = x[i + 1] + a; I[b + i + 2] = x[i + 2] + a; }
    for (let i = 0; i < m.k; i++) { const k = s[i], j = a + i, L = Math.hypot(q[k * 3], q[k * 3 + 1], q[k * 3 + 2]) || 1; for (let c = 0; c < 3; c++) { P[j * 3 + c] = p[k * 3 + c] / 500 * TAILLE; N[j * 3 + c] = q[k * 3 + c] / L; } U[j * 2] = u[i * 2]; U[j * 2 + 1] = u[i * 2 + 1]; for (let c = 0; c < 4; c++) { J[j * 4 + c] = BIN[m.J + c * m.n + k]; W[j * 4 + c] = BIN[m.W + c * m.n + k]; C[j * 4 + c] = BIN[m.C + c * m.n + k]; } } a += m.k; b += m.t;
  }
  const g = new T.BufferGeometry(); g.bouts = l.map(m => m.k); g.dispose = () => {}; g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(W, 4, true)); g.setAttribute('color', new T.BufferAttribute(C, 4, true)); g.setIndex(new T.BufferAttribute(I, 1)); return g;
}
/* De loin, un corps de 26 000 triangles ne se voit pas mieux qu'un corps de quelques milliers : on réunit les points d'une même case.
   Le visage et les mains gardent des cases trois fois plus fines. Chaque vêtement est traité à part, sinon la chemise traverse la veste. Une case par zone de l'image aussi, pour que les vêtements ne bavent pas ; la position, elle, est commune : aucune couture ne s'ouvre. */
function alleger(g, pas) {
  const A = g.attributes, B = A.skinIndex.array, F = [NOS.tete, NOS.main_g, NOS.main_d], P = A.position.array, U = A.uv.array, I = g.index.array, n = P.length / 3, lieu = new Map(), cle = new Map(), de = new Uint32Array(n), garde = [], ou = [];
  let bout = 0, fond = g.bouts[0]; for (let i = 0; i < n; i++) { if (i === fond) { fond += g.bouts[++bout]; lieu.clear(); cle.clear(); } const fin = F.includes(B[i * 4]), q = fin ? pas * .45 : pas, c = (((Math.round(P[i * 3] / q) + 512) * 1024 + Math.round(P[i * 3 + 1] / q) + 512) * 1024 + Math.round(P[i * 3 + 2] / q) + 512) * 2 + fin, k = c * 256 + (U[i * 2] >> 12) * 16 + (U[i * 2 + 1] >> 12); if (!lieu.has(c)) lieu.set(c, i); let j = cle.get(k); if (j === undefined) { j = garde.length; cle.set(k, j); garde.push(i); ou.push(lieu.get(c)); } de[i] = j; }
  const T3 = []; for (let i = 0; i < I.length; i += 3) { const a = de[I[i]], b = de[I[i + 1]], c = de[I[i + 2]], x = ou[a], y = ou[b], z = ou[c]; if (x !== y && y !== z && z !== x) T3.push(a, b, c); }
  const q = new T.BufferGeometry(); q.dispose = () => {}; for (const [k, a] of Object.entries(A)) { const s = a.itemSize, L = new a.array.constructor(garde.length * s); garde.forEach((i, j) => { const d = k === 'position' ? ou[j] : i; for (let c = 0; c < s; c++) L[j * s + c] = a.array[d * s + c]; }); q.setAttribute(k, new T.BufferAttribute(L, s, a.normalized)); } q.setIndex(T3); return q;
}
/* Les teintes sont rangées sur une demi-échelle : 127 vaut 1 */
const matiere = (k, map) => MAT.set(k, new T.MeshStandardMaterial({ map, vertexColors: true, color: new T.Color(255 / 127, 255 / 127, 255 / 127), roughness: k === 'poils' ? .62 : .82, metalness: 0, ...(k === 'poils' ? { alphaTest: .22, side: T.DoubleSide } : {}) }));
const pieces = nom => { if (!FAITS.has(nom)) { const g = D.gens[nom], R = {}, v = n => V(...g.os[NOS[n]]).multiplyScalar(TAILLE); for (const [k] of D.os) R[k] = v(k); const membre = (a, b, c) => { const u = V().subVectors(R[b], R[a]), w = V().subVectors(R[c], R[b]), n = V().crossVectors(u, w).normalize(); return { l1: u.length(), l2: w.length(), u: u.normalize(), w: w.normalize(), n }; }; FAITS.set(nom, { corps: forme(g.corps), poils: forme(g.poils), R, haut: g.haut * TAILLE, bg: membre('bras_g', 'avant_g', 'main_g'), bd: membre('bras_d', 'avant_d', 'main_d'), jg: membre('cuisse_g', 'tibia_g', 'pied_g'), jd: membre('cuisse_d', 'tibia_d', 'pied_d') }); } return FAITS.get(nom); };
export const existe = nom => !!(D && D.gens[nom]);
const m1 = new T.Matrix4(), m2 = new T.Matrix4(), a = V(), b = V(), c = V(), d = V(), e = V(), n1 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), EU = new T.Euler();
/* La rotation qui amène (direction u, charnière n) sur (direction x, charnière y) */
const repere = (u, n, m) => { e.crossVectors(u, n); return m.makeBasis(u, n, e); }, tourner = (u, n, x, y, q) => { repere(u, n, m1); repere(x, y, m2); return q.setFromRotationMatrix(m2.multiply(m1.transpose())); };
export class Humain {
  constructor(nom, loin = false) {
    const F = this.f = pieces(D.gens[nom] ? nom : 'tito'), os = D.os.map(([k]) => { const o = new T.Bone(); o.name = k; return o; }); this.o = {}; D.os.forEach(([k, p], i) => { this.o[k] = os[i]; os[i].position.copy(F.R[k]); if (p >= 0) { os[i].position.sub(F.R[D.os[p][0]]); os[p].add(os[i]); } });
    this.g = new T.Group(); this.g.add(os[0]); this.g.updateMatrixWorld(true); const S = new T.Skeleton(os); this.squelette = S;
    for (const [k, poil] of [['corps', false], ['poils', true]]) { const m = new T.SkinnedMesh(loin ? F['loin_' + k] || (F['loin_' + k] = alleger(F[k], .014)) : F[k], MAT.get(poil ? 'poils' : D.gens[nom] ? nom : 'tito')); m.bind(S, new T.Matrix4()); m.frustumCulled = false; m.boundingSphere = new T.Sphere(V(0, 1, 0), 2); m.castShadow = !(loin && poil); m.receiveShadow = !poil; m.userData.partage = true; this.g.add(m); this[k] = m; } this.R = F.R; this.haut = F.haut; this.Q = {}; for (const [k] of D.os) this.Q[k] = new T.Quaternion();
  }
  /* Rotation dans le repère de la personne : x à sa gauche, y en haut, z devant */
  plier(k, x, y = 0, z = 0) { const p = D.os[NOS[k]][1], Q = this.Q[k]; Q.setFromEuler(EU.set(x, y, z, 'YXZ')); if (p >= 0) Q.premultiply(this.Q[D.os[p][0]]); this.local(k); }
  local(k) { const p = D.os[NOS[k]][1]; this.o[k].quaternion.copy(this.Q[k]); if (p >= 0) this.o[k].quaternion.premultiply(q1.copy(this.Q[D.os[p][0]]).invert()); }
  /* Où est un os, dans le repère de la personne */
  ou(k, v) { const p = D.os[NOS[k]][1]; if (p < 0) return v.copy(this.o[k].position); const P = D.os[p][0]; return this.ou(P, v).add(n1.copy(this.o[k].position).applyQuaternion(this.Q[P])); }
  /* Un bras ou une jambe va chercher un point ; « vers » dit de quel côté sort le coude ou le genou */
  tendre(M, A, B, C, but, vers) {
    this.ou(A, a); b.set(...but).sub(a); const L = M.l1 + M.l2, r = Math.min(Math.max(b.length(), Math.abs(M.l1 - M.l2) + .01), L * .998); b.normalize(); const k = (M.l1 * M.l1 + r * r - M.l2 * M.l2) / (2 * M.l1 * r), h = Math.sqrt(Math.max(0, 1 - k * k)); c.set(...vers); c.addScaledVector(b, -c.dot(b)).normalize(); const x = V().copy(b).multiplyScalar(k).addScaledVector(c, h), y = V().copy(b).multiplyScalar(r).addScaledVector(x, -M.l1).normalize(); d.crossVectors(x, y); if (d.lengthSq() < 1e-6) d.crossVectors(x, c).negate(); d.normalize();
    tourner(M.u, M.n, x, d, this.Q[A]); this.local(A); tourner(M.w, M.n, y, d, this.Q[B]); this.local(B); this.Q[C].copy(this.Q[B]); this.local(C);
  }
  main(s, but, vers = [s === 'g' ? .6 : -.6, -.5, -.6]) { this.tendre(this.f['b' + s], `bras_${s}`, `avant_${s}`, `main_${s}`, but, vers); }
  pied(s, but, vers = [s === 'g' ? .15 : -.15, 0, 1], pente = 0, ouvre = s === 'g' ? .18 : -.18) { this.tendre(this.f['j' + s], `cuisse_${s}`, `tibia_${s}`, `pied_${s}`, but, vers); this.Q[`pied_${s}`].setFromEuler(EU.set(pente, ouvre, 0, 'YXZ')); this.local(`pied_${s}`); }
  /* p : bassin [x, y, z], penche, dos, cou, tete [x, y, z], g et d : les mains, pg et pd : les pieds */
  poser({ bassin, penche = 0, dos = 0, torse = dos, cou = 0, tete = [0, 0, 0], g, d: dr, pg, pd, cg, cd, gg, gd, pente = 0 }) {
    if (bassin) this.o.bassin.position.set(...bassin); this.plier('bassin', penche); this.plier('dos', dos); this.plier('torse', torse); this.plier('cou', cou); this.plier('tete', ...tete); for (const s of 'gd') this.plier(`epaule_${s}`, 0, 0, 0);
    if (pg) this.pied('g', pg, gg, pente); if (pd) this.pied('d', pd, gd, pente); if (g) this.main('g', g, cg); if (dr) this.main('d', dr, cd); return this;
  }
  /* La tête suit, le reste ne bouge pas */
  regard(x, y, z = 0) { this.plier('tete', x, y, z); }
}
