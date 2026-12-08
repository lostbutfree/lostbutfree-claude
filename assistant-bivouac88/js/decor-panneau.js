// decor-panneau.js — choisir et placer des objets de décor 3D autour de
// Niamh, dans le studio photo et la garde-robe (même catalogue que
// l'Atelier : Assets/decor/decor.json).
//
//   monterPanneauDecor(conteneur, { nom, cle, options })
//     conteneur : élément où dessiner le panneau
//     nom : nom du décor (characterDecor) ; cle : sauvegarde localStorage
//     (partagée entre les pages qui utilisent la même clé)
//
// Chaque objet : { id, dx, dz, taille, rotY, miroir } en mètres autour de
// ses pieds (dx : droite +, gauche − ; dz : devant +, derrière −).

import { chargerCatalogue, vignette } from './decor-catalogue.js';

const CSS = `
.b88dp { display: grid; gap: 8px; }
.b88dp .barre { display: flex; gap: 6px; }
.b88dp .barre input, .b88dp .barre select { flex: 1; min-width: 0; }
.b88dp .grille-objets { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; max-height: 260px; overflow-y: auto; }
.b88dp .grille-objets button { display: grid; gap: 2px; padding: 4px; aspect-ratio: auto; }
.b88dp .grille-objets img { width: 100%; aspect-ratio: 1; object-fit: contain; }
.b88dp .grille-objets span { font-size: 9.5px; line-height: 1.15; opacity: .75; text-align: center; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.b88dp .pose { border: 1px solid rgba(127,127,127,.35); border-radius: 8px; padding: 6px 8px; display: grid; gap: 4px; }
.b88dp .pose.actif { border-color: #e58e26; }
.b88dp .tete { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.b88dp .tete img { width: 28px; height: 28px; object-fit: contain; }
.b88dp .tete b { flex: 1; font-size: 13px; }
.b88dp .tete button { padding: 2px 7px; flex: 0 0 auto; width: auto; }
.b88dp .curseur { display: grid; grid-template-columns: 78px 1fr 44px; align-items: center; gap: 6px; font-size: 12px; }
.b88dp .curseur input { width: 100%; }
.b88dp .vide { font-size: 12px; opacity: .7; margin: 0; }
`;

function el(tag, attrs = {}, ...enfants) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  for (const x of enfants.flat()) if (x !== null && x !== undefined) e.append(x);
  return e;
}

export async function monterPanneauDecor(conteneur, { nom = 'perso', cle = 'niamh-decor-perso', options = {} } = {}) {
  if (!document.getElementById('b88dp-css')) document.head.append(el('style', { id: 'b88dp-css' }, CSS));
  const cat = await chargerCatalogue();
  let objets = [];
  try { objets = JSON.parse(localStorage.getItem(cle)) || []; } catch { objets = []; }
  objets = objets.filter(o => cat.parId.has(o.id));
  let actif = objets.length ? objets.length - 1 : -1;
  let groupe = 'Bivouac';
  let recherche = '';

  const sauver = () => { try { localStorage.setItem(cle, JSON.stringify(objets)); } catch { /* plein */ } };
  let attente = 0;
  const appliquer = (recharger = false) => {
    sauver();
    cancelAnimationFrame(attente);
    attente = requestAnimationFrame(() => {
      if (!window.characterDecor) return;
      if (!objets.length) { window.characterDecorRetirer?.(nom, 0.3); return; }
      (recharger || !window.characterDecorMaj ? window.characterDecor(nom, objets, { fondu: 0.25, ...options }) : window.characterDecorMaj(nom, objets, options)).catch(() => {});
    });
  };

  const racine = el('div', { class: 'b88dp' });
  const champ = el('input', { type: 'search', placeholder: 'Chercher un objet…' });
  const choix = el('select', {}, ['Tous', ...cat.groupes].map(g => el('option', { value: g, selected: g === groupe }, g)));
  const grille = el('div', { class: 'grille-objets' });
  const liste = el('div', { class: 'b88dp-liste', style: 'display:grid;gap:6px' });
  const toutRetirer = el('button', { onclick: () => { objets = []; actif = -1; appliquer(true); rendreListe(); } }, 'Tout retirer');
  racine.append(el('div', { class: 'barre' }, champ, choix), grille, liste, toutRetirer,
    el('p', { class: 'vide' }, 'Modèles libres (CC0) : Kenney, Quaternius.'));
  conteneur.append(racine);

  function ajouter(id) {
    const fiche = cat.parId.get(id);
    // un peu à côté d'elle, en alternant gauche et droite
    const n = objets.length;
    const sens = n % 2 === 0 ? -1 : 1;
    const dx = sens * (0.55 + 0.35 * Math.floor(n / 2) + (fiche.largeur_m || 0.5) / 2);
    const grand = (fiche.hauteur_m || 0) > 1.5;
    objets.push({ id, dx: Math.round(dx * 100) / 100, dz: grand ? -1.2 : -0.2, taille: 1, rotY: 0, miroir: false });
    actif = objets.length - 1;
    appliquer(true);
    rendreListe();
  }

  function rendreGrille() {
    grille.replaceChildren();
    const q = recherche.trim().toLowerCase();
    const trouves = cat.objets.filter(o => (q ? (o.nom + ' ' + o.id).toLowerCase().includes(q) : groupe === 'Tous' || o.groupe === groupe));
    for (const o of trouves) {
      grille.append(el('button', { title: 'Ajouter : ' + o.nom, onclick: () => ajouter(o.id) },
        el('img', { src: vignette(o.id), alt: '', loading: 'lazy', draggable: 'false' }), el('span', {}, o.nom)));
    }
    if (!trouves.length) grille.append(el('p', { class: 'vide' }, 'Rien trouvé.'));
  }

  function curseur(libelle, min, max, pas, valeur, format, change) {
    const v = el('span', {}, format(valeur));
    const i = el('input', { type: 'range', min, max, step: pas, value: valeur });
    i.addEventListener('input', () => { const x = Number(i.value); v.textContent = format(x); change(x); appliquer(); });
    return el('div', { class: 'curseur' }, el('label', {}, libelle), i, v);
  }
  const m = (x) => (x > 0 ? '+' : '') + x.toFixed(2).replace('.', ',') + ' m';

  function rendreListe() {
    liste.replaceChildren();
    if (!objets.length) { liste.append(el('p', { class: 'vide' }, 'Aucun objet. Clique sur une image pour l’ajouter à côté d’elle.')); return; }
    objets.forEach((o, i) => {
      const fiche = cat.parId.get(o.id);
      const ouvert = i === actif;
      const bloc = el('div', { class: 'pose' + (ouvert ? ' actif' : '') },
        el('div', { class: 'tete', onclick: () => { actif = ouvert ? -1 : i; rendreListe(); } },
          el('img', { src: vignette(o.id), alt: '' }), el('b', {}, fiche?.nom || o.id),
          el('button', { title: 'Dupliquer', onclick: (e) => { e.stopPropagation(); objets.splice(i + 1, 0, { ...o, dx: o.dx + 0.3 }); actif = i + 1; appliquer(true); rendreListe(); } }, '⧉'),
          el('button', { title: 'Retirer', onclick: (e) => { e.stopPropagation(); objets.splice(i, 1); actif = Math.min(actif, objets.length - 1); appliquer(true); rendreListe(); } }, '✕')));
      if (ouvert) {
        const miroir = el('input', { type: 'checkbox', checked: !!o.miroir, style: 'width:auto' });
        miroir.addEventListener('change', () => { o.miroir = miroir.checked; appliquer(); });
        bloc.append(
          curseur('Gauche/droite', -4, 4, 0.05, o.dx || 0, m, (x) => { o.dx = x; }),
          curseur('Derrière/devant', -5, 2, 0.05, o.dz || 0, m, (x) => { o.dz = x; }),
          curseur('Taille', 0.2, 3, 0.05, o.taille || 1, (x) => '×' + x.toFixed(2).replace('.', ','), (x) => { o.taille = x; }),
          curseur('Rotation', -180, 180, 5, o.rotY || 0, (x) => x + '°', (x) => { o.rotY = x; }),
          el('label', { style: 'font-size:12px;display:flex;gap:6px;align-items:center' }, miroir, 'retourné'));
      }
      liste.append(bloc);
    });
  }

  champ.addEventListener('input', () => { recherche = champ.value; rendreGrille(); });
  choix.addEventListener('change', () => { groupe = choix.value; rendreGrille(); });
  rendreGrille();
  rendreListe();
  // décor gardé de la dernière fois
  const essayer = () => { if (window.characterDecor) appliquer(true); else setTimeout(essayer, 300); };
  if (objets.length) essayer();
  return { objets: () => objets, vider: () => { objets = []; appliquer(true); rendreListe(); } };
}
