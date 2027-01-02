/* Ce que le jeu donne à Mon espace : deux niveaux de 0 à 4 (bronze, argent, or, Legend), un pour le camp, un pour le vélo.
   Ils ne descendent jamais, même en recommençant à zéro. On les porte sur Lost but Free (parure/parure.js) : aucun avantage ici. */
import { LISTE } from './parcours.js';
import { CHAPITRES } from './histoire.js';
import { connecte } from './classement.js';
const $ = s => document.querySelector(s), NIVEAUX = ['', 'bronze', 'argent', 'or', 'legende'], NOMS = ['', 'bronze', 'argent', 'or', 'Legend'], FAMILLES = { camp: 'le camp', velo: 'le vélo', deux: 'le camp et le vélo' };
export function niveaux(memo) {
  const R = memo.records || {}, c = memo.clairiere, n = LISTE.filter(p => R[p.id]).length, or = LISTE.every(p => (R[p.id] || {}).m === 3), p = c ? c.palier || 0 : 0;
  return { velo: n < 4 ? 0 : n < 12 ? 1 : n < LISTE.length ? 2 : or ? 4 : 3, camp: !c ? 0 : p >= 5 ? c.h && c.h.n >= CHAPITRES.length ? 4 : 3 : p >= 4 ? 2 : c.an > 1 || c.fini ? 1 : 0 };
}
/* Range les niveaux atteints dans la partie ; rend les contours tout neufs */
export function relever(memo) {
  const a = memo.trophees || {}, v = niveaux(memo), o = { camp: Math.max(a.camp || 0, v.camp), velo: Math.max(a.velo || 0, v.velo) }, deux = x => Math.min(x.camp || 0, x.velo || 0), neufs = [];
  if (!o.camp && !o.velo) return neufs; for (const k of ['camp', 'velo']) if (o[k] > (a[k] || 0)) neufs.push([k, o[k]]); if (deux(o) > deux(a)) neufs.push(['deux', deux(o)]); if (neufs.length) memo.trophees = o; return neufs;
}
/* Une petite carte en haut de l'écran, l'une après l'autre, quand la scène est calme */
const file = []; let la = false;
function suivante(calme) {
  if (la || !file.length) return; if (!calme()) { setTimeout(suivante, 1500, calme); return; } la = true; const [f, n] = file.shift(), b = $('#trophee'), im = new Image(), t = document.createElement('span'), a = document.createElement('a'), e = (k, x) => { const q = document.createElement(k); q.textContent = x; return q; };
  im.src = `../parure/contours/${f}-${NIVEAUX[n]}-p.webp`; im.alt = ''; a.href = '../espace/'; a.textContent = connecte() ? 'Le porter dans Mon espace' : 'Ouvrir un compte pour le porter'; t.append(e('small', 'Contour d’avatar gagné'), e('b', `${NOMS[n][0].toUpperCase()}${NOMS[n].slice(1)}, ${FAMILLES[f]}`), a); b.replaceChildren(im, t); b.classList.add('la');
  // elle s'en va au bout de quelques secondes, d'un toucher, ou dès qu'une course part
  const debut = Date.now(), t2 = setInterval(() => { if (Date.now() - debut > 6500 || !calme()) partir(); }, 400), partir = () => { clearInterval(t2); b.onclick = null; b.classList.remove('la'); setTimeout(() => { la = false; suivante(calme); }, 600); }; b.onclick = partir;
}
export function annoncer(neufs, calme) { if (!neufs.length) return; file.push(...neufs); setTimeout(suivante, 4600, calme); }
