// discretion.js — « Cacher Niamh » : le visiteur qui ne veut pas d'elle
// peut la cacher, et la rappeler quand il veut.
//
// Le choix est retenu dans le navigateur (localStorage). Quand elle est
// cachée, la page ne charge même pas le personnage 3D (admin-loader.js) :
// seule une petite pastille « Niamh » reste dans le coin pour la rappeler.

const CLE = 'b88-niamh-cachee';

export function estCachee() {
  try {
    return localStorage.getItem(CLE) === '1';
  } catch (e) {
    return false;
  }
}

function retenir(cachee) {
  try {
    if (cachee) localStorage.setItem(CLE, '1');
    else localStorage.removeItem(CLE);
  } catch (e) { /* stockage bloqué : le choix vaut pour cette page */ }
}

// Pastille de rappel, en bas à droite.
let pastille = null;
export function montrerRappel(onRappel) {
  if (pastille) pastille.remove();
  pastille = document.createElement('button');
  pastille.type = 'button';
  pastille.className = 'b88-niamh-rappel';
  pastille.setAttribute('aria-label', 'Faire revenir Niamh');
  pastille.title = 'Faire revenir Niamh';
  pastille.innerHTML = '<span aria-hidden="true">🌿</span> Niamh';
  pastille.addEventListener('click', () => {
    retenir(false);
    window.B88_NIAMH_CACHEE = false;
    pastille.remove();
    pastille = null;
    onRappel();
  });
  document.body.appendChild(pastille);
}

// Cache Niamh tout de suite (en fondu) et montre la pastille.
export function cacherNiamh() {
  retenir(true);
  window.B88_NIAMH_CACHEE = true;
  const scene = document.getElementById('b88-character');
  if (scene) {
    scene.style.transition = 'opacity 0.6s';
    scene.style.opacity = '0';
  }
  document.dispatchEvent(new CustomEvent('b88:niamh-cachee'));
  montrerRappel(() => {
    if (scene) scene.style.opacity = '1';
    document.dispatchEvent(new CustomEvent('b88:niamh-revenue'));
  });
}
