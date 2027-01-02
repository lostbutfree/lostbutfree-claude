/* Les deux fenêtres qui entourent chaque petit jeu : la consigne avant, le résultat après.
   On n'en sort que par leur bouton : un appui à côté ne fait rien. */
const $ = s => document.querySelector(s), el = (n, t, k) => { const x = document.createElement(n); if (t !== undefined) x.textContent = t; if (k) x.className = k; return x; };
export const doigts = () => document.body.classList.contains('doigts') || matchMedia('(pointer: coarse)').matches;
/* Le geste, en mouvement : un petit dessin qui tourne en boucle */
const DESSINS = {
  pile: '<path class="bois" d="M30 74h60v10H30zM30 62h60v10H30z"/><g class="d-pile"><path class="fil" d="M60 0v32"/><path class="vif" d="M30 32h60v10H30z"/></g>',
  feu: '<path class="bande" d="M0 62C25 62 30 26 60 26s35 30 60 30v18c-25 0-30-30-60-30S25 80 0 80z"/><circle class="vif d-feu" r="7"/>',
  force: '<path class="bois" d="M14 62h92v16H14z"/><path class="bande" d="M70 62h18v16H70z"/><path class="vif d-force" d="M14 62h92v16H14z" opacity=".75"/><g class="d-marteau"><path class="bois" d="M58 36h44v5H58z"/><path class="vif" d="M48 26h14v24H48z"/></g>',
  tente: '<path class="bois" d="M10 54h100v18H10z"/><path class="bande" d="M48 54h24v18H48z"/><path class="vif d-va" d="M10 50h5v26h-5z"/>',
  peche: '<path class="bande" d="M0 60q15-7 30 0t30 0 30 0 30 0v30H0z" opacity=".5"/><g class="d-bouchon"><path class="fil" d="M60-30v76"/><circle class="vif" cx="60" cy="54" r="8"/></g>'
};
const GESTES = {
  pile: { titre: 'Empile bien droit', lignes: (d, n) => ['La pièce se balance au bout de sa corde.', `${d ? 'Touche Lâcher' : 'Appuie sur Espace, ou clique,'} quand elle est juste au-dessus du mur.`, `${n} pièces à poser. Prends ton temps, rien ne presse.`] },
  feu: { titre: 'Garde le bon feu', lignes: d => ['Le point est la chaleur de ta marmite. Reste dans la bande claire.', `${d ? 'Garde Souffler appuyé' : 'Garde Espace ou le clic appuyé'} : la chaleur monte. Lâche : elle redescend.`, 'Chaque ingrédient qui tombe refroidit tout : souffle juste après.'] },
  force: { titre: 'Dose ta force', lignes: (d, n) => [`${d ? 'Garde Frapper appuyé' : 'Garde Espace ou le clic appuyé'} : la force monte.`, 'Lâche dans la zone claire : le marteau tombe.', `${n} coups, et la zone change à chaque fois.`] },
  tente: { titre: 'Plante les sardines', lignes: d => ['Le repère va et vient, un peu plus vite à chaque sardine.', `${d ? 'Touche Taper' : 'Appuie sur Espace, ou clique,'} quand il passe dans la zone claire.`, 'Chaque sardine bien plantée : 4 % de jour en plus demain.'] },
  peche: { titre: 'Pêche à la ligne', lignes: (d, n) => [n ? 'Garde appuyé pour lancer, lâche. Plus c’est loin, plus ils sont gros.' : 'Lance ta ligne, puis regarde le bouchon.', 'Attends qu’il plonge vraiment, et appuie tout de suite.', `Garde appuyé pour ramener, lâche dès que ça tire.${n ? ' S’il file d’un côté, penche la canne de l’autre.' : ''}`] }
};
let depuis = 0, suite = null;
export const ouverte = () => !$('#epreuve').hidden;
/* Un appui parti trop vite, à la fin du petit jeu, ne doit pas valider la fenêtre qu'on n'a pas lue */
export function valider() { if (!ouverte() || performance.now() - depuis < 900) return; const f = suite; suite = null; $('#epreuve').hidden = true; $('#gestion').inert = false; if (document.activeElement) document.activeElement.blur(); f(); }
function ouvrir(k, sur, titre, corps, bouton, f) {
  const F = $('#epreuve'), b = $('#ep-ok'); F.className = `voile ${k}`; $('#ep-sur').textContent = sur; $('#ep-titre').textContent = titre; $('#ep-corps').replaceChildren(...corps); b.textContent = bouton; b.onclick = valider; suite = f; depuis = performance.now(); if (k === 'consigne') depuis -= 500;
  b.classList.remove('attend'); void b.offsetWidth; b.classList.add('attend'); $('#bulle').classList.remove('la'); $('#gestion').inert = true; F.hidden = false; $('#ep-corps').scrollTop = 0; $('#epreuve .boite').focus({ preventScroll: true });
}
addEventListener('keydown', e => { if (!ouverte()) return; e.stopImmediatePropagation(); if (e.code === 'Tab') return; e.preventDefault(); if (e.repeat) return; if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' && ($('#epreuve').classList.contains('consigne') || document.activeElement === $('#ep-ok'))) valider(); }, true);
/* Ce que valent les étoiles. L : ce que donnent 1, 2 et 3 étoiles ; q : celles qu'on a eues */
function bareme(L, q) { const u = el('ul', undefined, 'bareme'); L.map((t, i) => { const l = el('li', undefined, q === undefined ? '' : Math.max(1, q) === i + 1 ? 'ici' : 'pas'), e = el('b', '★'.repeat(i + 1) + '☆'.repeat(2 - i)); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${i + 1} étoile${i ? 's' : ''}`); l.append(e, el('span', t)); return l; }).reverse().forEach(l => u.append(l)); return u; }
export function consigne(k, { sur, n, etoiles, note }, f) {
  const Q = GESTES[k], a = el('div', undefined, 'geste'), t = el('div'), o = el('ol'); a.innerHTML = `<svg viewBox="0 0 120 90" aria-hidden="true">${DESSINS[k]}</svg>`; o.append(...Q.lignes(doigts(), n).map(x => el('li', x))); t.append(o); if (etoiles) t.append(el('h3', 'Ce que tu gagnes'), bareme(etoiles)); if (note) t.append(el('p', note, 'note')); ouvrir('consigne', sur, Q.titre, [a, t], 'C’est parti', f);
}
/* gains : ce qu'on vient d'avoir en plus ; role : à quoi ça sert */
export function resultat({ sur, titre, q, role, gains = [], etoiles, note }, f) {
  const a = el('div', undefined, 'eu'), t = el('div'), e = el('span', '★'.repeat(q) + '☆'.repeat(3 - q), 'grandes'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${q} étoile${q > 1 ? 's' : ''} sur 3`);
  a.append(e, el('b', ['Ça tient, à peine', 'Ça tient', 'Du bon travail', 'Magnifique !'][q])); for (const g of gains) a.append(el('span', g, 'gagne')); if (!gains.length) a.append(el('span', 'Pas de bonus', 'rien')); if (role) t.append(el('h3', 'À quoi ça sert'), el('p', role)); if (etoiles) t.append(el('h3', 'Ce que valent les étoiles'), bareme(etoiles, q)); if (note) t.append(el('p', note, 'note')); ouvrir('resultat', sur, titre, [a, t], 'OK', f);
}
