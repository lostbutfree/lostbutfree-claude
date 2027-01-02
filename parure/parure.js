/* Compte Lost but Free · les récompenses : ce qu'on gagne en jouant et en participant, et ce qu'on choisit de porter.
   Purement décoratif, aucun avantage. Chargé par Mon espace, le salon, le livre d'or, les étapes et le jeu.
   - Gagner : le jeu range ses deux niveaux (camp, vélo) dans sa partie ; une étape commentée passe par LBFParure.gagner('etapes').
     Mon espace vérifie le reste auprès du serveur et garde tout, chiffré, dans la boîte « profil ».
   - Porter : une copie publique et courte, parures/<uid>, que les autres pages lisent (règles : firestore.rules).
   Images : parure/contours, insignes et fonds. L'anneau d'un contour entoure l'avatar ; l'image déborde de 47,5 % de chaque côté. */
(function (root) {
  'use strict';
  var ICI = (document.currentScript && document.currentScript.src || '').replace(/parure\/[^/]*$/, '');
  var LBFP = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
  var NIVEAUX = ['', 'bronze', 'argent', 'or', 'legende'], NOMS = ['', 'Bronze', 'Argent', 'Or', 'Legend'];
  // comment : ce qu'il faut faire ; titre : ce qu'on peut écrire sous son pseudo une fois gagné
  var FAMILLES = {
    camp: { nom: 'Le camp', comment: ['', 'Passer un premier hiver à la clairière', 'Faire grandir le camp jusqu’au Hameau', 'Faire grandir le camp jusqu’au Refuge', 'Finir les six chapitres du carnet, au Refuge'], titre: ['', 'Premier hiver', 'Esprit du hameau', 'Cœur du refuge', 'Légende de la clairière'] },
    velo: { nom: 'Le vélo', comment: ['', 'Finir 4 courses', 'Finir 12 courses', 'Finir les 25 courses', 'L’étoile d’or sur les 25 courses'], titre: ['', 'Mollets d’argile', 'Mollets d’acier', 'Dompte-dragon', 'Légende de la route'] },
    deux: { nom: 'Les deux', comment: ['', 'Le bronze du camp et celui du vélo', 'L’argent du camp et celui du vélo', 'L’or du camp et celui du vélo', 'Le Legend du camp et celui du vélo'], titre: ['', 'Tente et guidon', 'Partout chez soi', 'Increvable', 'Légende des deux mondes'] }
  };
  var INSIGNES = {
    compte: ['Bienvenue au camp', 'Créer son compte'], livre: ['J’y étais', 'Signer le livre d’or avec son compte'], etapes: ['Compagnon de route', 'Écrire sous une étape'], peche: ['Première touche', 'Partager une prise de pêche'],
    discord: ['Au coin du feu', 'Rejoindre le Discord', true], lettre: ['Fidèle lecteur', 'S’abonner à « Être prévenu »'], recette: ['Chef de bivouac', 'Partager une recette'], replique: ['Mot de la fin', 'Ajouter une réplique dans Lost in Frames']
  };
  var CONTOURS = {}, TITRES = {};
  ['camp', 'velo', 'deux'].forEach(function (f) { for (var n = 1; n < 5; n++) (function (n) {
    var id = f + '-' + NIVEAUX[n], F = FAMILLES[f], ok = function (g) { return g[f] >= n; };
    CONTOURS[id] = { nom: F.nom + ', ' + NOMS[n], comment: F.comment[n], ok: ok, famille: f, niveau: n }; TITRES[id] = { nom: F.titre[n], comment: F.comment[n], ok: ok };
  })(n); });
  CONTOURS.gardien = { nom: 'Gardien du feu', comment: 'Réunir les huit insignes', ok: function (g) { return g.n >= 8; } };
  TITRES.gardien = { nom: 'Gardien du feu', comment: 'Réunir les huit insignes', ok: CONTOURS.gardien.ok };
  Object.keys(INSIGNES).forEach(function (k) { TITRES[k] = { nom: INSIGNES[k][0], comment: INSIGNES[k][1], ok: function (g) { return !!g.ins[k]; } }; });
  function niveau(g) { return Math.max(g.camp, g.velo); }
  var STYLES = {
    bronze: { nom: 'Bronze', comment: 'Un contour de bronze, ou 2 insignes', ok: function (g) { return niveau(g) >= 1 || g.n >= 2; } },
    argent: { nom: 'Argent', comment: 'Un contour d’argent, ou 4 insignes', ok: function (g) { return niveau(g) >= 2 || g.n >= 4; } },
    or: { nom: 'Or', comment: 'Un contour d’or, ou 6 insignes', ok: function (g) { return niveau(g) >= 3 || g.n >= 6; } },
    braise: { nom: 'Braise', comment: 'Le Legend du camp', ok: function (g) { return g.camp >= 4; } },
    comete: { nom: 'Comète', comment: 'Le Legend du vélo', ok: function (g) { return g.velo >= 4; } },
    aurore: { nom: 'Aurore', comment: 'Le Legend des deux', ok: function (g) { return g.deux >= 4; } }
  };
  var FONDS = {
    foret: { nom: 'La forêt', comment: 'Créer son compte', ok: function (g) { return !!g.ins.compte; } },
    col: { nom: 'Le col', comment: 'Un contour de bronze, ou 2 insignes', ok: STYLES.bronze.ok },
    nuages: { nom: 'Les nuages', comment: 'Un contour d’argent, ou 4 insignes', ok: STYLES.argent.ok },
    cyclone: { nom: 'L’île', comment: 'L’or du camp', ok: function (g) { return g.camp >= 3; } },
    volcan: { nom: 'Le volcan', comment: 'L’or du vélo', ok: function (g) { return g.velo >= 3; } },
    lune: { nom: 'La lune', comment: 'N’importe quel Legend', ok: function (g) { return niveau(g) >= 4; } }
  };
  var CHOIX = { contour: CONTOURS, style: STYLES, titre: TITRES, fond: FONDS };

  function lire(k) { try { return JSON.parse(localStorage.getItem(LBFP + k) || 'null'); } catch (e) { return null; } }
  function ecrire(k, v) { try { if (v == null) localStorage.removeItem(LBFP + k); else localStorage.setItem(LBFP + k, JSON.stringify(v)); } catch (e) { /* stockage refusé */ } }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function normal(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }

  /* Ce qu'on a gagné, à partir de { camp, velo, compte: date, livre: date… } */
  function gains(t) {
    t = t || {}; var borne = function (n) { return Math.max(0, Math.min(4, +n || 0)); }, g = { camp: borne(t.camp), velo: borne(t.velo), ins: {}, n: 0 }; g.deux = Math.min(g.camp, g.velo);
    Object.keys(INSIGNES).forEach(function (k) { if (t[k]) { g.ins[k] = t[k]; g.n++; } }); return g;
  }
  /* Deux listes de gains : rien ne se perd jamais */
  function reunir(a, b) {
    var o = {}; a = a || {}; b = b || {}; ['camp', 'velo'].forEach(function (k) { var n = Math.max(+a[k] || 0, +b[k] || 0); if (n) o[k] = n; });
    Object.keys(INSIGNES).forEach(function (k) { var x = a[k] && b[k] ? Math.min(a[k], b[k]) : a[k] || b[k]; if (x) o[k] = x; }); return o;
  }
  /* Une participation vient de réussir, sur n'importe quelle page. Gardée ici, rangée au prochain passage dans Mon espace. Seulement avec un compte. */
  function gagner(k) { var s = lire('lif_session'); if (!INSIGNES[k] || !s || !s.emailVerified) return false; var l = lire('gains') || {}; if (l.uid !== s.uid) l = {}; if (l[k]) return false; l[k] = Date.now(); l.uid = s.uid; ecrire('gains', l); return true; }

  /* L'avatar et son contour. html : l'image ou l'initiale déjà faite ; grand : les Legend s'animent */
  function rond(html, contour, grand) {
    if (!CONTOURS[contour]) return html; var legende = /-legende$/.test(contour), etincelles = '';
    if (grand && legende) for (var i = 0; i < 16; i++) etincelles += '<i style="left:' + (8 + (i * 37) % 84) + '%;bottom:' + (-16 + (i * 23) % 44) + '%;animation-delay:-' + ((i * .41) % 3).toFixed(2) + 's"></i>';
    return '<span class="parure ' + contour + (legende ? ' legende' : '') + (grand ? ' grande' : '') + '">' + (grand && legende ? '<b class="parure-rais"></b>' : '') + html +
      '<img class="parure-cadre" src="' + ICI + 'parure/contours/' + contour + (grand ? '' : '-p') + '.webp" alt="" title="' + esc(CONTOURS[contour].nom) + '">' + etincelles + '</span>';
  }
  /* html est déjà échappé */
  function nom(html, style) { return STYLES[style] ? '<span class="ps ps-' + style + '">' + html + '</span>' : html; }
  function insigne(k, t) { return '<img src="' + ICI + 'parure/insignes/' + k + '.webp" width="' + t + '" height="' + t + '" alt="' + esc(INSIGNES[k][0]) + '" title="' + esc(INSIGNES[k][0]) + '">'; }
  function vitrine(v, t) { var l = String(v || '').split(',').filter(function (k) { return INSIGNES[k]; }).slice(0, 3); return l.length ? '<span class="parure-vitrine">' + l.map(function (k) { return insigne(k, t || 20); }).join('') + '</span>' : ''; }

  /* Les parures publiques, gardées dix minutes. parUid : sûr. parNom : seulement si un seul compte porte ce pseudo. */
  var promesse = null;
  function ranger(l) {
    var r = { parUid: {}, parNom: {} }, n = {}; l.forEach(function (x) { r.parUid[x.uid] = x; var k = normal(x.p); n[k] = (n[k] || 0) + 1; r.parNom[k] = x; });
    Object.keys(n).forEach(function (k) { if (n[k] > 1 || k === 'aidan' || k === '') delete r.parNom[k]; }); return r;
  }
  function publiques() {
    if (promesse) return promesse; var c = null; try { c = JSON.parse(sessionStorage.getItem(LBFP + 'parures') || 'null'); } catch (e) { /* rien */ }
    if (c && Date.now() - c.t < 6e5) return promesse = Promise.resolve(ranger(c.l));
    return promesse = (root.LIFSync ? Promise.resolve() : new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = ICI + 'compte/sync_firebase.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }))
      .then(function () { return root.LIFSync.listParures(); }).then(function (l) { try { sessionStorage.setItem(LBFP + 'parures', JSON.stringify({ t: Date.now(), l: l })); } catch (e) { /* plein */ } return ranger(l); })
      .catch(function () { return ranger([]); });
  }
  function oublier() { promesse = null; try { sessionStorage.removeItem(LBFP + 'parures'); } catch (e) { /* rien */ } }
  root.LBFParure = { CONTOURS: CONTOURS, TITRES: TITRES, STYLES: STYLES, FONDS: FONDS, INSIGNES: INSIGNES, CHOIX: CHOIX, FAMILLES: FAMILLES, NOMS: NOMS, NIVEAUX: NIVEAUX, ICI: ICI,
    gains: gains, reunir: reunir, gagner: gagner, rond: rond, nom: nom, insigne: insigne, vitrine: vitrine, publiques: publiques, oublier: oublier, normal: normal };
})(typeof window !== 'undefined' ? window : globalThis);
