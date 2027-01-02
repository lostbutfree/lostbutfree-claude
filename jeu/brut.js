/* Le côté brut de l'image : un grain calculé au chargement (terre, écorce, pierre, toile), du relief dans la lumière,
   et un développement façon pellicule, sombre et peu saturé. Aucune image à télécharger. */
import * as T from '../assistant-bivouac88/lib/three-0.160.0.module.min.js';
/* Rouge : grain fin. Vert : fibres, allongées vers le haut. Bleu : grandes taches. La texture se répète sans couture. */
function grain() {
  const N = 256, D = new Uint8Array(N * N * 4), ha = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const couche = (px, py, s) => { const o = new Float32Array(N * N), T0 = new Float32Array(px * py); for (let i = 0; i < T0.length; i++) T0[i] = ha(i % px, i / px | 0, s); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * px, v = y / N * py, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (k, l) => T0[(i + k) % px + (j + l) % py * px]; o[y * N + x] = (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; } return o; };
  const pose = (c, l) => { const o = new Float32Array(N * N); let m = 9, M = -9; for (const [px, py, k, s] of l) { const q = couche(px, py, s); for (let i = 0; i < o.length; i++) o[i] += q[i] * k; } for (const v of o) { m = Math.min(m, v); M = Math.max(M, v); } for (let i = 0; i < o.length; i++) D[i * 4 + c] = (o[i] - m) / (M - m) * 255; };
  pose(0, [[16, 16, .3, 1], [32, 32, .3, 2], [64, 64, .35, 3], [128, 128, .35, 4]]); pose(1, [[32, 2, .4, 5], [64, 4, .5, 6], [128, 8, .35, 7], [64, 64, .12, 8]]); pose(2, [[4, 4, .5, 9], [8, 8, .35, 10], [16, 16, .25, 11]]); for (let i = 3; i < D.length; i += 4) D[i] = 255;
  // Les pentes du grain et des fibres, calculées d'avance : la lumière accroche sans pixels apparents
  const P = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const c of [0, 1]) { const h = (a, b) => D[((y + b + N) % N * N + (x + a + N) % N) * 4 + c] / 255; P[(y * N + x) * 4 + c * 2] = Math.max(0, Math.min(255, 127.5 + (h(1, 0) - h(-1, 0)) * 255)); P[(y * N + x) * 4 + c * 2 + 1] = Math.max(0, Math.min(255, 127.5 + (h(0, 1) - h(0, -1)) * 255)); }
  return [D, P].map(d => { const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return { value: t }; });
}
const [GRAIN, PENTES] = grain();
export const GEL = { value: 0 };      // 1 sur les routes de neige : elle tient sur ce qui regarde le ciel
/* e : échelle sur chaque axe, c : part de chaque bruit, f : force sur la couleur, b : relief, sol : ornières et cailloux du chemin */
export function grener(s, { e, c, f, b, sol, gel }) {
  const v = l => `vec3(${l.map(x => x.toFixed(3)).join()})`; s.uniforms.grain = GRAIN; s.uniforms.pentes = PENTES; s.uniforms.gel = GEL;
  s.vertexShader = 'varying vec3 vGp, vGn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGp = position; vGn = normal;');
  s.fragmentShader = 'varying vec3 vGp, vGn; uniform sampler2D grain, pentes; uniform float gel;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 gq = vGp * ${v(e)}, gw = abs(vGn); vec2 gu = ${sol ? 'gw.y > .55 ? gq.xz : gw.x > gw.z ? gq.zy : gq.xy' : 'gw.x > gw.y && gw.x > gw.z ? gq.zy : gw.y > gw.z ? gq.xz : gq.xy'};      // un seul côté suffit, et c'est trois fois moins de travail
    vec3 gt = texture2D(grain, gu).rgb; float gh = dot(gt, ${v(c)});
    ${sol ? `vec3 g2 = texture2D(grain, vGp.xz * .071).rgb; float raide = smoothstep(.62, .4, gw.y), piste = smoothstep(1.25, .8, abs(vGp.z)) * (1. - raide); float lit = texture2D(grain, vec2((vGp.x + vGp.z) * .035, vGp.y * .42)).b; diffuseColor.rgb *= 1. + raide * (lit - .55) * 1.1;      // une paroi se voit par ses couches, pas par des traits étirés gh = gh * .7 + g2.r * .3;
      diffuseColor.rgb *= mix(vec3(1.), vec3(.62, .52, .42), smoothstep(.45, .75, g2.b) * .75 * (1. - piste)); diffuseColor.rgb *= 1. - .34 * piste * smoothstep(.2, .02, abs(abs(vGp.z + (g2.r - .5) * .3) - .4));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .31, .28), smoothstep(.66, .74, gt.r) * .3 * piste);` : ''}
    diffuseColor.rgb *= max(.15, 1. + (gh - .5) * ${f.toFixed(2)} + (gt.b - .5) * ${(f * .5).toFixed(2)});${gel ? '\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.66, .7, .74), gel * smoothstep(.45, .8, normalize(vGn).y + (gt.r - .5) * .5) * .88 * step(.95, vColor.a));' : ''}`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition), r1 = cross(gy, normal), r2 = cross(normal, gx); vec4 gs = (texture2D(pentes, gu) - .5) * 128.; vec2 gp = gs.xy * ${c[0].toFixed(2)} + gs.zw * ${c[1].toFixed(2)}; float gd = dot(gx, r1); vec2 gf = fwidth(gu); float gk = step(max(gf.x, gf.y), .35);      // là où la matière change de côté, pas de relief : il ferait une couture
      normal = normalize(abs(gd) * normal + gk * sign(gd) * ${b.toFixed(4)} * (dot(gp, dFdx(gu)) * r1 + dot(gp, dFdy(gu)) * r2)); }`);
}
/* Le développement : contraste de pellicule, couleurs retenues, ombres froides et lumières chaudes */
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure; color = clamp((color * (2.51 * color + .03)) / (color * (2.43 * color + .59) + .14), 0., 1.);
  float l = dot(color, vec3(.2126, .7152, .0722)); color = mix(vec3(l), color, .78); return clamp(color * mix(vec3(.93, 1., 1.07), vec3(1.04, 1., .93), smoothstep(.0, .6, l)), 0., 1.);
}`);
export const developper = (rendu, pose = .8) => { rendu.toneMapping = T.CustomToneMapping; rendu.toneMappingExposure = pose; };
