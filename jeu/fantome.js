/* Le fantôme : ta meilleure course sur chaque route, rejouée à côté de toi.
   Dix positions par seconde, gardées dans le navigateur en nombres entiers. */
import { T } from './formes.js';
import { Cycliste } from './cycliste.js';
const CLE = (/^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:') + 'jeu-fantome:', PAS = .1;
const VOILE = new T.MeshLambertMaterial({ color: '#cfe8ff', emissive: '#5f8fc0', emissiveIntensity: .45, transparent: true, opacity: .36 });
export const effacer = () => { try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k.startsWith(CLE)) localStorage.removeItem(k); } } catch (e) { /* rien à effacer */ } };
export const lire = route => { try { const f = JSON.parse(localStorage.getItem(CLE + route)); return f && f.p.length > 6 ? f : null; } catch (e) { return null; } };
export function garder(route, t, perso, p) {
  try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k.startsWith(CLE + 'semaine-') && k !== CLE + route) localStorage.removeItem(k); } localStorage.setItem(CLE + route, JSON.stringify({ t, perso, p })); } catch (e) { /* plus de place : pas de fantôme */ }
}
export class Trace { constructor() { this.p = []; this.n = 0; } noter(v) { while (v.temps >= this.n * PAS) { this.p.push(Math.round(v.x * 100), Math.round(v.y * 100), Math.round(v.a * 100)); this.n++; } } }
export class Fantome {
  constructor(scene) { this.s = scene; this.c = null; this.f = null; }
  preparer(f) {
    this.f = f; if (!f) { if (this.c) this.c.g.visible = false; return; }
    if (!this.c) { this.c = new Cycliste(f.perso); this.s.add(this.c.g); } else this.c.choisir(f.perso);
    this.c.g.traverse(o => { if (o.isMesh) { o.material = VOILE; o.castShadow = o.receiveShadow = false; } }); this.c.g.visible = true; this.d = 0;
    // Premier passage à chaque mètre : sert à donner l'écart
    this.metres = []; for (let i = 0; i < f.p.length; i += 3) { const x = f.p[i] / 100 | 0; while (this.metres.length <= x) this.metres.push(i / 3 * PAS); }
  }
  /* z : profondeur, pour qu'il ne soit jamais exactement dans le vélo */
  poser(t, dt) {
    const f = this.f; if (!f) return; const n = f.p.length / 3, u = Math.min(n - 1.001, t / PAS), i = Math.max(0, u | 0), k = u - i, q = (j, o) => f.p[(i + j) * 3 + o] / 100, l = o => q(0, o) + (q(1, o) - q(0, o)) * k; let da = q(1, 2) - q(0, 2); da = Math.atan2(Math.sin(da), Math.cos(da));
    const x = l(0), vx = (q(1, 0) - q(0, 0)) / PAS; this.d -= vx / .34 * dt; this.c.g.visible = t < n * PAS + .4; this.c.poser({ x, y: l(1), a: q(0, 2) + da * k, vx, w: 0, air: 0, rot: [this.d, this.d], enf: [.02, .02], vr: [vx, vx] }, { pedale: Math.abs(vx) > 2 }, dt, -.75);
  }
  ecart(x, t) { const m = this.metres && this.f ? this.metres[x | 0] : undefined; return m === undefined ? null : t - m; }
}
