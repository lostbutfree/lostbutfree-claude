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

  var PAQUET = 'lbf-spots';
  var CACHE = 'lbf:spots_cache', A_ENVOYER = 'lbf:spots_a_envoyer', ASTUCE = 'lbf:astuce_spots';
  var ESPACE = '../espace/';

  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrire(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function session() { try { return JSON.parse(lire('lbf:lif_session') || 'null'); } catch (e) { return null; } }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  var s0 = session();
  var connecte = !!(s0 && s0.emailVerified);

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
      x.addEventListener('click', function () { ecrire(ASTUCE, '0'); ligne.remove(); });
      ligne.append(a, x);
      actions.parentNode.insertBefore(ligne, actions.nextSibling);
    }
  };
  window.B88MesSpots = api;
  if (!connecte) return;

  // ----- Avec un compte -----
  var etat = { ver: 0, maj: null, spots: [], sup: [] };   // sup : spots effacés (pour fusionner deux appareils)
  var pret = null, envoi = null;
  var couche = L.layerGroup().addTo(carte);
  var icone = L.divIcon({ className: 'mon-spot', html: '<span>★</span>', iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12] });

  function charger(src, fin) {
    return new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = function () { ko(new Error(src)); };
      document.head.appendChild(s);
    }).then(fin);
  }
  function module() {
    if (window.LIFAccount) return Promise.resolve();
    return charger('../compte/kv.js')
      .then(function () { return charger('../compte/crypto.js'); })
      .then(function () { return charger('../compte/sync_firebase.js'); })
      .then(function () { return charger('../compte/account.js'); });
  }

  function ouvrir(cle, uid, p) { return LIFCrypto.openPack(cle, uid, PAQUET, p.ver, { iv: p.iv, ct: p.ct }); }
  function fusion(a, b) {
    var sup = {}, par = {};
    (a.sup || []).concat(b.sup || []).forEach(function (id) { sup[id] = 1; });
    (a.spots || []).concat(b.spots || []).forEach(function (x) {
      if (sup[x.id]) return;
      if (!par[x.id] || (x.t || 0) > (par[x.id].t || 0)) par[x.id] = x;
    });
    return { spots: Object.keys(par).map(function (k) { return par[k]; }), sup: Object.keys(sup).slice(-500) };
  }

  function demarrer() {
    pret = module().then(function () { return LIFAccount.dataKey(); }).then(function (cle) {
      if (!cle) throw new Error('verrouillé');
      etat.cle = cle;
      etat.uid = session().uid;
      // 1. la copie de l'appareil, tout de suite (hors ligne aussi)
      var c = null; try { c = JSON.parse(lire(CACHE) || 'null'); } catch (e) {}
      if (c && c.uid === etat.uid) {
        return ouvrir(cle, etat.uid, c).then(function (o) {
          etat.ver = c.ver; etat.maj = c.maj; etat.spots = o.spots || []; etat.sup = o.sup || [];
          dessiner();
        }).catch(function () {});
      }
    }).then(function () {
      // 2. la version en ligne, puis ce qui attendait d'être envoyé
      return enLigne().then(function () { if (lire(A_ENVOYER) === etat.uid) return envoyer(); });
    }).catch(function (e) { if (String(e && e.message) === 'verrouillé') { connecte = false; } });
    return pret;
  }

  function enLigne() {
    return LIFAccount.freshSession().then(function (s) {
      return LIFSync.getDoc(s, 'users/' + s.uid + '/lbf/spots');
    }).then(function (d) {
      if (!d) return;
      if (d.updateTime === etat.maj) return;
      return ouvrir(etat.cle, etat.uid, d.data).then(function (o) {
        var f = lire(A_ENVOYER) === etat.uid ? fusion(etat, o) : { spots: o.spots || [], sup: o.sup || [] };
        etat.spots = f.spots; etat.sup = f.sup; etat.ver = d.data.ver; etat.maj = d.updateTime;
        garderCopie(d.data);
        dessiner();
      });
    }).catch(function () { /* hors ligne : la copie de l'appareil suffit */ });
  }

  function garderCopie(p) {
    ecrire(CACHE, JSON.stringify({ uid: etat.uid, ver: p.ver, iv: p.iv, ct: p.ct, maj: etat.maj }));
  }

  // Envoi : version + 1, seulement si personne n'a écrit entre-temps ; sinon on relit, on fusionne, on recommence.
  function envoyer(essai) {
    ecrire(A_ENVOYER, etat.uid);
    var ver = etat.ver + 1, contenu = { spots: etat.spots, sup: etat.sup };
    envoi = LIFCrypto.sealPack(etat.cle, etat.uid, PAQUET, ver, contenu).then(function (sc) {
      var p = { ver: ver, iv: sc.iv, ct: sc.ct };
      etat.ver = ver;
      garderCopie(p);
      return LIFAccount.freshSession().then(function (s) {
        return LIFSync.setDoc(s, 'users/' + s.uid + '/lbf/spots', p, etat.maj ? { updateTime: etat.maj } : { mustNotExist: true });
      }).then(function (r) {
        etat.maj = r.updateTime;
        garderCopie(p);
        ecrire(A_ENVOYER, null);
      });
    }).catch(function (e) {
      var conflit = e && (e.code === 'FAILED_PRECONDITION' || e.code === 'ALREADY_EXISTS' || e.code === 'NOT_FOUND');
      if (conflit && (essai || 0) < 3) return enLigne().then(function () { return envoyer((essai || 0) + 1); });
      // hors ligne : la copie chiffrée de l'appareil garde tout, l'envoi repart au prochain passage
      console.warn('Mes spots : envoi reporté', e && (e.code || e.message));
    });
    return envoi;
  }
  window.addEventListener('online', function () { if (lire(A_ENVOYER) === etat.uid) envoyer(); });

  // ----- Carte -----
  function dessiner() {
    couche.clearLayers();
    etat.spots.forEach(function (x) {
      L.marker([x.lat, x.lon], { icon: icone, title: x.nom, zIndexOffset: 500 })
        .bindPopup(function () { return bulle(x); })
        .addTo(couche);
    });
    if (bouton) bouton.title = etat.spots.length + ' spot(s) perso';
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
        etat.spots = etat.spots.filter(function (y) { return y.id !== x.id; });
        etat.sup.push(x.id);
        carte.closePopup(); dessiner(); envoyer();
      });
      actions.appendChild(sup);
    }
    f.append(nom, note, actions);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = nom.value.trim(); if (!v) return;
      var t = Date.now();
      if (x.id) {
        etat.spots = etat.spots.map(function (y) { return y.id === x.id ? Object.assign({}, y, { nom: v, note: note.value.trim(), t: t }) : y; });
      } else {
        etat.spots.push(Object.assign({}, x, { id: 's' + t.toString(36) + Math.random().toString(36).slice(2, 6), nom: v, note: note.value.trim(), t: t }));
      }
      carte.closePopup(); dessiner(); envoyer();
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
  function gardeDe(p) { return etat.spots.filter(function (x) { return x.ref === String(p.id); })[0]; }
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
        if (!etat.cle) { location.href = ESPACE; return; }
        var g = gardeDe(p);
        if (g) {
          etat.spots = etat.spots.filter(function (x) { return x !== g; });
          etat.sup.push(g.id);
        } else {
          var t = Date.now();
          etat.spots.push({ id: 's' + t.toString(36) + Math.random().toString(36).slice(2, 6), ref: String(p.id),
            nom: p.nom, note: '', cat: p.cat, lat: p.lat, lon: p.lon, t: t });
        }
        dessiner(); envoyer();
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
      b.textContent = '+ Mon spot';
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, 'click', function () { armer(!enAttente); });
      bouton = b;
      return b;
    }
  });
  new Controle().addTo(carte);
  function armer(oui) {
    enAttente = oui;
    bouton.textContent = oui ? 'Touche la carte…' : '+ Mon spot';
    bouton.classList.toggle('actif', oui);
    carte.getContainer().classList.toggle('pose-spot', oui);
  }
  carte.on('click', function (e) {
    if (!enAttente) return;
    armer(false);
    (pret || Promise.resolve()).then(function () {
      if (!etat.cle) { location.href = ESPACE; return; }
      var x = { lat: +e.latlng.lat.toFixed(5), lon: +e.latlng.lng.toFixed(5) };
      var boite = el('div', 'popup-perso');
      formulaire(x, boite);
      L.popup().setLatLng(e.latlng).setContent(boite).openOn(carte);
    });
  });

  demarrer();
})();
