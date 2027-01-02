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
  var RELAIS = window.LBF_SALON_RELAIS || 'https://lbf-salon-test.lostbutfree.workers.dev';
  var ICI = (document.currentScript && document.currentScript.src || '').replace(/salon\/[^/]*$/, '');
  var RAFRAICHIR = 20000, MAX = 500;
  var EMOJIS = ['👍', '❤️', '😂', '🔥', '🚲'];   // les mêmes que dans relais/worker.js
  // le tiroir d'émojis du champ d'écriture
  var TIROIR = [
    ['Visages', '😀 😂 🤣 😊 😍 😘 😉 😎 🤩 🤔 😅 😇 😜 😮 😢 😭 😡 😴 🥶 🤯'],
    ['Gestes', '👍 👎 👏 🙌 🙏 💪 👋 🤘 ✌️ 🤞 ❤️ 🧡 💚 💔 🔥 ✨ 🎉 💯'],
    ['Route', '🚲 🚴 ⛺ 🏕️ 🗺️ 🧭 🎒 🛠️ 🌲 🍂 🏔️ 🌊 🌙 ⭐ ☀️ 🌧️ ❄️ 🌈'],
    ['Bivouac', '🎣 🐟 🦊 🦉 🐻 🦌 🐸 ☕ 🍺 🍕 🍲 🥖 🎶 🎸 🎪 🎮 🎬 📸']
  ];
  // smileys et raccourcis tapés au clavier, comme dans Discord
  var SMILEYS = { '<3': '❤️', '</3': '💔', ':)': '🙂', ':-)': '🙂', '=)': '🙂', ':D': '😃', ':-D': '😃', '=D': '😃', ';)': '😉', ';-)': '😉', ':(': '🙁', ':-(': '🙁', ":'(": '😢', ':’(': '😢', ":')": '🥲', ':’)': '🥲',
    ':P': '😛', ':p': '😛', ':-P': '😛', ':-p': '😛', ';P': '😜', ';p': '😜', ':O': '😮', ':o': '😮', ':-O': '😮', ':-o': '😮', ':/': '😕', ':-/': '😕', ':|': '😐', ':-|': '😐', ':*': '😘', ':-*': '😘', 'xD': '😆', 'XD': '😆', 'B)': '😎', 'B-)': '😎', '>:(': '😠', '^^': '😊',
    ':heart:': '❤️', ':coeur:': '❤️', ':broken_heart:': '💔', ':smile:': '😄', ':joy:': '😂', ':rofl:': '🤣', ':wink:': '😉', ':sunglasses:': '😎', ':thinking:': '🤔', ':sob:': '😭', ':cry:': '😢', ':heart_eyes:': '😍', ':thumbsup:': '👍', ':+1:': '👍', ':thumbsdown:': '👎', ':-1:': '👎', ':clap:': '👏', ':pray:': '🙏', ':wave:': '👋', ':muscle:': '💪',
    ':fire:': '🔥', ':feu:': '🔥', ':sparkles:': '✨', ':tada:': '🎉', ':100:': '💯', ':star:': '⭐', ':bike:': '🚲', ':velo:': '🚲', ':tent:': '⛺', ':tente:': '⛺', ':camping:': '🏕️', ':fish:': '🐟', ':coffee:': '☕', ':beer:': '🍺', ':pizza:': '🍕' };
  // seulement un mot entier : « 10:30 », « http:/ » ou « a<3b » ne bougent pas
  function emojis(t) {
    return String(t || '').replace(/\S+/g, function (mot) {
      if (Object.prototype.hasOwnProperty.call(SMILEYS, mot)) return SMILEYS[mot];
      var m = /^(.+?)([.,!?…]+)$/.exec(mot);
      return m && Object.prototype.hasOwnProperty.call(SMILEYS, m[1]) ? SMILEYS[m[1]] + m[2] : mot;
    });
  }
  // un message fait seulement de quelques émojis s'affiche en grand
  function queEmojis(t) { return t.length <= 40 && /\p{Extended_Pictographic}/u.test(t) && /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D\s]+$/u.test(t); }
  var DISCORD_SVG = '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="M20.3 1.5A19.8 19.8 0 0 0 15.4 0l-.6 1.3a18.3 18.3 0 0 0-5.5 0L8.6 0a19.7 19.7 0 0 0-4.9 1.5C.6 6.1-.3 10.6.1 15a20 20 0 0 0 6 3l1.3-2a13 13 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12.2 0l.5.4a13 13 0 0 1-2 1l1.3 2a19.9 19.9 0 0 0 6-3c.5-5.2-.9-9.6-3.6-13.5zM8 12.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 7.5 8 7.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4z"/></svg>';

  var etat = { nom: 'Lost & Found', pret: null, pause: false, invitation: '' }, liste = [], minuterie = null, visible = false, brouillon = '', erreur = '', palette = '', tiroir = false, curseur = null;

  var parures = {};   // pseudo → ce que son compte porte

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lien(u) { return /^https:\/\//.test(u || '') ? esc(u) : '#'; }
  function session() { try { return JSON.parse(localStorage.getItem(LBFP + 'lif_session') || 'null'); } catch (e) { return null; } }
  function pseudo() { try { return (localStorage.getItem(LBFP + 'pseudo') || '').trim(); } catch (e) { return ''; } }
  function avatar() { try { return localStorage.getItem(LBFP + 'avatar') || ''; } catch (e) { return ''; } }
  function peutReagir() { var s = session(); return !!(etat.reactions && !etat.pause && s && s.emailVerified); }
  // mes réactions, gardées sur l'appareil : le relais ne donne que des totaux
  function miennes() { try { return JSON.parse(localStorage.getItem(LBFP + 'salon_reactions') || '{}'); } catch (e) { return {}; } }
  function noter(id, emoji, oui) {
    var m = miennes(), l = (m[id] || []).filter(function (x) { return x !== emoji; });
    if (oui) l.push(emoji);
    if (l.length) m[id] = l; else delete m[id];
    var ids = Object.keys(m); while (ids.length > 200) delete m[ids.shift()];
    try { localStorage.setItem(LBFP + 'salon_reactions', JSON.stringify(m)); } catch (e) {}
  }
  function heure(iso) {
    var d = new Date(iso), auj = new Date();
    if (isNaN(d)) return '';
    var h = d.toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === auj.toDateString()) return h;
    var hier = new Date(auj); hier.setDate(auj.getDate() - 1);
    if (d.toDateString() === hier.toDateString()) return 'hier ' + h;
    return d.toLocaleDateString('fr-BE', { day: 'numeric', month: 'short' }) + ' ' + h;
  }

  function photos(m) {
    return (m.photos || []).filter(function (p) { return /^\d+$/.test(p.id); }).map(function (p) {
      var u = RELAIS + '/photo/' + p.id, dim = p.l > 0 && p.h > 0 ? ' width="' + Number(p.l) + '" height="' + Number(p.h) + '"' : '';
      return '<a class="salon-photo" href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '"' + dim + ' loading="lazy" alt="' + esc(p.alt || 'Photo de ' + m.nom) + '"></a>';
    }).join('');
  }
  function reactions(m) {
    var agir = peutReagir(), moi = agir ? miennes()[m.id] || [] : [], vues = (m.reactions || []).slice();
    var h = vues.map(function (r) {
      var a = moi.indexOf(r.e) >= 0, dispo = agir && EMOJIS.indexOf(r.e) >= 0, t = esc(r.e) + ' <b>' + Number(r.n) + '</b>';
      return dispo ? '<button type="button" class="salon-re' + (a ? ' moi' : '') + '" data-id="' + esc(m.id) + '" data-e="' + esc(r.e) + '" aria-pressed="' + a + '" aria-label="' + esc(r.e) + ', ' + Number(r.n) + '">' + t + '</button>' : '<span class="salon-re">' + t + '</span>';
    }).join('');
    if (agir) {
      var ouvert = palette === m.id;
      h += '<button type="button" class="salon-re plus" data-plus="' + esc(m.id) + '" aria-expanded="' + ouvert + '" aria-label="Réagir à ce message">' + (ouvert ? '×' : '☺ +') + '</button>';
      if (ouvert) h += '<span class="salon-palette">' + EMOJIS.map(function (e) { return '<button type="button" data-id="' + esc(m.id) + '" data-e="' + e + '" aria-label="Réagir avec ' + e + '">' + e + '</button>'; }).join('') + '</span>';
    }
    return h ? '<div class="salon-res">' + h + '</div>' : '';
  }

  function unMessage(m) {
    if (m.annonce) {
      var a = m.annonce;
      return '<a class="salon-ann" href="' + lien(a.lien) + '"' + (/livre-dor/.test(a.lien || '') ? ' target="_blank" rel="noopener"' : '') + '><small>' + esc(a.genre) + '</small><b>' + esc(a.titre) + '</b>' +
        (a.texte ? '<span>' + esc(a.texte) + '</span>' : '') + '<em>' + (/livre-dor/.test(a.lien || '') ? 'Voir sur la carte →' : /etape\.html/.test(a.lien || '') ? 'Voir l’étape →' : /peche/.test(a.lien || '') ? 'Voir les prises →' : 'Lire la page →') + '</em></a>';
    }
    var texte = emojis(m.texte);
    var src = m.source === 'site' && m.nom === 'Aidan' ? '' : m.source === 'site' ? '<span class="salon-src">site</span>' : '<span class="salon-src d">' + DISCORD_SVG + ' Discord</span>';
    // Aidan, le personnage du bot : même portrait que sur Discord. Son nom est réservé côté site,
    // donc un message « site » signé Aidan vient toujours du bot.
    var aidan = m.source === 'site' && m.nom === 'Aidan';
    var rond = aidan ? '<img class="salon-rond" src="' + ICI + 'images/aidan-112.webp" alt="" width="34" height="34">' : /^[a-z]+-[a-z]+$/.test(m.avatar || '') ? '<img class="salon-rond" src="' + ICI + 'images/avatars/' + m.avatar + '.png?v=2" alt="" width="34" height="34">'
      : '<span class="salon-rond" style="background:' + esc(m.couleur || '#d9a65a') + '">' + esc((m.nom || '?').charAt(0).toUpperCase()) + '</span>';
    // la parure du compte (contour, pseudo, insignes), pour les messages écrits depuis le site
    var pa = !aidan && m.source === 'site' && window.LBFParure ? parures[LBFParure.normal(m.nom)] : null;
    if (pa) rond = LBFParure.rond(rond, pa.c);
    return '<div class="salon-m' + (pa && pa.c ? ' pare' : '') + '">' + rond + '<div>' +
      (m.reponseA ? '<p class="salon-rep">↪ en réponse à ' + esc(m.reponseA) + '</p>' : '') +
      '<p class="salon-n"><b' + (m.tito ? ' class="tito"' : '') + '>' + (pa ? LBFParure.nom(esc(m.nom), pa.s) : esc(m.nom)) + '</b>' + (pa ? LBFParure.vitrine(pa.v, 20) : '') + src + '<time datetime="' + esc(m.t) + '">' + heure(m.t) + '</time></p>' +
      (m.texte ? '<p class="salon-t' + (queEmojis(texte) ? ' grand' : '') + '">' + esc(texte) + '</p>' : '') + photos(m) + (m.piece ? '<p class="salon-piece">Une pièce jointe, à voir dans Discord.</p>' : '') + reactions(m) + '</div></div>';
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
      '<button class="salon-smiley" id="salon-smiley" type="button" aria-expanded="false" aria-controls="salon-tiroir" aria-label="Ajouter un émoji">😊</button>' +
      '<button class="salon-btn" id="salon-envoyer" type="button">Envoyer</button></div>' +
      '<div class="salon-tiroir" id="salon-tiroir" hidden>' + TIROIR.map(function (g) {
        return '<div role="group" aria-label="' + g[0] + '">' + g[1].split(' ').map(function (e) { return '<button type="button" data-emoji="' + e + '" aria-label="Ajouter ' + e + '">' + e + '</button>'; }).join('') + '</div>';
      }).join('') + '</div>' +
      '<p class="salon-info"><span id="salon-info" role="status"></span><span class="salon-compte" id="salon-compte"></span></p>';
  }

  // Chaque partie n'est refaite que si elle change : le champ garde le curseur et le clavier du téléphone
  // reste ouvert pendant que les messages arrivent.
  var parties = {};
  function poser(nom, html) {
    if (parties[nom] === html) return false;
    parties[nom] = html; boite.querySelector('.salon-' + nom).innerHTML = html; return true;
  }
  function dessiner(garderBas) {
    if (!boite.querySelector('.salon-fil')) boite.innerHTML = '<div class="salon-tete"></div><div class="salon-fil" role="log" aria-live="polite" aria-label="Messages du salon"></div><div class="salon-bas"></div>';
    var fil = boite.querySelector('.salon-fil'), haut = fil.scrollTop, enBas = fil.scrollHeight - haut - fil.clientHeight < 40;
    poser('tete', '<b><i class="' + (etat.pause ? 'pause' : '') + '"></i>' + esc(etat.nom) + (etat.enLigne >= 3 ? ' <small>' + Number(etat.enLigne) + ' en ligne</small>' : '') + '</b>' +
      (etat.invitation ? '<a href="' + lien(etat.invitation) + '" target="_blank" rel="noopener">' + DISCORD_SVG + ' Ouvrir dans Discord</a>' : ''));
    poser('fil', liste.length ? liste.map(unMessage).join('') : '<p class="salon-vide">' + (etat.pret === null ? 'Chargement du salon…' : etat.pret === false ? 'Le salon ouvre bientôt.' : 'Personne n’a encore rien écrit. Lance la conversation !') + '</p>');
    fil.scrollTop = garderBas || enBas ? fil.scrollHeight : haut;
    // le brouillon n'entre pas dans la comparaison : il vit dans le champ
    var garde = brouillon; brouillon = ''; var html = bas(); brouillon = garde;
    if (poser('bas', html)) { tiroir = false; brancher(); }
    var info = document.getElementById('salon-info');
    if (info) { info.className = erreur ? 'salon-err' : ''; info.innerHTML = erreur ? esc(erreur) : 'Tu écris en tant que <b>' + esc(pseudo()) + '</b>. Ce salon est public.'; }
  }
  function ouvrir(oui) {
    tiroir = oui;
    var t = document.getElementById('salon-tiroir'), b = document.getElementById('salon-smiley');
    if (t) { t.hidden = !oui; b.setAttribute('aria-expanded', oui); }
  }
  function compter() {
    var champ = document.getElementById('salon-texte');
    brouillon = champ.value;
    document.getElementById('salon-compte').textContent = champ.value.length > MAX - 100 ? (MAX - champ.value.length) : '';
  }
  function brancher() {
    var champ = document.getElementById('salon-texte');
    if (!champ) return;
    champ.value = brouillon; compter();
    champ.addEventListener('input', compter);
    champ.addEventListener('blur', function () { curseur = champ.selectionStart; });
    champ.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); envoyer(); } });
    document.getElementById('salon-envoyer').onclick = envoyer;
    document.getElementById('salon-smiley').onclick = function () { ouvrir(!tiroir); };
    // un appui sur ces boutons ne prend pas le curseur : le clavier du téléphone ne s'ouvre ni ne se ferme
    ['salon-envoyer', 'salon-smiley', 'salon-tiroir'].forEach(function (id) { document.getElementById(id).addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); }); });
    document.getElementById('salon-tiroir').onclick = function (e) {
      var b = e.target.closest('[data-emoji]'); if (!b) return;
      var ou = document.activeElement === champ ? champ.selectionStart : curseur === null ? champ.value.length : Math.min(curseur, champ.value.length);
      var v = champ.value.slice(0, ou) + b.dataset.emoji + champ.value.slice(ou);
      if (v.length > MAX) return;
      champ.value = v; curseur = ou + b.dataset.emoji.length; champ.selectionStart = champ.selectionEnd = curseur; compter();
    };
  }
  boite.addEventListener('click', function (e) {
    var plus = e.target.closest('[data-plus]'), re = e.target.closest('[data-e]');
    if (plus) { var id = plus.dataset.plus; palette = palette === id ? '' : id; dessiner(); var b = boite.querySelector('[data-plus="' + id + '"]'); if (b) b.focus({ preventScroll: true }); }
    else if (re) reagir(re.dataset.id, re.dataset.e);
  });
  // un appui ailleurs ou Échap ferme les fenêtres d'émojis
  document.addEventListener('pointerdown', function (e) {
    if (tiroir && !e.target.closest('#salon-tiroir, #salon-smiley')) ouvrir(false);
    if (palette && !e.target.closest('.salon-palette, [data-plus]')) { palette = ''; var p = boite.querySelector('.salon-palette'); if (p) p.hidden = true; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (tiroir) { ouvrir(false); var c = document.activeElement; if (!c || c.id !== 'salon-texte') document.getElementById('salon-smiley').focus({ preventScroll: true }); }
    if (palette) { palette = ''; dessiner(); }
  });

  function lire(url) { return fetch(RELAIS + url, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }); }
  var etatLu = 0, calme = 0, vu = '', tour = 0;
  function charger(garderBas) {
    // L'état du salon change rarement : relu toutes les 2 minutes, pas à chaque passage (le relais gratuit a une limite par jour)
    var relire = garderBas || etat.pret === null || Date.now() - etatLu > 120000;
    return Promise.all([relire ? lire('/etat') : etat, lire('/messages')]).then(function (r) {
      if (relire) etatLu = Date.now();
      var neuf = JSON.stringify(r[1].messages || []); calme = neuf === vu ? calme + 1 : 0; vu = neuf;
      etat = r[0]; liste = r[1].messages || [];
      if (!r[1].pret) etat.pret = false;
    }).catch(function () { if (etat.pret === null) etat.pret = false; })
      .then(function () { dessiner(garderBas); });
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
    var texte = emojis(champ && champ.value).trim();
    if (!texte || b.disabled) return;
    b.disabled = true; erreur = '';
    jeton().then(function (t) {
      return fetch(RELAIS + '/ecrire', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ texte: texte, pseudo: pseudo(), avatar: avatar() }) });
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.erreur || 'Envoi impossible pour l’instant.'); }); })
      .then(function () { champ.value = ''; curseur = null; compter(); ouvrir(false); return charger(true); })
      .catch(function (e) { erreur = e && e.message && !/^[A-Z_]+$/.test(e.message) ? e.message : 'Envoi impossible : vérifie ta connexion.'; dessiner(); })
      .then(function () { b.disabled = false; });
  }

  // La réaction s'affiche tout de suite, puis on relit le salon ; en cas de refus, on revient en arrière.
  var enCours = false;
  function reagir(id, emoji) {
    if (enCours) return;
    var m = liste.filter(function (x) { return x.id === id; })[0]; if (!m) return;
    var oui = (miennes()[id] || []).indexOf(emoji) < 0, avant = m.reactions;
    var l = (m.reactions || []).map(function (r) { return { e: r.e, n: r.n }; }), r = l.filter(function (x) { return x.e === emoji; })[0];
    if (r) r.n += oui ? 1 : -1; else if (oui) l.push({ e: emoji, n: 1 });
    m.reactions = l.filter(function (x) { return x.n > 0; });
    enCours = true; erreur = ''; palette = ''; noter(id, emoji, oui); dessiner();
    jeton().then(function (t) {
      return fetch(RELAIS + '/reagir', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ id: id, emoji: emoji, oui: oui }) });
    }).then(function (rep) { return rep.json().catch(function () { return {}; }).then(function (j) { if (!rep.ok) throw new Error(j.erreur || 'Réaction impossible pour l’instant.'); }); })
      .catch(function (e) { m.reactions = avant; noter(id, emoji, !oui); erreur = e && e.message && !/^[A-Z_]+$/.test(e.message) ? e.message : 'Réaction impossible : vérifie ta connexion.'; dessiner(); })
      .then(function () { enCours = false; });
  }

  function tourner() {
    clearInterval(minuterie);
    if (visible && !document.hidden) minuterie = setInterval(function () { if (calme < 6 || ++tour % 3 === 0) charger(false); }, RAFRAICHIR);   // rien de neuf depuis 2 minutes : une lecture par minute suffit
  }
  // lues quand le salon arrive à l'écran, pas avant : le haut de la page n'attend rien
  function lireParures() { if (window.LBFParure) LBFParure.publiques().then(function (r) { parures = r.parNom; if (Object.keys(parures).length) dessiner(); }); }
  dessiner();
  if ('IntersectionObserver' in window) {
    var premier = true;
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible && premier) { premier = false; charger(true); lireParures(); }
      else if (visible) charger(false);
      tourner();
    }, { rootMargin: '300px' }).observe(boite);
  } else { visible = true; charger(true); lireParures(); tourner(); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && visible) charger(false); tourner(); });
  window.addEventListener('storage', function (e) { if (e.key === LBFP + 'pseudo' || e.key === LBFP + 'lif_session') dessiner(); });
})();
