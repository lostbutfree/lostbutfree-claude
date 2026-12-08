// discretion.js — « Cacher Niamh » : le visiteur qui ne veut pas d'elle
// peut la cacher, et la rappeler quand il veut.
//
// Le choix est retenu dans le navigateur (localStorage). Quand elle est
// cachée, la page ne charge même pas le personnage 3D (admin-loader.js) :
// seule une petite pastille « Niamh · Assistante » reste dans le coin.
//
// Sans choix du visiteur (décision de Tito, 08/12/2026) : cachée au départ
// sur téléphone (place et poids de la 3D), visible au départ sur PC.

const CLE = 'b88-niamh-cachee';

export function estCachee() {
  try {
    const choix = localStorage.getItem(CLE);
    if (choix === '1') return true;
    if (choix === '0') return false;
  } catch (e) { /* stockage bloqué : on applique la règle par défaut */ }
  return surTelephone();
}

function surTelephone() {
  return !!(window.matchMedia && window.matchMedia('(max-width: 767px)').matches);
}

function retenir(cachee) {
  try {
    // '0' = rappelée exprès : elle reste visible, même sur téléphone.
    localStorage.setItem(CLE, cachee ? '1' : '0');
  } catch (e) { /* stockage bloqué : le choix vaut pour cette page */ }
}

// Pastille de rappel, en bas à droite.
let pastille = null;
export function montrerRappel(onRappel) {
  if (pastille) pastille.remove();
  pastille = document.createElement('button');
  pastille.type = 'button';
  pastille.className = 'b88-niamh-rappel';
  pastille.setAttribute('aria-label', 'Afficher Niamh, l’assistante du site');
  pastille.title = 'Afficher Niamh';
  pastille.innerHTML = '<span class="b88-rappel-feuille" aria-hidden="true">🌿</span> Niamh<span class="b88-rappel-role" aria-hidden="true">Assistante</span>';
  pastille.addEventListener('click', () => {
    retenir(false);
    window.B88_NIAMH_CACHEE = false;
    pastille.remove();
    pastille = null;
    onRappel();
  });
  document.body.appendChild(pastille);
}

// Cache Niamh : sa tente apparaît, elle y entre et disparaît (bivouac.js),
// puis la pastille la rappelle ; elle ressort alors de la tente.
export async function cacherNiamh() {
  retenir(true);
  window.B88_NIAMH_CACHEE = true;
  document.dispatchEvent(new CustomEvent('b88:niamh-cachee'));
  let bivouac = null;
  try {
    bivouac = await import('./bivouac.js');
  } catch (e) { /* pas de décor : simple fondu */ }
  const parTente = bivouac ? await bivouac.rentrerSousLaTente().catch(() => false) : false;
  if (!parTente) {
    if (window.characterOpacite) window.characterOpacite(0, 0.6);
    else {
      const scene = document.getElementById('b88-character');
      if (scene) { scene.style.transition = 'opacity 0.6s'; scene.style.opacity = '0'; }
    }
  }
  montrerRappel(async () => {
    if (bivouac && parTente) await bivouac.sortirDeLaTente().catch(() => {});
    else if (window.characterOpacite) window.characterOpacite(1, 0.6);
    else {
      const scene = document.getElementById('b88-character');
      if (scene) scene.style.opacity = '1';
    }
    document.dispatchEvent(new CustomEvent('b88:niamh-revenue'));
  });
}
