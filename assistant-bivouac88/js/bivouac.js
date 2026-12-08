// bivouac.js — le petit bivouac de Niamh, dessiné sans aucun fichier.
//
// Un décor posé autour d'elle, à l'échelle de sa taille à l'écran :
// - « Cacher Niamh » : sa tente apparaît, elle y entre et disparaît
//   (et en ressort quand on la rappelle) ; voir discretion.js ;
// - page Météo & pêche : une mare, où elle pêche (canne en 3D dans
//   character.js) ;
// - le soir (21 h - 6 h, heure du visiteur) : elle s'assoit sur une souche,
//   au coin du feu.
//
// Chaque élément est un dessin SVG soigné (dégradés, flammes animées,
// fumée, rides sur l'eau), posé au sol par rapport à ses pieds, en
// unités de « H » (sa hauteur à l'écran). Les éléments ne sortent jamais
// de l'écran.

const DESSINS = {
  tente: {
    vb: [240, 150], largeur: 1.25,
    svg: (id) => `
      <defs>
        <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b8c62"/><stop offset="1" stop-color="#355e40"/></linearGradient>
        <linearGradient id="${id}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2e5238"/><stop offset="1" stop-color="#1c3424"/></linearGradient>
        <radialGradient id="${id}l" cx="0.5" cy="0.8" r="0.7"><stop offset="0" stop-color="#ffd27a" stop-opacity=".95"/><stop offset=".45" stop-color="#b8692a" stop-opacity=".7"/><stop offset="1" stop-color="#2a1a10"/></radialGradient>
      </defs>
      <ellipse cx="124" cy="147" rx="120" ry="6" fill="rgba(20,14,8,.25)"/>
      <path d="M110 18 L206 8 L234 140 L196 146 Z" fill="url(#${id}c)"/>
      <path d="M206 8 L234 140" stroke="#16291c" stroke-width="2"/>
      <path d="M110 18 L18 146 L196 146 Z" fill="url(#${id}f)"/>
      <path d="M110 18 L206 8" stroke="#24402c" stroke-width="3" stroke-linecap="round"/>
      <path d="M110 50 L80 146 L142 146 Z" fill="url(#${id}l)"/>
      <path d="M110 50 L80 146 L64 146 Q90 100 110 50 Z" fill="#6f9d72"/>
      <path d="M110 50 L142 146 L158 146 Q130 100 110 50 Z" fill="#4a7a52"/>
      <path d="M110 18 L110 50" stroke="#2a4a33" stroke-width="1.5"/>
      <path d="M110 18 L110 10" stroke="#5a4a3a" stroke-width="3" stroke-linecap="round"/>
      <path d="M206 8 L206 0 M206 2 L222 6 L206 11 Z" fill="#e58e26" stroke="#5a4a3a" stroke-width="1.5"/>
      <path d="M110 12 L2 150 M206 4 L240 150" stroke="#e8dfc8" stroke-width=".9" opacity=".7"/>
      <path d="M0 150 l4 -6 M238 150 l2 -6" stroke="#7a5a3a" stroke-width="2.5"/>
      <circle cx="110" cy="120" r="3" fill="#ffe9a8" class="b88-biv-lueur"/>`,
  },
  sapin: {
    vb: [120, 200], largeur: 0.5,
    svg: (id) => `
      <defs>
        <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3f8358"/><stop offset=".55" stop-color="#2a5e3d"/><stop offset="1" stop-color="#1b4029"/></linearGradient>
      </defs>
      <ellipse cx="60" cy="197" rx="44" ry="4" fill="rgba(20,14,8,.22)"/>
      <rect x="54" y="168" width="12" height="30" rx="2" fill="#5a3a22"/>
      <path d="M60 110 L110 176 Q60 168 10 176 Z" fill="url(#${id}s)"/>
      <path d="M60 70 L100 134 Q60 126 20 134 Z" fill="url(#${id}s)"/>
      <path d="M60 34 L90 92 Q60 86 30 92 Z" fill="url(#${id}s)"/>
      <path d="M60 4 L80 52 Q60 47 40 52 Z" fill="url(#${id}s)"/>
      <path d="M60 4 L48 44 M60 70 L38 120 M60 110 L30 166" stroke="#5aa070" stroke-width="2" opacity=".5" fill="none"/>`,
  },
  feu: {
    vb: [140, 130], largeur: 0.34, devant: true,
    svg: (id) => `
      <defs>
        <radialGradient id="${id}g" cx="0.5" cy="0.75" r="0.5"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
      </defs>
      <ellipse cx="70" cy="100" rx="70" ry="34" fill="url(#${id}g)" class="b88-biv-lueur"/>
      <g class="b88-biv-fumee"><path d="M70 30 Q60 18 70 8 Q80 -2 72 -12" stroke="rgba(120,110,100,.35)" stroke-width="5" fill="none" stroke-linecap="round"/></g>
      <path d="M30 118 L108 100 M32 100 L110 118" stroke="#6b4426" stroke-width="10" stroke-linecap="round"/>
      <path d="M30 118 L108 100" stroke="#8a5a33" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <g class="b88-biv-flamme b88-biv-f1"><path d="M70 22 Q98 62 88 96 Q70 112 52 96 Q42 62 70 22 Z" fill="#e2541f"/></g>
      <g class="b88-biv-flamme b88-biv-f2"><path d="M70 40 Q90 70 82 96 Q70 106 58 96 Q50 70 70 40 Z" fill="#f08a24"/></g>
      <g class="b88-biv-flamme b88-biv-f3"><path d="M70 58 Q82 78 77 96 Q70 102 63 96 Q58 78 70 58 Z" fill="#f9c74f"/></g>
      <path d="M70 76 Q75 88 72 98 Q70 100 68 98 Q65 88 70 76 Z" fill="#fff3c4"/>
      <circle cx="64" cy="40" r="1.8" fill="#ffd27a" class="b88-biv-etincelle"/>
      <circle cx="80" cy="34" r="1.4" fill="#ffd27a" class="b88-biv-etincelle b88-biv-e2"/>
      <g fill="#8d8a84" stroke="#5f5c57" stroke-width="1.5">
        <ellipse cx="22" cy="120" rx="12" ry="8"/><ellipse cx="44" cy="124" rx="12" ry="7"/><ellipse cx="70" cy="125" rx="13" ry="7"/>
        <ellipse cx="96" cy="124" rx="12" ry="7"/><ellipse cx="118" cy="120" rx="12" ry="8"/>
      </g>`,
  },
  souche: {
    vb: [100, 80], largeur: 0.3, etirable: true,
    svg: () => `
      <ellipse cx="50" cy="78" rx="48" ry="4" fill="rgba(20,14,8,.25)"/>
      <path d="M8 16 L8 72 Q4 78 0 80 L100 80 Q96 78 92 72 L92 16 Z" fill="#6b4426"/>
      <path d="M20 22 L20 74 M38 24 L38 76 M62 24 L62 76 M80 22 L80 74" stroke="#4e2f18" stroke-width="2.5"/>
      <ellipse cx="50" cy="16" rx="42" ry="12" fill="#c99a63"/>
      <ellipse cx="50" cy="16" rx="28" ry="8" fill="none" stroke="#a87a45" stroke-width="2"/>
      <ellipse cx="50" cy="16" rx="13" ry="3.5" fill="none" stroke="#a87a45" stroke-width="2"/>`,
  },
  mare: {
    vb: [300, 80], largeur: 1.15,
    svg: (id) => `
      <defs>
        <radialGradient id="${id}e" cx="0.5" cy="0.4" r="0.6"><stop offset="0" stop-color="#a9d0d8"/><stop offset=".7" stop-color="#5e93a3"/><stop offset="1" stop-color="#3f6e78"/></radialGradient>
      </defs>
      <ellipse cx="150" cy="48" rx="146" ry="26" fill="#5c7a4a"/>
      <ellipse cx="150" cy="46" rx="136" ry="21" fill="url(#${id}e)"/>
      <path d="M60 40 Q90 36 120 40 M170 50 Q200 46 228 50" stroke="#e4f2f4" stroke-width="2" opacity=".55" fill="none" stroke-linecap="round"/>
      <ellipse cx="150" cy="46" rx="16" ry="4" fill="none" stroke="#f4fbfc" stroke-width="1.5" class="b88-biv-ride"/>
      <ellipse cx="150" cy="46" rx="16" ry="4" fill="none" stroke="#f4fbfc" stroke-width="1.5" class="b88-biv-ride b88-biv-r2"/>
      <g stroke="#6a8f3c" stroke-width="2.5" fill="none" stroke-linecap="round">
        <path d="M14 56 Q16 30 10 8 M22 58 Q22 36 26 18 M30 58 Q34 42 40 30"/>
        <path d="M272 58 Q270 36 278 14 M282 58 Q286 40 292 30"/>
      </g>
      <g fill="#6b4a2b"><rect x="7" y="8" width="6" height="16" rx="3"/><rect x="23" y="16" width="6" height="14" rx="3"/><rect x="275" y="12" width="6" height="15" rx="3"/></g>
      <g fill="#8d8a84" stroke="#5f5c57" stroke-width="1.2"><ellipse cx="60" cy="70" rx="12" ry="6"/><ellipse cx="236" cy="70" rx="14" ry="6"/></g>`,
  },
};

const CSS = `
#b88-bivouac-derriere, #b88-bivouac-devant { position: fixed; inset: 0; pointer-events: none; overflow: hidden; }
#b88-bivouac-derriere { z-index: 9989; }
#b88-bivouac-devant { z-index: 10000; }
.b88-biv { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .7s ease; }
.b88-biv.visible { opacity: 1; }
.b88-biv svg { display: block; width: 100%; height: 100%; overflow: visible; }
.b88-biv-flamme { transform-box: fill-box; transform-origin: 50% 100%; animation: b88-biv-flamme .45s ease-in-out infinite alternate; }
.b88-biv-f2 { animation-duration: .37s; animation-delay: -.2s; }
.b88-biv-f3 { animation-duration: .29s; animation-delay: -.1s; }
@keyframes b88-biv-flamme { from { transform: scale(1, 1) skewX(0deg); } to { transform: scale(.88, 1.14) skewX(3deg); } }
.b88-biv-lueur { animation: b88-biv-lueur 1.6s ease-in-out infinite alternate; }
@keyframes b88-biv-lueur { from { opacity: .75; } to { opacity: 1; } }
.b88-biv-etincelle { animation: b88-biv-etincelle 1.8s linear infinite; }
.b88-biv-e2 { animation-delay: -.9s; }
@keyframes b88-biv-etincelle { from { transform: translateY(0); opacity: 1; } to { transform: translateY(-40px); opacity: 0; } }
.b88-biv-fumee { animation: b88-biv-fumee 3.2s ease-out infinite; }
@keyframes b88-biv-fumee { from { transform: translateY(10px); opacity: 0; } 30% { opacity: 1; } to { transform: translateY(-18px); opacity: 0; } }
.b88-biv-ride { transform-box: fill-box; transform-origin: 50% 50%; animation: b88-biv-ride 2.4s ease-out infinite; }
.b88-biv-r2 { animation-delay: -1.2s; }
@keyframes b88-biv-ride { from { transform: scale(.4); opacity: .9; } to { transform: scale(2.6); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .b88-biv-flamme, .b88-biv-lueur, .b88-biv-etincelle, .b88-biv-fumee, .b88-biv-ride { animation: none; }
}`;

let calques = null;
function lesCalques() {
  if (calques) return calques;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const creer = (id) => {
    const c = document.createElement('div');
    c.id = id;
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    return c;
  };
  calques = { derriere: creer('b88-bivouac-derriere'), devant: creer('b88-bivouac-devant') };
  return calques;
}

// Hauteur de Niamh à l'écran (px)
export function hauteurNiamh() {
  const h = Number(window.characterHauteurPx) || 330;
  return h * (Number(window.characterScale) || 1) * (Number(window.characterGetSize?.()) || 1);
}

let numero = 0;
const camps = new Map();

// Pose un décor. elements = [{ type, dx, taille, devant, ancre, hauteurPx }]
//  dx : décalage horizontal en H depuis ses pieds (négatif = à sa gauche
//       à l'écran) ; ancre : 'pieds' (défaut), 'fixe' (x figé à la pose)
//       ou 'bouchon' (le bouchon de la canne, pour la mare).
// Renvoie le nom du camp ; demonter(nom) le retire en fondu.
export function monter(nom, elements) {
  demonter(nom, 0);
  const { derriere, devant } = lesCalques();
  const pieds = window.characterPieds?.() || { x: window.innerWidth - 80, y: 6 };
  const items = elements.map(e => {
    const d = DESSINS[e.type];
    const el = document.createElement('div');
    el.className = 'b88-biv b88-biv-' + e.type;
    el.innerHTML = `<svg viewBox="0 0 ${d.vb[0]} ${d.vb[1]}" preserveAspectRatio="${d.etirable ? 'none' : 'xMidYMax meet'}" xmlns="http://www.w3.org/2000/svg">${d.svg('b88b' + (++numero))}</svg>`;
    (e.devant ?? d.devant ? devant : derriere).appendChild(el);
    requestAnimationFrame(() => el.classList.add('visible'));
    return { e, d, el, x0: pieds.x, y0: pieds.y };
  });
  const camp = { items, boucle: 0 };
  const placer = () => {
    const H = hauteurNiamh();
    const p = window.characterPieds?.() || items[0]?.x0 && { x: items[0].x0, y: items[0].y0 };
    for (const it of items) {
      const { e, d } = it;
      const l = H * (d.largeur * (e.taille || 1));
      const h = e.hauteurPx || l * d.vb[1] / d.vb[0];
      let cx;
      let sol; // depuis le haut de la fenêtre
      if (e.ancre === 'bouchon' && window.__bouchonEcran) {
        cx = window.__bouchonEcran.x;
        sol = window.__bouchonEcran.y + h * 0.42;
      } else {
        const base = e.ancre === 'fixe' ? { x: it.x0, y: it.y0 } : p;
        cx = base.x + (e.dx || 0) * H;
        sol = window.innerHeight - base.y + (e.sous || 0) * H;
      }
      // jamais hors de l'écran
      cx = Math.max(l / 2 + 4, Math.min(window.innerWidth - l / 2 - 4, cx));
      sol = Math.max(h + 4, Math.min(window.innerHeight - 2, sol));
      it.el.style.width = l + 'px';
      it.el.style.height = h + 'px';
      it.el.style.transform = `translate(${cx - l / 2}px, ${sol - h}px)`;
    }
    camp.boucle = requestAnimationFrame(placer);
  };
  placer();
  camps.set(nom, camp);
  return nom;
}

export function demonter(nom, duree = 700) {
  const camp = camps.get(nom);
  if (!camp) return;
  camps.delete(nom);
  for (const it of camp.items) it.el.classList.remove('visible');
  setTimeout(() => {
    cancelAnimationFrame(camp.boucle);
    for (const it of camp.items) it.el.remove();
  }, duree);
}

export function estMonte(nom) {
  return camps.has(nom);
}

// Petit déplacement de Niamh, en courant, d'un x à un autre (pieds).
export function deplacer(x1, duree = 1000) {
  return new Promise(resolve => {
    const p = window.characterGetPosition?.();
    if (!p) return resolve();
    const x0 = p.x;
    const y = p.y;
    const t0 = performance.now();
    window.characterPlay?.('Running');
    window.characterRotate?.(0, x1 < x0 ? -90 : 90, 0);
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / duree);
      window.characterMoveTo?.(x0 + (x1 - x0) * k, y);
      if (k < 1) requestAnimationFrame(pas);
      else resolve();
    };
    requestAnimationFrame(pas);
  });
}

const attendre = (ms) => new Promise(r => setTimeout(r, ms));

// --- « Cacher Niamh » : elle rentre dans sa tente ---
let retour = null;
export async function rentrerSousLaTente() {
  const p = window.characterGetPosition?.();
  if (!p || !window.characterPieds) return false;
  const H = hauteurNiamh();
  const porte = Math.max(H * 0.7, p.x - H * 0.85);
  retour = { x: p.x, y: p.y };
  monter('tente', campTente(porte - p.x));
  await attendre(800);
  await deplacer(porte, 950);
  window.characterPlay?.('Standing');
  window.characterOpacite?.(0, 0.45);
  await attendre(700);
  demonter('tente', 800);
  await attendre(800);
  window.characterRotate?.(0, 0, 0);
  return true;
}

// --- Rappel : elle ressort de la tente et revient à sa place ---
export async function sortirDeLaTente() {
  const p = window.characterGetPosition?.();
  if (!p || !retour) {
    window.characterOpacite?.(1, 0.5);
    return;
  }
  const H = hauteurNiamh();
  const porte = Math.max(H * 0.7, retour.x - H * 0.85);
  window.characterMoveTo?.(porte, retour.y);
  monter('tente', campTente(0, 'fixe'));
  await attendre(800);
  window.characterOpacite?.(1, 0.45);
  await attendre(350);
  await deplacer(retour.x, 950);
  window.characterRotate?.(0, 0, 0);
  window.characterPlay?.('Standing');
  await attendre(400);
  demonter('tente', 800);
}

function campTente(dxPorte, ancre = 'fixe') {
  return [
    { type: 'sapin', dx: dxPorte - 0.42, taille: 1.25, ancre },
    { type: 'sapin', dx: dxPorte + 0.42, taille: 0.85, ancre },
    { type: 'tente', dx: dxPorte, ancre },
    { type: 'feu', dx: dxPorte - 0.78, taille: 0.9, ancre, devant: false },
  ];
}
