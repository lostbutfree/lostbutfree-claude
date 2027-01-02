/* Un robot qui regarde deux secondes devant lui : il essaie quelques gestes sur une copie du vélo et garde le meilleur.
   S'il passe, la route est faisable. `hesite` ajoute du retard et des fautes, pour approcher un joueur qui la connaît déjà. */
import { Velo } from '../physique.js';
const copie = v => { const c = Object.create(Velo.prototype); Object.assign(c, v); for (const k of ['enf', 'vr', 'rot', 'sur']) c[k] = v[k].slice(); c.evt = []; if (v.boucle) c.boucle = { ...v.boucle }; if (v.front) c.front = { ...v.front }; return c; };
const PLANS = []; for (const p of [1, 0]) for (const s of [-1, 0, .2, .45, .75]) PLANS.push({ p, s, f: 0, b: 0 }); PLANS.push({ p: 0, s: -1, f: 1, b: 0 }, { p: 1, s: -1, f: 0, b: 1 }, { p: 1, s: .2, f: 0, b: 1 });
/* bord : attendre le bord du prochain trou pour sauter */
for (const b of [0, 1]) PLANS.push({ p: 1, s: -1, f: 0, b, bord: true }); PLANS.push({ p: 1, s: -1, f: 0, b: 2, bord: true });
const auBord = v => v.p.gouffres.some(g => g.x0 > v.x && g.x0 - v.x < v.vx * .07 + .5);
const geste = (P, t, v) => v.boucle ? { pedale: true } : ({ pedale: !!P.p, frein: !!P.f, saut: P.bord ? auBord(v) : P.s >= 0 && t >= P.s && t < P.s + .035, boost: P.b === 1 && t < .035 || P.b === 2 && v.p.gouffres.some(g => g.x0 - v.x < 9 && g.x0 > v.x) });
export function prevoyant({ hesite = 0, alea = Math.random } = {}) {
  let plan = PLANS[0], t = 9, N = 0, lent = 0, ose = 0;
  return v => {
    const DT = 1 / 30; t += 1 / 60; lent = v.vx < 1 && !v.tombe && !v.canon ? lent + 1 / 60 : 0; if (lent > 3) { ose = 5; lent = 0; } if ((ose -= 1 / 60) > 0) return { pedale: true }; if (t >= (hesite ? .25 : .15) && !v.tombe && !v.boucle && !v.canon) {
      const horizon = v.p.gouffres.some(g => g.x0 > v.x - 1 && g.x0 < v.x + 42) ? 4.2 : 2.4; let mieux = -1e9, choix = plan; for (const P of PLANS) { if (P.b && (!v.boosts || v.turbo > 0)) continue; const c = copie(v), n0 = c.chutes; let u = 0, mort = 0; while (u < horizon) { c.avancer(DT, geste(P, u, c)); u += DT; if (c.chutes > n0) { mort = u; break; } } let n = c.x - v.x + Math.min(c.vx, 14) * .3 - (P.b ? 3 : 0) - (P.s >= 0 ? .2 : 0) + Math.min(0, c.souffle - 25) * .05; if (mort) n = -100 + mort * 20; if (n > mieux) { mieux = n; choix = P; } }
      plan = choix; t = 0; N = hesite ? (alea() - .5) * 2 * hesite : 0;
    }
    return geste(plan, t - N > 0 ? t - N : 0, v);
  };
}
