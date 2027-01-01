/* Les plans : chaque route dessinée en entier depuis parcours.js, donc toujours à jour avec le jeu. */
import { LISTE, construire } from './parcours.js';
import { NOMS, image, copainDe } from './persos.js';
import { surveiller } from './maj.js';
const $ = s => document.querySelector(s), SVG = 'http://www.w3.org/2000/svg', CLE = (/^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:') + 'jeu-notes';
const COUL = { foret: ['#cfe3ea', '#6d8a45', '#8a6a4a'], cote: ['#cfe8f2', '#c2a860', '#a58455'], col: ['#dde8f4', '#eef4fa', '#76808c'], volcan: ['#e8c0ae', '#4a3439', '#33262b'] };
let notes = {}; try { notes = JSON.parse(localStorage.getItem(CLE) || '{}'); } catch (e) { /* rien */ }
const e = (n, a, ...k) => { const x = document.createElementNS(SVG, n); for (const i in a) x.setAttribute(i, a[i]); x.append(...k); return x; };
let route = LISTE.find(p => p.id === location.hash.slice(1)) || LISTE[0], p;

/* Une bande de route : 1 mètre fait E pixels dans les deux sens, on juge donc les vraies pentes */
function bande(x0, x1, points) {
  const E = $('#plan').clientWidth / (x1 - x0), xs = []; for (let x = x0; x <= x1 + .01; x += .2) xs.push(x); let lo = 1e9, hi = -1e9; for (const x of xs) { lo = Math.min(lo, p.sol(x)); hi = Math.max(hi, p.sol(x)); }
  for (const o of p.objets) if (o.type === 'boucle' && o.x > x0 && o.x < x1) hi = Math.max(hi, o.y + o.R * 2); for (const c of [...p.copains, ...p.lucioles]) if (c.x > x0 && c.x < x1) hi = Math.max(hi, c.y + .6);
  const haut = (hi - lo) * E + 84, H = haut + 34, L = (x1 - x0) * E, X = x => ((x - x0) * E).toFixed(1), Y = y => (haut - (y - lo) * E).toFixed(1), [ciel, herbe, terre] = COUL[route.decor], s = e('svg', { viewBox: `0 0 ${L.toFixed(0)} ${H.toFixed(0)}`, role: 'group', 'aria-label': `${route.nom}, de ${Math.round(x0)} à ${Math.round(x1)} mètres` });
  s.append(e('rect', { width: L, height: H, fill: ciel }));
  for (const q of p.eaux) if (q.x1 > x0 && q.x0 < x1) s.append(e('rect', { x: X(q.x0), y: Y(q.y), width: (q.x1 - q.x0) * E, height: Math.max(0, H - 1 - Y(q.y)), fill: q.lave ? '#e8491a' : '#3c93b8' }));
  const ligne = xs.map(x => `${X(x)} ${Y(p.sol(x))}`).join('L'); s.append(e('path', { d: `M0 ${H}L${ligne}L${L} ${H}Z`, fill: terre }), e('path', { d: 'M' + ligne, fill: 'none', stroke: herbe, 'stroke-width': 5, 'stroke-linejoin': 'round' }));
  for (let m = Math.ceil(x0 / 50) * 50; m < x1; m += 50) s.append(e('text', { x: X(m), y: H - 9, fill: '#fff', 'font-size': 13, 'text-anchor': 'middle' }, `${m} m`));
  for (const x of p.points) if (x > x0 && x < x1) s.append(e('line', { x1: X(x), x2: X(x), y1: Y(p.sol(x)), y2: +Y(p.sol(x)) - 24, stroke: '#2f7a3a', 'stroke-width': 4 }));
  for (const o of p.objets) if (o.type === 'boucle' && o.x > x0 && o.x < x1) s.append(e('circle', { cx: X(o.x), cy: Y(o.y + o.R), r: o.R * E, fill: 'none', stroke: '#9a5a2a', 'stroke-width': 5 }));
  for (const l of p.lucioles) if (l.x > x0 && l.x < x1) s.append(e('circle', { cx: X(l.x), cy: Y(l.y), r: 4, fill: '#ffd23c', stroke: '#8a5a00' }));
  p.copains.forEach((c, i) => { if (c.x < x0 || c.x > x1) return; const n = copainDe(LISTE.indexOf(route), i, 'tito'), im = e('image', { href: image(n), x: +X(c.x) - 15, y: +Y(c.y) - 15, width: 30, height: 30 }); im.append(e('title', {}, NOMS[n])); s.append(im); });
  let avant = -99, etage = 0;
  points.forEach(q => {
    const m = centre(q), b = p.objets.find(o => o.type === 'boucle' && o.x > q.x && o.x < q.x + q.L), cx = Math.min(L - 15, Math.max(15, +X(m))), y = b ? +Y(b.y + b.R * 2) : Math.min(+Y(p.sol(m)), +Y(p.sol(m - 1.5)), +Y(p.sol(m + 1.5)), ...p.gouffres.filter(g => m > g.x0 && m < g.x1).map(g => +Y(p.sol(g.x0 - .2)))); etage = cx - avant < 30 ? (etage + 1) % 3 : 0; avant = cx; const cy = Math.max(16, y - 42 - etage * 28);
    const g = e('g', { class: 'pin' + (notes[cle(q)] ? ' note' : ''), tabindex: 0, role: 'button', 'aria-label': `${q.n}. ${q.nom}` }, e('line', { x1: cx, x2: cx, y1: cy + 13, y2: y }), e('circle', { cx, cy, r: 13 }), e('text', { x: cx, y: cy + 5 }, q.n), e('title', {}, q.nom)); g.onclick = () => fiche(q); g.onkeydown = k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); fiche(q); } }; s.append(g);
  });
  return s;
}
/* Le numéro se pose sur ce qui compte : le trou d'un grand saut, le rond d'un looping, sinon le milieu */
function centre(q) { const d = o => o > q.x && o < q.x + q.L, g = p.gouffres.find(g => d(g.x0) && g.x1 - g.x0 > 6), b = p.objets.find(o => o.type === 'boucle' && d(o.x)); return g ? (g.x0 + g.x1) / 2 : b ? b.x : q.x + q.L / 2; }
const cle = q => `${route.id}-${route.edition}:${q.n}`;
function dessiner() {
  p = construire(route.id); p.plan.forEach((q, i) => { q.n = i + 1; }); const n = innerWidth < 700 ? 14 : innerWidth < 1500 ? 6 : 5, T = p.fin + 14, pas = T / n;
  $('#routes').replaceChildren(...LISTE.map(r => { const b = document.createElement('button'); b.type = 'button'; b.textContent = r.nom; b.setAttribute('aria-pressed', r === route); b.onclick = () => { route = r; history.replaceState(null, '', '#' + r.id); dessiner(); }; return b; }));
  $('#resume').textContent = `${route.niveau} · ${Math.round(p.fin)} m · nuit à ${route.duree} s · ${p.copains.length} copains · ${p.lucioles.length} lucioles`;
  $('#plan').replaceChildren(...Array.from({ length: n }, (_, i) => bande(i * pas, (i + 1) * pas, p.plan.filter(q => { const m = centre(q); return m >= i * pas && m < (i + 1) * pas; })))); mesNotes();
}
function toutes() { return LISTE.flatMap(r => Object.keys(notes).filter(k => k.startsWith(`${r.id}-${r.edition}:`)).map(k => ({ r, k, n: +k.split(':')[1] })).sort((a, b) => a.n - b.n)).map(x => `${x.r.nom}, n° ${x.n} (${notes[x.k].nom}) : ${notes[x.k].t}`); }
function mesNotes() { const l = toutes(); $('#liste-notes').replaceChildren(...l.map(t => { const x = document.createElement('p'); x.textContent = t; return x; })); $('#vide').hidden = l.length > 0; $('#copier').hidden = !l.length; }
function fiche(q) {
  $('#f-nom').textContent = `${q.n}. ${q.nom}`; $('#f-ou').textContent = `${route.nom}, à ${Math.round(q.x)} m du départ`; $('#f-note').value = (notes[cle(q)] || {}).t || ''; $('#f-essai').href = `./?route=${route.id}&ici=${Math.max(2, Math.round(depart(q.x)))}`;
  $('#fiche').onclose = () => { const t = $('#f-note').value.trim(); if (t) notes[cle(q)] = { t, nom: q.nom }; else delete notes[cle(q)]; try { localStorage.setItem(CLE, JSON.stringify(notes)); } catch (x) { /* rien */ } const y = scrollY; dessiner(); scrollTo(0, y); }; $('#fiche').showModal();
}
/* Assez loin avant l'endroit pour arriver avec de l'élan, et jamais dans un trou ni juste avant un looping */
function depart(x) { const r = p.points.filter(q => q < x - 15).pop(); if (r) return r; let d = x - 22; while (d > 2 && p.eaux.some(q => d > q.x0 - 3 && d < q.x1 + 3)) d -= 2; return d; }
$('#copier').onclick = async () => { const t = toutes().join('\n'); try { await navigator.clipboard.writeText(t); $('#copie').textContent = 'Copié. Tu peux le coller dans notre conversation.'; } catch (x) { $('#copie').textContent = 'La copie est bloquée par le navigateur : sélectionne le texte au-dessus.'; } };
let l = innerWidth; addEventListener('resize', () => { if ((l < 700) !== (innerWidth < 700)) { l = innerWidth; dessiner(); } });
surveiller(); dessiner();
