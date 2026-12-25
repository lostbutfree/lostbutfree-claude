/* Jour ou nuit : comme le téléphone, sauf si on a choisi. Chargé avant la page pour éviter l'éclair blanc. */
(function () {
  'use strict';
  var r = document.documentElement, choix = null;
  try { choix = localStorage.getItem('popote-nuit'); } catch (e) { /* navigation privée */ }
  var sys = matchMedia('(prefers-color-scheme: dark)');
  function poser() {
    var n = choix === null ? sys.matches : choix === '1';
    r.classList.toggle('nuit', n);
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = n ? '#10213f' : '#e9efee';
    return n;
  }
  poser();
  sys.addEventListener('change', poser);
  window.popoteNuit = function () {
    choix = r.classList.contains('nuit') ? '0' : '1';
    try { localStorage.setItem('popote-nuit', choix); } catch (e) { /* tant pis */ }
    return poser();
  };
})();
