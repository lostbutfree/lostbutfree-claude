/* Compte Lost but Free · espace perso (spots, carnet de pêche…).
   Une « boîte » = une liste d'éléments {id, t, …}, chiffrée sur l'appareil avec la clé du compte
   (la même que Lost in Frames) et rangée en un seul paquet dans users/<uid>/lbf/<nom>.
   - Une copie chiffrée reste sur l'appareil : la boîte s'ouvre aussi hors ligne.
   - Les changements faits hors ligne partent au retour du réseau.
   - Deux appareils : on fusionne (le plus récent gagne, un élément effacé reste effacé).
   Les « pièces » (photos) sont des paquets à part, écrits une fois : users/<uid>/lbf/piece-<id>.
   Le module du compte (kv, crypto, sync_firebase, account) n'est chargé que si une session existe. */
(function (root) {
  'use strict';
  var LBFP = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
  var ICI = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');

  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrire(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function session() { try { return JSON.parse(lire(LBFP + 'lif_session') || 'null'); } catch (e) { return null; } }
  function connecte() { var s = session(); return !!(s && s.emailVerified); }
  function nouvelId(prefixe) { return (prefixe || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function script(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = ICI + src; s.onload = ok; s.onerror = function () { ko(new Error(src)); };
      document.head.appendChild(s);
    });
  }
  var moduleP = null;
  function module() {
    if (root.LIFAccount) return Promise.resolve();
    return moduleP || (moduleP = script('kv.js').then(function () { return script('crypto.js'); })
      .then(function () { return script('sync_firebase.js'); }).then(function () { return script('account.js'); }));
  }
  var cleP = null, cleUid = null;
  function cle() {
    var s = session();
    if (cleP && (!s || s.uid !== cleUid)) { cleP = null; boites = {}; }   // autre compte sur la même page
    cleUid = s && s.uid;
    return cleP || (cleP = module().then(function () { return root.LIFAccount.dataKey(); }).then(function (k) {
      if (!k) throw new Error('verrouillé');
      return { k: k, uid: session().uid };
    }));
  }

  function fusion(a, b) {
    var sup = {}, par = {};
    (a.sup || []).concat(b.sup || []).forEach(function (id) { sup[id] = 1; });
    (a.items || []).concat(b.items || []).forEach(function (x) {
      if (sup[x.id]) return;
      if (!par[x.id] || (x.t || 0) > (par[x.id].t || 0)) par[x.id] = x;
    });
    return { items: Object.keys(par).map(function (k) { return par[k]; }), sup: Object.keys(sup).slice(-500) };
  }

  var boites = {};
  function boite(nom) {
    if (boites[nom]) return boites[nom];
    var PAQUET = 'lbf-' + nom, CHEMIN = function (uid) { return 'users/' + uid + '/lbf/' + nom; };
    var CACHE = LBFP + nom + '_cache', A_ENVOYER = LBFP + nom + '_a_envoyer';
    var e = { ver: 0, maj: null, items: [], sup: [] }, ecouteurs = [], c = null;
    var b = { ok: false, pret: null };

    function prevenir() { ecouteurs.forEach(function (f) { try { f(e.items); } catch (x) { console.error(x); } }); }
    function ouvrir(p) { return LIFCrypto.openPack(c.k, c.uid, PAQUET, p.ver, { iv: p.iv, ct: p.ct }); }
    function copie(p) { ecrire(CACHE, JSON.stringify({ uid: c.uid, ver: p.ver, iv: p.iv, ct: p.ct, maj: e.maj })); }

    function enLigne() {
      return LIFAccount.freshSession().then(function (s) { return LIFSync.getDoc(s, CHEMIN(s.uid)); }).then(function (d) {
        if (!d || d.updateTime === e.maj) return;
        return ouvrir(d.data).then(function (o) {
          var f = lire(A_ENVOYER) === c.uid ? fusion(e, o) : { items: o.items || [], sup: o.sup || [] };
          e.items = f.items; e.sup = f.sup; e.ver = d.data.ver; e.maj = d.updateTime;
          copie(d.data);
          prevenir();
        });
      }).catch(function () { /* hors ligne : la copie de l'appareil suffit */ });
    }

    // version + 1, seulement si personne n'a écrit entre-temps ; sinon on relit, on fusionne, on recommence
    function envoyer(essai) {
      ecrire(A_ENVOYER, c.uid);
      var ver = e.ver + 1;
      return LIFCrypto.sealPack(c.k, c.uid, PAQUET, ver, { items: e.items, sup: e.sup }).then(function (sc) {
        var p = { ver: ver, iv: sc.iv, ct: sc.ct };
        e.ver = ver;
        copie(p);
        return LIFAccount.freshSession().then(function (s) {
          return LIFSync.setDoc(s, CHEMIN(s.uid), p, e.maj ? { updateTime: e.maj } : { mustNotExist: true });
        }).then(function (r) { e.maj = r.updateTime; copie(p); ecrire(A_ENVOYER, null); });
      }).catch(function (x) {
        var conflit = x && (x.code === 'FAILED_PRECONDITION' || x.code === 'ALREADY_EXISTS' || x.code === 'NOT_FOUND');
        if (conflit && (essai || 0) < 3) return enLigne().then(function () { return envoyer((essai || 0) + 1); });
        console.warn('Espace perso (' + nom + ') : envoi reporté', x && (x.code || x.message));
      });
    }

    b.pret = cle().then(function (k) {
      c = k; b.ok = true;
      var m = null; try { m = JSON.parse(lire(CACHE) || 'null'); } catch (x) {}
      if (m && m.uid === c.uid) {
        return ouvrir(m).then(function (o) {
          e.ver = m.ver; e.maj = m.maj; e.items = o.items || []; e.sup = o.sup || [];
          prevenir();
        }).catch(function () {});
      }
    }).then(function () {
      if (!b.ok) return;
      return enLigne().then(function () { if (lire(A_ENVOYER) === c.uid) return envoyer(); });
    }).catch(function () { b.ok = false; });
    root.addEventListener('online', function () { if (b.ok && lire(A_ENVOYER) === c.uid) envoyer(); });

    b.items = function () { return e.items.slice(); };
    b.ecouter = function (f) { ecouteurs.push(f); };
    b.mettre = function (x) {
      x = Object.assign({}, x, { t: Date.now() });
      if (!x.id) x.id = nouvelId(nom.charAt(0));
      var deja = false;
      e.items = e.items.map(function (y) { if (y.id === x.id) { deja = true; return x; } return y; });
      if (!deja) e.items.push(x);
      prevenir(); envoyer();
      return x;
    };
    b.retirer = function (id) {
      e.items = e.items.filter(function (y) { return y.id !== id; });
      e.sup.push(id);
      prevenir(); envoyer();
    };
    boites[nom] = b;
    return b;
  }

  // ----- pièces (photos) : un paquet chiffré par pièce, copie chiffrée sur l'appareil -----
  var ATTENTE = LBFP + 'pieces_a_envoyer';
  function attente() { try { return JSON.parse(lire(ATTENTE) || '[]'); } catch (x) { return []; } }
  function majAttente(id, oui) {
    var l = attente().filter(function (y) { return y !== id; });
    if (oui) l.push(id);
    ecrire(ATTENTE, l.length ? JSON.stringify(l) : null);
  }
  function envoyerPiece(id) {
    return KV.getKey('piece:' + id).then(function (p) {
      if (!p) { majAttente(id, false); return; }
      return LIFAccount.freshSession().then(function (s) {
        return LIFSync.setCounted(s, 'users/' + s.uid + '/lbf/piece-' + id, p, 'pieces');
      }).then(function () { majAttente(id, false); }, function () { majAttente(id, true); });
    });
  }
  function poserPiece(contenu) {
    var id = nouvelId('p');
    return cle().then(function (c) {
      return LIFCrypto.sealPack(c.k, c.uid, 'lbf-piece-' + id, 1, contenu).then(function (sc) {
        return KV.putKey('piece:' + id, { ver: 1, iv: sc.iv, ct: sc.ct });
      }).then(function () { majAttente(id, true); envoyerPiece(id); return id; });
    });
  }
  function lirePiece(id) {
    return cle().then(function (c) {
      return KV.getKey('piece:' + id).then(function (p) {
        if (p) return p;
        return LIFAccount.freshSession().then(function (s) { return LIFSync.getDoc(s, 'users/' + s.uid + '/lbf/piece-' + id); })
          .then(function (d) {
            if (!d || !d.data.ct) throw new Error('pièce absente');
            return KV.putKey('piece:' + id, d.data).then(function () { return d.data; });
          });
      }).then(function (p) { return LIFCrypto.openPack(c.k, c.uid, 'lbf-piece-' + id, p.ver, { iv: p.iv, ct: p.ct }); });
    });
  }
  // Effacer : la pièce en ligne est vidée (il ne reste qu'un document vide), la copie de l'appareil est oubliée.
  function oublierPiece(id) {
    return cle().then(function () {
      majAttente(id, false);
      return KV.delKey('piece:' + id).then(function () {
        return LIFAccount.freshSession().then(function (s) { return LIFSync.setDoc(s, 'users/' + s.uid + '/lbf/piece-' + id, { vide: true }); });
      });
    }).catch(function () {});
  }
  function relancer() { if (connecte() && attente().length) cle().then(function () { attente().forEach(envoyerPiece); }).catch(function () {}); }
  root.addEventListener('online', relancer);
  if (attente().length) setTimeout(relancer, 3000);

  root.LBFPerso = { connecte: connecte, boite: boite, poserPiece: poserPiece, lirePiece: lirePiece, oublierPiece: oublierPiece,
    ESPACE: ICI.replace(/compte\/$/, 'espace/') };
})(window);
