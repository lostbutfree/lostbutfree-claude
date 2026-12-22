/* Météo-pêche · « Mes prises » : carnet de pêche perso (compte Lost but Free, étape 4).
   (Pas « Carnet » : ce nom est celui du carnet de route de Tito dans le menu.)
   Sans compte : rien ne change, sauf une petite phrase sous « Poissons du mois »,
   qui ne revient plus une fois fermée.
   Avec un compte : un onglet « Mes prises » pour noter ses prises (espèce, taille, poids, date, lieu,
   photo, note). Tout est chiffré sur l'appareil (compte/perso.js) : personne d'autre ne peut le lire.
   La position n'est ajoutée que si on coche la case, et elle reste dans le carnet chiffré. */
(function () {
  'use strict';
  var ASTUCE = 'lbf:astuce_carnet', ESPACE = '../../espace/';
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var connecte = !!(window.LBFPerso && LBFPerso.connecte());
  var onglet = document.querySelector('.onglets button[data-tab="carnet"]'), tab = $('tab-carnet');
  if (!onglet || !tab) return;

  // ----- Sans compte : la petite phrase, une seule fois -----
  if (!connecte) {
    if (lire(ASTUCE) === '0') return;
    var ou = $('poissons-mois');
    if (!ou) return;
    var ligne = el('p', 'astuce-carnet');
    var a = el('a', null, 'Garde tes prises dans ton espace perso'); a.href = ESPACE;
    var x = el('button', 'astuce-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Ne plus proposer');
    x.addEventListener('click', function () { try { localStorage.setItem(ASTUCE, '0'); } catch (e) {} ligne.remove(); });
    ligne.append(a, x);
    ou.parentNode.insertBefore(ligne, ou.nextSibling);
    return;
  }

  // ----- Avec un compte -----
  onglet.hidden = false;
  var carnet = LBFPerso.boite('carnet');
  var especes = [];
  // même nom écrit autrement (accents, majuscules, espaces) = même poisson : on range sous le nom de la liste
  function cle(n) { return String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  // nom exact ; sinon « perche » = « Perche commune » ; sinon un seul nom qui commence pareil
  function especeConnue(n) {
    var k = cle(n), i, debut = [];
    if (!k) return null;
    for (i = 0; i < especes.length; i++) if (cle(especes[i]) === k) return especes[i];
    for (i = 0; i < especes.length; i++) if (cle(especes[i]) === k + ' commune') return especes[i];
    for (i = 0; i < especes.length; i++) if (cle(especes[i]).indexOf(k + ' ') === 0) debut.push(especes[i]);
    return debut.length === 1 ? debut[0] : null;
  }
  // poids saisi en kg (virgule acceptée), gardé en grammes comme avant
  function kgVersG(v) { v = String(v || '').replace(',', '.').trim(); if (!v) return null; var n = parseFloat(v); return isFinite(n) && n > 0 ? Math.round(n * 1000) : NaN; }
  fetch('poissons.json').then(function (r) { return r.json(); }).then(function (d) {
    especes = (d.especes || []).map(function (e) { return e[0]; }).sort(function (a, b) { return a.localeCompare(b, 'fr'); });
    var dl = $('carnet-especes');
    if (dl) especes.forEach(function (n) { var o = el('option'); o.value = n; dl.appendChild(o); });
  }).catch(function () {});

  tab.innerHTML = '';
  var bloc = el('section', 'carte-bloc carnet');
  var tete = el('div', 'carnet-tete');
  var titre = el('h2', 'bloc', 'Mes prises');
  var compte = el('span', 'carnet-compte');
  titre.appendChild(compte);
  var ajouter = el('button', 'carnet-btn', '+ Noter une prise'); ajouter.type = 'button';
  tete.append(titre, ajouter);
  var zoneForm = el('div');
  var resume = el('p', 'carnet-resume');
  var liste = el('ul', 'carnet-liste');
  var vide = el('p', 'carnet-vide', 'Aucune prise pour l\u2019instant. Tes prises sont privées : personne d\u2019autre ne les voit.');
  var dl = el('datalist'); dl.id = 'carnet-especes';
  bloc.append(tete, zoneForm, resume, liste, vide, dl);
  tab.appendChild(bloc);
  ajouter.addEventListener('click', function () { formulaire({}); });

  function aujourdhui() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function dateFr(s) { if (!s) return ''; var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function mesure(x) {
    var m = [];
    if (x.taille) m.push(x.taille + ' cm');
    if (x.poids) m.push(x.poids >= 1000 ? (x.poids / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' kg' : x.poids + ' g');
    return m.join(' · ');
  }

  // photo : réduite sur l'appareil (1024 px), puis chiffrée à part
  function reduire(fichier) {
    return new Promise(function (ok, ko) {
      var img = new Image(), url = URL.createObjectURL(fichier);
      img.onload = function () {
        var r = Math.min(1, 1024 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('image illisible')); };
      img.src = url;
    });
  }
  var photos = {};
  function photo(id) {
    return photos[id] || (photos[id] = LBFPerso.lirePiece(id).then(function (o) { return o.d; }).catch(function (e) { delete photos[id]; throw e; }));
  }

  function formulaire(x) {
    zoneForm.innerHTML = '';
    ajouter.hidden = true;
    var f = el('form', 'carnet-form');
    function champ(label, input, large) {
      var l = el('label', large ? 'large' : null); l.append(el('span', null, label), input); f.appendChild(l); return input;
    }
    var esp = el('input'); esp.type = 'text'; esp.setAttribute('list', 'carnet-especes'); esp.required = true; esp.maxLength = 60; esp.value = x.espece || ''; esp.placeholder = 'Choisis dans la liste : brochet, perche…'; esp.autocomplete = 'off';
    champ('Poisson', esp, true);
    var taille = el('input'); taille.type = 'number'; taille.min = 1; taille.max = 400; taille.step = 'any'; taille.inputMode = 'decimal'; taille.value = x.taille || '';
    champ('Taille (cm)', taille);
    var poids = el('input'); poids.type = 'text'; poids.inputMode = 'decimal'; poids.maxLength = 8; poids.placeholder = '1,5';
    poids.value = x.poids ? (x.poids / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 3 }) : '';
    champ('Poids (kg)', poids);
    var date = el('input'); date.type = 'date'; date.value = x.date || aujourdhui(); date.max = aujourdhui();
    champ('Date', date);
    var lieu = el('input'); lieu.type = 'text'; lieu.maxLength = 80; lieu.value = x.lieu || ''; lieu.placeholder = 'Étang, rivière…';
    champ('Lieu', lieu);
    var ici = el('input'); ici.type = 'checkbox'; ici.checked = !!x.lat;
    var lIci = el('label', 'large case'); lIci.append(ici, el('span', null, x.lat ? 'Position gardée (privée)' : 'Ajouter ma position (privée)'));
    f.appendChild(lIci);
    var fichier = el('input'); fichier.type = 'file'; fichier.accept = 'image/*';
    var apercu = el('img', 'carnet-apercu'); apercu.alt = ''; apercu.hidden = true;
    var lPhoto = champ('Photo', fichier, true); lPhoto.parentNode.appendChild(apercu);
    var photoActuelle = x.photo || null, nouvellePhoto = null, enleverPhoto = false;
    if (photoActuelle) photo(photoActuelle).then(function (d) { apercu.src = d; apercu.hidden = false; }).catch(function () {});
    fichier.addEventListener('change', function () {
      if (!fichier.files[0]) return;
      reduire(fichier.files[0]).then(function (d) { nouvellePhoto = d; apercu.src = d; apercu.hidden = false; }).catch(function () {});
    });
    var note = el('textarea'); note.rows = 3; note.maxLength = 1000; note.value = x.note || ''; note.placeholder = 'Leurre, météo, astuce…';
    champ('Note', note, true);
    var actions = el('div', 'carnet-actions large');
    var ok = el('button', 'carnet-btn', 'Enregistrer'); ok.type = 'submit';
    var annuler = el('button', 'carnet-btn secondaire', 'Annuler'); annuler.type = 'button';
    annuler.addEventListener('click', fermer);
    actions.append(ok, annuler);
    if (x.id) {
      var sup = el('button', 'carnet-btn secondaire', 'Supprimer'); sup.type = 'button';
      sup.addEventListener('click', function () {
        if (sup.dataset.sur !== '1') { sup.dataset.sur = '1'; sup.textContent = 'Sûr ?'; return; }
        if (x.photo) LBFPerso.oublierPiece(x.photo);
        carnet.retirer(x.id); fermer();
      });
      actions.appendChild(sup);
    }
    var msg = el('p', 'carnet-msg');
    f.append(actions, msg);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var nom = esp.value.trim();
      if (especes.length) {
        nom = especeConnue(nom);
        if (!nom) { msg.textContent = 'Choisis le poisson dans la liste proposée (tape les premières lettres).'; esp.focus(); return; }
      }
      var g = kgVersG(poids.value);
      if (Number.isNaN(g) || g > 200000) { msg.textContent = 'Poids en kilos, par exemple 1,5.'; poids.focus(); return; }
      ok.disabled = true;
      var y = Object.assign({}, x, {
        espece: nom, taille: taille.value ? +taille.value : null, poids: g,
        date: date.value || aujourdhui(), lieu: lieu.value.trim(), note: note.value.trim()
      });
      var etapes = Promise.resolve();
      if (ici.checked && !x.lat) {
        etapes = etapes.then(function () {
          return new Promise(function (ok2) {
            if (!navigator.geolocation) return ok2();
            navigator.geolocation.getCurrentPosition(function (p) {
              y.lat = +p.coords.latitude.toFixed(5); y.lon = +p.coords.longitude.toFixed(5); ok2();
            }, function () { ok2(); }, { timeout: 10000, maximumAge: 300000 });
          });
        });
      } else if (!ici.checked) { delete y.lat; delete y.lon; }
      if (nouvellePhoto) {
        etapes = etapes.then(function () { return LBFPerso.poserPiece({ d: nouvellePhoto }); }).then(function (id) {
          if (x.photo) LBFPerso.oublierPiece(x.photo);
          y.photo = id;
        });
      }
      etapes.then(function () { carnet.mettre(y); fermer(); }).catch(function (er) {
        ok.disabled = false; msg.textContent = 'Pas pu enregistrer : ' + (er && er.message || er);
      });
    });
    zoneForm.appendChild(f);
    esp.focus();
  }
  function fermer() { zoneForm.innerHTML = ''; ajouter.hidden = false; }

  function dessiner() {
    var tout = carnet.items().sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.t || 0) - (a.t || 0); });
    compte.textContent = tout.length ? tout.length + ' prise' + (tout.length > 1 ? 's' : '') : '';
    vide.hidden = !!tout.length;
    var grand = tout.filter(function (x) { return x.taille; }).sort(function (a, b) { return b.taille - a.taille; })[0];
    resume.textContent = grand ? 'Plus belle prise : ' + grand.espece + ', ' + grand.taille + ' cm (' + dateFr(grand.date) + ')' : '';
    resume.hidden = !grand;
    liste.innerHTML = '';
    tout.forEach(function (x) {
      var li = el('li');
      var b = el('button', 'carnet-prise'); b.type = 'button';
      var vignette = el('span', 'carnet-vignette', '🐟');
      if (x.photo) photo(x.photo).then(function (d) { vignette.textContent = ''; vignette.style.backgroundImage = 'url(' + d + ')'; }).catch(function () {});
      var txt = el('span', 'carnet-txt');
      txt.append(el('b', null, x.espece), el('small', null, [mesure(x), dateFr(x.date), x.lieu].filter(Boolean).join(' · ')));
      if (x.note) txt.appendChild(el('small', 'carnet-note', x.note));
      b.append(vignette, txt);
      b.addEventListener('click', function () { formulaire(x); window.scrollTo({ top: bloc.getBoundingClientRect().top + window.pageYOffset - 140, behavior: 'smooth' }); });
      li.appendChild(b);
      liste.appendChild(li);
    });
  }
  if (location.hash === '#prises' || location.hash === '#carnet') setTimeout(function () { onglet.click(); }, 0);   // lien depuis Mon espace
  carnet.ecouter(dessiner);
  dessiner();
  carnet.pret.then(function () { if (!carnet.ok) { vide.textContent = 'Reconnecte-toi dans Mon espace pour retrouver tes prises.'; } dessiner(); });
})();
