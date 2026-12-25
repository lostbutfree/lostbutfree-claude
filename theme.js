/* Les thèmes du site : 5 pour la nuit, 5 pour le jour (couleurs dans themes.css).
   Chargé tout en haut de chaque page, avant l'affichage.
   - <html data-theme="dark|light"> : jour ou nuit, comme avant ;
   - <html data-ton="…"> : le thème choisi pour ce moment-là.
   Le bouton jour / nuit passe de l'un à l'autre ; le panneau « Réglages »
   (tout bouton portant data-reglages) choisit les couleurs de chacun.
   Lost in Frames a les mêmes thèmes, recopiés dans son propre fichier. */
(function () {
  'use strict';
  var SOMBRES = [['lbf', 'Lost but Free', '#12100e', '#e58e26'], ['nuit', 'Nuit', '#14112b', '#a99bf5'], ['foret', 'Forêt', '#0f2118', '#8fcf6b'],
    ['ocean', 'Océan', '#07203a', '#45c4e8'], ['cinema', 'Cinéma', '#2a0d14', '#f0b443']];
  var CLAIRS = [['papier', 'Papier', '#cdbb98', '#9a4c08'], ['brume', 'Brume', '#cfd5da', '#8a4b00'], ['prairie', 'Prairie', '#c3cfb8', '#2a5a22'],
    ['lagon', 'Lagon', '#bcd0da', '#0b5a80'], ['aurore', 'Aurore', '#dcc3bd', '#96293f']];
  var racine = document.documentElement, BASE = new URL('./', document.currentScript.src).href;

  /* Retour depuis Lost in Frames (?de=lif). Sur téléphone, l'appli installée n'a qu'une
     fenêtre : ce lien y remplace la page de la radio, qui se tait. Si elle jouait il y a
     un instant (visite.js le note en partant), on y retourne : elle reprend, et la page
     demandée s'ouvre dans son cadre. */
  (function () {
    if (!/[?&]de=lif(&|$)/.test(location.search) || window.top !== window) return;
    var base = BASE, page = location.origin + location.pathname;
    var cle = (/^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:') + 'radio-suite';
    history.replaceState(history.state, '', location.pathname + location.hash);
    function voir() {
      var t = +lire(cle);
      if (!t || page.indexOf(base) !== 0) return;
      try { localStorage.removeItem(cle); } catch (e) {}
      if (Date.now() - t < 15000) location.replace(base + 'radio/?suite=' + encodeURIComponent(page.slice(base.length)));
    }
    voir(); setTimeout(voir, 150); setTimeout(voir, 600);   // l'ancienne page peut finir de se fermer après
  })();

  function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
  function ecrire(cle, v) { try { localStorage.setItem(cle, v); } catch (e) {} }
  function parmi(liste, id) { return liste.filter(function (t) { return t[0] === id; })[0] || liste[0]; }
  function mode() { return lire('theme') === 'light' ? 'light' : 'dark'; }       // sombre par défaut pour tout le monde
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
  function choisirTon(m, id) { ecrire(m === 'light' ? 'theme-jour' : 'theme-nuit', id); choisirMode(m); }

  /* ---------- Petites aides ---------- */
  function el(nom, classe, texte) { var e = document.createElement(nom); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; }
  var PERSONNE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.8 20c1.2-3.6 4-5.4 7.2-5.4s6 1.8 7.2 5.4"/></svg>';
  var ROUE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M18.5 7H20M4 17h1.500M11 17h9"/><circle cx="15.8" cy="7" r="2.6"/><circle cx="8.2" cy="17" r="2.6"/></svg>';

  function session() {
    var s = null, p = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
    try { s = JSON.parse(lire(p + 'lif_session') || 'null'); } catch (e) {}
    return s && s.email && s.emailVerified ? s : null;
  }

  /* « Mon espace » puis « Réglages » : le même coin en haut à droite partout.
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
    compte(); window.addEventListener('lbf:connecte', compte);
    c.appendChild(a); c.appendChild(b);
    return c;
  }

  /* ---------- Les trois espaces, dans le bas de chaque page ---------- */
  function espaces() {
    var test = /\/lostbutfree-claude\/$/.test(BASE), ici = location.pathname.replace(/index\.html$/, '');
    var n = el('nav', 'espaces'); n.setAttribute('aria-label', 'Les trois espaces');
    [['Lost but Free', BASE, 'lost-but-free'], ['Lost in Frames', 'https://lostinframes.github.io/' + (test ? 'lostinframes-dev/' : ''), 'lost-in-frames'], ['Lost in Waves', BASE + 'radio/', 'lost-in-waves']].forEach(function (x) {
      var a = el('a', '', x[0]), i = el('img'); a.href = x[1];
      i.src = BASE + 'images/pied/' + x[2] + '.webp'; i.alt = ''; i.width = i.height = 18; a.prepend(i);
      if (a.origin !== location.origin || /lostinframes/.test(a.href)) { a.target = '_blank'; a.rel = 'opener'; }   // opener : connexion partagée (compte/partage.js)
      else if (a.pathname === ici) a.setAttribute('aria-current', 'page');
      n.appendChild(a);
    });
    return n;
  }
  // Lien « Lost but Free » ou « Lost in Waves » touché dans Lost in Frames, ouverte depuis cette page :
  // sa fenêtre se ferme, et c'est ici qu'on change de page. Le clic passe par radio/visite.js, la radio continue.
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.origin !== 'https://lostinframes.github.io' || !d || d.lbf !== 'aller' || (d.page !== '' && d.page !== 'radio/')) return;
    var a = el('a', 'lbf-aller'); a.href = BASE + d.page; a.hidden = true;
    if (a.pathname === location.pathname.replace(/index\.html$/, '') && d.page === '') return;
    document.body.appendChild(a); a.click(); a.remove();
  });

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
  /* Trois applis à installer ensemble ou séparément : Lost but Free, Lost in Frames, Lost in Waves.
     La ligne n'apparaît que si le navigateur propose d'installer celle-ci (donc pas si elle l'est déjà). */
  var invite = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); invite = e; if (boite) ligneInstaller(); });
  window.addEventListener('appinstalled', function () { invite = null; if (boite) ligneInstaller(); });
  function ligneInstaller() {
    var l = boite.querySelector('.rg-installer'); if (l) l.remove();
    if (!invite) return;
    var ici = location.pathname.slice(new URL(BASE).pathname.length);
    l = ligne('Installer ' + (ici.indexOf('radio/') === 0 ? 'Lost in Waves' : ici.indexOf('popote/') === 0 ? 'Lost in Sauce' : ici.indexOf('bivouac88/') === 0 ? 'Bivouac88' : 'Lost but Free'), 'Son icône sur ton écran d\'accueil.', { bouton: function () {
      var i = invite; invite = null; i.prompt(); i.userChoice.then(ligneInstaller, ligneInstaller);
    } });
    l.classList.add('rg-installer'); boite.querySelector('.rg-compte').after(l);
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
      boite.appendChild(moment);
      boite.appendChild(palette('Couleurs du jour', 'light', CLAIRS));
      boite.appendChild(palette('Couleurs de la nuit', 'dark', SOMBRES));
      boite.appendChild(el('h3', 'rg-t', 'Mon compte'));
      var s = session(), compte = ligne('Mon espace', s ? s.email : 'Facultatif : profil, spots, prises, radios.', { href: BASE + 'espace/' });
      compte.classList.add('rg-compte'); boite.appendChild(compte);
      sections.forEach(function (x) { boite.appendChild(el('h3', 'rg-t', x[0])); x[1]().forEach(function (l) { boite.appendChild(l); }); });
      boite.addEventListener('click', function (e) { if (e.target === boite) boite.close(); });   // appui à côté
      document.body.appendChild(boite);
    }
    ligneInstaller(); marquer(); boite.showModal();
  }

  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-reglages]')) ouvrir(); });
  // Un autre onglet, ou la radio pendant la visite du site, a changé le thème
  window.addEventListener('storage', function (e) { if (/^theme/.test(e.key || '')) appliquer(); });
  window.addEventListener('lbf:theme', marquer);
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-coin]').forEach(function (x) { x.replaceWith(coin(x.getAttribute('data-coin'))); });
    document.querySelectorAll('.pied-liens, #credit .liens').forEach(function (x) { x.after(espaces()); });   // les autres pages : commun.js
  });

  window.LBFTheme = {
    basculer: function () { choisirMode(mode() === 'light' ? 'dark' : 'light'); },
    coin: coin, ouvrir: ouvrir, roue: ROUE, espaces: espaces,
    ligne: ligne, section: function (titre, f) { sections.push([titre, f]); }        // réglages propres à une page (la radio)
  };
  appliquer();
})();
