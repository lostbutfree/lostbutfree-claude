/* Script de carte-poi.html (sorti de la page le 11/12/2026 pour être chargé en « defer » : la page s'affiche sans attendre Leaflet). */
(function () {
  const DOSSIER = 'poi/';
  const SANS_TYPE = '(Sans type)';

  const carte = L.map('carte', { preferCanvas: true });
  const fond = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
  }).addTo(carte);
  L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(carte);

  window.B88Carte = carte;   // pour « Mes spots » (js/mes-spots.js)
  const cadre = document.getElementById('cadre');
  // Recalcule la carte à chaque changement de taille (rotation, redimensionnement, plein écran, barre d'adresse...)
if (window.ResizeObserver) {
new ResizeObserver(function () { carte.invalidateSize(); }).observe(cadre);
}
  const etat = document.getElementById('etat');
  const statut = document.getElementById('statut');
  const liste = document.getElementById('liste');
  const telephone = window.matchMedia('(max-width: 800px)');

  // ----- Panneau flottant : replier/déplier (purement visuel) -----
  (function () {
    var panneau = document.getElementById('panneau');
    var toggle = document.getElementById('panneau-toggle');
    if (!panneau || !toggle) return;
    function majToggle(replie) {
      toggle.setAttribute('aria-expanded', String(!replie));
      toggle.setAttribute('aria-label', replie ? 'Déplier le panneau' : 'Replier le panneau');
    }
    // Sur PC les filtres arrivent ouverts, posés sur la carte. Sur téléphone
    // (24/12/2026) ils ne sont plus devant la carte : une barre d'une ligne
    // au-dessus, et une feuille qui monte du bas quand on touche « Filtres ».
    function replier(replie) {
      if (panneau.classList.contains('replie') === replie) return;
      panneau.classList.toggle('replie', replie);
      majToggle(replie);
      if (telephone.matches && replie) liste.scrollLeft = 0;
    }
    if (telephone.matches) { panneau.classList.add('replie'); majToggle(true); }
    toggle.addEventListener('click', function () {
      replier(!panneau.classList.contains('replie'));
    });
    panneau.querySelector('.panneau-entete').addEventListener('click', function (e) {
      if (telephone.matches && !e.target.closest('#panneau-toggle')) replier(!panneau.classList.contains('replie'));
    });
    document.getElementById('voir-carte').addEventListener('click', function () { replier(true); });
    // Feuille ouverte : toucher à côté, ou Échap, la referme (sans rien déclencher dessous)
    document.addEventListener('click', function (e) {
      if (!telephone.matches || panneau.classList.contains('replie') || panneau.contains(e.target)) return;
      e.preventDefault(); e.stopPropagation();
      replier(true);
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && telephone.matches) replier(true); });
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
  // Un marqueur, pas un cercle : il reste au-dessus des spots
  marqueurPosition = L.marker([pos.lat, pos.lon], {
    icon: L.divIcon({ className: 'ma-position', iconSize: [20, 20] }), zIndexOffset: 100000, keyboard: false
  }).addTo(carte).bindTooltip('Tu es ici', { direction: 'top', offset: [0, -8] });
}
  // Un « lieu » (p) : {nom, groupes, lat, lon, id, cat}, fabriqué seulement quand on en ouvre un.
  const cats = {};               // nom -> {n, rang, actif, groupe, couleur, emoji, libelle, icone, li, cb}
  const nomsCats = [];           // rang -> nom (les lieux ne gardent que le rang)
  let recherche = '';

  function echapper(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function partagerLieu(p, bouton) {
    const url = location.origin + location.pathname + '?id=' + encodeURIComponent(p.id) + (p.carre ? '&carre=' + encodeURIComponent(p.carre) : '');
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

  // Boutons posés sur la carte : icône seule sur téléphone, texte sur ordinateur
  const IC_PLEIN = '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>';
  const IC_POSITION = '<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>';
  function habiller(b, icone, texte) {
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icone + '</svg><span></span>';
    b.lastChild.textContent = texte;
    b.title = texte;
    b.setAttribute('aria-label', texte);
  }

  // ----- Plein écran -----
  const BoutonPlein = L.Control.extend({
    options: { position: 'topright' },
    onAdd: function () {
      const b = L.DomUtil.create('button', 'btn-plein');
      b.type = 'button';
      habiller(b, IC_PLEIN, 'Plein écran');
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
      habiller(b, IC_POSITION, 'Autour de moi');
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, 'click', allerAMoi);
      this._b = b;
      return b;
    }
  });
  const boutonPosition = new BoutonPosition().addTo(carte);
  // La position n'est pas demandée à l'arrivée : seulement si le visiteur
  // l'a déjà acceptée (sans fenêtre), ou quand il touche « Autour de moi ».
  B88.geo(null, function (pos) { if (pos) appliquerPosition(pos); }, false, true);
  let minuteurPosition = null;
  function messagePosition(texte, duree) {
    clearTimeout(minuteurPosition);
    habiller(boutonPosition._b, IC_POSITION, texte || 'Autour de moi');
    boutonPosition._b.classList.toggle('parle', !!texte);
    if (duree) minuteurPosition = setTimeout(function () { messagePosition(''); }, duree);
  }
  function allerAMoi() {
    // Déjà connue : on y va tout de suite, et on l'affine derrière
    let centre = null;
    function centrer(pos) {
      centre = L.latLng(pos.lat, pos.lon);
      carte.setView(centre, 15);
    }
    if (positionUtilisateur) centrer(positionUtilisateur);
    else messagePosition('Je te cherche…');
    B88.geo(document.getElementById('consentement-gps'), function (pos) {
      if (!pos) {
        if (!positionUtilisateur) messagePosition('Position introuvable', 4000);
        return;
      }
      messagePosition('');
      appliquerPosition(pos);
      // Deuxième réponse, plus précise : on ne recentre que si la carte n'a pas été déplacée entre-temps
      if (!centre || (carte.getCenter().distanceTo(centre) < 60 && centre.distanceTo([pos.lat, pos.lon]) > 30)) centrer(pos);
    }, true, true);
  }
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
      habiller(boutonPlein._b, IC_PLEIN, estPlein() ? 'Quitter le plein écran' : 'Plein écran');
      carte.invalidateSize();
    }, 150);
  }
  document.addEventListener('fullscreenchange', majBouton);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && cadre.classList.contains('plein')) basculerPlein();
  });

  // ----- Catégories -----
const TEINTES = {
  'Courses et nourriture': 28, 'Carburant': 50, 'Eau et sanitaires': 210,
  'Santé et argent': 355, 'Vélo': 175, 'Pause et plein air': 130,
  'Hébergement': 275, 'Patrimoine': 320,
  'Découverte': 90, 'Information': 240, 'Services pratiques': 20
};
  // Téléphone (Tito, 25/12/2026) : 50 catégories à la file, c'était trop long.
  // Elles sont rangées par famille, les plus utiles en route d'abord. La
  // barre au-dessus de la carte montre les familles (un appui = toute la
  // famille) ; la feuille des filtres, le détail. Sur ordinateur, la liste ne
  // change pas : les familles y sont cachées par le style de la page.
  const FAMILLES = [
    ['Eau et sanitaires', '💧', 'Eau'], ['Courses et nourriture', '🥖', 'Manger'], ['Hébergement', '⛺', 'Dormir'],
    ['Vélo', '🔧', 'Vélo'], ['Pause et plein air', '🧺', 'Pause'], ['Santé et argent', '💊', 'Santé'],
    ['Découverte', '👁️', 'À voir'], ['Patrimoine', '🏰', 'Patrimoine'], ['Carburant', '⛽', 'Carburant'],
    ['Services pratiques', '📚', 'Services']
  ];
  let familles = [];
  function construireFamilles(parGroupe) {
    familles = [];
    const connues = FAMILLES.map(function (f) { return f[0]; });
    const noms = connues.concat(Object.keys(parGroupe).filter(function (g) { return connues.indexOf(g) < 0; }));
    noms.forEach(function (g, rang) {
      if (!parGroupe[g]) return;
      const f = FAMILLES[rang] || [g, '•', g || 'Autres'], membres = parGroupe[g];
      const li = document.createElement('li'), b = document.createElement('button');
      li.className = 'famille';
      li.style.setProperty('--rang', rang * 2);
      li.style.setProperty('--teinte', 'hsl(' + (g in TEINTES ? TEINTES[g] : 0) + ',75%,50%)');
      b.type = 'button';
      [['pin', f[1]], ['fam-nom', g || 'Autres'], ['fam-court', f[2]], ['fam-etat', '']].forEach(function (x) {
        const s = document.createElement('span');
        s.className = x[0];
        s.textContent = x[1];
        b.appendChild(s);
      });
      b.addEventListener('click', function () {
        const valeur = !membres.every(function (n) { return cats[n].actif; });
        membres.forEach(function (n) { cats[n].actif = valeur; cats[n].cb.checked = valeur; });
        actualiser();
      });
      li.appendChild(b);
      liste.appendChild(li);
      membres.forEach(function (n) { cats[n].rangFamille = rang * 2 + 1; });
      familles.push({ li: li, b: b, etat: b.lastChild, membres: membres });
    });
  }
  function majFamilles() {
    familles.forEach(function (f) {
      const k = f.membres.filter(function (n) { return cats[n].actif; }).length, tout = k === f.membres.length;
      f.li.classList.toggle('pleine', tout);
      f.li.classList.toggle('partie', k > 0 && !tout);
      f.b.setAttribute('aria-pressed', tout ? 'true' : k ? 'mixed' : 'false');
      f.etat.textContent = tout ? 'Tout retirer' : k ? k + ' sur ' + f.membres.length : 'Tout';
    });
  }
  function construireCategories() {
    // Une catégorie sans lieu (disparue du classeur) n'est pas montrée
    const noms = nomsCats.filter(function (n) { return cats[n].n > 0; });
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
    construireFamilles(parGroupe);
    noms.forEach(function (nom) {
      const c = cats[nom];
      const html = '<span class="pin" style="background:' + c.couleur + '">' + echapper(c.emoji) + '</span>';
      c.icone = L.divIcon({ html: html, className: 'pin-wrap', iconSize: [24, 24], iconAnchor: [12, 12], popupAnchor: [0, -12] });
      const li = document.createElement('li');
      li.style.setProperty('--rang', c.rangFamille);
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
      c.nb = nb;
      c.cb = cb;
    });
  }

  var modeAz = 'az';
var triManuel = false;
var modeNb = 'nb';
function trierListe() {
  categoriesAffichees().sort(function (a, b) {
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
    return Object.keys(cats).filter(function (n) { return cats[n].li; });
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
      if (recherche && total) chargerNoms();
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
  cocherTout(!toutCoche);   // l'intitulé suit dans actualiser()
});

  // ----- Les lieux sur la carte (js/carte-points.js) -----
  const surCarte = window.B88Points(carte, {
    sansGrappe: 17,
    icone: function (lot, i) { return cats[nomsCats[lot.cat[i]]].icone; },
    titre: function (lot, i) { return lot.lignes ? String(lot.lignes[i][0] || '') : ''; },
    toucher: ouvrirLieu
  });
  surCarte.actifs = function (rang) { return cats[nomsCats[rang]].actif; };

  function rangDe(nom, groupe) {
    nom = String(nom == null ? '' : nom).trim() || SANS_TYPE;
    if (!cats[nom]) {
      cats[nom] = { n: 0, rang: nomsCats.length, actif: false, groupe: String(groupe == null ? '' : groupe) };
      nomsCats.push(nom);
    }
    return cats[nom].rang;
  }
  let total = 0;
  function compter(lot, signe) {
    for (let i = 0; i < lot.n; i++) cats[nomsCats[lot.cat[i]]].n += signe;
    total += signe * lot.n;
  }
  function poser(id, lot) {
    if (surCarte.lots[id]) compter(surCarte.lots[id], -1);
    compter(surCarte.mettre(id, lot), 1);
    return lot;
  }

  function lieu(lot, i) {
    const l = lot.lignes[i];
    return { nom: String(l[0] == null ? '' : l[0]), groupes: l[1], lat: l[3], lon: l[4], id: l[5], cat: nomsCats[lot.cat[i]], carre: lot.id };
  }

  function contenuBulle(p) {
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
    nom.textContent = p.nom || c.libelle;
    tete.append(puce, nom);
    boite.appendChild(tete);

    const ligneCat = document.createElement('div');
    ligneCat.className = 'popup-ligne';
    ligneCat.textContent = p.cat;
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
    boite.appendChild(actions);
    if (!p.id) return boite;   // détail pas encore reçu (ou hors ligne) : la position suffit pour y aller

    const partager = document.createElement('button');
    partager.type = 'button';
    partager.className = 'popup-go secondaire';
    partager.textContent = 'Partager';
    partager.addEventListener('click', function () { partagerLieu(p, partager); });
    actions.appendChild(partager);
    if (window.B88MesSpots) window.B88MesSpots.bouton(p, actions);

    const id = document.createElement('div');
    id.className = 'popup-ligne popup-id';
    id.textContent = 'ID ' + p.id;
    boite.appendChild(id);
    return boite;
  }

  function ouvrirLieu(lot, i) {
    const ou = [lot.lat[i], lot.lon[i]], rang = lot.cat[i];
    const p = lot.lignes ? lieu(lot, i) : { nom: 'Chargement…', cat: nomsCats[rang], lat: ou[0], lon: ou[1] };
    const bulle = L.popup({ offset: [0, -8] }).setLatLng(ou).setContent(contenuBulle(p)).openOn(carte);
    if (lot.lignes) return;
    // Le nom est dans le fichier du carré : le lieu de cette catégorie le plus proche du point touché
    chargerCarre(lot.id).then(function (complet) {
      let mieux = -1, ecart = Infinity;
      const ex = Math.cos(ou[0] * Math.PI / 180);
      for (let k = 0; k < complet.n; k++) {
        if (complet.cat[k] !== rang) continue;
        const dy = complet.lat[k] - ou[0], dx = (complet.lon[k] - ou[1]) * ex, d = dx * dx + dy * dy;
        if (d < ecart) { ecart = d; mieux = k; }
      }
      if (mieux < 0) throw new Error('introuvable');
      bulle.setLatLng([complet.lat[mieux], complet.lon[mieux]]).setContent(contenuBulle(lieu(complet, mieux)));
    }).catch(function () {
      p.nom = '';
      bulle.setContent(contenuBulle(p));
    });
  }

  // ----- Filtres → carte -----
  function filtrerLot(lot) {
    if (!recherche) { lot.ok = null; lot.pour = ''; return; }
    if (lot.pour === recherche && lot.ok) return;
    lot.ok = new Uint8Array(lot.n);
    lot.pour = lot.lignes ? recherche : '';
    if (!lot.lignes) return;   // noms pas encore reçus
    for (let i = 0; i < lot.n; i++) if (String(lot.lignes[i][0] || '').toLowerCase().indexOf(recherche) !== -1) lot.ok[i] = 1;
  }
  function actualiser() {
    if (!total) return;
    let retenus = 0;
    const cherche = recherche && nomsRecus < nbCarres;
    if (recherche) {
      Object.keys(surCarte.lots).forEach(function (id) {
        const lot = surCarte.lots[id];
        filtrerLot(lot);
        for (let i = 0; i < lot.n; i++) if (lot.ok[i] && cats[nomsCats[lot.cat[i]]].actif) retenus++;
      });
    } else {
      Object.keys(surCarte.lots).forEach(function (id) { filtrerLot(surCarte.lots[id]); });
      nomsCats.forEach(function (n) { if (cats[n].actif) retenus += cats[n].n; });
    }
    surCarte.dessiner();
    detailAuto();

    const choisies = nomsCats.filter(function (n) { return cats[n].actif; }).length;
    document.getElementById('titre-liste').textContent = choisies ? choisies + ' / ' + nomsCats.length : nomsCats.length;
    majFamilles();
    toutCoche = choisies === nomsCats.length;
    document.getElementById('tout-toggle').textContent = toutCoche ? 'Tout masquer' : 'Tout afficher';
    const vide = document.getElementById('aucun-resultat');
    vide.style.display = (recherche && !retenus) ? '' : 'none';
    vide.textContent = cherche ? 'Recherche en cours…'
      : choisies ? 'Aucun lieu ne correspond à la recherche.' : 'Coche au moins une catégorie, ou « Tout afficher ».';
    const nombre = retenus.toLocaleString('fr-FR');
    etat.textContent = choisies ? nombre + ' lieu(x) sélectionné(s)' : 'Choisis une catégorie dans les filtres';
    document.getElementById('voir-carte').textContent = retenus ? 'Voir ' + nombre + (retenus > 1 ? ' lieux' : ' lieu') : 'Voir la carte';
    document.getElementById('compteur-panneau').innerHTML = '<b>' + nombre + '</b> / ' + total.toLocaleString('fr-FR') + ' lieux';
    document.getElementById('piste-filtre-barre').style.width = Math.round(retenus / total * 100) + '%';
  }

  // ----- Chargement -----
  // 24/12/2026 : avant, les 95 carrés (1,9 Mo compressés, ~86 000 lieux avec leurs noms)
  // devaient tous arriver avant de voir la carte complète. Maintenant :
  // - spots-leger.json (~270 Ko) donne d'un coup la position et la catégorie de tous les lieux ;
  // - les noms (poi/<carré>.json) viennent quand on s'approche, qu'on touche un lieu ou qu'on cherche ;
  // - un carré qui a changé depuis la fabrication de spots-leger.json (nombre de lieux
  //   différent dans poi/carres.json) est relu en entier : rien à relancer après un export.
  let nbCarres = 0, nomsRecus = 0, echecs = 0;
  const nParCarre = {}, attendus = {};

  function lireJson(url, options) {
    return fetch(url, options).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function urlCarre(id) { return DOSSIER + id + '.json?n=' + nParCarre[id]; }   // n change = nouvelle copie dans sw.js

  // Un carré complet, avec les noms (une seule fois)
  function chargerCarre(id) {
    if (attendus[id]) return attendus[id];
    return attendus[id] = lireJson(urlCarre(id)).then(function (lignes) {
      if (!Array.isArray(lignes)) throw new Error('format');
      const avant = nomsCats.length, n = lignes.length;
      const lot = { lat: new Float64Array(n), lon: new Float64Array(n), cat: new Uint16Array(n), lignes: lignes };
      for (let i = 0; i < n; i++) {
        lot.lat[i] = lignes[i][3]; lot.lon[i] = lignes[i][4];
        lot.cat[i] = rangDe(lignes[i][2], lignes[i][1]);
      }
      poser(id, lot);
      filtrerLot(lot);
      nomsRecus++;
      if (nomsCats.length !== avant && liste.firstChild) refaireListe();
      return lot;
    }).catch(function (e) { delete attendus[id]; throw e; });
  }
  function refaireListe() {
    liste.textContent = '';
    construireCategories();
    if (triManuel) trierListe();
    surCarte.oublier();   // les couleurs ont pu changer
  }
  function duPlusProche(ids) {
    const centre = carte.getCenter(), ex = Math.cos(centre.lat * Math.PI / 180);
    function d(id) { const p = id.split('_'), dy = +p[0] + 0.25 - centre.lat, dx = (+p[1] + 0.25 - centre.lng) * ex; return dx * dx + dy * dy; }
    return ids.slice().sort(function (a, b) { return d(a) - d(b); });
  }
  // Plusieurs carrés, `ensemble` à la fois ; avance() après chacun
  function chargerListe(ids, ensemble, avance) {
    const file = duPlusProche(ids);
    function suivant() {
      const id = file.shift();
      if (!id) return Promise.resolve();
      return chargerCarre(id).catch(function () { echecs++; }).then(function () { if (avance) avance(); return suivant(); });
    }
    const fils = [];
    for (let i = 0; i < ensemble; i++) fils.push(suivant());
    return Promise.all(fils);
  }

  // Pas plus d'un redessin toutes les 0,3 s pendant que des carrés arrivent
  let minuteurRendu = null;
  function bientot() {
    if (!minuteurRendu) minuteurRendu = setTimeout(function () { minuteurRendu = null; actualiser(); }, 300);
  }

  // Les noms des lieux à l'écran, dès qu'on est assez près pour les toucher un par un
  function detailAuto() {
    if (carte.getZoom() < 12 || !nomsCats.some(function (n) { return cats[n].actif; })) return;
    surCarte.visibles().forEach(function (id) {
      if (!surCarte.lots[id].lignes && !attendus[id]) chargerCarre(id).then(bientot, function () {});
    });
  }
  carte.on('moveend', function () { if (total) detailAuto(); });

  // Recherche par nom : il faut tous les noms
  let tousNoms = null;
  function chargerNoms() {
    if (tousNoms) return tousNoms;
    echecs = 0;
    tousNoms = chargerListe(Object.keys(nParCarre), 6, function () {
      statut.textContent = 'Recherche : ' + Math.round(nomsRecus / nbCarres * 100) + ' % des noms reçus';
      if (recherche) bientot();
    }).then(function () {
      if (echecs) tousNoms = null;   // on réessaiera à la prochaine recherche
      bilan();
      actualiser();
    });
    return tousNoms;
  }

  function bilan() {
    statut.textContent = total.toLocaleString('fr-FR') + ' lieux dans ' + nomsCats.length + ' catégories' +
      (echecs ? ' · ' + echecs + ' zone(s) non chargée(s)' : '');
  }

  function depuisLeger(leger) {
    if (leger.v !== 1) return;
    const rangs = leger.cats.map(function (c) { return rangDe(c[0], c[1]); });
    leger.carres.forEach(function (q) {
      if (nParCarre[q[0]] !== q[1]) return;   // carré disparu ou modifié depuis
      const base = q[0].split('_'), n = q[1];
      const lot = { lat: new Float64Array(n), lon: new Float64Array(n), cat: new Uint16Array(n), lignes: null };
      let k = 0;
      q[2].forEach(function (parCat) {
        const rang = rangs[parCat[0]], plat = parCat[1];
        let la = 0;
        for (let i = 0; i < plat.length; i += 2) {
          la += plat[i];
          lot.lat[k] = +base[0] + la / leger.pas;
          lot.lon[k] = +base[1] + plat[i + 1] / leger.pas;
          lot.cat[k++] = rang;
        }
      });
      poser(q[0], lot);
    });
  }

  const legerPromesse = lireJson('spots-leger.json').catch(function () { return null; });
  lireJson(DOSSIER + 'carres.json').then(function (carres) {
    if (!carres.length) throw new Error('vide');
    nbCarres = carres.length;
    carres.forEach(function (c) { nParCarre[c.id] = c.n; });
    const lats = carres.map(function (c) { return c.lat; }), lons = carres.map(function (c) { return c.lon; });
    carte.fitBounds([[Math.min.apply(null, lats), Math.min.apply(null, lons)], [Math.max.apply(null, lats) + 0.5, Math.max.apply(null, lons) + 0.5]]);
    return legerPromesse.then(function (leger) {
      if (leger) depuisLeger(leger);
      const manquants = Object.keys(nParCarre).filter(function (id) { return !surCarte.lots[id]; });
      function montrer() {
        // Une catégorie de spots-leger.json peut avoir disparu depuis : on ne montre que celles qui servent
        if (total && !liste.firstChild) refaireListe();
        nomsCats.forEach(function (n) { if (cats[n].nb) cats[n].nb.textContent = cats[n].n.toLocaleString('fr-FR'); });
        if (total) actualiser();
      }
      montrer();
      if (!manquants.length) return;
      let faits = 0;
      return chargerListe(manquants, 6, function () {
        faits++;
        statut.textContent = 'Chargement : ' + faits + ' / ' + manquants.length + ' zones';
        if (!liste.firstChild) montrer(); else bientot();
      }).then(function () { refaireListe(); montrer(); });
    });
  }).then(function () {
    bilan();
    actualiser();
    return lienProfond();
  }).then(copieHorsLigne).catch(function () {
    if (!total) {
      carte.setView([46.5, 2.5], 6);
      statut.textContent = 'Les lieux ne se chargent pas. Vérifie ta connexion et recharge la page.';
      etat.textContent = 'Données indisponibles';
    }
  });

  // Lien partagé (?id=…&carre=…) : ouvre directement le lieu
  function lienProfond() {
    const params = new URLSearchParams(location.search), idCible = params.get('id'), carre = params.get('carre');
    if (!idCible) return;
    function trouver() {
      for (const id in surCarte.lots) {
        const lignes = surCarte.lots[id].lignes;
        if (!lignes) continue;
        const i = lignes.findIndex(function (l) { return String(l[5]) === idCible; });
        if (i < 0) continue;
        const lot = surCarte.lots[id], nom = nomsCats[lot.cat[i]];
        nomsCats.forEach(function (n) { cats[n].actif = n === nom; if (cats[n].cb) cats[n].cb.checked = n === nom; });
        carte.setView([lot.lat[i], lot.lon[i]], 17, { animate: false });
        actualiser();
        ouvrirLieu(lot, i);
        return true;
      }
      return false;
    }
    const direct = nParCarre[carre] ? chargerCarre(carre).then(trouver, function () { return false; }) : Promise.resolve(false);
    // Anciens liens, sans le carré : il faut parcourir tous les noms
    return direct.then(function (ok) { return ok || chargerNoms().then(trouver); });
  }

  // Les noms, gardés sur l'appareil pour la route : une fois la page tranquille, on les
  // demande un par un, juste pour que sw.js les range (rien n'est lu ni gardé en mémoire).
  // Une seule fois tant que les lieux ne changent pas. Jamais en économie de données.
  function copieHorsLigne() {
    const CLE = 'b88-spots-copie', reseau = navigator.connection || {};
    if (reseau.saveData || /2g|3g/.test(reseau.effectiveType || '') || !navigator.serviceWorker || !navigator.serviceWorker.controller) return;
    const signature = JSON.stringify(nParCarre);
    try { if (localStorage.getItem(CLE) === signature) return; } catch (e) { return; }
    setTimeout(function () {
      const file = duPlusProche(Object.keys(nParCarre));
      let rates = 0;
      (function suivant() {
        const id = file.shift();
        if (!id) { if (!rates) try { localStorage.setItem(CLE, signature); } catch (e) {} return; }
        fetch(urlCarre(id), { priority: 'low' })
          .then(function (r) { if (!r.ok) rates++; return r.arrayBuffer(); })
          .catch(function () { rates++; })
          .then(function () { if (rates < 4) setTimeout(suivant, 60); });
      })();
    }, 8000);
  }
})();
