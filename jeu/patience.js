/* L'accueil s'affiche tout de suite, sur une photo, pendant que la 3D arrive. Un bouton touché trop tôt n'est pas perdu : il part dès que le jeu est prêt. */
(function () {
  'use strict'; var veut = null;
  function attendre(e) { var b = e.target.closest('#onglets button, .portes button'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); if (veut) veut.classList.remove('attend'); veut = b; b.classList.add('attend'); document.getElementById('attente').classList.add('vite'); }
  document.addEventListener('click', attendre, true);
  addEventListener('jeu:pret', function () { document.removeEventListener('click', attendre, true); if (veut) { veut.classList.remove('attend'); veut.click(); } }, { once: true });
})();
