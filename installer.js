/* « Installer » : une seule fenêtre pour les cinq applis, la même partout.
   Chargée au premier appui (theme.js pour le site, app_template.html pour Lost in Frames).
   Le navigateur ne sait installer que l'appli de la page ouverte : les autres lignes mènent à leur page (…#installer).
   Ordre voulu : Lost but Free contient les adresses des autres ; installé en premier, Chrome ne propose plus les autres. */
(function () {
  'use strict';
  var BASE = new URL('./', document.currentScript.src).href;
  var APPLIS = [['Bivouac88', 'bivouac88/', 'images/icon-192.png', 'bivouac88/resume.html'], ['Lost in Waves', 'radio/', 'radio/icone-192.png'], ['Lost in Frames', 'lost-in-frames/', 'images/lost-in-frames-240.webp'],
    ['Lost in Sauce', 'popote/', 'popote/icone-192.png'], ['Lost but Free', '', 'images/lbf-icon-192.png']];
  var chemin = location.href.slice(BASE.length), boite = null, pret = false;
  var ici = APPLIS.filter(function (a) { return chemin.indexOf(a[1]) === 0; })[0];
  var FAITES = 'lbf-installees:' + new URL(BASE).pathname;
  function faites() { try { return JSON.parse(localStorage.getItem(FAITES)) || []; } catch (e) { return []; } }
  function noter() { var l = faites(); if (l.indexOf(ici[1]) < 0) l.push(ici[1]); try { localStorage.setItem(FAITES, JSON.stringify(l)); } catch (e) { /* tant pis : la coche ne suivra pas */ } }
  function el(nom, classe, texte) { var e = document.createElement(nom); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; }

  function dessiner() {
    var cadre = window.top !== window, invite = !cadre && window.lbfInvite, ok = faites(), dansAppli = matchMedia('(display-mode: standalone)').matches;
    var suivante = APPLIS.filter(function (a) { return a !== ici && ok.indexOf(a[1]) < 0; })[0];
    boite.textContent = '';
    var h = el('h2', '', 'Installer les applis'); h.id = 'installer-titre'; boite.appendChild(h);
    APPLIS.forEach(function (a) {
      var l = el('div', 'ap' + (a === ici ? ' ici' : '')), i = el('img'), b = el('b', '', a[0]), va;
      i.src = BASE + a[2]; i.alt = ''; l.appendChild(i); l.appendChild(b);
      if (ok.indexOf(a[1]) >= 0) b.appendChild(el('small', '', 'Installée ✓'));
      else if (a === ici && !cadre) {
        if (invite) {
          va = el('button', 'va or', 'Installer'); va.type = 'button';
          va.onclick = function () {
            var x = window.lbfInvite; window.lbfInvite = null; if (!x) return dessiner();
            x.prompt(); x.userChoice.then(function (r) { if (r && r.outcome === 'accepted') noter(); dessiner(); }, dessiner);
          };
          l.appendChild(va);
        } else b.appendChild(el('small', '', dansAppli ? 'Ouverte en ce moment' : !pret ? 'Un instant…' : 'Pas proposée ici, ou déjà installée'));
      } else if (!dansAppli) {
        va = el('a', 'va' + (a === suivante && !invite ? ' or' : ''), 'Y aller'); va.href = BASE + (a[3] || a[1]) + '#installer'; if (cadre) va.target = '_top';
        va.setAttribute('aria-label', 'Aller installer ' + a[0]); l.appendChild(va);
      }
      boite.appendChild(l);
    });
    boite.appendChild(el('p', '', dansAppli ? 'Pour installer les autres, ouvre ' + location.host + ' dans Chrome.'
      : 'Garde Lost but Free pour la fin : une fois installée, Chrome ne propose plus les autres. Elle l’est déjà ? Retire-la, installe les autres, puis remets-la.'));
    var f = el('button', 'va fin', 'Fermer'); f.type = 'button'; f.onclick = function () { boite.close(); }; boite.appendChild(f);
  }
  function ouvrir() {
    if (!boite) {
      var css = el('link'); css.rel = 'stylesheet'; css.href = BASE + 'installer.css'; document.head.appendChild(css);
      boite = el('dialog', 'installer'); boite.setAttribute('aria-labelledby', 'installer-titre');
      boite.addEventListener('click', function (e) { if (e.target === boite) boite.close(); });
      document.body.appendChild(boite);
    }
    dessiner(); if (!boite.open) boite.showModal();
    if (!pret) setTimeout(function () { pret = true; if (boite.open) dessiner(); }, 6000);   // le temps que Chrome propose l'installation
  }
  window.addEventListener('beforeinstallprompt', function () { setTimeout(function () { if (boite && boite.open) dessiner(); }, 0); });
  window.addEventListener('appinstalled', function () { window.lbfInvite = null; if (ici) noter(); if (boite && boite.open) dessiner(); });
  window.LBFInstaller = { ouvrir: ouvrir };
})();
