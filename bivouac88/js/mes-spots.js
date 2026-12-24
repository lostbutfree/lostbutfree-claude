/* Spots · « Mes spots » (compte Lost but Free, étape 3).
   Sans compte : la carte ne change pas, sauf une petite phrase dans la bulle d'un spot,
   « Garde ce spot dans tes spots perso », qui ne revient plus une fois fermée.
   Avec un compte : « Garder dans mes spots » sur chaque spot, « + Mon spot » sur la carte.
   Les spots perso sont chiffrés sur l'appareil (même clé que Lost in Frames) et rangés en un
   seul paquet dans users/<uid>/lbf/spots. Personne d'autre ne peut les lire.
   Une copie chiffrée reste sur l'appareil : ils s'affichent aussi hors ligne. */
(function () {
  'use strict';
  var carte = window.B88Carte;
  if (!carte || !window.L) return;

  var ASTUCE = 'lbf:astuce_spots';
  var ESPACE = '../espace/';
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  var connecte = !!(window.LBFPerso && LBFPerso.connecte());

  // ----- Sans compte : la petite phrase, une seule fois -----
  var api = {
    bouton: function (p, actions) {
      if (connecte) return boutonGarder(p, actions);
      if (lire(ASTUCE) === '0') return;
      var ligne = el('div', 'popup-astuce');
      var a = el('a', null, 'Garde ce spot dans tes spots perso');
      a.href = ESPACE;
      var x = el('button', 'popup-astuce-x', '×');
      x.type = 'button';
      x.setAttribute('aria-label', 'Ne plus proposer');
      x.addEventListener('click', function () { try { localStorage.setItem(ASTUCE, '0'); } catch (e) {} ligne.remove(); });
      ligne.append(a, x);
      actions.parentNode.insertBefore(ligne, actions.nextSibling);
    }
  };
  window.B88MesSpots = api;
  if (!connecte) return;

  // ----- Avec un compte : la boîte « spots » de l'espace perso (compte/perso.js) -----
  var mesSpots = LBFPerso.boite('spots');
  var pret = mesSpots.pret;
  var couche = L.layerGroup().addTo(carte);
  var icone = L.divIcon({ className: 'mon-spot', html: '<span>★</span>', iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12] });
  mesSpots.ecouter(function () { dessiner(); });

  // ----- Carte -----
  function dessiner() {
    couche.clearLayers();
    mesSpots.items().forEach(function (x) {
      L.marker([x.lat, x.lon], { icon: icone, title: x.nom, zIndexOffset: 500 })
        .bindPopup(function () { return bulle(x); })
        .addTo(couche);
    });
    if (bouton) bouton.title = mesSpots.items().length + ' spot(s) perso';
    document.querySelectorAll('.popup-garder').forEach(function (b) { majGarder(b); });
  }

  function bulle(x) {
    var boite = el('div', 'popup-perso');
    var tete = el('div', 'popup-tete');
    tete.append(el('span', 'popup-puce popup-puce-perso', '★'), el('div', 'popup-nom', x.nom));
    boite.appendChild(tete);
    boite.appendChild(el('div', 'popup-ligne', 'Mon spot · privé'));
    if (x.note) boite.appendChild(el('div', 'popup-note', x.note));
    var actions = el('div', 'popup-actions');
    var aller = el('a', 'popup-go', 'Y aller');
    aller.href = 'https://www.google.com/maps/dir/?api=1&destination=' + x.lat + ',' + x.lon;
    aller.target = '_blank'; aller.rel = 'noopener';
    var modif = el('button', 'popup-go secondaire', 'Modifier');
    modif.type = 'button';
    // après le clic : sinon Leaflet voit un clic « hors bulle » (le bouton n'est plus dans la page) et la ferme
    modif.addEventListener('click', function () { setTimeout(function () { formulaire(x, boite); }, 0); });
    actions.append(aller, modif);
    boite.appendChild(actions);
    return boite;
  }

  function formulaire(x, boite) {
    boite.innerHTML = '';
    var f = el('form', 'popup-form');
    var nom = el('input'); nom.type = 'text'; nom.maxLength = 80; nom.placeholder = 'Nom du spot'; nom.value = x.nom || ''; nom.required = true;
    nom.setAttribute('aria-label', 'Nom du spot');
    var note = el('textarea'); note.rows = 3; note.maxLength = 1000; note.placeholder = 'Note (privée)'; note.value = x.note || '';
    note.setAttribute('aria-label', 'Note');
    var actions = el('div', 'popup-actions');
    var ok = el('button', 'popup-go', 'Enregistrer'); ok.type = 'submit';
    actions.appendChild(ok);
    if (x.id) {
      var sup = el('button', 'popup-go secondaire', 'Supprimer'); sup.type = 'button';
      sup.addEventListener('click', function () {
        if (sup.dataset.sur !== '1') { sup.dataset.sur = '1'; sup.textContent = 'Sûr ?'; return; }
        carte.closePopup(); mesSpots.retirer(x.id);
      });
      actions.appendChild(sup);
    }
    f.append(nom, note, actions);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = nom.value.trim(); if (!v) return;
      carte.closePopup();
      mesSpots.mettre(Object.assign({}, x, { nom: v, note: note.value.trim() }));
    });
    boite.appendChild(f);
    setTimeout(function () {
      // la bulle se recalcule à la taille du formulaire (setContent : sinon Leaflet refabrique la bulle d'avant)
      var pop = carte._popup;
      if (pop && pop.getContent() !== boite) {
        var avant = pop.getContent();
        pop.setContent(boite);
        pop.once('remove', function () { pop.setContent(avant); });
      } else if (pop) pop.update();
      nom.focus();
    }, 30);
  }

  // « Garder dans mes spots » dans la bulle d'un spot de la carte
  function gardeDe(p) { return mesSpots.items().filter(function (x) { return x.ref === String(p.id); })[0]; }
  function majGarder(b) {
    var g = gardeDe(b._p);
    b.textContent = g ? '★' : '☆';
    b.setAttribute('aria-label', g ? 'Retirer de mes spots' : 'Garder dans mes spots');
    b.title = g ? 'Dans mes spots (toucher pour retirer)' : 'Garder dans mes spots';
    b.classList.toggle('garde', !!g);
  }
  function boutonGarder(p, actions) {
    var b = el('button', 'popup-go secondaire popup-garder');
    b.type = 'button'; b._p = p;
    majGarder(b);
    (pret || Promise.resolve()).then(function () { majGarder(b); });
    b.addEventListener('click', function () {
      (pret || Promise.resolve()).then(function () {
        if (!mesSpots.ok) { location.href = ESPACE; return; }
        var g = gardeDe(p);
        if (g) mesSpots.retirer(g.id);
        else mesSpots.mettre({ ref: String(p.id), nom: p.nom, note: '', cat: p.cat, lat: p.lat, lon: p.lon });
      });
    });
    actions.appendChild(b);
  }

  // « + Mon spot » : le prochain appui sur la carte pose un spot
  var bouton = null, enAttente = false;
  var Controle = L.Control.extend({
    options: { position: 'topright' },
    onAdd: function () {
      var b = L.DomUtil.create('button', 'btn-plein btn-mon-spot');
      b.type = 'button';
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><path d="M12 7v5M9.5 9.5h5"/></svg><span>+ Mon spot</span>';
      b.setAttribute('aria-label', 'Ajouter mon spot');
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, 'click', function () { armer(!enAttente); });
      bouton = b;
      return b;
    }
  });
  new Controle().addTo(carte);
  function armer(oui) {
    enAttente = oui;
    bouton.lastChild.textContent = oui ? 'Touche la carte…' : '+ Mon spot';
    bouton.classList.toggle('actif', oui);
    bouton.classList.toggle('parle', oui);
    carte.getContainer().classList.toggle('pose-spot', oui);
  }
  carte.on('click', function (e) {
    if (!enAttente) return;
    armer(false);
    (pret || Promise.resolve()).then(function () {
      if (!mesSpots.ok) { location.href = ESPACE; return; }
      var x = { lat: +e.latlng.lat.toFixed(5), lon: +e.latlng.lng.toFixed(5) };
      var boite = el('div', 'popup-perso');
      formulaire(x, boite);
      L.popup().setLatLng(e.latlng).setContent(boite).openOn(carte);
    });
  });

})();
