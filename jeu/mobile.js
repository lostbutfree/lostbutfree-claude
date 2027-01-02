/* Ce que le téléphone a en plus. Rien ici ne change les routes ni le vélo : le classement reste le même pour tous.
   - Deux pouces, deux métiers. À droite l'allure (pédaler ou freiner, on glisse de l'un à l'autre), à gauche le reste (sauter, lever la roue, boost).
     Pas besoin de viser : tout le côté droit pédale, tout le côté gauche saute.
   - Des panneaux qui annoncent le danger avant qu'il n'entre dans l'image, et qui s'allument au moment de sauter. */
import * as T from '../assistant-bivouac88/lib/three-0.160.0.module.min.js';
import { leve, ou } from './physique.js';
const $ = s => document.querySelector(s), NOMS = { pedale: '#t-pedale', frein: '#t-frein', saut: '#t-saut', cabre: '#t-cabre', boost: '#t-boost' };

/* actif() : on est en train de rouler. toucher : les touches que l'on garde. coup(k) : un appui bref */
export function pouces({ actif, toucher, coup, avant }) {
  const B = Object.fromEntries(Object.entries(NOMS).map(([k, s]) => [k, $(s)])), doigts = new Map();
  const quelle = (x, y, droite) => {
    const pres = (k, marge) => { const r = B[k].getBoundingClientRect(); return Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width / 2 * marge; };
    if (droite) return pres('pedale', 1) ? 'pedale' : pres('frein', 1.25) ? 'frein' : 'pedale';
    return pres('saut', 1) ? 'saut' : pres('cabre', 1.25) ? 'cabre' : pres('boost', 1.25) ? 'boost' : 'saut';
  };
  const voir = () => { const la = new Set([...doigts.values()].map(d => d.k)); for (const k in B) B[k].classList.toggle('appui', la.has(k)); };
  const lacher = id => { const d = doigts.get(id); if (!d) return; if (d.k in toucher) toucher[d.k].delete(id); doigts.delete(id); voir(); };
  addEventListener('pointerdown', e => {
    const b = e.target.closest && e.target.closest('button, a'), sur = b && b.closest('#touches'); if (!actif() || b && !sur || !sur && (e.pointerType !== 'touch' || e.clientY < innerHeight * .25)) return;
    e.preventDefault(); const droite = e.clientX > innerWidth / 2, k = sur ? Object.keys(B).find(k => B[k] === b) : quelle(e.clientX, e.clientY, droite);
    doigts.set(e.pointerId, { k, droite, x: e.clientX }); if (k === 'cabre') avant(false); if (k in toucher) toucher[k].add(e.pointerId); else coup(k); voir();
  });
  addEventListener('pointermove', e => {                          // le pouce droit glisse de Pédaler à Frein sans se lever
    const d = doigts.get(e.pointerId); if (d && d.k === 'cabre' && d.x - e.clientX > 22) avant(true);      // Salto en glissant vers la gauche : il part vers l'avant
    if (!d || !d.droite || !(d.k in toucher)) return; const k = quelle(e.clientX, e.clientY, true);
    if (k !== d.k) { toucher[d.k].delete(e.pointerId); toucher[k].add(e.pointerId); d.k = k; voir(); }
  });
  for (const f of ['pointerup', 'pointercancel']) addEventListener(f, e => lacher(e.pointerId));
  addEventListener('blur', () => { for (const id of [...doigts.keys()]) lacher(id); }); $('#touches').addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- Les panneaux ---------- */
const SAUTE = 'M5 19c2-9 9-12 14-7M19 12l.5-5M19 12l-5-.5', GLISSE = 'M4 9c3-3 5 3 8 0s5 3 8 0M4 16c3-3 5 3 8 0s5 3 8 0', HALTE = 'M12 4v10M12 19v.5', TOURNE = 'M12 5a7 7 0 1 0 7 7M19 6v6h-6';
const SOLS = { boue: 'Boue', glace: 'Glace', feuilles: 'Ça glisse' };
export function dangers(p) {
  const L = []; for (const o of p.objets) if (['tronc', 'rocher', 'botte'].includes(o.type)) L.push({ x: o.x - o.l / 2, x1: o.x + o.l / 2, m: 'Saute', i: SAUTE, saut: .42 }); else if (o.type === 'boucle') L.push({ x: o.x - 2, x1: o.x, m: 'À fond', i: TOURNE });
  for (const e of p.eaux) L.push({ x: e.x0, x1: e.x1, m: 'Saute', i: SAUTE, saut: .32 });
  for (const e of p.effets) if (SOLS[e.genre]) L.push({ x: e.x0, x1: e.x1, m: SOLS[e.genre], i: GLISSE });
  for (const d of p.dangers) L.push({ x: d.x - d.r, x1: d.x + d.r, d, m: { pendule: 'Balancier', presse: 'Presse', chute: 'Pierres', boule: 'Saute' }[d.type], i: d.type === 'boule' ? SAUTE : HALTE, saut: d.type === 'boule' ? .42 : 0 });
  return L.sort((a, b) => a.x - b.x);
}
const P = new T.Vector3();
export class Panneaux {
  constructor() { this.L = []; this.e = $('#panneaux'); this.l = [0, 1].map(() => { const b = document.createElement('div'); b.innerHTML = '<svg viewBox="0 0 24 24"><path/></svg><span></span>'; this.e.append(b); return b; }); }
    cacher() { for (const b of this.l) b.className = ''; }
  avancer(velo, cam) {
    if (this.p !== velo.p) { this.p = velo.p; this.L = dangers(velo.p); }
    if (velo.tombe || velo.arrive || velo.boucle || velo.canon) return this.cacher();
    const v = Math.max(5, velo.vx), nez = velo.x + .6, loin = Math.max(13, v * 2.2), ici = this.L.filter(z => (z.d ? z.x1 > velo.x : z.x > velo.x - .4) && z.x - nez < loin).slice(0, 2); let avant = -1e9;
    this.l.forEach((b, i) => {
      const z = ici[i]; if (!z) { b.className = ''; return; } const d = z.x - nez, X = Math.max(z.x, Math.min(z.x1, velo.x + 1)), W = innerWidth, H = innerHeight; P.set(X, this.p.sol(z.x - .3) + 1.5, 0).project(cam);
      const l = 46, x = (P.x + 1) / 2 * W, bord = W - l - 6; let px = Math.max(l, Math.min(bord, x)), py = Math.max(H * .3, Math.min(H * .66, (1 - P.y) / 2 * H)); if (i && px - avant < 84) { if (x > bord) { b.className = ''; return; } py -= 38; } avant = px;
      let etat = ''; if (z.saut) etat = d < v * z.saut && d > -.3 ? ' top' : ''; else if (z.d && z.d.type !== 'chute') etat = leve(z.d, velo.temps) ? ' libre' : ' non'; else if (z.d) etat = ou(z.d, velo.temps) ? ' non' : ' libre';
      const c = 'la' + etat + (x > bord ? ' bord' : ''); if (b.className !== c) b.className = c; const s = b.lastChild; if (s.textContent !== z.m) { s.textContent = z.m; b.querySelector('path').setAttribute('d', z.i); } b.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
    });
  }
}

/* De combien la caméra recule : assez pour voir venir une seconde et demie de route, sans que le vélo devienne minuscule. larg : largeur vue de base, en mètres */
export const DEVANT = .27;      // place du vélo : à cette fraction de l'image à gauche du centre
export function recul(larg, ratio, v, pres) { const base = ratio < 1 ? 11 : Math.max(larg, 16.5), vu = Math.max(base, Math.min(base * 1.42, (v * 1.5 + 3) / (.5 + DEVANT))); return Math.max(vu, pres ? pres.R * 2 + 4 : 0) / larg; }

/* ---------- Couché, et en grand ---------- */
/* Le jeu se joue le téléphone couché : on voit venir la route, et toute la clairière tient d'un coup. Android sait le faire tout seul, ailleurs on le demande. */
let demande = false, debout = false;
export async function enGrand(force) {
  if (demande && !force || !matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) > 600) return; demande = true;
  try { const e = document.documentElement; if (!document.fullscreenElement && e.requestFullscreen) await e.requestFullscreen({ navigationUI: 'hide' }); if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (x) { /* iPhone et quelques autres : on demande gentiment, en dessous */ }
}
export function couche(joue) {
  const e = $('#tourne'), la = joue && !debout && innerHeight > innerWidth && innerWidth < 600 && matchMedia('(pointer: coarse)').matches; if (e.hidden === la) e.hidden = !la; return la;
}
$('#t-couche').onclick = () => enGrand(true); $('#t-debout').onclick = () => { debout = true; couche(false); };
/* Première visite : le gardien arrive après les fichiers. On les lui repasse (ils sont déjà dans le navigateur), et le jeu s'ouvre sans réseau dès la fois d'après. */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const neuf = !navigator.serviceWorker.controller, G = navigator.serviceWorker;
  if (neuf) G.addEventListener('controllerchange', () => setTimeout(() => { for (const u of new Set([location.href.split(/[?#]/)[0], ...performance.getEntriesByType('resource').map(e => e.name)])) if (u.startsWith(location.origin)) fetch(u).catch(() => {}); }, 4000), { once: true });
  G.register('sw.js').catch(() => { /* sans : le jeu marche quand même */ });
}
