/* Compte Lost but Free · petit stockage de l'appareil pour le module de compte.
   Réglages et session dans localStorage (préfixe lbf:), clé de données (CryptoKey non extractible) dans IndexedDB. */
(function (root) {
  'use strict';
  var P = 'lbf:';
  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('lbf-compte', 1);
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
