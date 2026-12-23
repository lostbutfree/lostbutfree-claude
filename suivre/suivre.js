/* Être prévenu : notifications et flux RSS, servis par le relais (salon/relais/worker.js).
   L'affichage des notifications est dans sw.js, à la racine. */
(function () {
  'use strict';
  var RELAIS = 'https://lbf-salon-test.lostbutfree.workers.dev';
  var bouton = document.getElementById('notif-bouton'), texte = document.getElementById('notif-texte'), msg = document.getElementById('notif-msg');
  var sw = null, abonnement = null, cle = '';

  function dire(el, t, erreur) { el.textContent = t; el.className = 'msg ' + (erreur ? 'err' : 'ok'); }
  function dessiner() {
    bouton.hidden = false;
    bouton.disabled = false;
    bouton.textContent = abonnement ? 'Ne plus être prévenu' : 'Me prévenir ici';
    bouton.classList.toggle('fantome', !!abonnement);
  }
  function octets(b64) {
    var s = atob(b64.replace(/-/g, '+').replace(/_/g, '/')), t = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) t[i] = s.charCodeAt(i);
    return t;
  }
  function envoyer(adresse, oui) {
    // Texte simple : pas de requête préalable du navigateur
    return fetch(RELAIS + '/suivre', { method: 'POST', body: JSON.stringify({ adresse: adresse, oui: oui }) }).then(function (r) {
      return r.json().then(function (d) { if (!r.ok) { var e = new Error('relais'); e.clair = d.erreur; throw e; } });
    });
  }

  function activer() {
    // La demande d'autorisation doit partir directement du clic.
    return Promise.resolve(Notification.requestPermission()).then(function (p) {
      if (p !== 'granted') { var e = new Error('refus'); e.clair = p === 'denied' ? 'Les notifications sont bloquées pour ce site : tu peux les autoriser dans les réglages du navigateur.' : 'Pas de souci, rien n’est activé.'; throw e; }
      return sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle) });
    }).then(function (a) {
      return envoyer(a.endpoint, true).then(function () { abonnement = a; }, function (e) { return a.unsubscribe().then(function () { throw e; }); });
    }).then(function () { dire(msg, 'C’est fait : une notification par semaine au maximum, le dimanche soir.'); });
  }
  function arreter() {
    var a = abonnement;
    return a.unsubscribe().then(function () {
      abonnement = null;
      dire(msg, 'C’est arrêté, plus de notification ici.');
      // Si le relais ne répond pas, il retirera l'adresse au prochain envoi.
      return envoyer(a.endpoint, false).catch(function () {});
    });
  }
  bouton.addEventListener('click', function () {
    bouton.disabled = true;
    msg.textContent = '';
    (abonnement ? arreter() : activer()).catch(function (e) {
      var brave = navigator.brave ? ' Dans Brave, active « Utiliser les services Google pour la messagerie push » (Paramètres, Confidentialité et sécurité), puis relance-le.' : '';
      dire(msg, e.clair || 'Ça n’a pas marché sur ce navigateur.' + brave, true);
    }).then(dessiner);
  });

  document.getElementById('rss-bouton').addEventListener('click', function () {
    var lien = RELAIS + '/flux.xml', el = document.getElementById('rss-msg');
    (navigator.clipboard ? navigator.clipboard.writeText(lien) : Promise.reject()).then(function () { dire(el, 'Lien copié ✓'); }, function () { dire(el, lien); });
  });

  if (!('serviceWorker' in navigator)) { impossible(); return; }
  var pret = navigator.serviceWorker.register('../sw.js').then(function () { return navigator.serviceWorker.ready; });
  function impossible() {
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    texte.textContent = /Instagram|FBAN|FBAV/.test(navigator.userAgent) ? 'Le navigateur d’Instagram ne le permet pas : ouvre cette page dans ton navigateur habituel.'
      : ios ? 'Sur iPhone et iPad, ajoute d’abord le site à ton écran d’accueil (Partager, puis « Sur l’écran d’accueil »), ouvre-le depuis son icône et reviens ici par le lien en bas de page.'
      : 'Ce navigateur ne sait pas recevoir de notifications. Le flux RSS ci-dessous marche partout.';
  }
  if (!('PushManager' in window) || !('Notification' in window)) { impossible(); return; }
  Promise.all([pret, fetch(RELAIS + '/suivre').then(function (r) { return r.json(); })]).then(function (r) {
    sw = r[0]; cle = r[1].cle;
    if (!cle) throw new Error('pas prêt');
    return sw.pushManager.getSubscription();
  }).then(function (a) { abonnement = a; dessiner(); })
    .catch(function () { dire(msg, 'Les notifications ne répondent pas pour l’instant. Réessaie plus tard.', true); });
})();
