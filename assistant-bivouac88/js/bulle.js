// bulle.js — Niamh en petit, sur le carnet de bord (Tito, 25/12/2026).
//
// Le livre garde toute la place : pas de personnage 3D ici, seulement son
// portrait dans un rond, dans un coin. Un appui ouvre la même discussion
// que sur les autres pages (dialogue.js), chargée à ce moment-là.
//
// Sur ordinateur, le rond est dans le coin en bas à droite ; sur téléphone,
// il est au bout de la barre de lecture (journal/carnet.js l'y range), pour
// ne jamais couvrir la page ni les boutons.

const bulle = document.createElement('button');
bulle.type = 'button';
bulle.id = 'b88-character'; // l'ancre que dialogue.js attend
bulle.className = 'b88-niamh-bulle';
bulle.title = 'Parler à Niamh';
bulle.setAttribute('aria-label', 'Parler à Niamh, l’assistante du site');
const portrait = document.createElement('img');
portrait.src = (window.B88?.racine || '') + 'images/niamh-bulle.webp';
portrait.alt = '';
portrait.width = portrait.height = 56;
portrait.draggable = false;
bulle.appendChild(portrait);
(document.querySelector('.barre') || document.body).appendChild(bulle);

// La discussion se place d'après cette zone, au-dessus du rond.
window.characterGetScreenBounds = () => {
  const r = bulle.getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
};

let discussion = null;
function charger() {
  if (!discussion) {
    discussion = new Promise((pret, echec) => {
      document.addEventListener('b88:dialogue-ready', () => setTimeout(pret, 0), { once: true });
      import('./dialogue.js').catch(echec);
    });
    discussion.catch(() => { discussion = null; });
  }
  return discussion;
}

bulle.addEventListener('click', () => {
  charger()
    .then(() => document.dispatchEvent(new CustomEvent('b88:character-click')))
    .catch(erreur => console.error('[Niamh] Discussion indisponible :', erreur));
});
