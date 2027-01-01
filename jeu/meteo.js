/* Ce qui tombe et ce qui souffle : des traits autour de la caméra, des éclairs, un voile de brume. */
import { T, TEMPS } from './formes.js';
import { METEOS } from './voyage.js';
const N = 700;
export class Meteo {
  constructor(scene) {
    const P = new Float32Array(N * 6), B = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = [Math.random(), Math.random(), Math.random()]; P.set(a, i * 6); P.set(a, i * 6 + 3); B[i * 2 + 1] = 1; }
    const g = this.geo = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('bout', new T.BufferAttribute(B, 1));
    this.u = { temps: TEMPS, cam: { value: new T.Vector3() }, dir: { value: new T.Vector2() }, trait: { value: .05 }, teinte: { value: new T.Color('#dfeaf2') }, force: { value: .5 } };
    this.o = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'attribute float bout; uniform float temps, trait; uniform vec3 cam; uniform vec2 dir; varying float a; void main(){ vec3 B = vec3(36., 20., 16.); vec3 p = position * B; float v = .8 + .4 * fract(position.x * 17.); p.xy += dir * temps * v; p = mod(p - vec3(cam.xy, 0.), B) - B * .5 + vec3(cam.xy, -2.); p.xy -= dir * v * trait * bout; a = 1. - bout; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
      fragmentShader: 'uniform vec3 teinte; uniform float force; varying float a; void main(){ gl_FragColor = vec4(teinte, a * force);\n#include <colorspace_fragment>\n }' }));
    this.o.frustumCulled = false; this.o.visible = false; scene.add(this.o); this.m = METEOS.soleil; this.flash = 0; this.prochain = 9;
  }
  choisir(id) {
    const m = this.m = METEOS[id] || METEOS.soleil, pluie = !!m.gouttes; this.o.visible = pluie || !!m.souffle; this.flash = 0; this.prochain = 5;
    this.geo.setDrawRange(0, (pluie ? N : 90) * 2); this.u.dir.value.set(pluie ? -3 - 7 * (m.souffle || 0) : -17, pluie ? -19 : -.6); this.u.trait.value = pluie ? .035 : .09; this.u.force.value = pluie ? .5 : .3;
  }
  /* Rend vrai quand le tonnerre gronde */
  avancer(dt, cam) { this.u.cam.value.copy(cam.position); this.flash = Math.max(0, this.flash - dt * 3.2); if (!this.m.eclairs) return false; this.prochain -= dt; if (this.prochain > 0) return false; this.prochain = 5 + Math.random() * 9; this.flash = 1; return true; }
}
