/* Script de carte-poi.html (sorti de la page le 11/12/2026 pour être chargé en « defer » : la page s'affiche sans attendre Leaflet). */
// Livre d'or : ajouté à droite de l'en-tête commun (construit par commun.js au chargement)
document.addEventListener('DOMContentLoaded', function () {
  var marque = document.querySelector('.ligne-haut .marque');
  if (!marque) return;
  var a = document.createElement('a');
  a.className = 'btn-partage btn-livre';
  a.href = '../livre-dor/carte-vivante.html';
  a.target = '_blank'; // page à part, sans pied de page ni retour
  a.rel = 'noopener';
  a.textContent = "Livre d'or";
  marque.appendChild(a);
  // Téléphone : ces boutons passent sous la carte, pour qu'on la voie dès l'arrivée
  var tel = window.matchMedia('(max-width: 800px)'), sous = document.getElementById('sous-carte');
  var boutons = marque.querySelectorAll('.btn-don, .btn-partage');
  function ranger() { boutons.forEach(function (b) { (tel.matches ? sous : marque).appendChild(b); }); }
  ranger();
  tel.addEventListener('change', ranger);
});
