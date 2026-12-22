/* Météo-pêche · « Les prises de la communauté » : les prises que les membres ont choisi de partager
   depuis « Mes prises ». Lisible par tous, sans compte. Rien de privé : espèce, mesures, date, pseudo,
   photo si l'auteur l'a cochée, et au plus le nom du plan d'eau (jamais une position exacte).
   Le bloc reste caché tant que personne n'a rien partagé. */
(function () {
  'use strict';
  var bloc = document.getElementById('prises-communaute');
  if (!bloc) return;
  var ICI = (document.currentScript && document.currentScript.src || '').replace(/bivouac88\/peche\/[^/]*$/, '');
  var MONTRE = 6, montre = MONTRE, liste = [];
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function sync() {
    if (window.LIFSync && LIFSync.listPrises) return Promise.resolve(window.LIFSync);
    return new Promise(function (ok, ko) {
      var s = document.createElement('script'); s.src = ICI + 'compte/sync_firebase.js';
      s.onload = function () { ok(window.LIFSync); }; s.onerror = ko; document.head.appendChild(s);
    });
  }
  function dateFr(s) { if (!s) return ''; var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function mesure(x) {
    var m = [];
    if (x.ta) m.push(String(x.ta).replace('.', ',') + ' cm');
    if (x.po) m.push(x.po >= 1000 ? (x.po / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' kg' : x.po + ' g');
    return m.join(' · ');
  }
  function dessiner() {
    bloc.hidden = !liste.length;
    if (!liste.length) return;
    bloc.innerHTML = '';
    var tete = el('div', 'carnet-tete');
    tete.appendChild(el('h2', 'bloc', 'Les prises de la communauté'));
    bloc.appendChild(tete);
    var ul = el('ul', 'prises-grille');
    liste.slice(0, montre).forEach(function (x) {
      var li = el('li', 'prise-carte');
      var img = el('div', 'prise-img', x.photo ? '' : '🐟');
      if (x.photo) img.style.backgroundImage = 'url(' + x.photo + ')';
      var t = el('div', 'prise-txt');
      t.append(el('b', null, x.esp), el('small', null, [mesure(x), dateFr(x.date)].filter(Boolean).join(' · ')),
        el('small', null, (x.pseudo || 'Un membre') + (x.lac ? ' · ' + x.lac : '')));
      li.append(img, t);
      ul.appendChild(li);
    });
    bloc.appendChild(ul);
    if (liste.length > montre) {
      var plus = el('button', 'carnet-btn secondaire', 'Voir plus'); plus.type = 'button';
      plus.addEventListener('click', function () { montre += 12; dessiner(); });
      bloc.appendChild(plus);
    }
  }
  function recharger() {
    return sync().then(function (S) { return S.listPrises(60); }).then(function (l) { liste = l; dessiner(); }).catch(function () {});
  }
  window.LBFPrises = { recharger: recharger };
  recharger();
})();
