/* Récolter de ses mains : on garde le clic sur un arbre, un rocher ou la berge, et ça tombe. Chaque coup prend un peu
   d'énergie : qui veut farmer dort, mange et boit bien. Le bois ramené est vert, il doit sécher : l'hiver se prépare quand même. */
import { T, Pate, ARGILE, MAT } from './formes.js';
import { sapin, feuillu, RAMURE } from './foret.js';
import { assis, manier } from './elfes.js';
import { icone } from './icones.js';
import { geste } from './bulles.js';
import * as G from './gestion.js';
const $ = s => document.querySelector(s), CADENCE = .36, PRESSE = .13, PLEIN = 9, REPOUSSE = 9;
const SOURCES = { arbre: { k: 'vert', nom: 'Couper', outil: 'hache', eclat: '#a9885c', son: 1 }, roche: { k: 'pierre', nom: 'Casser', outil: 'hache', eclat: '#8d8a84', son: 0 }, berge: { k: 'argile', nom: 'Creuser', outil: 'beche', eclat: '#8a5a3c', son: 0 } };
function alea(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }
function rocher(r) { const g = new T.IcosahedronGeometry(1, 2), P = g.attributes.position, v = new T.Vector3(), o = [1, 2, 3, 4, 5].map(() => new T.Vector3(r() - .5, r() * .6, r() - .5).normalize()); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); for (const n of o) { const d = v.dot(n) - .66; if (d > 0) v.addScaledVector(n, -d); } P.setXYZ(i, v.x, v.y * .8, v.z * .85); } g.computeVertexNormals(); const p = new Pate(); p.poser(g, '#77736b', [0, .3, 0], [0, r() * 6, 0], .72).poser(g, '#6a675f', [.7, .1, .25], [0, r() * 6, .4], .36).poser(g, '#7d7970', [-.55, .08, .35], [.3, r() * 6, 0], .3); return p.fin(); }
function berge() { const p = new Pate(), b = new T.SphereGeometry(1, 16, 8); p.poser(b, '#7d5138', [0, -.03, 0], [0, 0, 0], [.85, .2, .6]).poser(b, '#8f6044', [.25, .05, .08], [0, .4, 0], [.42, .2, .34]).poser(b, '#6b4630', [-.35, .03, .16], [0, 0, 0], [.3, .15, .26]); return p.fin(); }
export const Recolte = {
  planterSources() {
    const X = this.X, E = this.h.decor().etang, t = [['#1a2620', '#445236'], ['#39452a', '#727a48']], m = this.formes || (this.formes = [sapin(alea(7), { h: 4.6, teintes: t[0] }), feuillu(alea(23), { h: 4.3, teintes: t[1] }), sapin(alea(91), { h: 4, teintes: t[0] }), rocher(alea(5)), rocher(alea(17)), berge()]);
    const L = [['arbre', 0, X + 9.2, -8.4], ['arbre', 1, X - 12.3, -.4], ['arbre', 2, X - 13.3, 1.9], ['roche', 3, X + 9.6, 3.5], ['roche', 4, X - 12.2, 4.3]]; if (this.c.palier >= G.ARGILE) L.push(['berge', 5, E.x - E.rx - .2, E.z + 2.4]);
    this.sources = L.map(([s, i, x, z], k) => { const q = new T.Mesh(m[i], s === 'arbre' ? RAMURE : s === 'roche' ? MAT : ARGILE); q.castShadow = q.receiveShadow = true; this.poser(q, x, z, k * 1.7); this.g.add(q); return { id: `main-${k}`, s, m: q, x, z, pris: 0, coups: 0, attend: 0, choc: 0, a: k * 1.7 }; }); this.main = null; this.eclats = [];
  },
  reperesSources(plus, zone) {
    for (const q of this.sources) { const S = SOURCES[q.s], dit = geste('garde le clic pour récolter'); zone(q.id, q.x, q.z, q.s === 'arbre' ? .75 : 1, .7, 0, q.s === 'arbre' ? 3.6 : .9); plus(q.id, S.nom, [q.x, q.z], q.s === 'arbre' ? 2.3 : 1.25, { dit, k: 'decor' }); }
  },
  /* Montrer où se trouve une matière */
  montrerSource(k) { const q = this.sources.find(q => SOURCES[q.s].k === k); if (!q) return; this.fermerFiche(); this.regarder(q.x); this.survoler(q.id); this.mot(k === 'pierre' ? 'Garde le clic sur un rocher. Il y en a toujours d’autres dessous.' : k === 'argile' ? 'Garde le clic sur la berge, au bord de l’étang.' : 'Garde le clic sur un arbre. Tant que tu as de l’énergie, la forêt est grande.'); },
  commencer(id) {
    const q = this.sources.find(q => q.id === id); if (!q || q.attend || this.c.fini) return; if (this.c.energie < G.effort(this.c, SOURCES[q.s].k)) { this.epuise(); return; } if (this.main && this.main.q !== q) this.arreter(); const n = performance.now();
    if (!this.main) {
      this.moi.g.visible = false; const o = assis(this.h.memo.perso, 'debout', SOURCES[q.s].outil), cote = q.x > this.X ? -1 : 1; this.poser(o.g, q.x + cote * (q.s === 'arbre' ? .62 : 1.05), q.z + .28, 0); o.g.rotation.y = cote > 0 ? -1.35 : 1.35; this.g.add(o.g); this.main = { q, o, t: CADENCE, der: 0, n: 0, av: { ...this.c } };
    }
    clearTimeout(this.pause); this.main.tenu = true; if (n - this.main.der > PRESSE * 1000) this.frapper();
  },
  lacher() { if (!this.main || !this.main.tenu) return; this.main.tenu = false; this.pause = setTimeout(() => this.arreter(), 900); },
  arreter() { const M = this.main; if (!M) return; clearTimeout(this.pause); this.main = null; this.g.remove(M.o.g); this.moi.g.visible = true; if (!this.ouvert) return; const f = this.ici, la = !$('#g-fiche').hidden && $('#g-fiche').classList.contains('cote') && this.LIEUX[f]; this.dessiner(); if (la) this.lieu(f); },
  frapper() {
    const M = this.main, q = M.q, S = SOURCES[q.s]; M.t = CADENCE; M.der = performance.now(); M.coup = 1; q.choc = 1; this.h.sons.jouer('maillet', S.son); const d = this.h.decor();
    for (let i = 0; i < 5; i++) { const e = new T.Mesh(ECLAT, new T.MeshLambertMaterial({ color: S.eclat })); e.position.set(q.x + (Math.random() - .5) * .3, d.sol(q.x, q.z) + (q.s === 'arbre' ? .75 : .45), q.z + .3); e.scale.setScalar(.5 + Math.random()); this.g.add(e); this.eclats.push({ e, v: [(Math.random() - .5) * 2.6, 1.6 + Math.random() * 1.8, .5 + Math.random() * 1.4], t: .75 }); }
    if (++q.coups < G.coups(this.c, S.k)) return; q.coups = 0; if (!G.ramasser(this.c, S.k)) { this.epuise(); return; } M.n++; q.pris++; this.compteurs(); this.h.sons.jouer('luciole'); this.gain(q, S.k, M.n); if (!(M.n % 10)) this.h.garder();
    if (q.pris >= PLEIN) { q.pris = 0; q.attend = REPOUSSE; this.h.sons.jouer('reception', 3); const v = M.tenu && this.sources.find(o => o.s === q.s && !o.attend); M.q = q; if (v) { const t = M.tenu; this.arreter(); this.commencer(v.id); this.main.tenu = t; } else { M.tenu = false; this.pause = setTimeout(() => this.arreter(), 500); } }
  },
  epuise() { const c = this.c; if (this.main) this.main.tenu = false; this.arreter(); this.mot(c.repas && c.bu ? 'Plus d’énergie. Dors, la forêt sera encore là demain.' : 'Plus d’énergie. Mange ou bois quelque chose, ou dors.'); this.energie(); },
  /* +1, à l'endroit du coup, avec le total de la série */
  gain(q, k, n) { const b = document.createElement('div'), d = this.h.decor(); b.className = 'gain-main'; b.append(icone(k), `+1`); if (n > 1) { const i = document.createElement('small'); i.textContent = `${n} d’affilée`; b.append(i); } this.v.set(q.x, d.sol(q.x, q.z) + (q.s === 'arbre' ? 1.9 : 1.2), q.z).project(this.cam); b.style.left = `${(this.v.x + 1) / 2 * innerWidth}px`; b.style.top = `${(1 - this.v.y) / 2 * innerHeight}px`; if (this.dernierGain) this.dernierGain.remove(); this.dernierGain = b; document.body.append(b); setTimeout(() => b.remove(), 900); },
  travailler(dt) {
    const M = this.main; if (M) { M.t -= dt; if (M.tenu && M.t <= 0) this.frapper(); if (this.main) { this.main.coup = Math.max(0, (this.main.coup || 0) - dt * 4.5); { const c = this.main.coup; manier(this.main.o, c > 0 ? Math.min(1, c * 1.5) : Math.max(0, .3 - (CADENCE - this.main.t) * .6)); } } }
    for (const q of this.sources || []) { q.choc = Math.max(0, q.choc - dt * 4); if (q.attend) { const a = q.attend; q.attend = Math.max(0, a - dt); const t = REPOUSSE - q.attend; if (q.s === 'arbre' && t < 1.1) { q.m.rotation.set(0, q.a, 0); q.m.rotateOnWorldAxis(Z, -1.5 * Math.min(1, t) ** 2); q.m.scale.setScalar(1); } else { q.m.rotation.set(0, q.a, 0); q.m.scale.setScalar(Math.max(.001, t < 2 ? .001 : ((t - 2) / (REPOUSSE - 2)) ** .6)); } } else { q.m.rotation.set(0, q.a, 0); q.m.rotateOnWorldAxis(Z, Math.sin(q.choc * 9) * q.choc * (q.s === 'arbre' ? .022 : .03)); q.m.scale.setScalar(q.s === 'arbre' ? 1 : 1 - q.pris / PLEIN * .45); } }
    this.eclats = (this.eclats || []).filter(o => { o.t -= dt; o.v[1] -= 9 * dt; o.e.position.x += o.v[0] * dt; o.e.position.y += o.v[1] * dt; o.e.position.z += o.v[2] * dt; o.e.rotation.x += dt * 9; if (o.t > 0) return true; this.g.remove(o.e); o.e.material.dispose(); return false; });
  }
};
const ECLAT = new T.BoxGeometry(.07, .03, .045), Z = new T.Vector3(0, 0, 1);
