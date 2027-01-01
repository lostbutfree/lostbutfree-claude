/* =====================================================================
   carnet.js · le carnet de bord (bivouac88/journal.html)
   1. Contenu : les entrées publiées, lues sur l'API, deviennent des pages
   2. Mise en page : une entrée occupe autant de pages qu'il en faut,
      aucune page ne défile, une illustration remplit la place qui reste
   3. Le livre : feuilletage, doigt, clavier, barre de lecture
   ===================================================================== */
(function () {
  'use strict';

  var B88 = window.B88, API = B88.API, esc = B88.esc;
  var carnet = document.querySelector('.carnet');
  if (!carnet) return;

  var TEXTES = { exlibris: 'Ce journal appartient à', proprio: 'Bivouac88' };
  var IMAGES = '../images/carnet/';
  var VERSION_MISE = 1;   // à augmenter quand les règles de mise en page changent
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Deux pages face à face, ou une seule : c'est la même mécanique.
  var mqDeuxPages = window.matchMedia('(min-width: 1100px)');
  function deuxPages() { return mqDeuxPages.matches; }
  // Navigateurs internes des applis (Instagram, Facebook…) : version à plat,
  // sans 3D. À essayer partout avec ?leger=1.
  var leger = /Instagram|FBAN|FBAV|FB_IAB|Messenger/.test(navigator.userAgent) || /[?&]leger=1/.test(location.search);
  function simple() { return leger && !deuxPages(); }

  /* Ces navigateurs replient leur barre pendant le défilement, ce qui
     agrandit la fenêtre. Une feuille garde donc la hauteur calculée au
     départ ; seule la largeur (téléphone tourné) la fait recalculer. */
  var largeurFigee = 0;
  function figerHauteur() {
    var L = document.documentElement.clientWidth;
    if (L === largeurFigee) return;
    largeurFigee = L;
    var H = window.innerHeight;
    if (deuxPages()) carnet.style.removeProperty('--h-livre');
    else carnet.style.setProperty('--h-livre', Math.round(clamp(H - 188, 380, 760)) + 'px');
  }

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }
  function div(cls, txt) { return el('div', cls, txt); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function lire(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
  function ecrire(cle, v) { try { localStorage.setItem(cle, v); } catch (e) {} }
  // Tirage stable : la même entrée garde le même habillage à chaque visite.
  function hasard(texte) {
    var h = 2166136261;
    for (var i = 0; i < texte.length; i++) { h ^= texte.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 15;
    return h >>> 0;
  }

  /* =================================================================
     ILLUSTRATIONS
     Le décor suit ce que l'entrée raconte. Il ne se base que sur le texte
     publié et ne montre que des paysages inventés : jamais un lieu réel.
     ================================================================= */
  var THEMES = [
    ['atelier', /\b(preparatifs?|materiel|sacoches?|poids|outils?|repar\w*|kit|chambre a air|tri|rustines?|equipement)\b/g],
    ['velo', /\b(velos?|monture|selle|pedal\w*|roues?|guidon|vtt)\b/g],
    ['bivouac', /\b(bivouacs?|tentes?|nuits?|camp\w*|etoiles?|dormir|dormi|matelas|feu)\b/g],
    ['lac', /\b(lacs?|peche\w*|pecher|rivieres?|poissons?|canal|etangs?|barques?)\b/g],
    ['montagnes', /\b(montagnes?|cols?|sommets?|denivele|cretes?|grimp\w*)\b/g],
    ['pluie', /\b(pluies?|orages?|averses?|tremp\w*|boue|mouille\w*)\b/g],
    ['village', /\b(villages?|villes?|marche local|boulangerie|rencontres?|habitants?|place)\b/g],
    ['foret', /\b(forets?|arbres?|sapins?|champignons?|sous-bois)\b/g],
    ['mer', /\b(mer|ocean|plages?|vagues?|ports?|falaises?)\b/g],
    ['table', /\b(preparatifs?|cartes?|cafe|appli\w*|site|coulisses?|papiers?|carnet|ordinateur|liste)\b/g],
    ['route', /\b(routes?|departs?|kilometres?|km|chemins?|etapes?|rouler|roule|campagne)\b/g]
  ];
  // Natures mortes : montrées entières ; les paysages, eux, peuvent être rognés.
  var OBJETS = ['atelier', 'table'];
  var SCENES = ['montagnes', 'route', 'bivouac', 'lac', 'foret', 'velo', 'village', 'table'];
  var MOTIFS = ['feuille', 'fougere', 'plume', 'bouquet', 'gland', 'boussole'];
  var TEINTES = ['#b4561a', '#4f6b4a', '#3f6478', '#9a3b2e', '#7d6420'];

  function normal(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

  // Scènes par ordre de pertinence, puis les autres dans un ordre tiré au sort.
  function scenesPour(titre, corps, graine) {
    var t = normal(titre), c = normal(corps);
    var notes = THEMES.map(function (th) {
      return { nom: th[0], n: (t.match(th[1]) || []).length * 4 + (c.match(th[1]) || []).length };
    }).filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; });
    var liste = notes.map(function (x) { return x.nom; });
    for (var i = 0; i < SCENES.length; i++) {
      var s = SCENES[(graine + i) % SCENES.length];
      if (liste.indexOf(s) < 0) liste.push(s);
    }
    return liste;
  }

  // Une image n'est demandée au réseau que lorsque sa page approche.
  function imageDiferee(src) {
    var i = el('img');
    i.alt = '';
    i.decoding = 'async';
    i.draggable = false;
    i.setAttribute('data-src', src);
    return i;
  }
  function charger(feuillet) {
    Array.prototype.forEach.call(feuillet.querySelectorAll('img[data-src]'), function (i) {
      if (i.hasAttribute('data-srcset')) { i.srcset = i.getAttribute('data-srcset'); i.removeAttribute('data-srcset'); }
      i.src = i.getAttribute('data-src');
      i.removeAttribute('data-src');
    });
  }

  /* ---------- Cartouche de route ----------
     Quand une entrée indique une étape, la page affiche le relevé de
     cette journée : départ, arrivée, kilomètres, dénivelé, temps, météo.
     Règle intangible : seules les étapes déjà faites existent ici. Une
     étape à venir ne doit laisser passer ni ville, ni distance, ni rien
     d'autre, pas même masqué par le style. */
  function cartoucheHTML(e) {
    if (!e || e.fait !== true) return '';

    var cases = [];
    if (e.km != null) cases.push(['km', B88.fmtDec(e.km) + ' km']);
    if (e.denivele != null) cases.push(['dénivelé', '+' + B88.fmt(e.denivele) + ' m']);
    if (e.temps) cases.push(['temps', String(e.temps)]);

    var html = '<aside class="cartouche" aria-label="Relevé de l’étape">';
    html += '<span class="cartouche-titre">Étape ' + esc(e.jour) + '</span>';
    if (e.depart && e.arrivee) {
      html += '<span class="cartouche-route">' + esc(e.depart) +
              '<i aria-hidden="true">→</i>' + esc(e.arrivee) + '</span>';
    }
    if (cases.length) {
      html += '<span class="cartouche-chiffres">';
      cases.forEach(function (c) { html += '<b><i>' + esc(c[0]) + '</i>' + esc(c[1]) + '</b>'; });
      html += '</span>';
    }
    var m = e.meteo;
    if (m && (m.tmax != null || m.conditions)) {
      var icone = m.conditions ? B88.iconeMeteo(m.conditions) : '';
      var bouts = [];
      if (m.tmax != null) bouts.push(Math.round(m.tmax) + '°');
      if (m.pluie != null && Number(m.pluie) > 0) bouts.push(Math.round(m.pluie) + ' mm');
      if (m.vent != null) bouts.push(Math.round(m.vent) + ' km/h');
      html += '<span class="cartouche-meteo">' + (icone ? '<em aria-hidden="true">' + esc(icone) + '</em>' : '') +
              esc(bouts.join(' · ')) + '</span>';
    }
    return html + '</aside>';
  }

  /* =================================================================
     MISE EN PAGE
     ================================================================= */
  /* Le texte tapé sur le téléphone, avec la typographie d'un livre :
     vrais guillemets, apostrophes, et pas de « ! » seul à la ligne. */
  function typo(t) {
    return String(t || '')
      .replace(/"([^"\n]+)"/g, '«\u00a0$1\u00a0»')
      .replace(/([\p{L}])'(?=[\p{L}«])/gu, '$1’')
      .replace(/ ([!?:;»])/g, '\u00a0$1')
      .replace(/« /g, '«\u00a0');
  }
  /* ---------- Les gestes de la main ----------
     Ce que Tito peut taper dans l'application :
       *des mots*       soulignés au feutre
       > une phrase     écrite en grand, en travers de la page
       (une remarque)   seule dans son paragraphe : note dans la marge
     Sans rien taper (c'est le cas normal : Tito ne veut pas de codes), le
     carnet choisit lui-même, une fois par entrée :
       en grand : un paragraphe très court, sinon la toute dernière phrase ;
       souligné : la fin de phrase après « : », sinon une phrase courte ;
       entouré  : un ou deux mots entre guillemets, sinon un nombre de km.
     Dans le texte, deux signes invisibles entourent les mots marqués. */
  var TRAIT = ['\ue000', '\ue001'], ROND = ['\ue002', '\ue003'];
  function ecrireTexte(par, t) {
    par.textContent = '';
    t.split(/(\ue000[^\ue001]*\ue001?|\ue002[^\ue003]*\ue003?)/).forEach(function (m) {
      var c = m.charAt(0) === TRAIT[0] ? 'trait' : m.charAt(0) === ROND[0] ? 'rond' : '';
      m = m.replace(/[\ue000-\ue003]/g, '');
      if (m) par.appendChild(c ? el('span', c, m) : document.createTextNode(m));
    });
  }
  /* Une main n'écrit jamais deux mots pareil : chacun monte ou descend d'un
     rien et l'encre est plus ou moins chargée. Posé après la mise en page,
     sans rien déplacer d'autre. */
  function tremble(racine, graine) {
    var textes = [], w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (n.parentNode.closest('.texte, .note, figcaption, .duo-mots')) textes.push(n);
    textes.forEach(function (t) {
      // La lettrine et son mot restent d'un bloc.
      var lettrine = t.parentNode.classList.contains('lettrine') && t === t.parentNode.firstChild;
      var f = document.createDocumentFragment(), encre = t.parentNode.closest('.texte');
      t.data.split(/( +)/).forEach(function (m, i) {
        if (!m) return;
        if (/^ +$/.test(m) || (lettrine && !i)) { f.appendChild(document.createTextNode(m)); return; }
        graine = Math.imul(graine ^ (graine >>> 13), 1540483477) + 97 >>> 0;
        var s = el('span', 'mot', m);
        s.style.top = ((graine % 23) - 11) / 10 + 'px';
        if (encre) s.style.color = 'rgba(59, 47, 35, ' + (1 - ((graine >>> 9) % 17) / 100) + ')';
        f.appendChild(s);
      });
      t.parentNode.replaceChild(f, t);
    });
  }
  function gestes(e, duo) {
    var suite = [], n = 0;
    var main = e.blocs.some(function (b) { return /\*\S[^*\n]*\*|^\s*>/m.test(b.texte || ''); });
    var fort = main, trait = main, rond = false;
    e.blocs.forEach(function (b, i) {
      typo(b.texte).split(/\n\s*\n/).forEach(function (t) {
        t = t.trim();
        if (!t) return;
        n++;
        if (/^>\s*\S/.test(t)) { suite.push({ fort: t.replace(/^>\s*/, '').replace(/\*/g, '') }); return; }
        if (n > 1 && /^\([^()]{3,140}\)$/.test(t)) { suite.push({ note: t.slice(1, -1) }); return; }
        if (!fort && n > 1 && t.length >= 12 && t.length <= 70 && /[.!?…]$/.test(t) && t.indexOf('\n') < 0) { fort = true; suite.push({ fort: t }); return; }
        t = t.replace(/\*(\S(?:[^*\n]*\S)?)\*/g, TRAIT[0] + '$1' + TRAIT[1]);
        if (!trait) t = t.replace(/(\u00a0: )([^.!?:;\n«»]{10,46})(?=[.!?])/, function (x, a, f) { trait = true; return a + TRAIT[0] + f + TRAIT[1]; });
        if (!rond) t = t.replace(/«\u00a0[^\s»]{2,14}(?: [^\s»]{2,10})?\u00a0»/, function (x) { rond = true; return ROND[0] + x + ROND[1]; });
        suite.push({ t: t });
      });
      if (sureUrl(b.photo)) suite.push({ photo: b.photo, legende: b.legende || '', bloc: i });
    });
    var textes = suite.filter(function (x) { return x.t; }), der = textes[textes.length - 1];
    if (!trait) textes.some(function (x) {
      x.t = x.t.replace(/([.!?…]\s)([\p{Lu}][^.!?…:;\n«»\ue000-\ue003]{14,42})(?=[.!…](?:\s|$))/u, function (m, a, f) { trait = true; return a + TRAIT[0] + f + TRAIT[1]; });
      return trait;
    });
    if (!rond) textes.some(function (x) {
      x.t = x.t.replace(/(^|[\s(])(\d+(?:[.,]\d+)?[ \u00a0]?(?:km|kilomètres|kg)(?![\p{L}/]))/u, function (m, a, f) { rond = true; return a + ROND[0] + f + ROND[1]; });
      return rond;
    });
    if (!fort && der) {
      var fin = /^([\s\S]{80,}[.!?…])\s+([^.!?…\n\ue000-\ue003]{12,64}[.!?…]+)$/.exec(der.t);
      if (fin) { der.t = fin[1]; suite.splice(suite.indexOf(der) + 1, 0, { fort: fin[2] }); }
    }
    // Deux photos que peu de texte sépare sont collées ensemble.
    for (var i = 0; duo && i < suite.length; i++) {
      if (!suite[i].photo) continue;
      for (var j = i + 1, long = 0; j < suite.length && !suite[j].photo && long < 420; j++) long += (suite[j].t || suite[j].fort || suite[j].note).length;
      if (j < suite.length && suite[j].photo && long < 420) { suite[i] = { duo: [suite[i], suite[j]] }; suite.splice(j, 1); }
    }
    return suite;
  }
  function sureUrl(u) { return /^https:\/\//.test(u || ''); }

  function mettreEnPages(donnees, garde) {
    var pages = [];                     // { el, chap, entree }
    var ratios = donnees.ratios;

    // Le gabarit : une vraie page du livre, invisible, pour mesurer.
    var livre = div('livre mesure'), feuillet = div('leaf'), face = div('face d');
    livre.appendChild(feuillet);
    feuillet.appendChild(face);
    carnet.appendChild(livre);
    var stC = getComputedStyle(carnet);
    livre.style.width = (carnet.clientWidth - parseFloat(stC.paddingLeft) - parseFloat(stC.paddingRight)) * (deuxPages() ? 1 : 2) + 'px';

    var reglage = null;                 // taille d'écriture de l'entrée en cours
    function page(cls, chap, teinte, tete, jour) {
      var f = el('article', 'feuille' + (cls ? ' ' + cls : ''));
      if (reglage) { f.style.setProperty('--l', reglage.l + 'px'); f.style.setProperty('--t', reglage.t + 'px'); }
      if (teinte) f.style.setProperty('--teinte', teinte);
      if (tete) {
        var t = div('tete');
        t.appendChild(el('span', '', tete));
        t.appendChild(el('b', '', jour || ''));
        f.appendChild(t);
      }
      if (!cls) f.appendChild(div('lignes'));
      var int = div('feuille-int'), corps = div('feuille-corps');
      int.appendChild(corps);
      f.appendChild(int);
      face.textContent = '';
      face.appendChild(f);
      var st = getComputedStyle(int);
      var p = {
        el: f, corps: corps, chap: chap || '', entree: null,
        haut: parseFloat(st.paddingTop),
        l: reglage ? reglage.l : parseFloat(getComputedStyle(carnet).getPropertyValue('--l')) || 32,
        H: int.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom),
        W: int.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight),
        totalH: f.clientHeight, totalW: f.clientWidth
      };
      pages.push(p);
      return p;
    }
    function rempli(p) { return p.corps.offsetHeight; }

    // Un bloc occupe un nombre entier de lignes : la suite du texte
    // retombe toujours sur les lignes du papier.
    function caler(p, bloc) {
      var reste = rempli(p) % p.l;
      if (reste > 0.5) {
        var m = parseFloat(getComputedStyle(bloc).marginBottom) || 0;
        bloc.style.marginBottom = (m + p.l - reste) + 'px';
        // En bas de page, rien ne sert de réserver du vide.
        var trop = rempli(p) - p.H;
        if (trop > 0) bloc.style.marginBottom = Math.max(0, m + p.l - reste - Math.ceil(trop)) + 'px';
      }
    }

    /* Un même dessin ne revient qu'après plusieurs autres. Le vélo est sur
       deux paysages : ils comptent comme un seul motif. */
    var ECART = 6, scenesVues = [], motifsVus = [];
    function sujet(x) { return x === 'route' ? 'velo' : x; }
    function neuve(liste) {
      var toutes = liste.concat(THEMES.map(function (t) { return t[0]; }));
      return toutes.filter(function (x) { return scenesVues.indexOf(sujet(x)) < 0; })[0] || liste[0];
    }
    function motifNeuf(graine) {
      var libres = MOTIFS.filter(function (x) { return motifsVus.indexOf(x) < 0; });
      var m = libres[graine % libres.length];
      motifsVus = [m].concat(motifsVus).slice(0, 4);
      return m;
    }
    function ajouterDecor(p, scene) {
      var libre = p.totalH - p.haut - rempli(p) - 4;
      var objets = OBJETS.indexOf(scene) >= 0, naturel = p.totalW * (objets ? 0.467 : 0.523);
      if (libre < Math.min(120, naturel * 0.66)) return 0;
      // Pas la hauteur d'un paysage pleine page : on le montre entier, en
      // plus petit, plutôt que de couper les sommets.
      var entier = objets || libre < naturel * 0.9;
      var h = Math.min(libre, entier ? naturel : Math.max(naturel, Math.min(naturel * 1.45, libre * 0.72)));
      scenesVues = [sujet(scene)].concat(scenesVues).slice(0, ECART);
      var d = div('decor' + (entier ? ' entier' : ''));
      d.setAttribute('aria-hidden', 'true');
      d.style.height = Math.round(h) + 'px';
      d.appendChild(imageDiferee(IMAGES + 'scene-' + scene + '.webp'));
      p.el.insertBefore(d, p.el.querySelector('.feuille-int'));
      var lignes = p.el.querySelector('.lignes');
      if (lignes) lignes.style.setProperty('--regles', Math.max(0, p.totalH - p.haut - h * 0.94) + 'px');
      return h;
    }
    function ajouterMotif(p, nom, taille, place, angle) {
      var m = div('motif' + (nom === 'cafe' ? ' tache' : ''));
      m.setAttribute('aria-hidden', 'true');
      m.style.width = taille + 'px';
      Object.keys(place).forEach(function (k) { m.style[k] = place[k] + 'px'; });
      m.style.setProperty('--angle', angle + 'deg');
      m.appendChild(imageDiferee(IMAGES + 'motif-' + nom + '.webp'));
      p.el.insertBefore(m, p.el.querySelector('.feuille-int'));
    }

    /* ---------- Une entrée ----------
       Plusieurs mises en page sont essayées, de la plus généreuse à la plus
       serrée, et notées : le moins de pages possible, une image sur chacune,
       jamais le tampon ou la phrase de fin tout seuls. Sur téléphone la
       taille d'écriture en fait partie (15 px au minimum : Kalam est large,
       c'est l'équivalent d'un texte courant de 16 px). */
    function essais(e) {
      var nb = e.blocs.filter(function (b) { return sureUrl(b.photo); }).length, liste = [];
      if (deuxPages()) {
        [0.72, 0.6, 0.5, 0.45, 0.4, 0.37, 0.34].slice(0, nb ? 7 : 1).forEach(function (t, i) { liste.push({ photo: t, duo: true, cout: i * 0.1 }); });
        return liste;
      }
      var photos = [{ photo: 0.5, duo: true, cout: 0 }];
      if (nb) photos.push({ photo: 0.36, duo: true, cout: 0.2 }, { photo: 0.5, cout: 0.1 }, { photo: 0.38, cout: 0.3 }, { photo: 0.5, cote: true, cout: 0.6 });
      [[17, 26, 0], [16, 24, 0.5], [15, 22, 1.5]].forEach(function (t) {
        photos.forEach(function (f) { liste.push({ t: t[0], l: t[1], photo: f.photo, duo: f.duo, cote: f.cote, cout: t[2] + f.cout }); });
      });
      return liste;
    }
    function noter(miennes) {
      var n = miennes.length, note = n * 10 + (miennes.veuve ? 5 : 0), photos = miennes.some(function (q) { return q.corps.querySelector('.photo'); });
      miennes.forEach(function (q, i) {
        var c = q.corps, plein = q.plein / q.H;
        if (i === n - 1 && n > 1 && !c.querySelector('.texte, .photo')) note += 9;
        else if (!c.querySelector('.photo')) note += c.querySelector('.fort') ? 0.5 : c.querySelector('.vignette') ? (photos ? 2 : 0) : plein > 0.7 ? 4 : 0;
        if (i < n - 1 && plein < 0.6) note += 2;
      });
      return note;
    }
    /* Le choix est gardé dans le navigateur, et le temps de recherche est
       borné : un carnet de cent articles doit s'ouvrir aussi vite. */
    var CLE_MISES = 'b88-carnet-mises-1', gardees = {}, neuves = {}, finRecherche = performance.now() + 1500;
    try { gardees = JSON.parse(lire(CLE_MISES)) || {}; } catch (x) { /* illisible : on refait */ }
    function choisir(e) {
      var liste = essais(e), debut = pages.length, mieux = Infinity, choix = Math.min(liste.length - 1, deuxPages() ? 2 : 6);
      var cle = e.id + '|' + hasard(JSON.stringify([e.titre, e.blocs, e.etiquette, e.blocs.map(function (b) { return ratios[b.photo]; }), carnet.clientWidth, carnet.style.getPropertyValue('--h-livre') || window.innerHeight, VERSION_MISE]));
      if (gardees[cle] != null && liste[gardees[cle]]) { neuves[cle] = gardees[cle]; return liste[gardees[cle]]; }
      for (var i = 0; i < liste.length; i++) {
        if (performance.now() > finRecherche) return liste[choix];
        var note = noter(composer(e, liste[i])) + liste[i].cout;
        pages.length = debut;
        if (note < mieux - 0.001) { mieux = note; choix = i; }
        if (mieux <= 10 + liste[i].cout) break;
      }
      neuves[cle] = choix;
      return liste[choix];
    }
    function poserEntree(e) {
      return decorer(e, composer(e, e.mise || choisir(e)));
    }
    function composer(e, c) {
      reglage = c.l ? c : null;
      var rendu = composerPages(e, c);
      reglage = null;
      return rendu;
    }
    function composerPages(e, c) {
      var taillePhoto = c.photo;
      var g = hasard(e.id + e.titre), p;
      var compte = 0, miennes = [];

      function nouvelle() {
        var une = !deuxPages() && !miennes.length && jourDit;
        if (p) p.plein = rempli(p);
        p = page('', e.chapitre, e.teinte, miennes.length ? e.titre : une || e.chapitre || 'Journal', e.tampon);
        // Téléphone : l'onglet dit déjà le chapitre, la date prend sa place.
        if (une) p.el.querySelector('.tete span').className = 'feuille-jour';
        p.entree = e.id;
        miennes.push(p);
      }
      function tient(bas) { return rempli(p) + (bas || 0) <= p.H + 0.5; }

      var quand = new Date(Number(e.t));
      var jourDit = e.t && !isNaN(quand) ? quand.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
      nouvelle();
      var h2 = el('h2', '', typo(e.titre));
      p.corps.appendChild(h2);
      if (jourDit && deuxPages()) {
        p.corps.appendChild(div('feuille-jour', jourDit));
        caler(p, p.corps.lastChild);
      } else caler(p, h2);

      if (e.etape != null) {
        var html = cartoucheHTML(donnees.parEtape[String(e.etape)]);
        if (html) {
          p.corps.insertAdjacentHTML('beforeend', html);
          var car = p.corps.lastChild;
          if (getComputedStyle(car).float === 'none') caler(p, car);
        }
      }

      /* Une page de texte sans photo reçoit un petit dessin, que le texte
         contourne. `avantPhoto` : ce qu'il reste à lire avant la prochaine. */
      var avantPhoto = 0;
      function vignette(reste) {
        if (p.corps.querySelector('.vignette, .photo, .cartouche') || reste + avantPhoto < 260) return;
        var v = div('vignette');
        v.setAttribute('aria-hidden', 'true');
        p.corps.appendChild(v);
      }

      // Texte : coupé au mot près quand la page est pleine. `bas` réserve
      // la place du tampon, pour qu'il ne parte jamais seul sur une page.
      function poserTexte(texte, premier, bas) {
        var mots = texte.split(/(\s+)/), debut = 0;
        while (debut < mots.length) {
          vignette(mots.slice(debut).join('').length);
          var par = el('p', 'texte' + (premier && !debut && texte.length > 110 && /^[\p{L}]/u.test(texte) ? ' lettrine' : '') + (debut ? ' suite' : ''));
          p.corps.appendChild(par);
          ecrireTexte(par, mots.slice(debut).join(''));
          par.style.marginBottom = '0';
          if (tient(bas)) { par.style.marginBottom = ''; return; }
          // La réserve du tampon ne vaut que pour la toute fin du texte.
          var a = debut, b = mots.length - 1;
          while (a < b) {
            var m = (a + b + 1) >> 1;
            ecrireTexte(par, mots.slice(debut, m).join(''));
            if (tient(0)) a = m; else b = m - 1;
          }
          ecrireTexte(par, mots.slice(debut, a).join(''));
          var vide = !p.corps.querySelector('h2, .texte:not(:last-child), .photo, .fort, .note');
          // Ni une ligne orpheline en bas, ni trois mots tout seuls en haut.
          if ((a <= debut || par.offsetHeight < p.l * 1.9) && !vide) { par.remove(); nouvelle(); continue; }
          var reste = mots.slice(a).join('').trim();
          if (reste.length < 60) {
            var recul = a;
            while (recul > debut + 12 && mots.slice(recul).join('').trim().length < 90) recul--;
            if (recul > debut + 12) { a = recul; ecrireTexte(par, mots.slice(debut, a).join('')); }
          }
          if (a <= debut) a = debut + 1;
          if (mots.slice(a).join('').trim().length < 30) miennes.veuve = true;
          ecrireTexte(par, mots.slice(debut, a).join('').replace(/\s+$/, ''));
          par.classList.add('coupe');
          while (a < mots.length && /^\s*$/.test(mots[a])) a++;
          debut = a;
          if (debut < mots.length) nouvelle();
        }
      }

      function collerPhoto(b) {
        var style = ['', 'coins', 'trombone'][(g + compte) % 3];
        var angle = (((g >> (compte % 8)) & 1) ? 1 : -1) * (0.8 + ((g >> 3) % 10) / 10);
        compte++;
        var fig = el('figure', 'photo' + (style ? ' ' + style : ''));
        fig.style.setProperty('--angle', angle + 'deg');
        // Repère pour la galerie photo de l'accueil.
        fig.setAttribute('data-galerie', 'journal');
        fig.setAttribute('data-bloc', b.bloc);
        fig.setAttribute('data-date', e.tampon);
        var img = imageDiferee(b.photo + '=w800');
        img.alt = b.legende || 'Photo';
        img.setAttribute('data-srcset', [480, 800, 1200].map(function (w) { return b.photo + '=w' + w + ' ' + w + 'w'; }).join(', '));
        fig.appendChild(img);
        if (b.legende) fig.appendChild(el('figcaption', '', typo(b.legende)));
        return fig;
      }
      function poserPhoto(b, bas, suivant) {
        var r = ratios[b.photo] || 4 / 3, fig = collerPhoto(b), img = fig.querySelector('img');
        // Sur la grande page, une photo sur deux est habillée par le texte.
        var cote = suivant && suivant.t && (deuxPages() ? suivant.t.length > 160 && compte % 2 === 1 : c.cote && suivant.t.length > 90);
        if (cote) fig.className += ' cote' + (!deuxPages() && compte % 2 ? ' gauche' : '');
        else if (!deuxPages()) { fig.style.marginLeft = compte % 2 ? '4%' : 'auto'; fig.style.marginRight = compte % 2 ? 'auto' : '4%'; }
        fig.style.marginTop = '18px';
        fig.style.marginBottom = '12px';

        function essayer() {
          p.corps.appendChild(fig);
          var maxW = p.W * (cote ? 0.46 : r < 1 ? 0.8 : 0.94) - 18, avant = 0;
          img.style.width = '10px'; img.style.height = '0px';
          fig.style.width = Math.round(maxW + 18) + 'px';
          avant = rempli(p);
          var place = p.H - avant - bas;
          fig.style.width = '';
          var h = Math.min(maxW / r, place, p.H * taillePhoto);
          var mini = Math.min(maxW / r, Math.max(deuxPages() ? 150 : 120, p.H * Math.min(0.34, taillePhoto - 0.04)));
          if (h < mini && p.corps.childNodes.length > 1) { fig.remove(); return false; }
          h = Math.max(90, h);
          // Un peu plus petite plutôt qu'une ligne presque vide dessous.
          img.style.height = Math.floor(h) + 'px';
          var trop = rempli(p) % p.l;
          if (trop < p.l * 0.7 && h - trop >= mini) h -= trop;
          img.style.height = Math.floor(h) + 'px';
          img.style.width = Math.floor(h * r) + 'px';
          // Photo étroite : la légende prend plus de lignes que prévu.
          for (var deb; (deb = rempli(p) - p.H + bas) > 0.5 && h > 90;) {
            h = Math.max(90, h - Math.max(4, deb));
            img.style.height = Math.floor(h) + 'px';
            img.style.width = Math.floor(h * r) + 'px';
          }
          img.sizes = Math.ceil(h * r) + 'px';
          if (!cote) caler(p, fig);
          return true;
        }
        if (!essayer()) { nouvelle(); essayer(); }
      }

      /* Deux photos qui se chevauchent : en diagonale si elles sont larges,
         décalées côte à côte si elles sont hautes. */
      function poserDuo(d, bas) {
        var ra = ratios[d[0].photo] || 4 / 3, rb = ratios[d[1].photo] || 4 / 3, hautes = ra < 1.1 && rb < 1.1;
        var boite = div('duo'), A = collerPhoto({ photo: d[0].photo, bloc: d[0].bloc }), B = collerPhoto({ photo: d[1].photo, bloc: d[1].bloc });
        var mots = [d[0].legende, d[1].legende].filter(Boolean).map(typo).join(' · ');
        A.querySelector('img').alt = d[0].legende || 'Photo';
        B.querySelector('img').alt = d[1].legende || 'Photo';
        boite.appendChild(A); boite.appendChild(B);
        if (mots) boite.appendChild(div('duo-mots', mots));
        function essayer(force) {
          p.corps.appendChild(boite);
          boite.style.height = '0px';
          var sous = mots ? boite.lastChild.offsetHeight + 12 : 0, W = p.W, c = 18;
          var wa = W * (hautes ? 0.56 : 0.74) - c, wb = W * (hautes ? 0.5 : 0.62) - c;
          var ha = wa / ra, hb = wb / rb, yb = hautes ? ha * 0.2 : ha * 0.68;
          var H = Math.max(ha, yb + hb), marge = 42;   // bords blancs et inclinaison compris
          var place = Math.min(p.H - rempli(p) - bas - sous - marge, p.H * clamp(taillePhoto * 1.35, 0.42, 0.8));
          var k = Math.min(1, place / H);
          if (k < 0.66 && !force) { boite.remove(); return false; }
          k = Math.max(0.3, k);
          var gauche = (W - W * k) / 2;
          [[A, wa, ha, gauche, 0, -3.5], [B, wb, hb, 0, yb, 3]].forEach(function (x, i) {
            var im = x[0].querySelector('img');
            im.style.width = Math.floor(x[1] * k) + 'px';
            im.style.height = Math.floor(x[2] * k) + 'px';
            im.sizes = Math.ceil(x[1] * k) + 'px';
            x[0].style.top = Math.round(x[4] * k) + 'px';
            x[0].style[i ? 'right' : 'left'] = Math.round(gauche) + 'px';
            x[0].style.setProperty('--angle', x[5] + 'deg');
          });
          boite.style.height = Math.round(H * k + 24 + sous) + 'px';
          caler(p, boite);
          return true;
        }
        if (!essayer(p.corps.childNodes.length === 0)) { nouvelle(); essayer(true); }
      }
      // Phrase en grand ou note dans la marge : d'un seul tenant.
      function poserMot(cls, texte, bas) {
        var m = el('p', cls, texte);
        p.corps.appendChild(m);
        caler(p, m);
        if (!tient(bas) && p.corps.childNodes.length > 1) { m.style.marginBottom = ''; m.remove(); nouvelle(); p.corps.appendChild(m); caler(p, m); }
      }

      var suite = gestes(e, c.duo);
      var basse = deuxPages() ? 82 : 58, premierTexte = true;
      suite.forEach(function (s, i) {
        var bas = i === suite.length - 1 ? basse + (s.t ? 0 : p.l) : 0;
        avantPhoto = 0;
        for (var j = i + 1; j < suite.length && !suite[j].photo && !suite[j].duo; j++) avantPhoto += (suite[j].t || suite[j].fort || suite[j].note).length;
        if (s.t) { poserTexte(s.t, premierTexte, bas); premierTexte = false; }
        else if (s.fort) poserMot('fort', s.fort, bas && basse);
        else if (s.note) poserMot('note', s.note, bas && basse);
        else if (s.duo) poserDuo(s.duo, bas);
        else poserPhoto(s, bas, suite[i + 1]);
      });

      // Fin de l'entrée : étiquette, partage et tampon du jour.
      var fin = div('cloture'), gauche = div('cloture-g');
      if (e.etiquette) gauche.appendChild(el('span', 'etiquette', e.etiquette));
      var part = el('button', 'partage-page', 'Partager');
      part.type = 'button';
      part.setAttribute('aria-label', 'Partager cette page : ' + e.titre);
      part.addEventListener('click', function () { adresse(e.id); B88.partager(part); });
      gauche.appendChild(part);
      fin.appendChild(gauche);
      fin.appendChild(el('span', 'feuille-date', e.tampon));
      var dernier = p.corps.lastChild;
      if (dernier && dernier.classList.contains('texte')) dernier.style.marginBottom = '6px';
      p.corps.appendChild(fin);
      if (!tient(0)) { fin.remove(); nouvelle(); p.corps.appendChild(fin); }
      p.plein = rempli(p);
      return miennes;
    }
    function decorer(e, miennes) {
      var g = hasard(e.id + e.titre);
      var scenes = scenesPour(e.etiquette + ' ' + e.titre + ' ' + e.chapitre,
        e.blocs.map(function (b) { return b.texte + ' ' + b.legende; }).join(' '), g);
      miennes.forEach(function (q, i) {
        face.textContent = '';
        face.appendChild(q.el);
        tremble(q.corps, g + i * 31);
        Array.prototype.forEach.call(q.corps.querySelectorAll('.vignette'), function (v) { v.appendChild(imageDiferee(IMAGES + 'motif-' + motifNeuf(g + i) + '.webp')); });
        var h = ajouterDecor(q, neuve(scenes)), gg = g + i * 7;
        var libre = q.totalH - q.haut - rempli(q) - h;
        if (libre > 70) {
          var t = Math.min(150, libre * 0.84);
          ajouterMotif(q, motifNeuf(gg), t, { right: q.totalW * 0.2, top: q.haut + rempli(q) + (libre - t) / 2 }, (gg % 40) - 20);
        } else if (!h && gg % 3 === 0) {
          ajouterMotif(q, 'cafe', q.totalW * 0.34, { right: -q.totalW * 0.1, top: q.totalH * 0.55 }, gg % 360);
        }
      });
    }

    /* ---------- Assemblage : garde, sommaire, chapitres, fin ---------- */
    garde.classList.remove('vue');
    var pg = { el: garde, chap: '', entree: null };
    pages.push(pg);
    face.textContent = '';
    face.appendChild(garde);
    var corpsG = garde.querySelector('.feuille-corps'), intG = garde.querySelector('.feuille-int');
    var scG = garde.querySelector('.decor');
    if (scG) scG.remove();
    var stG = getComputedStyle(intG);
    var placeG = intG.clientHeight - parseFloat(stG.paddingTop) - parseFloat(stG.paddingBottom);
    for (var ech = 1.08; ech > 0.6; ech -= 0.04) {
      corpsG.style.setProperty('--e', ech.toFixed(2));
      if (corpsG.offsetHeight <= placeG * (ech > 0.76 ? 0.76 : 0.96)) break;
    }
    pg.corps = corpsG;
    pg.haut = parseFloat(stG.paddingTop);
    pg.totalH = garde.clientHeight;
    pg.totalW = garde.clientWidth;
    ajouterDecor(pg, 'montagnes');

    // Le sommaire
    var chapitres = donnees.chapitres, rangees = [];
    if (donnees.entrees.length) {
      var s = null;
      var pageSommaire = function () {
        s = page('sommaire', '', '#b4561a', 'Sommaire', '');
        s.sommaire = true;
      };
      pageSommaire();
      var hs = el('h2', '', 'Sommaire');
      s.corps.appendChild(hs);
      caler(s, hs);
      chapitres.forEach(function (c) {
        var titre = div('som-chap', c.nom || 'Journal');
        titre.style.setProperty('--teinte', c.teinte);
        s.corps.appendChild(titre);
        if (rempli(s) + s.l * 2 > s.H) { titre.remove(); pageSommaire(); s.corps.appendChild(titre); }
        c.entrees.forEach(function (e) {
          var b = el('button', 'som-ligne');
          b.type = 'button';
          b.style.setProperty('--teinte', c.teinte);
          b.appendChild(el('span', 'som-nom', e.titre));
          if (e.neuve) b.appendChild(el('span', 'som-neuf', 'nouveau'));
          b.appendChild(el('span', 'som-page', ''));
          s.corps.appendChild(b);
          if (rempli(s) > s.H) { b.remove(); pageSommaire(); s.corps.appendChild(b); }
          rangees.push({ el: b, id: e.id });
        });
      });
      pages.filter(function (x) { return x.sommaire; }).forEach(function (x) {
        face.textContent = '';
        face.appendChild(x.el);
        ajouterDecor(x, 'table');
      });
    }

    // Les plus récentes d'abord : ce sont elles qu'on vient lire.
    donnees.entrees.slice().reverse().forEach(function (e) { e.mise = choisir(e); });
    // Les autres tailles d'écran restent en réserve, sans grossir sans fin.
    if (Object.keys(gardees).length < 400) Object.keys(gardees).forEach(function (k) { if (neuves[k] == null) neuves[k] = gardees[k]; });
    ecrire(CLE_MISES, JSON.stringify(neuves));
    chapitres.forEach(function (c) {
      // Une seule page à l'écran : l'onglet et l'en-tête disent déjà le
      // chapitre, une page rien que pour son titre allongerait la lecture.
      if (c.nom && deuxPages()) {
        var o = page('ouverture', c.nom, c.teinte, '', '');
        o.ouverture = true;
        o.corps.appendChild(el('span', 'ouv-sur', 'Chapitre'));
        o.corps.appendChild(el('h2', '', c.nom));
        var n = c.entrees.length, a = c.entrees[0].tampon, z = c.entrees[n - 1].tampon;
        o.corps.appendChild(el('span', 'ouv-info', n + (n > 1 ? ' entrées' : ' entrée') + ' · ' + (a === z ? a : a + ' → ' + z)));
        var h = ajouterDecor(o, neuve(scenesPour(c.nom, '', hasard(c.nom))));
        var trou = o.totalH - o.haut - rempli(o) - h;
        if (trou > 90) {
          var t = Math.min(170, trou * 0.85);
          ajouterMotif(o, motifNeuf(hasard(c.nom)), t, { left: (o.totalW - t) / 2, top: o.haut + rempli(o) + (trou - t) / 2 }, (hasard(c.nom) % 16) - 8);
        }
      }
      c.entrees.forEach(poserEntree);
    });

    // La dernière page
    var f = page('epilogue', '', '#b4561a', '', '');
    f.epilogue = true;
    f.corps.appendChild(el('span', 'ouv-sur', 'La suite'));
    // En jours de calendrier, comme les tampons J-… des entrées.
    var minuit = function (t) { return new Date(t).setHours(0, 0, 0, 0); };
    var jours = donnees.depart ? Math.round((minuit(donnees.depart) - minuit(Date.now())) / 86400000) : 0;
    if (jours > 0) {
      f.corps.appendChild(div('epi-jours', jours + (jours > 1 ? ' jours' : ' jour')));
      f.corps.appendChild(el('p', 'epi-mot', 'avant le départ. Les prochaines pages sont encore blanches.'));
    } else {
      f.corps.appendChild(el('h2', '', 'À suivre'));
      f.corps.appendChild(el('p', 'epi-mot', 'La prochaine page s’écrit quelque part sur la route.'));
    }
    var liens = div('epi-liens');
    [['../livre-dor/carte-vivante.html', 'Laisser un mot'], ['etapes.html', 'Suivre les étapes']].forEach(function (x) {
      var a = el('a', '', x[1]);
      a.href = x[0];
      liens.appendChild(a);
    });
    f.corps.appendChild(liens);
    ajouterDecor(f, neuve(['route', 'bivouac']));

    livre.remove();
    rangees.forEach(function (r) {
      for (var i = 0; i < pages.length; i++) if (pages[i].entree === r.id) { r.page = i; break; }
      r.el.querySelector('.som-page').textContent = String(r.page + 1);
    });
    return { pages: pages, rangees: rangees };
  }

  /* L'adresse suit l'entrée ouverte : partager la page mène au bon endroit.
     On note que c'est le carnet qui l'a écrite : en rechargeant, elle ne
     doit pas passer pour un lien reçu et rouvrir la dernière page lue. */
  function adresse(id) {
    try {
      history.replaceState(id ? { carnet: id } : null, '', location.pathname + location.search + (id ? '#p=' + encodeURIComponent(id) : ''));
    } catch (e) {}
  }
  /* #p=<entrée>, et &photo=<bloc> quand le lien vient d'une photo du hub. */
  function idAdresse() {
    var m = /^#p=([^&]+)(?:&photo=(\d+))?$/.exec(location.hash);
    if (!m) return null;
    try {
      var id = decodeURIComponent(m[1]);
      return history.state && history.state.carnet === id && !m[2] ? null : { id: id, photo: m[2] };
    } catch (e) { return null; }
  }

  /* =================================================================
     LE LIVRE — le même à toutes les tailles
     ================================================================= */
  var CLE_GARDE = 'b88-carnet-garde', CLE_VU = 'b88-carnet-vu', CLE_GLISSE = 'b88-carnet-glisse';

  function monter(donnees, couv, cadre, garde, reprise) {
    figerHauteur();
    var mise = mettreEnPages(donnees, garde), pages = mise.pages;
    var n = pages.length;
    var L = 1 + Math.ceil(n / 2);            /* nombre de feuillets, couverture comprise */
    var maxQ = (n % 2) ? L - 1 : L;          /* dernier état atteignable */
    var DUR = reduit ? 350 : deuxPages() ? 1100 : 850;           /* durée d'un tour de page (ms) */
    var ang = [], tilt = [], jeton = [], cache = [], aOnglet = [];
    for (var i = 0; i < L; i++) { ang.push(0); tilt.push(null); jeton.push(0); cache.push(''); aOnglet.push(false); }
    var actifs = 0, verrou = false, drag = null, mort = false, attente = null;   /* attente : page demandée pendant une animation */
    /* Mode une page : quelle moitié du livre on regarde, et où en est
       la caméra (0 % = moitié droite, 50 % = moitié gauche). */
    var cote = 'd', cam = 0, panT = null;
    var dernierCote = (n % 2) ? 'd' : 'g';   /* dernière page atteignable */
    var appelT = null, aTourne = false;

    /* Page n° i (0 = garde) : état du livre et moitié où elle se trouve */
    function etatPour(i) { return { q: Math.min(maxQ, Math.floor(i / 2) + 1 + (i % 2)), cote: (i % 2) ? 'g' : 'd' }; }
    function pageCourante() {
      var q = cur();
      if (q < 1) return -1;
      var i = deuxPages() ? 2 * q - 3 : (cote === 'd' ? 2 * q - 2 : 2 * q - 3);
      return clamp(i, 0, n - 1);
    }
    function indexEntree(id) {
      if (id == null) return -1;
      for (var i = 0; i < n; i++) if (pages[i].entree === id) return i;
      return -1;
    }
    /* Entrée visible (sur deux pages : celle de gauche d'abord) */
    function entreeVisible() {
      var i = pageCourante();
      if (i < 0) return null;
      return pages[i].entree || (deuxPages() && pages[i + 1] && cur() > 1 ? pages[i + 1].entree : null);
    }

    pages.forEach(function (p, j) { if (!(j === n - 1 && n % 2) && !p.el.querySelector('.pli')) p.el.appendChild(div('pli')); });

    /* Construction du livre */
    var plat = simple();
    var livre = div('livre ferme' + (plat ? ' simple' : ''));
    livre.setAttribute('data-niamh', 'livre');
    livre.innerHTML = '<div class="plat-d"><div class="elastique"></div></div>' +
      '<div class="pile pile-g"></div><div class="pile pile-d"></div>' +
      '<div class="ombre g"></div><div class="ombre d"></div><div class="signet"></div>';

    var cf = div('face d couv-av');
    cf.setAttribute('role', 'button');
    cf.tabIndex = 0;
    cf.setAttribute('aria-label', 'Ouvrir le journal');
    cf.innerHTML = '<div class="charniere"></div><div class="elast-couv"></div><div class="couv-pos"></div>';
    cf.querySelector('.couv-pos').appendChild(cadre);
    var cb = div('face g verso couv-int');
    cb.innerHTML = '<div class="endpaper"><div class="ex-libris"><span></span><strong></strong></div></div>';
    cb.querySelector('span').textContent = TEXTES.exlibris;
    cb.querySelector('strong').textContent = TEXTES.proprio;

    function face(cls, p) { var f = div('face ' + cls); f.appendChild(p ? p.el : div('feuille vide')); return f; }
    var leaves = [];
    for (var k = 0; k < L; k++) {
      var lf = div('leaf');
      if (k === 0) { lf.appendChild(cf); lf.appendChild(cb); }
      else {
        lf.appendChild(face('d', pages[2 * k - 2]));
        lf.appendChild(face('g verso', pages[2 * k - 1]));
      }
      livre.appendChild(lf);
      leaves.push(lf);
    }

    var faces = [];                          /* 0 couverture, 1 son revers, 2 garde… */
    leaves.forEach(function (lf) { faces.push(lf.children[0], lf.children[1]); });

    function activer(e, fn) {
      e.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(); }
      });
    }

    /* Onglets de chapitre, collés au feuillet qui ouvre le chapitre */
    var chaps = [];
    pages.forEach(function (p, j) {
      if (p.chap && !chaps.some(function (c) { return c.nom === p.chap; })) chaps.push({ nom: p.chap, j: j });
    });
    var hLivre = 0;
    var hOng = 120;

    chaps.forEach(function (c, idx) {
      var kf = Math.floor(c.j / 2) + 1;
      var o = div('onglet');
      o.setAttribute('role', 'button');
      o.tabIndex = 0;
      o.setAttribute('aria-label', 'Aller au chapitre : ' + c.nom);
      o.innerHTML = '<div class="o-av"><span class="lib"></span></div><div class="o-ar"><span class="lib"></span></div>';
      Array.prototype.forEach.call(o.querySelectorAll('.lib'), function (s) { s.textContent = c.nom; });
      o.addEventListener('click', function () { allerPage(c.j); });
      activer(o, function () { allerPage(c.j); });
      leaves[kf].appendChild(o);
      aOnglet[kf] = true;
      c.el = o;
    });

    function coin(cls, label) {
      var b = el('button', 'coin ' + cls);
      b.type = 'button';
      b.setAttribute('aria-label', label);
      return b;
    }
    var cg = coin('g', 'Page précédente'), cd = coin('d', 'Page suivante');
    livre.appendChild(cg);
    livre.appendChild(cd);
    carnet.classList.add('livre-actif');
    carnet.appendChild(livre);

    hLivre = livre.offsetHeight;
    hOng = clamp(Math.floor((hLivre - 70) / Math.max(1, chaps.length)) - 10, 60, 160);
    chaps.forEach(function (c, idx) {
      c.el.style.top = (36 + idx * (hOng + 10)) + 'px';
      c.el.style.height = hOng + 'px';
    });

    /* Nombre de feuillets tournés (côté gauche) */
    function cur() { var c = 0; for (var i = 0; i < L; i++) if (ang[i] >= 90) c++; return c; }

    var charge = [];
    // Livre fermé : les images des pages attendent que la couverture soit
    // affichée, elles ne doivent pas la retarder.
    var imagesPermises = false;
    function permettreImages() { if (!imagesPermises && !mort) { imagesPermises = true; cache = []; render(); } }
    /* Dessin : appelé à chaque image de l'animation */
    /* Version à plat : `pos` est le numéro de la face regardée (0 = la
       couverture), avec des virgules pendant un geste. */
    var trancheVue = '', ombres = livre.querySelectorAll('.ombre');
    var lueurs = leaves.map(function (lf) {
      return [0, 1].map(function (i) { var x = div('lueur'); lf.children[i].appendChild(x); return x; });
    });
    var facesVues = [];
    function renderPlat() {
      var q = cur(), pos = null, k;
      for (k = 0; k < L; k++) if (ang[k] > 0.4 && ang[k] < 179.6) { pos = 2 * k + ang[k] / 180; break; }
      if (pos === null) pos = q === 0 ? 0 : 2 * q - (drag && drag.cam != null ? drag.cam : cam) / 50;
      var i = Math.floor(pos + 0.0005), part = Math.max(0, pos - i), vues = [i];
      if (part > 0.0005) vues.push(i + 1);
      facesVues.forEach(function (f) { if (vues.indexOf(f) < 0) faces[f].classList.remove('vue', 'dessus', 'glisse'); });
      vues.forEach(function (f, rang) {
        if (!faces[f]) return;
        faces[f].classList.add('vue');
        faces[f].classList.toggle('dessus', rang === 0);
        faces[f].classList.toggle('glisse', rang === 0 && vues.length > 1);
        faces[f].style.transform = rang === 0 && vues.length > 1 ? 'translateX(' + (-part * 104).toFixed(2) + '%)' : '';
      });
      facesVues = vues;
      // La page regardée et ses voisines chargent leurs images.
      if (imagesPermises) for (k = Math.max(1, (i >> 1) - 1); k <= Math.min(L - 1, (i >> 1) + 1); k++) {
        if (!charge[k]) { charge[k] = true; charger(leaves[k]); }
      }
      livre.classList.toggle('ferme', q === 0);
    }
    function render() {
      if (plat) { renderPlat(); return; }
      var ng = 0, nd = 0, q = cur(), osd = 0, osg = 0;
      for (var k = 0; k < L; k++) { if (k > 0) { ng += ang[k] / 180; nd += 1 - ang[k] / 180; } }
      // La tranche déborde du cadre : on la limite quand la place manque.
      var plafond = deuxPages() ? 38 : 12;
      var tg = Math.min(ng * 1.7, plafond), td = Math.min(nd * 1.7, plafond);
      /* Une variable posée sur le livre fait recalculer le style de toutes ses
         pages : sur téléphone la tranche attend la fin du geste, et l'ombre
         et la lumière sont posées droit sur leurs calques. */
      var enVol = ang.some(function (x) { return x > 0.4 && x < 179.6; });
      var tranche = tg.toFixed(1) + '|' + td.toFixed(1);
      if (tranche !== trancheVue && (deuxPages() || !enVol || !trancheVue)) {
        trancheVue = tranche;
        livre.style.setProperty('--t-g', tg.toFixed(1) + 'px');
        livre.style.setProperty('--t-d', td.toFixed(1) + 'px');
      }
      for (k = 0; k < L; k++) {
        var a = ang[k];
        if (a < 0.4) a = 0; else if (a > 179.6) a = 180;
        var vol = a > 0 && a < 180;
        var s = Math.sin(a * Math.PI / 180);
        var z = vol ? 1000 + k : (a >= 90 ? (k === 0 ? 1 : k + 2) : L - k + 3);
        var vis = vol || k === 0 || (k >= q - 2 && k <= q + 1);
        if (k > 0 && vis && !charge[k] && imagesPermises) { charge[k] = true; charger(leaves[k]); }
        var tr;
        if (vol && !reduit) {
          var t = tilt[k] !== null ? tilt[k] : s * 1.4;
          tr = 'translateZ(' + (s * 16).toFixed(1) + 'px) rotateX(' + t.toFixed(2) + 'deg) rotateY(' + (-a).toFixed(2) + 'deg)';
        } else {
          tr = 'rotateY(' + (-a).toFixed(2) + 'deg)';
        }
        var lum = vol ? (s * 0.55).toFixed(2) : '0';
        var tt = (a < 90 ? td : tg) + 14;
        var cle = tr + '|' + z + '|' + vis + '|' + lum + '|' + (aOnglet[k] ? tt.toFixed(1) : '');
        if (cache[k] !== cle) {
          cache[k] = cle;
          var lf = leaves[k];
          lf.style.transform = tr;
          lf.style.zIndex = z;
          lf.classList.toggle('tourne', a >= 90);
          lf.style.visibility = vis ? '' : 'hidden';
          lueurs[k][0].style.opacity = lueurs[k][1].style.opacity = lum;
          if (aOnglet[k]) lf.style.setProperty('--tt', tt.toFixed(1) + 'px');
        }
        if (vol) {
          osd = Math.max(osd, s * (1 - a / 180) * 0.9);
          osg = Math.max(osg, s * (a / 180) * 0.9);
        }
      }
      ombres[0].style.opacity = osg.toFixed(2);
      ombres[1].style.opacity = osd.toFixed(2);
      if (deuxPages()) {
        cam = 0;
        livre.style.transform = 'translateX(' + (-25 * (1 - ang[0] / 180)).toFixed(3) + '%)';
        livre.classList.remove('vue-g');
        livre.classList.remove('vue-d');
      } else {
        /* Une seule page visible : la caméra suit la feuille qui tourne,
           puis se cale sur la moitié qu'on lit. */
        var kv = -1;
        if (drag && drag.parti && drag.g.k != null) kv = drag.g.k;
        else for (k = 0; k < L; k++) { if (ang[k] > 0.4 && ang[k] < 179.6) { kv = k; break; } }
        if (drag && drag.cam != null) cam = drag.cam;
        else cam = (kv >= 0 && !verrou) ? 50 * ang[kv] / 180 : (cote === 'g' ? 50 : 0);
        livre.style.transform = 'translateX(' + cam.toFixed(2) + '%)';
        livre.classList.toggle('vue-g', cote === 'g');
        livre.classList.toggle('vue-d', cote !== 'g');
      }
      livre.classList.toggle('ferme', ang[0] < 90);
    }

    /* ---------- Barre de lecture et onglets des écrans étroits ---------- */
    var barre = el('nav', 'barre repos');
    barre.setAttribute('aria-label', 'Lecture du carnet');
    barre.setAttribute('data-niamh', 'ruban');
    var bSom = el('button', 'sommaire', 'Sommaire'), bPrec = el('button', 'fleche', '‹'), bSuiv = el('button', 'fleche', '›');
    [bSom, bPrec, bSuiv].forEach(function (b) { b.type = 'button'; });
    bPrec.setAttribute('aria-label', 'Page précédente');
    bSuiv.setAttribute('aria-label', 'Page suivante');
    var route = div('barre-route'), nomPage = div('barre-nom'), curseur = el('input');
    curseur.type = 'range';
    curseur.min = 1;
    curseur.setAttribute('aria-label', 'Position dans le carnet');
    route.appendChild(nomPage);
    route.appendChild(curseur);
    [bSom, bPrec, route, bSuiv].forEach(function (x) { barre.appendChild(x); });
    bSom.hidden = !mise.rangees.length;
    if (bSom.hidden) barre.style.gridTemplateColumns = '44px 1fr 44px auto';
    bPrec.addEventListener('click', function () { tourner(-1); });
    bSuiv.addEventListener('click', function () { tourner(1); });
    bSom.addEventListener('click', function () { allerPage(1); });
    carnet.parentNode.insertBefore(barre, carnet.nextSibling);
    // La bulle de Niamh (assistant-bivouac88/js/bulle.js) vit au bout de la barre.
    var niamh = document.querySelector('.b88-niamh-bulle');
    if (niamh) barre.appendChild(niamh);

    var ongletsChap = el('nav', 'onglets-chap');
    ongletsChap.setAttribute('aria-label', 'Chapitres du carnet');
    chaps.forEach(function (c) {
      var b = el('button', 'ong', c.nom);
      b.type = 'button';
      b.setAttribute('aria-label', 'Aller au chapitre : ' + c.nom);
      b.addEventListener('click', function () { if (cur() === 0) ouvrir(c.j); else allerPage(c.j); });
      ongletsChap.appendChild(b);
      c.bouton = b;
    });
    if (chaps.length || donnees.provisoire) carnet.parentNode.insertBefore(ongletsChap, carnet);

    function libelle(i) {
      if (i < 0) return '';
      var p = pages[i], nom = p.chap || (p.sommaire ? 'Sommaire' : p.epilogue ? 'La suite' : 'Bienvenue');
      // Une seule page à l'écran : la place manque, et l'onglet dit déjà le chapitre.
      if (!deuxPages()) return 'Page ' + (i + 1) + '/' + n;
      var droite = i > 0 && i + 1 < n;
      return nom + ' · ' + (i + 1) + (droite ? '-' + (i + 2) : '') + '/' + n;
    }
    // Le vélo s'arrête à ce qu'on voit d'un coup : une double page (1, 2-3, 4-5…),
    // ou une page sur les écrans étroits.
    function crans() { return deuxPages() ? maxQ : n; }
    function cranPage() { return deuxPages() ? Math.max(0, 2 * curseur.value - 3) : curseur.value - 1; }
    // Pendant qu'on fait glisser le vélo, seul le libellé change ; le
    // livre bouge quand on le lâche.
    var enMain = false;
    curseur.addEventListener('input', function () { enMain = true; nomPage.textContent = libelle(cranPage()); });
    curseur.addEventListener('change', function () { enMain = false; allerPage(cranPage()); });
    curseur.addEventListener('blur', function () { if (enMain) { enMain = false; etat(); } });

    /* État de l'interface : coins, onglets, barre, adresse */
    function etat() {
      if (mort) return;
      var q = cur(), i = pageCourante();
      var fin = q >= maxQ && (deuxPages() || cote === dernierCote);
      cg.hidden = q <= 0;
      cd.hidden = q <= 0 || fin;
      var nomActif = i < 0 ? '' : (pages[i].chap || (deuxPages() && q > 1 && pages[i + 1] ? pages[i + 1].chap : ''));
      chaps.forEach(function (c) {
        var actif = c.nom === nomActif;
        c.el.classList.toggle('actif', actif);
        var etait = c.bouton.classList.contains('actif');
        c.bouton.classList.toggle('actif', actif);
        if (actif) {
          c.bouton.setAttribute('aria-current', 'true');
          /* Beaucoup de chapitres : la rangée défile, on ramène l'onglet
             courant sous les yeux sans bouger la page. */
          if (!etait) ongletsChap.scrollLeft = c.bouton.offsetLeft - 40;
        } else c.bouton.removeAttribute('aria-current');
      });
      barre.classList.toggle('repos', q < 1);
      document.body.classList.toggle('carnet-ouvert', q > 0);
      if (q < 1) { adresse(null); return; }
      if (attente !== null && !actifs && !verrou && !drag) {   // page demandée pendant que le livre bougeait
        var suite = attente;
        attente = null;
        setTimeout(function () { if (!mort) allerPage(suite); }, 0);
      }
      if (!enMain && attente === null) {
        curseur.max = crans();
        curseur.value = deuxPages() ? q : i + 1;
        curseur.setAttribute('aria-valuetext', libelle(i));
        nomPage.textContent = !deuxPages() && !lire(CLE_GLISSE) && !aTourne ? 'Glisse ›' : libelle(i);
      }
      bPrec.disabled = false;
      bSuiv.disabled = fin;
      adresse(entreeVisible());
      if (donnees.derniere) ecrire(CLE_VU, String(donnees.derniere));
    }

    /* Animation d'un feuillet vers un angle cible */
    function anim(k, cible, dur, opt) {
      opt = opt || {};
      var de = ang[k], id = ++jeton[k], t0 = null;
      if (!opt.doux) actifs++;
      function fin() { if (!opt.doux) actifs--; }
      if (de === cible) { fin(); render(); etat(); if (opt.fini) opt.fini(); return; }
      tilt[k] = null;
      function pas(t) {
        if (mort) return;
        if (jeton[k] !== id) { fin(); return; }
        if (t0 === null) t0 = t;
        var u = Math.min(1, (t - t0) / dur);
        ang[k] = de + (cible - de) * ease(u);
        render();
        if (u < 1) requestAnimationFrame(pas);
        else { fin(); etat(); if (opt.fini) opt.fini(); }
      }
      requestAnimationFrame(pas);
    }
    function dureePour(k, cible) { return plat ? 380 : Math.max(300, DUR * Math.abs(cible - ang[k]) / 180); }
    function premier() {
      if (cur() >= 1) { aTourne = true; ecrire(CLE_GLISSE, '1'); clearTimeout(appelT); }
    }

    /* Mode une page : on glisse d'une moitié du livre à l'autre sans
       tourner la feuille. C'est ce qui rend toutes les pages lisibles. */
    function glisser() {
      livre.classList.add('pan');
      clearTimeout(panT);
      panT = setTimeout(function () { livre.classList.remove('pan'); }, 420);
    }
    function panVers(nouveau) {
      if (cote === nouveau) return;
      cote = nouveau;
      if (plat) { glisserPlat(); return; }
      glisser();
      render();
      etat();
    }
    function glisserPlat() {
      var de = cam, vers = cote === 'g' ? 50 : 0, t0 = null;
      var dur = reduit ? 1 : 120 + 260 * Math.abs(vers - de) / 50;
      actifs++;
      function pas(t) {
        if (mort) return;
        if (t0 === null) t0 = t;
        var u = Math.min(1, (t - t0) / dur);
        cam = de + (vers - de) * (1 - Math.pow(1 - u, 3));
        render();
        if (u < 1) requestAnimationFrame(pas);
        else { actifs--; etat(); }
      }
      requestAnimationFrame(pas);
    }
    /* À plat, on ne feuillette pas : la page demandée apparaît en fondu. */
    var finSaut = 0;
    function sauter(c) {
      for (var k = 0; k < L; k++) { jeton[k]++; ang[k] = k < c.q ? 180 : 0; }
      cote = c.cote;
      cam = cote === 'g' ? 50 : 0;
      render();
      etat();
      livre.classList.remove('saute');
      void livre.offsetWidth;
      livre.classList.add('saute');
      // Retirée aussitôt, sinon le fondu se rejouerait à chaque page tournée.
      clearTimeout(finSaut);
      finSaut = setTimeout(function () { livre.classList.remove('saute'); }, 300);
    }

    /* Ce que ferait un geste vers l'avant (+1) ou l'arrière (-1) */
    function geste(sens) {
      var q = cur();
      if (!deuxPages() && q >= 1) {
        if (sens > 0 && cote === 'g') return (q >= maxQ && dernierCote === 'g') ? null : { pan: 'd' };
        if (sens < 0 && cote === 'd') return { pan: 'g' };
      }
      if (sens > 0 && q >= maxQ) return null;
      var k = sens > 0 ? q : q - 1;
      return k < 0 ? null : { k: k };
    }

    function tourner(sens) {
      if (actifs || verrou || drag) return;
      if (cur() === 0) { if (sens > 0) ouvrir(); return; }
      var g = geste(sens);
      if (!g) return;
      premier();
      if (g.pan) { panVers(g.pan); return; }
      var cible = sens > 0 ? 180 : 0;
      if (!deuxPages()) { cote = sens > 0 ? 'g' : 'd'; if (plat) cam = cote === 'g' ? 50 : 0; }
      anim(g.k, cible, dureePour(g.k, cible));
    }

    /* Aller à une page précise. Les feuillets défilent en éventail ; sur
       une longue distance, ceux du milieu passent d'un coup. */
    function allerPage(i) {
      if (actifs || verrou || drag) { attente = i; return true; }
      var c = etatPour(clamp(i, 0, n - 1)), q = cur();
      if (plat) { premier(); sauter(c); return true; }
      var cc = deuxPages() ? null : c.cote;
      if (c.q === q) { if (cc && cc !== cote) { premier(); panVers(cc); } else etat(); return true; }
      premier();
      var sens = c.q > q ? 1 : -1, nb = Math.abs(c.q - q), vite = reduit ? 250 : 520, file = [], s;
      for (s = 0; s < nb; s++) {
        var k = sens > 0 ? q + s : q - s - 1;
        if (nb > 6 && s >= 3 && s < nb - 3) { jeton[k]++; ang[k] = sens > 0 ? 180 : 0; }
        else file.push(k);
      }
      verrou = true;
      if (cc) { cote = cc; glisser(); }
      file.forEach(function (k, s) {
        setTimeout(function () {
          if (mort) return;
          anim(k, sens > 0 ? 180 : 0, vite, { fini: function () { if (s === file.length - 1) { verrou = false; render(); etat(); } } });
        }, s * 90);
      });
      return true;
    }

    /* Le carnet ouvert se cale sous le menu : la page entière est visible. */
    function caler() {
      var menu = document.querySelector('.menu-site');
      var repere = !deuxPages() && chaps.length ? ongletsChap : carnet;
      var y = window.pageYOffset + repere.getBoundingClientRect().top - (menu ? menu.offsetHeight : 0) - 5;
      window.scrollTo({ top: Math.max(0, y), behavior: reduit ? 'auto' : 'smooth' });
    }

    /* Ouvrir : à la page demandée, sinon à la page de garde la première
       fois (on tourne les pages soi-même), puis au sommaire. Jamais à la
       dernière page lue : demande de Tito, 25/12. */
    function ouvrir(cible) {
      // Couverture affichée avant les pages : l'ouverture attend leur arrivée.
      if (donnees.provisoire) { donnees.provisoire(); return; }
      if (actifs || verrou || drag || cur() !== 0) return;
      if (cible == null) cible = indexDepart();
      permettreImages();
      caler();
      if (plat) { sauter(etatPour(Math.max(0, cible))); return; }
      cote = 'g';
      anim(0, 180, dureePour(0, 180), { fini: function () {
        if (cible >= 0) allerPage(cible);
        else { cote = 'd'; if (!deuxPages()) glisser(); render(); etat(); }
        appelT = setTimeout(appel, 3000);
      } });
    }
    /* -1 = la page de garde */
    function indexDepart() {
      if (!mise.rangees.length) return -1;
      if (!lire(CLE_GARDE)) { ecrire(CLE_GARDE, '1'); return -1; }
      return 1;
    }

    mise.rangees.forEach(function (r) { r.el.addEventListener('click', function () { allerPage(r.page); }); });

    /* Le coin se soulève quand la souris passe dessus */
    function souleve(sens, on) {
      if (plat) return;
      if (actifs || verrou || drag || cur() === 0) return;
      var g = geste(sens);
      if (!g || g.pan) return;
      anim(g.k, sens > 0 ? (on ? 8 : 0) : (on ? 172 : 180), 220, { doux: true });
    }
    cd.addEventListener('mouseenter', function () { souleve(1, true); });
    cg.addEventListener('mouseenter', function () { souleve(-1, true); });
    cd.addEventListener('mouseleave', function () { souleve(1, false); });
    cg.addEventListener('mouseleave', function () { souleve(-1, false); });

    /* ---------- Le geste ----------
       Un coin (souris ou doigt) ou, au doigt, n'importe où sur la page :
       la feuille suit. Un mouvement vertical laisse défiler le site. */
    var avaleClic = false;
    function noter(e) {
      drag.pts.push({ x: e.clientX, t: performance.now() });
      if (drag.pts.length > 8) drag.pts.shift();
    }
    livre.addEventListener('pointerdown', function (e) {
      avaleClic = false;
      if (drag || actifs || verrou || !e.isPrimary || (e.button !== undefined && e.button > 0)) return;
      var c = e.target.closest('.coin');
      if (!c && e.pointerType === 'mouse' || donnees.provisoire) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, sens: c ? (c === cd ? 1 : -1) : 0, coin: !!c, g: null, parti: false, pts: [] };
      noter(e);
    });
    livre.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0, W = livre.offsetWidth / (plat ? 1 : 2);
      if (!drag.parti) {
        if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return;
        if (!drag.coin && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        if (Math.abs(dx) < 9) return;
        var sens = dx < 0 ? 1 : -1;
        if (drag.coin && drag.sens !== sens) return;
        var g = geste(sens);
        if (!g) { drag = null; return; }
        drag.sens = sens;
        drag.g = g;
        drag.parti = true;
        drag.x0 = e.clientX;
        if (g.k != null) { jeton[g.k]++; drag.a0 = sens > 0 ? 0 : 180; }
        else { drag.c0 = cam; livre.classList.remove('pan'); }
        try { livre.setPointerCapture(e.pointerId); } catch (x) {}
        return;
      }
      noter(e);
      if (drag.g.pan) drag.cam = clamp(drag.c0 + dx / W * 50, 0, 50);
      else {
        var a, r = livre.getBoundingClientRect(), k = drag.g.k;
        // À la souris le bord de la feuille colle au pointeur ; au doigt, la
        // feuille avance d'autant que le doigt, d'où qu'il soit parti.
        if (drag.coin && deuxPages() && k > 0) a = Math.acos(clamp((e.clientX - (r.left + W)) / W, -1, 1)) * 180 / Math.PI;
        else a = clamp(drag.a0 - dx / (deuxPages() ? 2 * W : W) * (plat ? 180 : 200), 0, 180);
        ang[k] = a;
        tilt[k] = clamp((e.clientY - (r.top + r.height / 2)) / r.height * 9, -5, 5) * Math.sin(a * Math.PI / 180);
      }
      render();
    });
    function lacher(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag, annule = e.type === 'pointercancel';
      drag = null;
      if (!d.parti) { if (d.coin && !annule) tourner(d.sens); return; }
      avaleClic = true;
      var a = d.pts[0], b = d.pts[d.pts.length - 1];
      var v = b.t > a.t && performance.now() - b.t < 120 ? (b.x - a.x) / (b.t - a.t) * d.sens : 0;   /* < 0 : dans le sens du geste */
      if (d.g.pan) {
        var fait = Math.abs((d.cam == null ? d.c0 : d.cam) - d.c0) / 50;
        var oui = !annule && (v < -0.3 || (v < 0.3 && fait > 0.3));
        if (oui) { premier(); cote = d.g.pan; }
        if (plat) { if (d.cam != null) cam = d.cam; glisserPlat(); return; }
        glisser();
        render();
        etat();
        return;
      }
      var k = d.g.k, ici = ang[k], avance = Math.abs(ici - d.a0) / 180;
      var tourne = !annule && (v < -0.3 || (v < 0.3 && avance > 0.35));
      var cible = tourne === (d.sens > 0) ? 180 : 0;
      tilt[k] = null;
      if (tourne) premier();
      if (!deuxPages()) { cote = cible >= 90 ? 'g' : 'd'; if (plat) cam = cote === 'g' ? 50 : 0; }
      if (k === 0 && cible === 180) { caler(); permettreImages(); }
      anim(k, cible, 160 + Math.abs(cible - ici) / 180 * 500, { fini: function () {
        if (k === 0 && cible === 180) allerPage(Math.max(0, indexDepart()));
      } });
    }
    livre.addEventListener('pointerup', lacher);
    livre.addEventListener('pointercancel', lacher);
    livre.addEventListener('click', function (e) {
      if (avaleClic) { avaleClic = false; e.stopPropagation(); e.preventDefault(); return; }
      // Clavier et lecteurs d'écran : un coin activé sans pointeur.
      var c = e.target.closest('.coin');
      if (c && e.detail === 0) tourner(c === cd ? 1 : -1);
    }, true);

    /* La couverture : un clic l'ouvre */
    cf.addEventListener('click', function () { ouvrir(); });
    activer(cf, function () { ouvrir(); });
    cf.addEventListener('mouseenter', function () { if (!plat && cur() === 0 && !actifs && !verrou && !drag) anim(0, reduit ? 0 : 6, 240, { doux: true }); });
    cf.addEventListener('mouseleave', function () { if (!plat && cur() === 0 && !actifs && !verrou && !drag) anim(0, 0, 240, { doux: true }); });

    /* Petit rappel du coin, tant qu'aucune page n'a été tournée */
    function appel() {
      if (aTourne || mort) return;
      if (!cd.hidden) { cd.classList.remove('appel'); void cd.offsetWidth; cd.classList.add('appel'); }
      appelT = setTimeout(appel, 9000);
    }

    /* Remis en page (téléphone tourné…) ou lien direct : on ouvre
       tout de suite au bon endroit, sans animation. */
    if (reprise && reprise.page >= 0 || reprise && indexEntree(reprise.id) >= 0) {
      var j = indexEntree(reprise.id);
      // Une entrée peut tenir sur plusieurs pages : on ouvre celle de la photo.
      if (reprise.photo != null) for (k = Math.max(0, j); k < n; k++) {
        if (pages[k].entree === reprise.id && pages[k].corps.querySelector('[data-bloc="' + reprise.photo + '"]')) { j = k; break; }
      }
      var c0 = etatPour(j >= 0 ? j : clamp(reprise.page, 0, n - 1));
      for (k = 0; k < c0.q; k++) ang[k] = 180;
      cote = c0.cote;
      cam = cote === 'g' ? 50 : 0;
      if (reprise.caler) requestAnimationFrame(caler);
    }
    if (!donnees.provisoire) {
      if (cur() > 0) imagesPermises = true;
      else setTimeout(permettreImages, 2500);
    }
    render();
    etat();

    return {
      tourner: tourner,
      ouvrir: function () { ouvrir(); },
      occupe: function () { return !!(actifs || verrou || drag); },
      ferme: function () { return cur() === 0; },
      position: function () {
        var i = pageCourante();
        return i < 0 ? null : { id: pages[i].entree, page: i };
      },
      taille: function () { return [livre.offsetWidth, livre.offsetHeight, deuxPages()].join('x'); },
      demonter: function () {
        mort = true;
        clearTimeout(appelT);
        clearTimeout(panT);
        livre.remove();
        var niamh = barre.querySelector('.b88-niamh-bulle');
        if (niamh) document.body.appendChild(niamh);
        barre.remove();
        ongletsChap.remove();
      }
    };
  }

  /* =================================================================
     CHARGEMENT
     ================================================================= */
  function preparerDonnees(brut, etapes) {
    var vu = Number(lire(CLE_VU)) || 0, entrees = [], chapitres = [], derniere = 0;
    (brut || []).forEach(function (p, i) {
      if (!p) return;
      var t = Number(p.t) || 0;
      var e = {
        id: String(p.id || 'page-' + (i + 1)), t: t,
        chapitre: String(p.chapitre || '').trim(), titre: String(p.titre || '').trim() || String(p.tampon || 'Sans titre'),
        etiquette: String(p.etiquette || '').trim(), tampon: String(p.tampon || ''), etape: p.etape,
        blocs: Array.isArray(p.blocs) ? p.blocs.filter(Boolean) : [],
        neuve: vu > 0 && t > vu
      };
      derniere = Math.max(derniere, t);
      entrees.push(e);
      var c = null;
      chapitres.forEach(function (x) { if (x.nom === e.chapitre) c = x; });
      if (!c) {
        c = { nom: e.chapitre, teinte: TEINTES[chapitres.length % TEINTES.length], entrees: [] };
        chapitres.push(c);
      }
      e.teinte = c.teinte;
      c.entrees.push(e);
    });
    return { entrees: entrees, chapitres: chapitres, derniere: derniere, parEtape: etapes.parEtape, depart: etapes.depart, ratios: {} };
  }

  /* Proportions des photos : il faut les connaître pour mettre en page.
     Une vignette de 64 px suffit, et le résultat est gardé. */
  function mesurerPhotos(d) {
    var CLE_R = 'b88-carnet-ratios', connus = {};
    try { connus = JSON.parse(lire(CLE_R)) || {}; } catch (e) {}
    var aFaire = [];
    d.entrees.forEach(function (e) {
      e.blocs.forEach(function (b) {
        if (!sureUrl(b.photo) || d.ratios[b.photo]) return;
        if (connus[b.photo] > 0) { d.ratios[b.photo] = connus[b.photo]; return; }
        if (aFaire.indexOf(b.photo) < 0) aFaire.push(b.photo);
      });
    });
    if (!aFaire.length) return Promise.resolve();
    return delai(Promise.all(aFaire.map(function (u) {
      return new Promise(function (ok) {
        var i = new Image();
        i.onload = function () { if (i.naturalWidth && i.naturalHeight) d.ratios[u] = i.naturalWidth / i.naturalHeight; ok(); };
        i.onerror = ok;
        i.src = u + '=w64';
      });
    })), 3000).then(function () { ecrire(CLE_R, JSON.stringify(d.ratios)); });
  }
  function delai(p, ms) { return Promise.race([p, new Promise(function (ok) { setTimeout(ok, ms); })]); }
  function polices() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return delai(Promise.all(['400 18px Kalam', '700 40px Charm', '500 22px "Kalam note"', '700 14px "IBM Plex Mono"'].map(function (f) {
      return document.fonts.load(f, 'Aé').catch(function () {});
    })), 2500);
  }

  var CLE = 'b88-journal-v1';
  function chargerPages() {
    return fetch(API + '?journal=1')
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); })
      .then(function (txt) {
        var d = JSON.parse(txt);
        if (!d || !Array.isArray(d.pages)) throw new Error('format');
        ecrire(CLE, txt);
        return { txt: txt, pages: d.pages };
      });
  }

  /* Les étapes déjà faites, pour le cartouche de route, et la date de
     départ. Si elles manquent, le carnet se construit sans. */
  function chargerEtapes() {
    var CLE_E = 'b88-cache-v1';
    function trier(d) {
      var parEtape = {};
      ((d && Array.isArray(d.etapes)) ? d.etapes : []).forEach(function (e) {
        // Garde-fou : une étape à venir n'entre pas dans la table, donc
        // rien d'elle ne peut atteindre la page.
        if (e && e.fait === true && e.jour != null) parEtape[String(e.jour)] = e;
      });
      var t = d && d.depart ? new Date(d.depart).getTime() : NaN;
      return { parEtape: parEtape, depart: isNaN(t) ? 0 : t };
    }
    var deCache = null;
    try { deCache = JSON.parse(lire(CLE_E)); } catch (e) {}
    // Au-delà de 6 s, on n'attend plus l'API : la version gardée ou la copie du relais suffit.
    return Promise.race([fetch(API + '?public=1'), new Promise(function (ok, ko) { setTimeout(ko, 6000); })])
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (d) {
        d = B88.cacherAvantDepart(d);
        if (!B88.donneesValides(d)) throw new Error('format');
        ecrire(CLE_E, JSON.stringify(d));
        return trier(d);
      })
      .catch(function () {
        if (deCache) return trier(B88.cacherAvantDepart(deCache));
        return B88.copieDuRelais(API + '?public=1').then(function (txt) { return trier(B88.cacherAvantDepart(JSON.parse(txt))); }).catch(function () { return trier(null); });
      });
  }

  function demarrer(donnees) {
    var couv = carnet.querySelector('.couverture'), cadre = couv.querySelector('.couverture-cadre');
    var garde = carnet.querySelector('.feuille.garde');
    // La page de garde est écrite dans le HTML : on lui donne la même
    // structure que les autres.
    var int = div('feuille-int'), corps = div('feuille-corps');
    while (garde.firstChild) corps.appendChild(garde.firstChild);
    int.appendChild(corps);
    garde.appendChild(int);

    var invite = cadre.querySelector('.couverture-invite');
    function annoncer(d) {
      var neuves = d.entrees.filter(function (e) { return e.neuve; }).length;
      invite.textContent = neuves > 1 ? neuves + ' nouvelles pages à lire'
        : neuves ? 'Une nouvelle page à lire'
        : 'Ouvrir le carnet';
    }

    // Lien direct : on attend les pages. Sinon la couverture, tout de suite.
    var lien = idAdresse(), voulu = false;
    if (lien == null) donnees.provisoire = function () { voulu = true; invite.textContent = 'J’ouvre le carnet…'; };
    var livre = lien == null ? monter(donnees, couv, cadre, garde, null) : null;

    function remplir(d) {
      donnees = d;
      if (livre) livre.demonter();
      annoncer(d);
      livre = monter(d, couv, cadre, garde, lien != null ? { id: lien.id, photo: lien.photo, page: -1, caler: true } : null);
      taille = livre.taille();
      if (voulu) livre.ouvrir();
    }
    window.carnetPret = true;

    document.addEventListener('keydown', function (e) {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (document.querySelector('.photo-plein')) return;
      if (!livre) return;
      if (e.key === 'ArrowRight') livre.tourner(1);
      else if (e.key === 'ArrowLeft') livre.tourner(-1);
    });

    // Un lien #p=… suivi alors que le carnet est déjà ouvert
    window.addEventListener('hashchange', function () {
      var vers = idAdresse();
      if (vers == null || !livre || donnees.provisoire) return;
      livre.demonter();
      livre = monter(donnees, couv, cadre, garde, { id: vers.id, photo: vers.photo, page: -1, caler: true });
      taille = livre.taille();
    });

    // Les pages dépendent de la taille de l'écran : on les refait si elle
    // change (téléphone tourné, fenêtre agrandie), au même endroit.
    var taille = livre ? livre.taille() : '', t = null;
    function verifier() {
      if (!livre) return;
      if (livre.occupe()) { t = setTimeout(verifier, 300); return; }
      figerHauteur();
      if (livre.taille() === taille) return;
      var pos = livre.position();
      livre.demonter();
      livre = monter(donnees, couv, cadre, garde, pos);
      taille = livre.taille();
    }
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(verifier, 250); });

    return {
      remplir: remplir,
      ferme: function () { return livre.ferme() && !livre.occupe(); }
    };
  }

  /* Une photo s'ouvre en grand par-dessus le carnet. */
  (function photosEnGrand() {
    var vue = null, retour = null;
    function fermer() {
      if (!vue) return;
      vue.remove();
      vue = null;
      document.removeEventListener('keydown', auClavier);
      if (retour) retour.focus({ preventScroll: true });
    }
    function auClavier(e) { if (e.key === 'Escape') fermer(); }

    document.addEventListener('click', function (e) {
      var img = e.target.closest ? e.target.closest('.photo img') : null;
      if (!img || !img.src) return;
      e.preventDefault();
      fermer();
      retour = document.activeElement;
      var legende = img.closest('figure').querySelector('figcaption');

      vue = div('photo-plein');
      vue.setAttribute('role', 'dialog');
      vue.setAttribute('aria-modal', 'true');
      vue.setAttribute('aria-label', legende ? legende.textContent : 'Photo du carnet');
      var grande = el('img');
      grande.src = String(img.src).replace(/=w\d+$/, '=w1600');
      grande.alt = img.alt || '';
      vue.appendChild(grande);
      if (legende) vue.appendChild(el('p', '', legende.textContent));
      var fermeture = el('button', 'photo-fermer', '✕');
      fermeture.type = 'button';
      fermeture.setAttribute('aria-label', 'Fermer la photo');
      vue.appendChild(fermeture);
      vue.addEventListener('click', function (ev) { if (ev.target === vue || ev.target === fermeture) fermer(); });
      document.addEventListener('keydown', auClavier);
      document.body.appendChild(vue);
      fermeture.focus();
    });
  })();

  function erreurCarnet() {
    var er = document.getElementById('erreur');
    if (!er) return;
    er.textContent = 'Le carnet est indisponible pour le moment.';
    er.style.display = 'block';
  }

  // La dernière version connue s'affiche tout de suite ; si une page a été
  // publiée depuis, on la remplace tant que le carnet n'est pas ouvert.
  var brut = lire(CLE), enCache = null;
  try { enCache = JSON.parse(brut); } catch (e) {}
  if (!enCache || !Array.isArray(enCache.pages)) enCache = null;

  var reseau = chargerPages().catch(function () { return null; });
  // Première visite : la copie du relais d'abord, l'API si elle manque.
  var premieres = enCache || B88.copieDuRelais(API + '?journal=1').then(function (txt) {
    var d = JSON.parse(txt);
    if (!Array.isArray(d.pages)) throw new Error('format');
    brut = txt; enCache = d;
    return d;
  }).catch(function () { return reseau; });
  var livre = demarrer(preparerDonnees([], { parEtape: {}, depart: 0 }));
  Promise.all([premieres, chargerEtapes(), polices()]).then(function (r) {
    if (!r[0]) erreurCarnet();
    var donnees = preparerDonnees(r[0] ? r[0].pages : [], r[1]);
    return mesurerPhotos(donnees).then(function () {
      livre.remplir(donnees);
      // Une page a été publiée depuis la dernière visite : on refait le
      // carnet sur place, tant qu'il n'est pas ouvert.
      if (enCache) reseau.then(function (d) {
        if (!d || d.txt === brut) return;
        var frais = preparerDonnees(d.pages, r[1]);
        return mesurerPhotos(frais).then(function () { if (livre.ferme()) livre.remplir(frais); });
      });
    });
  }).catch(function (err) {
    if (window.console) console.error('[Carnet]', err);
    erreurCarnet();
    document.documentElement.classList.remove('carnet-js');
  });
})();
