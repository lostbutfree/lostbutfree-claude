/* Une seule connexion pour le site et Lost in Frames.
   Les deux sont à des adresses différentes : le navigateur leur interdit de lire le même stockage. La session et la clé
   passent donc d'une fenêtre à l'autre (postMessage), seulement vers et depuis l'adresse exacte de Lost in Frames.
   L'autre moitié est dans l'appli (src/app_template.html, shareWithOpener). Demande compte/kv.js. */
(function (root) {
  'use strict';
  var LIF = 'https://lostinframes.github.io', ENV = root.LBF_TEST ? 'test' : 'prod', KV = root.KV;

  function lire() { try { return JSON.parse(KV.getItem('lif_session') || 'null'); } catch (e) { return null; } }
  function donner(fenetre) {
    var s = lire();
    return KV.getKey('data').then(function (cle) {
      var pret = !!(s && s.emailVerified && cle && !KV.getItem('lif_keyring_pending'));
      fenetre.postMessage({lbf: 'compte', env: ENV, session: pret ? s : null, key: pret ? cle : null}, LIF);
      return pret;
    });
  }
  // connecté dans Lost in Frames mais pas ici : on reprend sa connexion, sauf après une déconnexion voulue
  function reprendre(o) {
    var s = o && o.session, k = o && o.key;
    if (!s || !s.uid || !s.email || !s.refreshToken || !s.emailVerified || !(k instanceof CryptoKey)) return Promise.resolve(false);
    if (lire() || KV.getItem('lif_sorti')) return Promise.resolve(false);
    return KV.putKey('data', k).then(function () {
      KV.setItem('lif_session', JSON.stringify(s));
      root.dispatchEvent(new Event('lbf:connecte'));
      return true;
    });
  }
  root.addEventListener('message', function (e) {
    var d = e.data;
    if (e.origin !== LIF || !e.source || !d || d.lbf !== 'compte-demande' || d.env !== ENV) return;
    reprendre(d.offre).then(function () { return donner(e.source); }).catch(function (err) { console.warn('connexion partagée', err); });
  });
  root.LBFPartage = {donner: donner};
})(window);
