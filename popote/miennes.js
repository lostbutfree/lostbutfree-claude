/* Lost in Sauce : les recettes que chacun écrit.
   Gardées sur l'appareil ; avec un compte Lost but Free, une copie chiffrée suit dans Mon espace (boîte « recettes »).
   Partager : un lien qui contient la recette, sans compte. Ou une copie publique pour tout le monde, si on le choisit,
   comme une prise de pêche (recettes/<uid>-<id>). */
(function () {
  'use strict';
  var CLE = 'popote-miennes', LIMITES = { nom: 60, ing: 20, ligne: 80, etapes: 15, etape: 300 };
  var LBFP = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
  var liste = [], boite = null, ecouteurs = [];
  function lire(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  function lignes(v, n, max) {
    return (Array.isArray(v) ? v : String(v || '').split('\n')).map(function (l) { return String(l).replace(/\s+/g, ' ').replace(/^(?:[-•*]|\d+[.)]) /, '').trim().slice(0, max); }).filter(Boolean).slice(0, n);
  }
  // Une recette propre, d'où qu'elle vienne (formulaire, lien, communauté). null si elle ne tient pas debout.
  function propre(x) {
    if (!x || typeof x !== 'object') return null;
    var r = {
      nom: String(x.nom || '').replace(/\s+/g, ' ').trim().slice(0, LIMITES.nom), temps: Math.min(600, Math.max(1, Math.round(+x.temps) || 15)), pers: +x.pers === 2 ? 2 : 1,
      ing: lignes(x.ing, LIMITES.ing, LIMITES.ligne), etapes: lignes(x.etapes, LIMITES.etapes, LIMITES.etape)
    };
    return r.nom.length > 1 && r.ing.length && r.etapes.length ? r : null;
  }
  liste = (lire(CLE) || []).filter(function (x) { return x && /^[a-z0-9]{4,40}$/.test(x.id) && propre(x); });

  /* ---------- Avec un compte : la même liste sur tous ses appareils ---------- */
  function connecte() { return !!(window.LBFPerso && LBFPerso.connecte()); }
  function uid() { var s = lire(LBFP + 'lif_session'); return s && s.uid; }
  function prevenir() { ecrire(CLE, liste); ecouteurs.forEach(function (f) { f(); }); }
  // x.s : le compte où la recette est rangée. Sans s, elle n'est encore que sur cet appareil.
  function accorder(items) {
    var moi = uid(), la = {};
    items.forEach(function (x) { la[x.id] = true; });
    liste = liste.filter(function (x) { return !x.s && !la[x.id]; }).concat(items.filter(propre).map(function (x) { return Object.assign({}, x, { s: moi }); }));
    prevenir();
  }
  function nue(x) { x = Object.assign({}, x); delete x.s; return x; }
  function relier() {
    if (boite || !connecte()) return;
    boite = LBFPerso.boite('recettes');
    boite.ecouter(accorder);
    boite.pret.then(function () {
      if (!boite.ok) { boite = null; return; }
      liste.filter(function (x) { return !x.s; }).forEach(function (x) { boite.mettre(nue(x)); });
    });
  }
  function garder(x) {
    x = Object.assign({}, x);
    if (!x.id) x.id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    x.t = Date.now(); delete x.s;
    if (boite && boite.ok) boite.mettre(x);
    else {
      var i = liste.map(function (y) { return y.id; }).indexOf(x.id);
      if (i >= 0) liste[i] = x; else liste.push(x);
      prevenir(); relier();
    }
    return x;
  }
  function retirer(id) {
    var x = trouver(id); if (!x) return;
    if (x.pub) cacher(x).catch(function () { /* sans réseau : elle reste visible, on le redira depuis Mon espace */ });
    liste = liste.filter(function (y) { return y.id !== id; });
    if (boite && boite.ok) boite.retirer(id); else prevenir();
  }
  function trouver(id) { return liste.filter(function (x) { return x.id === id; })[0]; }

  /* ---------- Un lien qui contient la recette ---------- */
  function enLien(x) {
    var o = new TextEncoder().encode(JSON.stringify([x.nom, x.temps, x.pers, x.ing, x.etapes])), s = '';
    o.forEach(function (c) { s += String.fromCharCode(c); });
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function duLien(t) {
    try {
      var s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), v = JSON.parse(new TextDecoder().decode(Uint8Array.from(s, function (c) { return c.charCodeAt(0); })));
      return propre({ nom: v[0], temps: v[1], pers: v[2], ing: v[3], etapes: v[4] });
    } catch (e) { return null; }
  }

  /* ---------- Pour tout le monde ---------- */
  function script(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  function pseudo() { try { return (localStorage.getItem(LBFP + 'pseudo') || '').slice(0, 30); } catch (e) { return ''; } }
  function compte() { return boite ? boite.pret.then(function () { return LIFAccount.freshSession(); }) : Promise.reject(new Error('pas de compte')); }
  function montrer(x) {
    return compte().then(function (s) {
      var d = { nom: x.nom, temps: x.temps, pers: x.pers, ing: x.ing.join('\n'), etapes: x.etapes.join('\n'), at: Date.now() };
      if (pseudo()) d.pseudo = pseudo();
      return LIFSync.setRecette(s, x.id, d);
    }).then(oublier);
  }
  function cacher(x) { return compte().then(function (s) { return LIFSync.deleteRecette(s, x.id); }).then(oublier); }
  // Celles des autres : demandées seulement quand on ouvre leur page, puis gardées dix minutes (et sans réseau).
  var VUES = 'popote-partagees', partagees = lire(VUES) || { t: 0, l: [] };
  function oublier() { partagees.t = 0; }
  function charger() {
    if (Date.now() - partagees.t < 600000) return Promise.resolve(partagees.l);
    return (window.LIFSync ? Promise.resolve() : script('../compte/sync_firebase.js')).then(function () { return LIFSync.listRecettes(60); }).then(function (l) {
      partagees = { t: Date.now(), l: l.map(function (x) { var r = propre(x); return r && Object.assign(r, { id: x.id, pseudo: String(x.pseudo || '').slice(0, 30) }); }).filter(Boolean) };
      ecrire(VUES, partagees); return partagees.l;
    });
  }

  window.popoteMiennes = {
    LIMITES: LIMITES, toutes: function () { return liste.slice().sort(function (x, y) { return y.t - x.t; }); }, trouver: trouver, propre: propre, garder: garder, retirer: retirer,
    enLien: enLien, duLien: duLien, connecte: connecte, relier: relier, pseudo: pseudo, montrer: montrer, cacher: cacher,
    charger: charger, partagee: function (id) { return partagees.l.filter(function (x) { return x.id === id; })[0]; }, partagees: function () { return partagees.l; },
    ecouter: function (f) { ecouteurs.push(f); }
  };
})();
