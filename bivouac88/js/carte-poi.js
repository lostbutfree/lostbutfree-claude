/* Script de carte-poi.html (sorti de la page le 11/12/2026 pour être chargé en « defer » : la page s'affiche sans attendre Leaflet). */
(function () {
  const DOSSIER = 'poi/';
  const SANS_TYPE = '(Sans type)';
  // Catégories du classeur ramenées à leur grande sœur (doublons, types
  // OpenStreetMap combinés), types sans intérêt pour le voyage écartés,
  // et seuil sous lequel une catégorie part dans « Divers ».
  const ALIAS = {
    "🏠 Hôtel / chambre d'hôtes": "🏠 Chambre d'hôtes",
    '🍽️ Bar-restaurant': '🍽️ Restaurant',
    'camp_site;caravan_site;chalet': '⛺ Camping',
    'viewpoint;information': '👁️ Point de vue'
  };
  const HORS_SUJET = { 'music_school': 1, '🚗 Auto-école': 1 };
  const SEUIL = 5;
  const DIVERS = '🧭 Divers';

  const carte = L.map('carte', { preferCanvas: true });
  const fond = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  }).addTo(carte);
  L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(carte);

  const cadre = document.getElementById('cadre');
  // Recalcule la carte à chaque changement de taille (rotation, redimensionnement, plein écran, barre d'adresse...)
if (window.ResizeObserver) {
new ResizeObserver(function () { carte.invalidateSize(); }).observe(cadre);
}
  const etat = document.getElementById('etat');
  const statut = document.getElementById('statut');
  const liste = document.getElementById('liste');
  const couche = L.markerClusterGroup({
    chunkedLoading: true, maxClusterRadius: 20, showCoverageOnHover: false,
    disableClusteringAtZoom: 15
  }).addTo(carte);

  // ----- Panneau flottant : replier/déplier (purement visuel) -----
  (function () {
    var panneau = document.getElementById('panneau');
    var toggle = document.getElementById('panneau-toggle');
    if (!panneau || !toggle) return;
    function majToggle(replie) {
      toggle.setAttribute('aria-expanded', String(!replie));
      toggle.setAttribute('aria-label', replie ? 'Déplier le panneau' : 'Replier le panneau');
    }
    // Sur PC les filtres arrivent ouverts. Sur téléphone ils arrivent
    // repliés en une rangée de catégories qui défile de côté : la carte
    // garde la place, et un tap sur la carte referme le panneau déplié.
    var telephone = window.matchMedia('(max-width: 800px)');
    function replier(replie) {
      if (panneau.classList.contains('replie') === replie) return;
      panneau.classList.toggle('replie', replie);
      majToggle(replie);
      setTimeout(function () { carte.invalidateSize(); }, 320);
    }
    if (telephone.matches) { panneau.classList.add('replie'); majToggle(true); }
    toggle.addEventListener('click', function () {
      replier(!panneau.classList.contains('replie'));
    });
    panneau.querySelector('.panneau-entete').addEventListener('click', function (e) {
      if (telephone.matches && !e.target.closest('#panneau-toggle')) replier(!panneau.classList.contains('replie'));
    });
    carte.on('click', function () { if (telephone.matches) replier(true); });
  })();

let positionUtilisateur = null;
let marqueurPosition = null;
function appliquerPosition(pos) {
  if (marqueurPosition) {
    carte.removeLayer(marqueurPosition);
    marqueurPosition = null;
  }
  positionUtilisateur = pos;
  if (!pos) return;
  marqueurPosition = L.circleMarker([pos.lat, pos.lon], {
    radius: 8,
    color: '#3b82f6',
    fillColor: '#3b82f6',
    fillOpacity: 0.9,
    weight: 2
  }).addTo(carte).bindTooltip('Tu es ici', {
    direction: 'top',
    offset: [0, -8]
  });
}
  const points = [];             // {nom, groupes, lat, lon, id, cat}
  const cats = {};               // nom -> {n, actif, groupe, couleur, emoji, libelle, icone, li, cb}
  let recherche = '';

  function echapper(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function partagerLieu(p, bouton) {
    const url = location.origin + location.pathname + '?id=' + encodeURIComponent(p.id);
    if (navigator.share) {
      navigator.share({ title: p.nom, url: url }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () {
        const texte = bouton.textContent;
        bouton.textContent = 'Lien copié ✓';
        setTimeout(function () { bouton.textContent = texte; }, 2000);
      }).catch(function () {});
    }
  }

  // ----- Plein écran -----
  const BoutonPlein = L.Control.extend({
    options: { position: 'topright' },
    onAdd: function () {
      const b = L.DomUtil.create('button', 'btn-plein');
      b.type = 'button';
      b.textContent = 'Plein écran';
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, 'click', basculerPlein);
      this._b = b;
      return b;
    }
  });
  const boutonPlein = new BoutonPlein().addTo(carte);

  // ----- Vous êtes ici -----
  const BoutonPosition = L.Control.extend({
    options: { position: 'topright' },
    onAdd: function () {
      const b = L.DomUtil.create('button', 'btn-plein');
      b.type = 'button';
      b.textContent = 'Autour de moi';
      b.style.display = '';
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, 'click', function () {
        if (positionUtilisateur) carte.setView([positionUtilisateur.lat, positionUtilisateur.lon], 15);
      });
      this._b = b;
      return b;
    }
  });
  const boutonPosition = new BoutonPosition().addTo(carte);
  // La position n'est plus demandée à l'arrivée : seulement si le visiteur
  // l'a déjà acceptée (sans fenêtre), ou quand il touche « Autour de moi ».
  B88.geo(null, appliquerPosition);
boutonPosition._b.addEventListener('click', function () {
  B88.geo(
    document.getElementById('consentement-gps'),
    function (pos) {
      appliquerPosition(pos);
      if (pos) carte.setView([pos.lat, pos.lon], 15);
    },
    true
  );
});
  function estPlein() {
    return cadre.classList.contains('plein') || document.fullscreenElement === cadre;
  }
  function basculerPlein() {
    if (estPlein()) {
      if (document.fullscreenElement) document.exitFullscreen();
      cadre.classList.remove('plein');
    } else if (cadre.requestFullscreen) {
      cadre.requestFullscreen().catch(function () { cadre.classList.add('plein'); });
    } else {
      cadre.classList.add('plein');
    }
    majBouton();
  }
  function majBouton() {
    setTimeout(function () {
      boutonPlein._b.textContent = estPlein() ? 'Quitter le plein écran' : 'Plein écran';
      carte.invalidateSize();
    }, 150);
  }
  document.addEventListener('fullscreenchange', majBouton);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && cadre.classList.contains('plein')) basculerPlein();
  });

  // ----- Catégories -----
  function construireCategories() {
    const noms = Object.keys(cats);
const TEINTES = {
  'Courses et nourriture': 28, 'Carburant': 50, 'Eau et sanitaires': 210,
  'Santé et argent': 355, 'Vélo': 175, 'Pause et plein air': 130,
  'Hébergement': 275, 'Patrimoine': 320,
  'Découverte': 90, 'Information': 240, 'Services pratiques': 20
};
    noms.forEach(function (n) {
      const m = n.match(/^(\p{Extended_Pictographic}\S*)\s+(.+)$/u);
      cats[n].emoji = m ? m[1] : '•';
      cats[n].libelle = m ? m[2] : n;
    });
    noms.sort(function (a, b) {
      return cats[b].n - cats[a].n || cats[a].libelle.localeCompare(cats[b].libelle, 'fr');
    });
    const parGroupe = {};
    noms.forEach(function (n) { (parGroupe[cats[n].groupe || ''] = parGroupe[cats[n].groupe || ''] || []).push(n); });
    Object.keys(parGroupe).forEach(function (g, gi) {
      const membres = parGroupe[g], k = membres.length;
      const h = g in TEINTES ? TEINTES[g] : (gi * 137.5) % 360;
      membres.forEach(function (n, j) {
        const clarte = k === 1 ? 50 : 38 + 26 * j / (k - 1);
        const teinte = h + (j - (k - 1) / 2) * 8;
        cats[n].couleur = 'hsl(' + Math.round((teinte + 360) % 360) + ',75%,' + Math.round(clarte) + '%)';
      });
    });
    noms.forEach(function (nom) {
      const c = cats[nom];
      const html = '<span class="pin" style="background:' + c.couleur + '">' + echapper(c.emoji) + '</span>';
      c.icone = L.divIcon({ html: html, className: 'pin-wrap', iconSize: [24, 24], iconAnchor: [12, 12], popupAnchor: [0, -12] });
      const li = document.createElement('li');
      const label = document.createElement('label');
      label.style.setProperty('--teinte', c.couleur); // habillage visuel uniquement : la puce chip prend la teinte de sa catégorie
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = c.actif;
      cb.addEventListener('change', function () { c.actif = cb.checked; actualiser(); });
      const pastille = document.createElement('span');
      pastille.className = 'pin';
      pastille.style.background = c.couleur;
      pastille.textContent = c.emoji;
      const libelle = document.createElement('span');
      libelle.className = 'nom-cat';
      libelle.textContent = c.libelle;
      libelle.title = nom;
      const nb = document.createElement('span');
      nb.className = 'nb-cat';
      nb.textContent = c.n.toLocaleString('fr-FR');
      label.append(cb, pastille, libelle, nb);
      li.appendChild(label);
      liste.appendChild(li);
      c.li = li;
      c.cb = cb;
    });
    document.getElementById('titre-liste').textContent = noms.length;
  }

  var modeAz = 'az';
var triManuel = false;
var modeNb = 'nb';
function trierListe() {
  if (!Object.keys(cats).length) return;
  Object.keys(cats).sort(function (a, b) {
    if (modeAz === 'az') return cats[a].libelle.localeCompare(cats[b].libelle, 'fr');
    if (modeAz === 'za') return cats[b].libelle.localeCompare(cats[a].libelle, 'fr');
    if (modeNb === 'nb') return cats[b].n - cats[a].n;
    return cats[a].n - cats[b].n;
  }).forEach(function (n) { liste.appendChild(cats[n].li); });
}
document.getElementById('tri-az').addEventListener('click', function () {
  modeAz = modeAz === 'az' ? 'za' : 'az';
  triManuel = true;
  modeNb = 'nb';
  this.textContent = modeAz === 'az' ? 'A → Z' : 'Z → A';
  trierListe();
});
document.getElementById('tri-nb').addEventListener('click', function () {
  modeNb = modeNb === 'nb' ? 'bn' : 'nb';
  triManuel = true;
  modeAz = '';
  this.textContent = modeNb === 'nb' ? '9 → 1' : '1 → 9';
  trierListe();
});

  function categoriesAffichees() {
    return Object.keys(cats).filter(function (n) { return cats[n].li.style.display !== 'none'; });
  }

  var champRecherche = document.getElementById('rech-lieu');
  var btnEffacer = document.getElementById('effacer-recherche');
  var minuteurRecherche = null;
  function majBoutonEffacer() {
    btnEffacer.style.display = champRecherche.value ? '' : 'none';
  }
  champRecherche.addEventListener('input', function (e) {
    var valeur = e.target.value;
    majBoutonEffacer();
    clearTimeout(minuteurRecherche);
    minuteurRecherche = setTimeout(function () {
      recherche = valeur.trim().toLowerCase();
      actualiser();
    }, 180);
  });
  btnEffacer.addEventListener('click', function () {
    champRecherche.value = '';
    recherche = '';
    majBoutonEffacer();
    clearTimeout(minuteurRecherche);
    actualiser();
    champRecherche.focus();
  });
  function cocherTout(valeur) {
    categoriesAffichees().forEach(function (n) { cats[n].actif = valeur; cats[n].cb.checked = valeur; });
    actualiser();
  }
  var toutCoche = false;
document.getElementById('tout-toggle').addEventListener('click', function () {
  toutCoche = !toutCoche;
  this.textContent = toutCoche ? 'Tout masquer' : 'Tout afficher';
  cocherTout(toutCoche);
});

  // ----- Affichage des points -----
  function actualiser() {
    if (!points.length) return;
    const retenus = points.filter(function (p) {
      return cats[p.cat].actif && (!recherche || p.nom.toLowerCase().indexOf(recherche) !== -1);
    });
    document.getElementById('aucun-resultat').style.display = (recherche && !retenus.length) ? '' : 'none';
    couche.clearLayers();
    couche.addLayers(retenus.map(function (p) {
      if (!p.m) {
        p.m = L.marker([p.lat, p.lon], { icon: cats[p.cat].icone });
        p.m.bindPopup(function () {
          const c = cats[p.cat];
          const boite = document.createElement('div');

          const tete = document.createElement('div');
          tete.className = 'popup-tete';
          const puce = document.createElement('span');
          puce.className = 'popup-puce';
          puce.style.background = c.couleur;
          puce.textContent = c.emoji;
          const nom = document.createElement('div');
          nom.className = 'popup-nom';
          nom.textContent = p.nom;
          tete.append(puce, nom);
          boite.appendChild(tete);

          const ligneCat = document.createElement('div');
          ligneCat.className = 'popup-ligne';
          ligneCat.textContent = p.type || p.cat;
          boite.appendChild(ligneCat);

          if (p.groupes) {
            const g = document.createElement('div');
            g.className = 'popup-ligne';
            g.textContent = p.groupes;
            boite.appendChild(g);
          }

          const actions = document.createElement('div');
          actions.className = 'popup-actions';
          const aller = document.createElement('a');
          aller.className = 'popup-go';
          aller.textContent = 'Y aller';
          aller.href = 'https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lon;
          aller.target = '_blank';
          aller.rel = 'noopener';
          actions.appendChild(aller);
          const partager = document.createElement('button');
          partager.type = 'button';
          partager.className = 'popup-go secondaire';
          partager.textContent = 'Partager';
          partager.addEventListener('click', function () { partagerLieu(p, partager); });
          actions.appendChild(partager);
          boite.appendChild(actions);

          const id = document.createElement('div');
          id.className = 'popup-ligne popup-id';
          id.textContent = 'ID ' + p.id;
          boite.appendChild(id);

          return boite;
        });
      }
      return p.m;
    }));
    etat.textContent = retenus.length
      ? retenus.length.toLocaleString('fr-FR') + ' lieu(x) sélectionné(s)'
      : 'Choisis une catégorie dans les filtres';
    // Compteur du panneau, purement un reflet de ce qui est déjà affiché
    var compteurEl = document.getElementById('compteur-panneau');
    if (compteurEl) {
      compteurEl.innerHTML = '<b>' + retenus.length.toLocaleString('fr-FR') + '</b> / ' + points.length.toLocaleString('fr-FR') + ' lieux';
    }
    var pisteEl = document.getElementById('piste-filtre-barre');
    if (pisteEl) {
      pisteEl.style.width = (points.length ? Math.round(retenus.length / points.length * 100) : 0) + '%';
    }
  }

  // ----- Chargement -----
  // 11/12/2026 : avant, les 95 carrés (7,6 Mo, ~86 000 lieux) partaient tous
  // d'un coup dès l'ouverture, avant même l'affichage de la page (50 s sur
  // téléphone dans Lighthouse), et on essayait de les ranger dans le
  // localStorage (limite ~5 Mo : échec à chaque visite). Maintenant :
  // - la page s'affiche d'abord, le chargement démarre juste après ;
  // - les carrés arrivent du plus proche au plus loin du centre de la carte,
  //   6 à la fois, et la liste se remplit au fur et à mesure ;
  // - la copie hors ligne est gardée par le service worker (sw.js), pas par
  //   le localStorage.
  try { localStorage.removeItem('b88-poi-v1'); } catch (e) {}
  var lignesRecues = [];
  var totalCarres = 0, carresFaits = 0, echecs = 0;
  var minuteurRendu = null, dernierRendu = 0;
  var lienProfondFait = !new URLSearchParams(location.search).get('id');

  function rendre(fini) {
    minuteurRendu = null;
    dernierRendu = Date.now();
    // On garde les catégories déjà cochées par le visiteur
    const dejaChoisies = {};
    Object.keys(cats).forEach(function (k) { if (cats[k].actif) dejaChoisies[k] = 1; delete cats[k]; });
    points.length = 0;
    liste.innerHTML = '';
    // 1er passage : types rangés (alias, hors sujet écartés) et comptés
    const comptes = {};
    const tries = [];
    lignesRecues.forEach(function (l) {
      var type = String(l[2] == null ? '' : l[2]).trim() || SANS_TYPE;
      if (ALIAS[type]) type = ALIAS[type];
      if (HORS_SUJET[type]) return;
      comptes[type] = (comptes[type] || 0) + 1;
      tries.push([l, type]);
    });
    // 2e passage : une catégorie de moins de SEUIL lieux, ou un type brut
    // d'OpenStreetMap (sans emoji), part dans « Divers » au lieu d'avoir
    // son propre filtre à 1 ou 2 lieux.
    tries.forEach(function (t) {
      var l = t[0], type = t[1], groupe = String(l[1] == null ? '' : l[1]);
      var cat = type;
      if (comptes[type] < SEUIL || !/^\p{Extended_Pictographic}/u.test(type)) { cat = DIVERS; groupe = 'Divers'; }
      if (!cats[cat]) cats[cat] = { n: 0, actif: !!dejaChoisies[cat], groupe: groupe };
      cats[cat].n++;
      points.push({ nom: String(l[0] == null ? '' : l[0]), groupes: l[1], lat: l[3], lon: l[4], id: l[5], cat: cat, type: type });
    });
    construireCategories();
    if (triManuel) trierListe();
    statut.textContent = fini
      ? points.length.toLocaleString('fr-FR') + ' lieux dans ' + Object.keys(cats).length + ' catégories' +
        (echecs ? ' · ' + echecs + ' carré(s) non chargé(s)' : '')
      : 'Chargement : ' + carresFaits + ' / ' + totalCarres + ' carrés · ' + points.length.toLocaleString('fr-FR') + ' lieux';
    if (!lienProfondFait && appliquerLienProfond()) { lienProfondFait = true; return; }
    if (!points.length) {
      couche.clearLayers();
      etat.textContent = 'Chargement des lieux…';
      return;
    }
    actualiser();
  }
  function demanderRendu(fini) {
    if (fini) { clearTimeout(minuteurRendu); rendre(true); return; }
    if (minuteurRendu) return;
    // Pas plus d'un redessin toutes les ~0,8 s pendant le chargement
    minuteurRendu = setTimeout(function () { rendre(false); }, Math.max(150, 800 - (Date.now() - dernierRendu)));
  }

  function chargerCarres(carres) {
    totalCarres = carres.length;
    var centre = carte.getCenter();
    var file = carres.slice().sort(function (a, b) {
      function d(c) { var dy = c.lat + 0.25 - centre.lat, dx = (c.lon + 0.25 - centre.lng) * Math.cos(centre.lat * Math.PI / 180); return dx * dx + dy * dy; }
      return d(a) - d(b);
    });
    function suivant() {
      var c = file.shift();
      if (!c) return;
      fetch(DOSSIER + c.id + '.json')
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (lignes) { if (Array.isArray(lignes)) for (var k = 0; k < lignes.length; k++) lignesRecues.push(lignes[k]); })
        .catch(function () { echecs++; })
        .then(function () {
          carresFaits++;
          demanderRendu(carresFaits === totalCarres);
          suivant();
        });
    }
    for (var i = 0; i < 6; i++) suivant();
  }

  // carres.json est petit : on cadre la carte tout de suite, les lieux
  // eux-mêmes ne partent qu'après l'affichage de la page.
  var carresPromesse = fetch(DOSSIER + 'carres.json')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (carres) { if (!carres.length) throw new Error('vide'); return carres; });
  carresPromesse.then(function (carres) {
    var sud = Math.min.apply(null, carres.map(function (c) { return c.lat; }));
    var nord = Math.max.apply(null, carres.map(function (c) { return c.lat + 0.5; }));
    var ouest = Math.min.apply(null, carres.map(function (c) { return c.lon; }));
    var est = Math.max.apply(null, carres.map(function (c) { return c.lon + 0.5; }));
    carte.fitBounds([[sud, ouest], [nord, est]]);
  }).catch(function () {
    carte.setView([46.5, 2.5], 6);
    statut.textContent = 'Impossible de lire poi/carres.json';
    etat.textContent = 'Données indisponibles';
  });
  function demarrer() {
    carresPromesse.then(function (carres) {
      statut.textContent = 'Chargement des lieux…';
      chargerCarres(carres);
    }).catch(function () {});
  }
  // On attend la page ET le fond de carte : les 95 fichiers de lieux ne
  // doivent pas ralentir les premières tuiles (c'est elles que le visiteur
  // regarde, et que Lighthouse compte comme « Affichage »). Au plus 4 s
  // d'attente pour les tuiles (hors ligne, elles n'arrivent jamais).
  function apresAffichage(fn) {
    var page = new Promise(function (ok) {
      if (document.readyState === 'complete') ok(); else window.addEventListener('load', ok, { once: true });
    });
    var tuiles = new Promise(function (ok) { fond.once('load', ok); setTimeout(ok, 4000); });
    Promise.all([page, tuiles]).then(function () {
      (window.requestIdleCallback || setTimeout)(fn, { timeout: 1500 });
    });
  }
  apresAffichage(demarrer);

function appliquerLienProfond() {
  const idCible = new URLSearchParams(location.search).get('id');
  if (!idCible) return false;
  const cible = points.find(function (p) { return String(p.id) === idCible; });
  if (!cible) return false;
  Object.keys(cats).forEach(function (n) {
    cats[n].actif = (n === cible.cat);
    cats[n].cb.checked = (n === cible.cat);
  });
  actualiser();
  carte.setView([cible.lat, cible.lon], 17);
  if (cible.m) cible.m.openPopup();
  return true;
}
})();
