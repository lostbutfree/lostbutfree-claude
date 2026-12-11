/* Script de meteo.html (sorti de la page le 11/12/2026 pour être chargé en « defer » : la page s'affiche sans attendre Leaflet). */
// ── À pêcher en [mois] ──
// Photos : ajoute dans peche/photos/ un fichier nommé comme l'espèce en minuscules sans accents
// (ex. brochet.jpg, carpe-commune.jpg). Sans photo, une icône 🐟 s'affiche.
(function () {
  var MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  var MOIS_C = ['J','F','M','A','M','J','J','A','S','O','N','D'];
var MILIEUX = { douce: 'Eau douce', mer: 'Mer' };
var SOUS_GROUPES = {
  douce: { tous: 'Tous', carnassiers: 'Carnassiers', carpes: 'Carpes', blancs: 'Blancs', autres: 'Autres' },
  mer: { tous: 'Tous', plats: 'Plats', 'gadidés': 'Gadidés', 'pélagiques': 'Pélagiques', 'sparidés': 'Sparidés', mer: 'Autres' }
};
  var GROUPES_MER = { plats: 1, 'gadidés': 1, 'pélagiques': 1, 'sparidés': 1, mer: 1 };
  var sec = document.getElementById('poissons-mois');
  var mois = new Date().getMonth(), moisNow = mois, groupe = 'tous', milieu = 'douce', choisi = null, liste = [];
  /* Règle du dépôt : on passe par B88 plutôt que de recopier un utilitaire.
     B88.esc échappe aussi l'apostrophe, ce que ces copies ne faisaient pas. */
  var esc = B88.esc;
  function slug(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function statut(r) { var m = /Statut : ([^.]*)\./.exec(r[5] || ''); return m ? m[1] : ''; }
  function rang(r) { var s = statut(r).toLowerCase(); return s.indexOf('commune') === 0 ? 0 : (s.indexOf('indigène') === 0 ? 1 : 2); }
  function alerte(r) { return (r[5] || '').indexOf('Vérifier impérativement') >= 0; }
  // Photos libres (Wikimedia Commons) et liens INPN / Wikipédia : especes-infos.json,
  // produit par le workflow « Photos des espèces ». Sans fiche, l'ancienne illustration sert.
  var INFOS = {};
  function info(r) { return INFOS[slug(r[0])] || {}; }
  function srcPhoto(r) { var f = info(r); return /^photos\/wiki\/[a-z0-9-]+\.webp$/.test(f.photo || '') ? f.photo : 'photos/' + slug(r[0]) + '.jpg'; }
  // Vignette : la petite version (280 px) si elle existe, sinon la grande
  function petite(src) { return src.replace(/^photos\/wiki\//, 'photos/wiki/petites/'); }
  function photo(r) {
    var wiki = !!info(r).photo, src = srcPhoto(r);
    return '<span class="pm-photo' + (wiki ? ' wiki' : '') + '"><img src="' + esc(wiki ? petite(src) : src) + '" data-grande="' + esc(src) + '" alt="" loading="lazy" style="width:100%;height:100%;object-fit:contain" onerror="if(this.src.indexOf(\'/petites/\')>0){this.src=this.dataset.grande}else{this.parentNode.textContent=\'🐟\'}"></span>';
  }
  function lienSur(u, debut) { return typeof u === 'string' && u.indexOf(debut) === 0; }
  function especesDuMois() {
    return liste.filter(function (r) {
      return r[3].charAt(mois) === '1' && (milieu === 'mer') === !!GROUPES_MER[r[2]] && (groupe === 'tous' || r[2] === groupe);
    }).sort(function (a, b) { return rang(a) - rang(b) || a[0].localeCompare(b[0], 'fr'); });
  }
  var P = window.B88Peche || null;
  // Fermeture : alerte du jour (France) sinon le texte du classeur (colonne P de l'onglet Poissons).
  function fermeTexte(r) {
    var f = P && P.fermeture(slug(r[0]));
    if (f) return f.texte;
    return /^à vérifier/i.test(r[4] || '') || !r[4] ? 'à vérifier selon le pays et le cours d’eau' : r[4];
  }
  function detail(r) {
    var an = '';
    for (var k = 0; k < 12; k++) an += '<span class="' + (r[3].charAt(k) === '1' ? 'on' : '') + (k === moisNow ? ' now' : '') + '" title="' + MOIS[k] + '">' + MOIS_C[k] + '</span>';
    var note = (r[5] || '').replace(/^Statut : [^.]*\.\s*/, '');
    var liens = GROUPES_MER[r[2]] ? 'Réglementation maritime : à vérifier selon le pays' : 'Réglementation : voir « Les règles ici » plus haut';
    var f = info(r);
    if (lienSur(f.inpn, 'https://inpn.mnhn.fr/')) liens += ' · <a href="' + esc(f.inpn) + '" target="_blank" rel="noopener">Fiche INPN (officielle)</a>';
    if (lienSur(f.wiki, 'https://fr.wikipedia.org/')) liens += ' · <a href="' + esc(f.wiki) + '" target="_blank" rel="noopener">Wikipédia</a>';
    if (/^https:\/\//.test(r[6] || '')) liens += ' · <a href="' + esc(r[6]) + '" target="_blank" rel="noopener">FishBase</a>';
    var grande = f.photo ? '<div class="pm-grande"><img src="' + esc(srcPhoto(r)) + '" alt="' + esc(r[0]) + '" loading="lazy"></div>'
      + '<div class="pm-credit">Photo : ' + esc(f.auteur || 'auteur inconnu') + (f.licence ? ' · ' + esc(f.licence) : '')
      + (lienSur(f.source, 'https://commons.wikimedia.org/') ? ' · <a href="' + esc(f.source) + '" target="_blank" rel="noopener">Wikimedia Commons</a>' : '') + '</div>' : '';
    return '<div class="pm-detail"><h3>' + esc(r[0]) + '</h3><div class="pm-sci">' + esc(r[1]) + '</div>' + grande
      + '<div class="pm-an">' + an + '</div>'
      + '<div class="pm-ligne-info">Groupe : ' + esc(r[2]) + (statut(r) ? ' · ' + esc(statut(r)) : '') + '</div>'
      + (note ? '<div class="pm-ligne-info">' + esc(note) + '</div>' : '')
      + '<div class="pm-ligne-info">Fermeture légale : ' + esc(fermeTexte(r)) + '</div>'
      + (alerte(r) ? '<div class="pm-ligne-info" style="color:var(--accent)">⚠ Vérifie impérativement les interdictions de capture et de détention.</div>' : '')
      + '<div class="pm-ligne-info">' + liens + '</div>'
      + (P && P.profil(slug(r[0])) ? (P.cible() === slug(r[0])
          ? '<button type="button" class="pm-viser" disabled>✓ Espèce visée : score et créneau plus haut</button>'
          : '<button type="button" class="pm-viser" data-cible="' + slug(r[0]) + '">🎯 Viser cette espèce : score et créneau</button>') : '')
      + '</div>';
  }
  function dessiner(garder) {
    var ancienne = sec.querySelector('.pm-ligne'), scrollAvant = (garder && ancienne) ? ancienne.scrollLeft : 0;
    var tab = especesDuMois();
    var html = '<div class="pm-tete"><button type="button" class="pm-nav" data-act="prec" aria-label="Mois précédent">‹</button>'
      + '<div class="pm-titre">À pêcher en ' + MOIS[mois] + ' <span class="pm-sci">· ' + tab.length + ' espèce' + (tab.length > 1 ? 's' : '') + '</span></div>'
      + '<button type="button" class="pm-nav" data-act="suiv" aria-label="Mois suivant">›</button></div>'
      + '<div class="pm-milieux">' + Object.keys(MILIEUX).map(function (m) {
          return '<button type="button" class="pm-milieu" data-m="' + m + '" aria-pressed="' + (m === milieu) + '">' + MILIEUX[m] + '</button>';
        }).join('') + '</div>'
      + '<div class="pm-chips">' + Object.keys(SOUS_GROUPES[milieu]).map(function (g) {
          return '<button type="button" class="pm-chip" data-g="' + g + '" aria-pressed="' + (g === groupe) + '">' + SOUS_GROUPES[milieu][g] + '</button>';
        }).join('') + '</div>';
    if (!tab.length) html += '<div class="etat">Aucune espèce listée ce mois-ci pour ce groupe.</div>';
    else html += '<div class="pm-ligne">' + tab.map(function (r) {
      var i = liste.indexOf(r), tag = alerte(r) ? '⚠ à vérifier' : statut(r);
      return '<button type="button" class="pm-carte" data-i="' + i + '" aria-pressed="' + (choisi === i) + '">'
        + photo(r) + '<span class="pm-nom">' + esc(r[0]) + '</span><span class="pm-sci">' + esc(r[1]) + '</span>'
        + (tag ? '<span class="pm-tag' + (alerte(r) ? ' alerte' : '') + '">' + esc(tag) + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    if (choisi !== null && liste[choisi]) html += detail(liste[choisi]);
    html += '<p class="pm-avert">Saison biologique indicative, pas une autorisation de pêche. Vérifie les fermetures, tailles minimales et règles de ton cours d\'eau avant de partir.</p>';
    sec.innerHTML = html;
    var nouvelle = sec.querySelector('.pm-ligne');
    if (nouvelle) nouvelle.scrollLeft = scrollAvant;
  }
  sec.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    if (b.getAttribute('data-act') === 'prec') { mois = (mois + 11) % 12; choisi = null; }
    else if (b.getAttribute('data-act') === 'suiv') { mois = (mois + 1) % 12; choisi = null; }
    else if (b.getAttribute('data-m')) { milieu = b.getAttribute('data-m'); groupe = 'tous'; choisi = null; }
    else if (b.getAttribute('data-g')) { groupe = b.getAttribute('data-g'); choisi = null; }
    else if (b.getAttribute('data-i') !== null) { var i = Number(b.getAttribute('data-i')); choisi = (choisi === i) ? null : i; }
    else return;
    dessiner(b.getAttribute('data-i') !== null);
  });
  function prevenir() { if (P) P.especes(liste, INFOS); }
  document.addEventListener('b88-cible', function () { if (choisi !== null) dessiner(true); });
  B88.chargerAvecCache({
    cle: 'b88-especes-infos-v1',
    url: 'especes-infos.json',
    valide: function (d) { return !!(d && d.especes && typeof d.especes === 'object'); },
    afficher: function (d) { INFOS = d.especes; if (liste.length) dessiner(); prevenir(); },
    messageErreur: function () {}
  });
  // Cache local « stale-while-revalidate » : affichage immédiat dès la 2e visite.
  B88.chargerAvecCache({
    cle: 'b88-poissons-v1',
    url: 'poissons.json',
    valide: function (d) { return !!(d && Array.isArray(d.especes)); },
    afficher: function (d) { liste = d.especes || []; dessiner(); prevenir(); },
    messageErreur: function (affiche) {
      if (!affiche) sec.innerHTML = '<div class="etat">Liste des espèces indisponible.</div>';
    }
  });
})();
