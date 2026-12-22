/* Lost & Found · le salon partagé avec Discord, sur le hub.
   On lit sans compte. On écrit avec un compte Lost but Free et un pseudo choisi dans « Mon espace ».
   Les messages passent par le relais Cloudflare (salon/relais/worker.js), qui garde les clés de Discord. */
(function () {
  'use strict';
  var boite = document.getElementById('salon-boite');
  if (!boite) return;
  var TEST = /^\/lostbutfree-claude\//.test(location.pathname);
  var LBFP = TEST ? 'lbf-test:' : 'lbf:';
  // un seul relais (un serveur, un bot) pour le site de test et le vrai site
  var RELAIS = window.LBF_SALON_RELAIS || 'https://lbf-salon-test.antonista04.workers.dev';
  var ICI = (document.currentScript && document.currentScript.src || '').replace(/salon\/[^/]*$/, '');
  var RAFRAICHIR = 20000, MAX = 500;
  var DISCORD_SVG = '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="M20.3 1.5A19.8 19.8 0 0 0 15.4 0l-.6 1.3a18.3 18.3 0 0 0-5.5 0L8.6 0a19.7 19.7 0 0 0-4.9 1.5C.6 6.1-.3 10.6.1 15a20 20 0 0 0 6 3l1.3-2a13 13 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12.2 0l.5.4a13 13 0 0 1-2 1l1.3 2a19.9 19.9 0 0 0 6-3c.5-5.2-.9-9.6-3.6-13.5zM8 12.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 7.5 8 7.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4z"/></svg>';

  var etat = { nom: 'Lost & Found', pret: null, pause: false, invitation: '' }, liste = [], minuterie = null, visible = false, brouillon = '', erreur = '';

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lien(u) { return /^https:\/\//.test(u || '') ? esc(u) : '#'; }
  function session() { try { return JSON.parse(localStorage.getItem(LBFP + 'lif_session') || 'null'); } catch (e) { return null; } }
  function pseudo() { try { return (localStorage.getItem(LBFP + 'pseudo') || '').trim(); } catch (e) { return ''; } }
  function heure(iso) {
    var d = new Date(iso), auj = new Date();
    if (isNaN(d)) return '';
    var h = d.toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === auj.toDateString()) return h;
    var hier = new Date(auj); hier.setDate(auj.getDate() - 1);
    if (d.toDateString() === hier.toDateString()) return 'hier ' + h;
    return d.toLocaleDateString('fr-BE', { day: 'numeric', month: 'short' }) + ' ' + h;
  }

  function unMessage(m) {
    if (m.annonce) {
      var a = m.annonce;
      return '<a class="salon-ann" href="' + lien(a.lien) + '"' + (/livre-dor/.test(a.lien || '') ? ' target="_blank" rel="noopener"' : '') + '><small>' + esc(a.genre) + '</small><b>' + esc(a.titre) + '</b>' +
        (a.texte ? '<span>' + esc(a.texte) + '</span>' : '') + '<em>' + (/livre-dor/.test(a.lien || '') ? 'Voir sur la carte →' : 'Lire la page →') + '</em></a>';
    }
    var src = m.source === 'site' ? '<span class="salon-src">site</span>' : '<span class="salon-src d">' + DISCORD_SVG + ' Discord</span>';
    return '<div class="salon-m"><span class="salon-rond" style="background:' + esc(m.couleur || '#d9a65a') + '">' + esc((m.nom || '?').charAt(0).toUpperCase()) + '</span><div>' +
      (m.reponseA ? '<p class="salon-rep">↪ en réponse à ' + esc(m.reponseA) + '</p>' : '') +
      '<p class="salon-n"><b' + (m.tito ? ' class="tito"' : '') + '>' + esc(m.nom) + '</b>' + src + '<time datetime="' + esc(m.t) + '">' + heure(m.t) + '</time></p>' +
      (m.texte ? '<p class="salon-t">' + esc(m.texte) + '</p>' : '') + (m.piece ? '<p class="salon-piece">Une pièce jointe, à voir dans Discord.</p>' : '') + '</div></div>';
  }

  function bas() {
    var s = session(), p = pseudo();
    if (etat.pret === false) return '<p>Le salon ouvre bientôt.</p>';
    if (!s || !s.emailVerified) {
      return '<p>Tu peux tout lire sans compte. Pour écrire :</p><div class="salon-btns"><a class="salon-btn" href="' + ICI + 'espace/">Me connecter</a>' +
        (etat.invitation ? '<a class="salon-btn f" href="' + lien(etat.invitation) + '" target="_blank" rel="noopener">Rejoindre sur Discord</a>' : '') + '</div>';
    }
    if (etat.pause) return '<p>Le salon est en pause côté site pour l’instant. Tu peux toujours y écrire dans Discord.</p>';
    if (!p) return '<p>Pour écrire ici, choisis d’abord un pseudo public dans Mon espace.</p><div class="salon-btns"><a class="salon-btn" href="' + ICI + 'espace/">Choisir mon pseudo</a></div>';
    return '<div class="salon-ecrire"><textarea id="salon-texte" rows="1" maxlength="' + MAX + '" placeholder="Écrire un message…" aria-label="Ton message">' + esc(brouillon) + '</textarea>' +
      '<button class="salon-btn" id="salon-envoyer" type="button">Envoyer</button></div>' +
      '<p class="' + (erreur ? 'salon-err' : '') + '">' + (erreur ? esc(erreur) : 'Tu écris en tant que <b>' + esc(p) + '</b>. Ce salon est public.') + '<span class="salon-compte" id="salon-compte"></span></p>';
  }

  function dessiner(garderBas) {
    var fil = boite.querySelector('.salon-fil');
    var enBas = !fil || fil.scrollHeight - fil.scrollTop - fil.clientHeight < 40;
    var focus = document.activeElement && document.activeElement.id === 'salon-texte';
    boite.innerHTML = '<div class="salon-tete"><b><i class="' + (etat.pause ? 'pause' : '') + '"></i>' + esc(etat.nom) + '</b>' +
      (etat.invitation ? '<a href="' + lien(etat.invitation) + '" target="_blank" rel="noopener">' + DISCORD_SVG + ' Ouvrir dans Discord</a>' : '') + '</div>' +
      '<div class="salon-fil" role="log" aria-live="polite" aria-label="Messages du salon">' +
      (liste.length ? liste.map(unMessage).join('') : '<p class="salon-vide">' + (etat.pret === null ? 'Chargement du salon…' : etat.pret === false ? 'Le salon ouvre bientôt.' : 'Personne n’a encore rien écrit. Lance la conversation !') + '</p>') + '</div>' +
      '<div class="salon-bas">' + bas() + '</div>';
    fil = boite.querySelector('.salon-fil');
    if (garderBas || enBas) fil.scrollTop = fil.scrollHeight;
    var champ = document.getElementById('salon-texte');
    if (champ) {
      var compteur = document.getElementById('salon-compte');
      var maj = function () { brouillon = champ.value; compteur.textContent = champ.value.length > MAX - 100 ? (MAX - champ.value.length) : ''; };
      champ.addEventListener('input', maj); maj();
      champ.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); envoyer(); } });
      document.getElementById('salon-envoyer').onclick = envoyer;
      if (focus) { champ.focus(); champ.selectionStart = champ.selectionEnd = champ.value.length; }
    }
  }

  function lire(url) { return fetch(RELAIS + url, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  function charger(garderBas, forcer) {
    return Promise.all([lire('/etat'), lire('/messages')]).then(function (r) {
      etat = r[0]; liste = r[1].messages || [];
      if (!r[1].pret) etat.pret = false;
    }).catch(function () { if (etat.pret === null) etat.pret = false; })
      .then(function () { var champ = document.getElementById('salon-texte'); if (forcer || !champ || document.activeElement !== champ) dessiner(garderBas); });
  }

  // le jeton du compte (le module du compte n'est chargé qu'au moment d'écrire)
  function script(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = ICI + 'compte/' + src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  var moduleP = null;
  function jeton() {
    moduleP = moduleP || (window.LIFAccount ? Promise.resolve() : script('kv.js').then(function () { return script('crypto.js'); })
      .then(function () { return script('sync_firebase.js'); }).then(function () { return script('account.js'); }));
    return moduleP.then(function () { return window.LIFAccount.freshSession(); }).then(function (s) { return s.idToken; });
  }

  function envoyer() {
    var champ = document.getElementById('salon-texte'), b = document.getElementById('salon-envoyer');
    var texte = (champ && champ.value || '').trim();
    if (!texte || b.disabled) return;
    b.disabled = true; erreur = '';
    jeton().then(function (t) {
      return fetch(RELAIS + '/ecrire', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ texte: texte, pseudo: pseudo() }) });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.erreur || 'Envoi impossible pour l’instant.'); }); })
      .then(function () { brouillon = ''; return charger(true, true); })
      .catch(function (e) { erreur = e && e.message && !/^[A-Z_]+$/.test(e.message) ? e.message : 'Envoi impossible : vérifie ta connexion.'; dessiner(); });
  }

  function tourner() {
    clearInterval(minuterie);
    if (visible && !document.hidden) minuterie = setInterval(function () { charger(false); }, RAFRAICHIR);
  }
  dessiner();
  if ('IntersectionObserver' in window) {
    var premier = true;
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible && premier) { premier = false; charger(true); }
      else if (visible) charger(false);
      tourner();
    }, { rootMargin: '300px' }).observe(boite);
  } else { visible = true; charger(true); tourner(); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && visible) charger(false); tourner(); });
  window.addEventListener('storage', function (e) { if (e.key === LBFP + 'pseudo' || e.key === LBFP + 'lif_session') dessiner(); });
})();
