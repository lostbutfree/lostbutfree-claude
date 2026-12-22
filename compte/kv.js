/* Compte Lost but Free · petit stockage de l'appareil pour le module de compte.
   Réglages et session dans localStorage (préfixe lbf:), clé de données (CryptoKey non extractible) dans IndexedDB. */
(function (root) {
  'use strict';
  // site de test (lostbutfree-claude) : base de test et noms à part, pour ne jamais se mélanger avec la prod (même adresse de base)
  var TEST = /^\/lostbutfree-claude\//.test(location.pathname);
  var P = TEST ? 'lbf-test:' : 'lbf:';
  root.LBF_TEST = TEST;
  // Une fois : le site de test rangeait son compte sous « lbf: » (avant le 22/12) et dans la VRAIE base.
  // Ces restes seraient repris par le vrai site le jour de la prod : on les efface (le compte de prod n'existait pas encore).
  if (TEST) try {
    if (!localStorage.getItem('lbf-test:menage-ancien')) {
      ['lif_session', 'lif_keyring_pending', 'pseudo', 'spots_cache', 'carnet_cache', 'profil_cache', 'spots_a_envoyer',
       'carnet_a_envoyer', 'profil_a_envoyer', 'pieces_a_envoyer'].forEach(function (k) { localStorage.removeItem('lbf:' + k); });
      try { indexedDB.deleteDatabase('lbf-compte'); } catch (e) {}
      localStorage.setItem('lbf-test:menage-ancien', '1');
    }
  } catch (e) {}
  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open(TEST ? 'lbf-compte-test' : 'lbf-compte', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('keys'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('keys', mode), st = t.objectStore('keys'), out = fn(st);
        t.oncomplete = function () { d.close(); res(out && 'result' in out ? out.result : undefined); };
        t.onerror = function () { d.close(); rej(t.error); };
      });
    });
  }
  root.KV = {
    getItem: function (k) { try { return localStorage.getItem(P + k); } catch (e) { return null; } },
    setItem: function (k, v) { try { localStorage.setItem(P + k, v); } catch (e) {} },
    removeItem: function (k) { try { localStorage.removeItem(P + k); } catch (e) {} },
    putKey: function (n, key) { return tx('readwrite', function (s) { s.put(key, n); }); },
    getKey: function (n) { return tx('readonly', function (s) { return s.get(n); }).then(function (v) { return v || null; }); },
    delKey: function (n) { return tx('readwrite', function (s) { s.delete(n); }); }
  };
})(window);
