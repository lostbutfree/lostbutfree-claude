/* Visiter le site sans couper la radio : le site s'ouvre dans un cadre, à la
   place du globe, et la barre du lecteur reste en bas. La page de la radio n'est
   jamais quittée, donc le son continue, dans l'appli comme dans le navigateur.
   Tant qu'aucune radio n'a été lancée, « Retour au site » est un lien normal. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ICI = location.pathname.replace(/index\.html$/, '');
  var cadre = null, lancee = false, titre = document.title;

  function estRadio(u) { return u.origin === location.origin && u.pathname.replace(/index\.html$/, '') === ICI; }

  function montrer(site) {
    document.body.classList.toggle('visite', site);
    $('l-globe').hidden = $('l-quitter').hidden = !site;
    if (cadre) cadre.hidden = !site;
    document.title = (Lecteur.actif ? Lecteur.station.n + ' · ' : '') + titre;
    if (site) nommer();
    else window.dispatchEvent(new Event('resize'));   // le globe a pu changer de taille pendant la visite
  }
  function aller(site) {
    if (document.body.classList.contains('visite') === site) return;
    history.pushState({ site: site }, '');
    montrer(site);
  }
  function nommer() {
    try { if (cadre.contentDocument.title) document.title = cadre.contentDocument.title; } catch (e) {}
  }

  // Liens du site : la carte « Radio » ramène au globe, les autres sites s'ouvrent à part.
  function clic(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var u; try { u = new URL(a.href); } catch (x) { return; }
    if (estRadio(u)) { e.preventDefault(); aller(false); }
    else if (/^https?:$/.test(u.protocol) && u.origin !== location.origin && !a.target) { a.target = '_blank'; a.rel = 'noopener'; }
  }
  // Chaque page ouverte dans le cadre est un nouveau document : on s'y rebranche dès qu'il existe.
  function brancher() {
    var d = null; try { d = cadre.contentDocument; } catch (e) { return; }
    if (!d || d.location.href === 'about:blank' || d.lbfBranche) return;
    d.lbfBranche = true;
    if (estRadio(d.location)) { cadre.contentWindow.location.replace('../'); montrer(false); return; }
    d.addEventListener('click', clic, true);
    cadre.contentWindow.addEventListener('pagehide', function () {
      var n = 0, t = setInterval(function () { brancher(); if (++n > 50) clearInterval(t); }, 100);
    });
  }
  function ouvrir(page) {
    if (!cadre) {
      cadre = document.createElement('iframe');
      cadre.id = 'site'; cadre.title = 'Le site'; cadre.allow = 'fullscreen; geolocation; clipboard-write; web-share';
      cadre.src = page || $('retour').href;
      cadre.addEventListener('load', function () { brancher(); if (!cadre.hidden) nommer(); });
      document.body.insertBefore(cadre, $('lecteur'));
      var n = 0, t = setInterval(function () { brancher(); if (++n > 50) clearInterval(t); }, 100);
    }
    aller(true);
  }

  Lecteur.suivre(function (etat) { if (etat === 'connexion') lancee = true; });
  $('retour').addEventListener('click', function (e) {
    if (!lancee || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); ouvrir();
  });
  $('l-globe').onclick = function () { aller(false); };
  $('l-texte').addEventListener('click', function (e) {
    if (document.body.classList.contains('visite')) { e.stopImmediatePropagation(); aller(false); }
  }, true);
  $('l-quitter').onclick = function () {
    var u = '../'; try { u = cadre.contentWindow.location.href; } catch (e) {}
    Lecteur.pause(); location.href = u;
  };

  // Bouton retour du téléphone : d'abord les pages visitées, puis le globe
  document.addEventListener('click', function (e) {             // Bas de page, Mon espace : même règle que « Retour au site »
    var a = e.target.closest && e.target.closest('#credit a, .sources a, #coin a, .reglages-boite a, .lbf-aller'); if (!a || a.target) return;
    if (estRadio(new URL(a.href))) { e.preventDefault(); aller(false); return; }   // déjà ici : ne pas recharger, la radio se tairait
    if (!lancee) return;
    var b = a.closest('dialog'); if (b) b.close();
    e.preventDefault(); ouvrir(); cadre.contentWindow.location.href = a.href;
  });
  // Page quittée pendant que ça joue (lien venu d'une autre appli) : theme.js s'en sert pour revenir ici
  var SUITE = (/^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:') + 'radio-suite';
  window.addEventListener('pagehide', function () { if (Lecteur.actif) try { localStorage.setItem(SUITE, Date.now()); } catch (e) {} });
  var suite = new URLSearchParams(location.search).get('suite');
  history.replaceState({ site: false }, '', location.pathname + location.hash);   // #r=… : lien vers une radio (radio.js)
  window.addEventListener('popstate', function (e) { montrer(!!(cadre && e.state && e.state.site)); });
  if (suite !== null && Lecteur.station) {
    var racine = $('retour').href, voulue; try { voulue = new URL(suite, racine).href; } catch (e) {}
    lancee = true; Lecteur.jouer(Lecteur.station);
    if (!voulue || !estRadio(new URL(voulue))) ouvrir(voulue && voulue.indexOf(racine) === 0 ? voulue : racine);
  }
})();
