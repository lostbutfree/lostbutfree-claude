/* Les thèmes du site : 5 pour la nuit, 5 pour le jour (couleurs dans themes.css).
   Chargé tout en haut de chaque page, avant l'affichage.
   - <html data-theme="dark|light"> : jour ou nuit, comme avant ;
   - <html data-ton="…"> : le thème choisi pour ce moment-là.
   Le bouton jour / nuit passe de l'un à l'autre ; le panneau « Réglages »
   (tout bouton portant data-reglages) choisit les couleurs de chacun.
   Lost in Frames a les mêmes thèmes et lit le même choix (source-lost-in-frames/src/app_template.html). */
(function () {
  'use strict';
  var SOMBRES = [['lbf', 'Lost but Free', '#12100e', '#e58e26'], ['nuit', 'Nuit', '#14112b', '#a99bf5'], ['foret', 'Forêt', '#0f2118', '#8fcf6b'],
    ['ocean', 'Océan', '#07203a', '#45c4e8'], ['cinema', 'Cinéma', '#2a0d14', '#f0b443']];
  var CLAIRS = [['papier', 'Papier', '#cdbb98', '#9a4c08'], ['brume', 'Brume', '#cfd5da', '#8a4b00'], ['prairie', 'Prairie', '#c3cfb8', '#2a5a22'],
    ['lagon', 'Lagon', '#bcd0da', '#0b5a80'], ['aurore', 'Aurore', '#dcc3bd', '#96293f']];
  var racine = document.documentElement, BASE = new URL('./', document.currentScript.src).href;

  function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
  function ecrire(cle, v) { try { localStorage.setItem(cle, v); } catch (e) {} }
  function parmi(liste, id) { return liste.filter(function (t) { return t[0] === id; })[0] || liste[0]; }
  function mode() { return racine.hasAttribute('data-nuit') ? 'dark' : lire('theme') === 'light' ? 'light' : 'dark'; }       // sombre par défaut pour tout le monde ; <html data-nuit> : une page qui ne connaît que la nuit (le jeu)
  function ton(m) { return m === 'light' ? parmi(CLAIRS, lire('theme-jour')) : parmi(SOMBRES, lire('theme-nuit')); }

  var barre = null;
  function appliquer() {
    var m = mode(), t = ton(m);
    racine.setAttribute('data-theme', m); racine.setAttribute('data-ton', t[0]);
    // Barre du téléphone : la couleur de la page, sauf pour les deux thèmes d'origine
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) { if (barre === null) barre = meta.content; meta.content = t[0] === 'lbf' || t[0] === 'papier' ? barre : t[2]; }
    if (typeof window.mettreAJourMarqueursTheme === 'function') window.mettreAJourMarqueursTheme(m);
    window.dispatchEvent(new CustomEvent('lbf:theme', { detail: { mode: m, ton: t[0] } }));
  }
  function choisirMode(m) { ecrire('theme', m); appliquer(); }
  function choisirTon(m, id) { ecrire(m === 'light' ? 'theme-jour' : 'theme-nuit', id); if (racine.hasAttribute('data-nuit')) appliquer(); else choisirMode(m); }

  /* ---------- Petites aides ---------- */
  function el(nom, classe, texte) { var e = document.createElement(nom); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; }
  var PERSONNE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c1.2-3.6 4-5.4 7.2-5.4s6 1.8 7.2 5.4"/></svg>';
  var ROUE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M18.5 7H20M4 17h1.500M11 17h9"/><circle cx="15.8" cy="7" r="2.6"/><circle cx="8.2" cy="17" r="2.6"/></svg>';

  function session() {
    var s = null, p = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
    try { s = JSON.parse(lire(p + 'lif_session') || 'null'); } catch (e) {}
    return s && s.email && s.emailVerified ? s : null;
  }

  /* « Mon espace », « Réglages » puis le menu : le même coin en haut à droite partout.
     Lu sur l'appareil seulement : l'initiale du compte s'il est ouvert ici. */
  function coin(base) {
    var c = el('div', 'coin'), a = el('a', 'coin-b coin-compte'), b = el('button', 'coin-b');
    a.href = base + 'espace/'; a.setAttribute('aria-label', 'Mon espace');
    b.type = 'button'; b.title = 'Réglages'; b.setAttribute('aria-label', 'Réglages'); b.setAttribute('data-reglages', ''); b.innerHTML = ROUE;
    function compte() {
      var s = session(), ouvert = !!s;
      a.title = ouvert ? 'Mon espace · ' + s.email : 'Mon espace (compte facultatif)';
      a.classList.toggle('connecte', ouvert);
      if (ouvert) a.textContent = s.email.charAt(0).toUpperCase(); else a.innerHTML = PERSONNE;
    }
    compte(); window.addEventListener('pageshow', compte); window.addEventListener('storage', compte);   // page rouverte par « retour », ou connexion faite dans un autre onglet
    var m = el('button', 'coin-b coin-menu'); m.type = 'button'; m.title = 'Menu'; m.setAttribute('aria-label', 'Menu : tous les espaces'); m.innerHTML = trait('<path d="M4 7h16M4 12h16M4 17h16"/>'); m.onclick = ouvrirMenu;
    c.appendChild(a); c.appendChild(b); c.appendChild(m);
    return c;
  }

  /* ---------- Le menu ☰, le même sur toutes les pages : aller partout en deux appuis ---------- */
  var ESPACES = [['Lost but Free', '', 'images/lbf-icon-192.png'], ['Bivouac88', 'bivouac88/resume.html', 'images/icon-192.png'], ['Lost in Waves', 'radio/', 'radio/icone-192.png'],
    ['Lost in Frames', 'lost-in-frames/', 'images/lost-in-frames-240.webp'], ['Lost in Sauce', 'popote/', 'popote/icone-192.png'], ['Lost & Found', '#salon', 'images/lost-and-found-192.png']];
  function trait(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  // Les cases du menu. L'espace où l'on se trouve est marqué.
  function cases() {
    var n = el('nav', 'menu-cases'), ici = location.pathname.slice(new URL(BASE).pathname.length);
    n.setAttribute('aria-label', 'Tous les espaces');
    function case_(nom, dedans, href) {
      var e = el(href === undefined ? 'button' : 'a'); if (href === undefined) e.type = 'button'; else e.href = href;
      e.innerHTML = dedans; e.appendChild(el('span', '', nom)); n.appendChild(e); return e;
    }
    ESPACES.forEach(function (x) {
      var a = case_(x[0], '<img src="' + BASE + x[2] + '" alt="" width="34" height="34" loading="lazy">', BASE + x[1]), d = x[1].split('/')[0];
      if (d && d[0] !== '#' && ici.indexOf(d + '/') === 0) a.setAttribute('aria-current', 'true');
    });
    var m = case_('Mon espace', PERSONNE, BASE + 'espace/'); if (ici.indexOf('espace/') === 0) m.setAttribute('aria-current', 'true');
    var insta = case_('Instagram', trait('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>'), 'https://www.instagram.com/lostbutfree88');
    insta.target = '_blank'; insta.rel = 'noopener noreferrer';
    var don = case_('Soutenir', trait('<path d="M12 19.500C7 16 4 13 4 9.300A4.200 4.200 0 0 1 12 7.500a4.200 4.200 0 0 1 8 1.800C20 13 17 16 12 19.500z"/>'), 'https://www.leetchi.com/fr/c/bivouac88-4670104');
    don.target = '_blank'; don.rel = 'noopener';
    var p = case_('Partager', trait('<path d="M13.500 5.500 20.500 12l-7 6.500v-4C8.500 14.500 5.500 16 3.500 19c.5-5.500 4-9 10-9.500z"/>')), t = p.lastChild;
    p.className = 'case-partager';
    t.setAttribute('role', 'status');
    p.onclick = function () {
      function dire(x) { t.textContent = x; setTimeout(function () { t.textContent = 'Partager'; }, 2000); }
      if (navigator.share) navigator.share({ title: document.title, url: location.href }).catch(function () { /* fermé sans envoyer */ });
      else if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { dire('Lien copié'); }, function () { dire('Copie impossible'); });
      else dire('Copie impossible');
    };
    var i = case_('Installer', trait('<path d="M12 4v10.500M7.500 10.500 12 15l4.500-4.500M5 19.500h14"/>')); i.className = 'case-installer';
    i.onclick = function () { if (menu && menu.open) menu.close(); installer(); };
    return n;
  }
  var menu = null;
  function ouvrirMenu() {
    if (!menu) {
      menu = el('dialog', 'menu-lbf'); menu.setAttribute('aria-label', 'Menu');
      var x = el('button', 'reglages-fermer', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Fermer le menu'); x.onclick = function () { menu.close(); };
      menu.appendChild(cases()); menu.appendChild(x);
      menu.addEventListener('click', function (e) { if (e.target === menu || e.target.closest('a')) menu.close(); });
      document.body.appendChild(menu);
    }
    menu.showModal();
  }

  /* ---------- « Revenir » : un lien [data-avant] ramène à la page du site d'où l'on vient ---------- */
  var RETOURS = [['bivouac88/journal.html', 'au carnet'], ['bivouac88/carte-poi.html', 'aux spots'], ['bivouac88/', 'à Bivouac88'], ['radio/', 'à Lost in Waves'], ['lost-in-frames/', 'à Lost in Frames'],
    ['popote/', 'à Lost in Sauce'], ['livre-dor/', 'au livre d’or'], ['espace/', 'à Mon espace'], ['suivre/', 'à Être prévenu'], ['vie-privee/', 'à Vie privée']];
  function revenir(a) {
    var u, racineSite = new URL(BASE), n = history.length;
    try { u = new URL(document.referrer); } catch (e) { return; }
    if (u.origin !== racineSite.origin || u.pathname.indexOf(racineSite.pathname) !== 0 || u.pathname === location.pathname) return;
    var chemin = u.pathname.slice(racineSite.pathname.length), r = RETOURS.filter(function (x) { return chemin.indexOf(x[0]) === 0; })[0];
    if (!r) return;                                      // venu du hub : le logo suffit
    a.href = u.href; a.textContent = '← Revenir ' + r[1]; a.hidden = false;
    a.addEventListener('click', function (e) {           // même effet que le bouton retour : la page revient là où on l'avait laissée
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || n < 2 || history.length !== n) return;
      e.preventDefault(); history.back();
    });
  }

  /* ---------- Le retour à la maison, dans le bas de chaque page : un seul lien, le hub ---------- */
  function espaces() {
    var n = el('nav', 'espaces'), a = el('a', '', 'Lost but Free'), i = el('img');
    n.setAttribute('aria-label', 'Accueil du site');
    a.href = location.pathname.replace(/index\.html$/, '') === new URL(BASE).pathname ? '#accueil' : BASE;   // déjà sur le hub : on remonte en haut
    i.src = BASE + 'images/pied/lost-but-free.webp'; i.alt = ''; i.width = i.height = 18; a.prepend(i);
    n.appendChild(a);
    return n;
  }

  /* ---------- Panneau Réglages ---------- */
  var boite = null, sections = [];
  function palette(titre, m, liste) {
    var f = el('fieldset', 'tons'); f.appendChild(el('legend', '', titre));
    liste.forEach(function (t) {
      var b = el('button', 'ton'), i = el('i');
      b.type = 'button'; b.dataset.mode = m; b.dataset.id = t[0];
      i.style.background = 'linear-gradient(135deg, ' + t[2] + ' 54%, ' + t[3] + ' 55%)';
      b.appendChild(i); b.appendChild(document.createTextNode(t[1]));
      b.onclick = function () { choisirTon(m, t[0]); };
      f.appendChild(b);
    });
    return f;
  }
  // Une ligne de réglage : un nom, une phrase courte, et à droite un interrupteur ou une flèche.
  // Les mêmes dans Lost in Frames (classes rg-*).
  function ligne(nom, note, o) {
    var l = el(o.href ? 'a' : 'button', 'rg-l' + (o.href || o.bouton ? ' rg-va' : '')), t = el('span', '', nom);
    t.appendChild(el('small', '', note)); l.appendChild(t);
    if (o.href) l.href = o.href;
    else if (o.bouton) { l.type = 'button'; l.onclick = o.bouton; }
    else { l.type = 'button'; l.setAttribute('role', 'switch'); l.setAttribute('aria-checked', String(!!o.actif)); l.appendChild(el('i')); l.onclick = function () { o.clic(l); }; }
    return l;
  }
  /* Les cinq applis s'installent ensemble ou séparément : la fenêtre est dans installer.js, chargée au premier appui. */
  // Le bouton « Installer » des menus disparaît (classe appli-installee, themes.css) quand l'appli de la page est installée :
  // Chrome vient de l'installer, ou elle s'est déjà ouverte toute seule. Si Chrome la propose à nouveau, c'est qu'elle a été retirée.
  var FAITES = 'lbf-installees:' + new URL(BASE).pathname, SEULE = matchMedia('(display-mode: standalone)').matches;
  var APPLI = (location.pathname.slice(new URL(BASE).pathname.length).match(/^(bivouac88|radio|popote|jeu)\//) || [''])[0];
  function installee(oui) {
    var l = [];
    try { l = JSON.parse(localStorage.getItem(FAITES)) || []; } catch (e) { /* rien de noté */ }
    if (oui !== undefined && oui !== (l.indexOf(APPLI) >= 0)) {
      l = oui ? l.concat(APPLI) : l.filter(function (x) { return x !== APPLI; });
      try { localStorage.setItem(FAITES, JSON.stringify(l)); } catch (e) { /* tant pis : le bouton reste */ }
    }
    document.documentElement.classList.toggle('appli-installee', SEULE || l.indexOf(APPLI) >= 0);
  }
  // une fenêtre d'appli qui s'ouvre sur cette page : c'est bien elle qui est installée, pas une page visitée depuis une autre appli
  installee(SEULE && window.top === window && !document.referrer && history.length === 1 ? true : undefined);
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.lbfInvite = e; installee(false); });
  window.addEventListener('appinstalled', function () { installee(true); });
  function installer() {
    if (window.LBFInstaller) return LBFInstaller.ouvrir();
    var s = el('script'); s.src = BASE + 'installer.js'; s.onload = function () { LBFInstaller.ouvrir(); }; document.head.appendChild(s);
  }
  function marquer() {
    if (!boite) return;
    var m = mode();
    boite.querySelectorAll('.moment button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
    boite.querySelectorAll('.ton').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m && ton(m)[0] === b.dataset.id)); });
  }
  function ouvrir() {
    if (!boite) {
      boite = el('dialog', 'reglages-boite'); boite.setAttribute('aria-labelledby', 'reglages-titre');
      var tete = el('div', 'reglages-tete'), h = el('h2', '', 'Réglages'), x = el('button', 'reglages-fermer', '×');
      h.id = 'reglages-titre'; h.tabIndex = -1; h.autofocus = true; x.type = 'button'; x.setAttribute('aria-label', 'Fermer les réglages'); x.onclick = function () { boite.close(); };
      tete.appendChild(h); tete.appendChild(x); boite.appendChild(tete);
      var moment = el('div', 'moment'); moment.setAttribute('role', 'group'); moment.setAttribute('aria-label', 'Jour ou nuit');
      [['light', 'Jour'], ['dark', 'Nuit']].forEach(function (c) {
        var b = el('button', '', c[1]); b.type = 'button'; b.dataset.mode = c[0]; b.onclick = function () { choisirMode(c[0]); }; moment.appendChild(b);
      });
      var nuit = racine.hasAttribute('data-nuit');
      if (!nuit) { boite.appendChild(moment); boite.appendChild(palette('Couleurs du jour', 'light', CLAIRS)); }
      boite.appendChild(palette(nuit ? 'Couleurs' : 'Couleurs de la nuit', 'dark', SOMBRES));
      boite.appendChild(el('h3', 'rg-t', 'Mon compte'));
      var s = session(), compte = ligne('Mon espace', s ? s.email : 'Facultatif : tes films, radios, recettes, spots et prises.', { href: BASE + 'espace/' });
      boite.appendChild(compte);
      boite.appendChild(ligne('Installer les applis', 'Leur icône sur ton écran d\'accueil.', { bouton: function () { boite.close(); installer(); } }));
      sections.forEach(function (x) { boite.appendChild(el('h3', 'rg-t', x[0])); x[1]().forEach(function (l) { boite.appendChild(l); }); });
      boite.addEventListener('click', function (e) { if (e.target === boite) boite.close(); });   // appui à côté
      document.body.appendChild(boite);
    }
    marquer(); boite.showModal();
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    if (e.target.closest('[data-reglages]')) ouvrir();
    if (e.target.closest('[data-installer]')) installer();
  });
  // Un autre onglet, ou la radio pendant la visite du site, a changé le thème
  window.addEventListener('storage', function (e) { if (/^theme/.test(e.key || '')) appliquer(); });
  window.addEventListener('lbf:theme', marquer);
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-coin]').forEach(function (x) { x.replaceWith(coin(x.getAttribute('data-coin'))); });
    document.querySelectorAll('[data-avant]').forEach(revenir);
    if (location.hash === '#installer') { history.replaceState(history.state, '', location.pathname + location.search); installer(); }
    document.querySelectorAll('.pied-liens, #credit .liens').forEach(function (x) { x.after(espaces()); });   // les autres pages : commun.js
  });

  /* ---------- Mesure d'audience ----------
     Cloudflare Web Analytics, sans cookie, sur le vrai site seulement. Jamais dans Mon espace ni
     dans les chiffres de Tito : aucun script venu d'ailleurs sur ces deux pages. */
  if (BASE === 'https://lostbutfree.github.io/' && !/^\/(espace|chiffres)\//.test(location.pathname)) window.addEventListener('load', function () {
    var s = el('script'); s.defer = true; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', '{"token": "863e1bf5ad1f4e9eab691fbde3163bc9"}');
    document.body.appendChild(s);
  });

  window.LBFTheme = {
    basculer: function () { choisirMode(mode() === 'light' ? 'dark' : 'light'); },
    coin: coin, ouvrir: ouvrir, espaces: espaces, cases: cases,
    ligne: ligne, section: function (titre, f) { sections.push([titre, f]); }        // réglages propres à une page (la radio)
  };
  appliquer();
})();
