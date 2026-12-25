/* =====================================================================
   Carte vivante du livre d'or — V0.8
   Page de test isolée : messages fictifs, rien n'est envoyé ni lu ailleurs.

   - Fond : pays du monde (Natural Earth 1:50m simplifié, pays.json),
     dessinés sur un canvas en projection azimutale équivalente
     (la même famille que la carte officielle de l'Europe, EPSG:3035).
   - « 3D » : le plateau est incliné en CSS ; les terres ont une épaisseur
     (falaise), un liseré d'eau claire, des montagnes et forêts dessinées.
   - Les pings sont des éléments HTML posés sur le plateau, qui se
     redressent face à l'écran.
   - Cadrage auto : Europe de l'Ouest au minimum, puis la carte s'élargit
     pour englober tous les messages.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- Ambiances (couleurs de la carte) ---------- */
  var THEMES = {
    crepuscule: {
      merHaut: '#16252c', merBas: '#0b1418', vague: 'rgba(229,142,38,0.07)',
      hautFond: 'rgba(229,142,38,0.10)', hautFondFin: 'rgba(255,190,110,0.22)',
      terreA: '#3b3026', terreB: '#4a3a2b', falaise: '#120d09', falaiseClaire: '#5a4330',
      ombreCote: 'rgba(0,0,0,0.55)', lumiere: 'rgba(255,200,140,0.16)', reflet: 'rgba(255,190,120,0.35)',
      frontiere: 'rgba(229,142,38,0.32)', montagne: '#6a5440', montagneOmbre: '#2a2018', neige: '#d9c7a8',
      arbre: '#2e3a26', arbreClair: '#45553a', etiquette: 'rgba(229,170,100,0.45)', grain: 0.05
    },
    parchemin: {
      merHaut: '#7fa9ad', merBas: '#4d7d86', vague: 'rgba(30,60,70,0.16)',
      hautFond: 'rgba(200,230,220,0.28)', hautFondFin: 'rgba(235,245,230,0.5)',
      terreA: '#e8d4a2', terreB: '#d9c08a', falaise: '#6b4a2b', falaiseClaire: '#a37a4d',
      ombreCote: 'rgba(110,70,30,0.45)', lumiere: 'rgba(255,250,230,0.35)', reflet: 'rgba(255,248,225,0.7)',
      frontiere: 'rgba(120,70,30,0.55)', montagne: '#b48d5e', montagneOmbre: '#6e5032', neige: '#fbf4e2',
      arbre: '#6f8a4a', arbreClair: '#8fa860', etiquette: 'rgba(40,60,65,0.55)', grain: 0.09
    },
    emeraude: {
      merHaut: '#2a8fa8', merBas: '#165a72', vague: 'rgba(255,255,255,0.10)',
      hautFond: 'rgba(120,230,220,0.30)', hautFondFin: 'rgba(200,255,240,0.55)',
      terreA: '#7da653', terreB: '#9bb763', falaise: '#4a3622', falaiseClaire: '#8a6a44',
      ombreCote: 'rgba(40,40,10,0.40)', lumiere: 'rgba(255,255,200,0.22)', reflet: 'rgba(255,255,220,0.6)',
      frontiere: 'rgba(60,50,20,0.45)', montagne: '#a08a68', montagneOmbre: '#5e4c34', neige: '#ffffff',
      arbre: '#3f6a2e', arbreClair: '#5f8f3e', etiquette: 'rgba(230,250,255,0.55)', grain: 0.05
    }
  };

  /* Saisons : mêmes dates que Niamh (assistant-bivouac88/js/saison.js), ?saison=hiver pour tester. */
  var SAISONS = {
    printemps: { nom: 'Printemps', teinte: '#4f6a36', force: 0.22, arbres: ['#3f6a2e', '#4b7a34'], arbreClair: '#7aa64e', fleur: '#f2b8c6', neige: 0.32, colline: '#7d9a52' },
    ete:       { nom: 'Été', teinte: '#6b5a2a', force: 0.2, arbres: ['#2f4f24', '#38592a'], arbreClair: '#5a7d3a', neige: 0.22, colline: '#a08a48' },
    automne:   { nom: 'Automne', teinte: '#6a3d1c', force: 0.18, arbres: ['#8a3f14', '#a85a1a', '#6e2e12', '#b7791f'], arbreClair: '#d99a3a', neige: 0.3, colline: '#9a6a3a' },
    hiver:     { nom: 'Hiver', teinte: '#4a4f58', force: 0.28, arbres: ['#23332c', '#2a3a31'], arbreClair: '#3d5246', neige: 0.75, colline: '#8a8e98' }
  };
  function saisonDuJour(date) {
    date = date || new Date();
    var j = (date.getMonth() + 1) * 100 + date.getDate();
    if (j >= 1221 || j < 320) return 'hiver';
    if (j < 621) return 'printemps';
    if (j < 922) return 'ete';
    return 'automne';
  }

  // La saison d'un ping : celle du jour où il a été posé, là où vit le visiteur
  // (inversée dans l'hémisphère sud).
  var INVERSE = { hiver: 'ete', ete: 'hiver', printemps: 'automne', automne: 'printemps' };
  function saisonDuPing(m) {
    var s = saisonDuJour(m.date || new Date());
    return VILLES[m.ville] && VILLES[m.ville].lat < 0 ? INVERSE[s] : s;
  }
  var MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  function dateCourte(d) { return d.getDate() + ' ' + MOIS_COURTS[d.getMonth()]; }
  // Symboles de saison, dessinés au trait (lisibles en tout petit).
  var SYMBOLES = {
    hiver: '<path d="M12 2.5v19M3.8 7.3l16.4 9.4M3.8 16.7l16.4-9.4M9.3 4.2 12 6.6l2.7-2.4M9.3 19.8 12 17.4l2.7 2.4"/>',
    printemps: '<path d="M12 21.5V12"/><path d="M12 13.5c0-4.6 3-7.6 7.8-7.6 0 4.6-3 7.6-7.8 7.6Z"/><path d="M12 15.5c0-3.8-2.5-6.3-6.6-6.3 0 3.8 2.5 6.3 6.6 6.3Z"/>',
    ete: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    automne: '<path d="M4.5 19.5C4.5 10 10.5 4.5 19.5 4.5c0 9-5.5 15-15 15Z"/><path d="M4.5 19.5 14 10"/>'
  };
  var NOMS_SAISONS = { hiver: 'hiver', printemps: 'printemps', ete: 'été', automne: 'automne' };
  function symbole(s, classe) {
    return '<svg class="' + (classe || 'symbole') + ' s-' + s + '" viewBox="0 0 24 24" aria-hidden="true">' + SYMBOLES[s] + '</svg>';
  }

  var MERS = [
    { nom: 'Océan Atlantique', lon: -22, lat: 46, taille: 1.3 },
    { nom: 'Mer du Nord', lon: 3.2, lat: 56.2, taille: 0.9 },
    { nom: 'Méditerranée', lon: 5.5, lat: 38.6, taille: 1.0 },
    { nom: 'Mer Baltique', lon: 19.5, lat: 57.2, taille: 0.8 },
    { nom: 'Mer Noire', lon: 34, lat: 43.4, taille: 0.8 },
    { nom: 'Golfe de Gascogne', lon: -5, lat: 45.3, taille: 0.7 }
  ];

  /* ---------- Messages fictifs ---------- */
  var VILLES = {
    namur: { nom: 'Namur', lon: 4.87, lat: 50.47 },
    bruxelles: { nom: 'Bruxelles', lon: 4.35, lat: 50.85 },
    liege: { nom: 'Liège', lon: 5.57, lat: 50.63 },
    lille: { nom: 'Lille', lon: 3.06, lat: 50.63 },
    paris: { nom: 'Paris', lon: 2.35, lat: 48.86 },
    lyon: { nom: 'Lyon', lon: 4.84, lat: 45.76 },
    bordeaux: { nom: 'Bordeaux', lon: -0.58, lat: 44.84 },
    rennes: { nom: 'Rennes', lon: -1.68, lat: 48.11 },
    strasbourg: { nom: 'Strasbourg', lon: 7.75, lat: 48.57 },
    geneve: { nom: 'Genève', lon: 6.14, lat: 46.2 },
    luxembourg: { nom: 'Luxembourg', lon: 6.13, lat: 49.61 },
    amsterdam: { nom: 'Amsterdam', lon: 4.9, lat: 52.37 },
    cologne: { nom: 'Cologne', lon: 6.96, lat: 50.94 },
    barcelone: { nom: 'Barcelone', lon: 2.17, lat: 41.39 },
    lisbonne: { nom: 'Lisbonne', lon: -9.14, lat: 38.72 },
    berlin: { nom: 'Berlin', lon: 13.4, lat: 52.52 },
    // Pour les simulations
    dinant: { nom: 'Dinant', lon: 4.91, lat: 50.26 },
    gand: { nom: 'Gand', lon: 3.72, lat: 51.05 },
    marseille: { nom: 'Marseille', lon: 5.37, lat: 43.3 },
    montreal: { nom: 'Montréal', lon: -73.57, lat: 45.5 },
    dakar: { nom: 'Dakar', lon: -17.45, lat: 14.69 },
    bangkok: { nom: 'Bangkok', lon: 100.5, lat: 13.75 }
  };
  var MESSAGES_DEPART = [
    ['namur', 'Sophie', 'Bonne route Tito ! On suivra chaque coup de pédale depuis la citadelle.', '3 déc.'],
    ['namur', 'Max', 'Hâte de lire le journal. Garde des forces pour les côtes !', '3 déc.'],
    ['namur', 'Léa', 'Fier de toi. Reviens nous raconter (ou pas, c\'est ça la liberté).', '2 déc.'],
    ['namur', 'Julien', 'Un café t\'attend si jamais tu repasses par la Meuse.', '1 déc.'],
    ['namur', 'Mamie Jo', 'Couvre-toi bien la nuit mon grand.', '29 nov.'],
    ['liege', 'Nico', 'Respect. Moi je fais Liège-Bastogne en voiture et j\'ai mal aux jambes.', '2 déc.'],
    ['liege', 'Amandine', 'Ça donne envie de tout plaquer. Belle aventure !', '1 déc.'],
    ['liege', 'Ben', 'Le site est magnifique, bravo pour le boulot.', '30 nov.'],
    ['bruxelles', 'Karim', 'Bon vent, et méfie-toi des pavés.', '3 déc.'],
    ['bruxelles', 'Inès', 'Je découvre via Insta, je suis déjà accro.', '2 déc.'],
    ['lille', 'Claire', 'Passe par Lille, on a une chambre d\'amis !', '1 déc.'],
    ['paris', 'Hugo', 'Cyclo parisien ici. Tu m\'inspires pour l\'été prochain.', '2 déc.'],
    ['paris', 'Anaïs', 'Lost but free, tout est dit. 🌿', '28 nov.'],
    ['lyon', 'Thomas', 'Si tu passes la Saône, je t\'offre une bière.', '30 nov.'],
    ['bordeaux', 'Pauline', 'Les Landes à vélo c\'est plat, profite !', '27 nov.'],
    ['rennes', 'Erwan', 'Kenavo et bonne route depuis la Bretagne.', '29 nov.'],
    ['strasbourg', 'Lucie', 'Le Rhin à vélo, c\'est un rêve. Bon voyage !', '1 déc.'],
    ['geneve', 'Marc', 'Les cols t\'attendent. Courage !', '2 déc.'],
    ['luxembourg', 'Sarah', 'Petit pays, grand soutien. 💛', '30 nov.'],
    ['amsterdam', 'Joris', 'Welkom in Nederland, fietsen is leven!', '28 nov.'],
    ['cologne', 'Lena', 'Gute Reise! Je suis le projet depuis le début.', '27 nov.'],
    ['berlin', 'Felix', 'Respekt. Ton appli de voyage est géniale.', '24 nov.']
  ];
  var SIMULES_PROCHES = [
    ['barcelone', 'Pau', 'Si arribes a Barcelona, avisa\'m! Bon camí.'],
    ['dinant', 'Chloé', 'Coucou de Dinant ! Super idée cette carte.'],
    ['gand', 'Pieter', 'Goede reis! Je viens de poser mon ping.'],
    ['marseille', 'Yanis', 'Le soleil t\'attend au sud, bonne route !'],
    ['namur', 'Elodie', 'Encore une Namuroise derrière toi !'],
    ['liege', 'Tom', 'Allez, un de plus pour Liège.']
  ];
  var SIMULES_LOIN = [
    ['montreal', 'Gabrielle', 'Salut du Québec ! On te suit de l\'autre côté de l\'Atlantique.'],
    ['dakar', 'Moussa', 'Bonne route depuis Dakar, peut-être qu\'un jour tu descendras jusqu\'ici !'],
    ['bangkok', 'Nok', 'Greetings from Bangkok, ride safe!']
  ];

  /* ---------- État ---------- */
  var messages = [];
  var seuil = 3;
  var theme = 'emeraude'; // ambiance choisie par Tito (2026-12-05) : les visiteurs ne la changent pas
  var nbProches = 0, nbLoin = 0;
  var carteVide = /[?&]vide/.test(location.search);
  var topo, terres, pays, frontieres;
  var projection = d3.geoAzimuthalEqualArea().clipAngle(150).precision(0.4);
  var vue = null;       // { lon, lat, k, x, y } : cadrage courant
  var animation = null;
  var toile = document.getElementById('toile');
  var ctx = toile.getContext('2d');
  var plateau = document.getElementById('plateau');
  var calquePings = document.getElementById('pings');
  var bulle = document.getElementById('bulle');
  var largeur = 0, hauteur = 0, dpr = 1;
  var inclinaison = 30;
  var vie = document.getElementById('vie');
  var saison = saisonDuJour();
  var motifVagues, grain;

  /* ---------- Vrais mots ou démonstration ----------
     Par défaut : les mots publiés par Tito (API Apps Script, ?livre=1), plus le mot
     « en attente » du visiteur lui-même s'il en a laissé un (gardé dans son navigateur).
     ?demo : les messages fictifs de la maquette, et rien n'est envoyé. */
  var DEMO = /[?&]demo/.test(location.search);
  var API_LIVRE = (window.B88 && window.B88.API) || 'https://script.google.com/macros/s/AKfycbyptX2-OXsxh8yXqk9Hi_ygvcxP1_4vD0AT-KzZPcTFzR9AfEKHbQnBvgi3Pvw5a-LL/exec';
  var CLE_MON_MOT = 'lbf-livre-mon-mot';
  var motsPublies = [];

  function normal(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
  // ----- Badge « membre » : un mot signé avec un compte Lost but Free laisse une empreinte en ligne
  // (sha-256 du pseudo et du mot, rien d'autre). Le mot, lui, reste modéré par Tito comme avant.
  var LBFP = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
  var COMPTE = '../compte/';
  function compteConnecte() { try { var s = JSON.parse(localStorage.getItem(LBFP + 'lif_session') || 'null'); return !!(s && s.emailVerified); } catch (e) { return false; } }
  function script(src) { return new Promise(function (ok, ko) { var e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = ko; document.head.appendChild(e); }); }
  var syncP = null, compteP = null;
  function chargerSync() { return syncP || (syncP = window.LIFSync ? Promise.resolve() : script(COMPTE + 'sync_firebase.js')); }
  function chargerCompte() {
    return compteP || (compteP = window.LIFAccount ? Promise.resolve() : script(COMPTE + 'kv.js').then(function () { return script(COMPTE + 'crypto.js'); })
      .then(chargerSync).then(function () { return script(COMPTE + 'account.js'); }));
  }
  function empreinte(qui, texte) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve('');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(normal(qui) + '|' + normal(texte))).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function marquerMembres() {
    if (DEMO || !motsPublies.length) return Promise.resolve();
    return chargerSync().then(function () { return LIFSync.listMembresLivre(); }).then(function (liste) {
      if (!liste.length) return;
      var ens = {}; liste.forEach(function (h) { ens[h] = 1; });
      return Promise.all(motsPublies.map(function (m) { return empreinte(m.qui, m.texte).then(function (h) { if (ens[h]) m.membre = true; }); }));
    }).catch(function () {});
  }
  // Une ville = une clé de VILLES. Même nom à moins de 30 km d'une ville connue : on la rejoint.
  function cleVille(nom, lat, lon, pays) {
    var cle = null;
    Object.keys(VILLES).forEach(function (k) {
      var w = VILLES[k];
      if (!cle && normal(w.nom) === normal(nom) && d3.geoDistance([w.lon, w.lat], [lon, lat]) < 30 / 6371) cle = k;
    });
    if (!cle) { cle = 'v-' + normal(nom).replace(/[^a-z0-9]+/g, '-') + '-' + (pays || ''); VILLES[cle] = { nom: nom, lon: lon, lat: lat }; }
    return cle;
  }
  function chargerLivre() {
    if (DEMO) return Promise.resolve();
    var ctrl = window.AbortController ? new AbortController() : null;
    if (ctrl) setTimeout(function () { ctrl.abort(); }, 10000);
    return fetch(API_LIVRE + '?livre=1', { cache: 'no-store', signal: ctrl && ctrl.signal })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        motsPublies = (d && Array.isArray(d.messages) ? d.messages : []).filter(function (m) {
          return m && m.qui && m.texte && m.ville && isFinite(m.lat) && isFinite(m.lon);
        }).map(function (m) {
          var date = new Date(m.date);
          if (isNaN(date)) date = new Date();
          return { id: 'p-' + m.id, ville: cleVille(m.ville, +m.lat, +m.lon, m.pays), qui: String(m.qui), texte: String(m.texte),
                   date: date, quand: dateCourte(date), ordre: date.getTime() };
        });
      })
      .then(marquerMembres)
      .catch(function () { motsPublies = []; }); // API muette : carte vide plutôt que cassée
  }
  // Le mot laissé par CE visiteur : en attente tant que Tito ne l'a pas publié,
  // oublié au bout de 14 jours s'il n'a jamais été publié (refusé).
  function monMotGarde() {
    try { var m = JSON.parse(localStorage.getItem(CLE_MON_MOT) || 'null'); } catch (e) { return null; }
    if (!m || !m.texte || !m.ville) return null;
    if (Date.now() - m.date > 14 * 86400000) { try { localStorage.removeItem(CLE_MON_MOT); } catch (e) {} return null; }
    return m;
  }

  function remplirDepart() {
    if (!DEMO) {
      messages = carteVide ? [] : motsPublies.slice();
      var g = monMotGarde();
      if (g) {
        // Son mot est publié si on retrouve le même pseudo, le même texte, la même ville,
        // et une date de publication postérieure à son envoi (marge de 10 min d'horloge).
        var cleG = cleVille(g.ville.nom, g.ville.lat, g.ville.lon, g.ville.pays);
        var publie = messages.filter(function (m) {
          return normal(m.texte) === normal(g.texte) && normal(m.qui) === normal(g.pseudo) &&
                 m.ville === cleG && m.date.getTime() >= g.date - 10 * 60000;
        })[0];
        if (publie) monPing = publie.id;
        else {
          var d = new Date(g.date);
          messages.push({ id: 'moi', ville: cleVille(g.ville.nom, g.ville.lat, g.ville.lon, g.ville.pays), qui: g.pseudo, texte: g.texte,
                          date: d, quand: dateCourte(d), ordre: 1e13 + g.date, enLecture: true });
          monPing = 'moi';
        }
      }
      if (typeof majBoutonPoser === 'function') majBoutonPoser();
      return;
    }
    // Démonstration : les messages fictifs sont étalés sur une année (tous les 15 jours en remontant
    // depuis fin novembre 2027, mélangés entre les villes), pour voir les quatre saisons de pings.
    var fin = new Date(2027, 10, 28).getTime();
    messages = carteVide ? [] : MESSAGES_DEPART.map(function (m, i) {
      var d = new Date(fin - ((i * 9) % MESSAGES_DEPART.length) * 15 * 86400000); // dates mélangées entre les villes
      return { id: 'm' + i, ville: m[0], qui: m[1], texte: m[2], date: d, quand: dateCourte(d), ordre: d.getTime() };
    });
  }

  /* ---------- Outils ---------- */
  function hexVersRvb(h) {
    if (h[0] === '#') { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    return h.match(/\d+/g).slice(0, 3).map(Number);
  }
  function versHex(rvb) { return '#' + rvb.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }
  function melange(a, b, t) {
    var x = hexVersRvb(a), y = hexVersRvb(b);
    return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * t); }).join(',') + ')';
  }
  function adoucir(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function echapper(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  function fabriquerMotifs() {
    // Vagues : petites lignes ondulées répétées.
    var c = document.createElement('canvas'); c.width = 90; c.height = 60;
    var g = c.getContext('2d');
    g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.lineCap = 'round';
    [[12, 18], [57, 44]].forEach(function (p) {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.quadraticCurveTo(p[0] + 5, p[1] - 4, p[0] + 10, p[1]);
      g.quadraticCurveTo(p[0] + 15, p[1] + 4, p[0] + 20, p[1]);
      g.stroke();
    });
    motifVagues = c;
    // Grain de papier.
    var n = document.createElement('canvas'); n.width = n.height = 220;
    var gn = n.getContext('2d'), img = gn.createImageData(220, 220);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    gn.putImageData(img, 0, 0);
    grain = n;
  }

  /* ---------- Taille et cadrage ---------- */
  /* Le plateau est un grand rectangle incliné (rotateX autour de son bord bas),
     vu avec une perspective de PERSPECTIVE px depuis le haut-centre de l'écran.
     Pour ne jamais voir ses bords, on calcule sa taille à partir de l'inclinaison :
     les coins hauts de l'écran doivent tomber à l'intérieur du plateau. */
  var PERSPECTIVE = 1100;
  var geo = { L: 0, T: 0, W: 0, H: 0, a: 0 };

  // Écran (sx, sy) -> coordonnées dans le plateau (px, py).
  function ecranVersPlateau(sx, sy) {
    var d = PERSPECTIVE, c = Math.cos(geo.a), sn = Math.sin(geo.a), ox = window.innerWidth / 2;
    var u = d * (sy - geo.T - geo.H) / (d * c + sy * sn);         // py - H (négatif vers le fond)
    var px = ox - geo.L + (sx - ox) * (d - u * sn) / d;
    return [px, u + geo.H];
  }

  // Nuages, neige et oiseaux sont flous ou minuscules : inutile de les peindre au pixel près
  function finesseVie() { return Math.min(window.devicePixelRatio || 1, 1.25); }

  function mesurer() {
    var vw = window.innerWidth, vh = window.innerHeight;
    geo.a = inclinaison * Math.PI / 180;
    var d = PERSPECTIVE, c = Math.cos(geo.a), sn = Math.sin(geo.a), marge = 60;
    var bas = vh + 30;                                             // bord bas du plateau, juste sous l'écran
    var u0 = d * (-marge - bas) / (d * c + -marge * sn);          // profondeur du haut de l'écran
    geo.H = Math.ceil(-u0 + marge);
    geo.T = bas - geo.H;
    geo.L = Math.floor((vw / 2) * (u0 * sn) / d - marge);
    geo.W = Math.ceil(vw - 2 * geo.L);
    plateau.style.left = geo.L + 'px'; plateau.style.top = geo.T + 'px';
    plateau.style.width = geo.W + 'px'; plateau.style.height = geo.H + 'px';
    largeur = geo.W; hauteur = geo.H;
    // Grand canvas : on plafonne le nombre de pixels pour rester fluide.
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(9e6 / (largeur * hauteur)));
    toile.width = Math.round(largeur * dpr); toile.height = Math.round(hauteur * dpr);
    vie.width = Math.round(vw * finesseVie());
    vie.height = Math.round(vh * finesseVie());
  }

  // Rectangle du plateau qu'on veut voir rempli par les messages (sous le titre).
  function zoneVisible() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var mobile = vw < 640;
    var haut = mobile ? vh * 0.34 : vh * 0.22;
    var gauche = mobile ? 24 : Math.min(vw * 0.3, 470);   // laisser de la place au titre
    var droite = vw - (mobile ? 24 : 60), basEcran = vh * (mobile ? 0.88 : 0.9);
    var hg = ecranVersPlateau(gauche, haut), hd = ecranVersPlateau(droite, haut);
    var bg = ecranVersPlateau(gauche, basEcran), bd = ecranVersPlateau(droite, basEcran);
    return [[Math.max(hg[0], bg[0]), hg[1]], [Math.min(hd[0], bd[0]), bg[1]]];
  }

  // Cadrage cible : l'Europe de l'Ouest au minimum + tous les messages.
  function cadrageCible() {
    // Cadre minimum : Belgique, France, Pays-Bas, Allemagne (d'où viendront les premiers messages).
    var pts = [[-5, 43], [15, 43], [-5, 55], [15, 55]];
    messages.forEach(function (m) { var v = VILLES[m.ville]; pts.push([v.lon, v.lat]); });
    if (villeFantome) pts.push([VILLES[villeFantome].lon, VILLES[villeFantome].lat]);
    var multi = { type: 'MultiPoint', coordinates: pts };
    var c = d3.geoCentroid(multi);
    var p = d3.geoAzimuthalEqualArea().clipAngle(150).rotate([-c[0], -c[1]]);
    p.fitExtent(zoneVisible(), multi);
    var t = p.translate();
    return { lon: c[0], lat: c[1], k: p.scale(), x: t[0], y: t[1] };
  }

  function appliquerVue(v) {
    // clipExtent : les côtes hors du plateau ne sont ni calculées ni peintes
    projection.rotate([-v.lon, -v.lat]).scale(v.k).translate([v.x, v.y]).clipExtent([[-60, -60], [largeur + 60, hauteur + 60]]);
  }

  // Une animation en cours est interrompue : on termine tout de suite ce qu'elle devait faire.
  function arreterAnimation() {
    arreterFinition();
    if (!animation) return;
    cancelAnimationFrame(animation.id);
    var avant = animation.fini; animation = null;
    if (avant) avant();
  }

  // Appareil lent (vieux téléphone) : chaque image du survol de caméra
  // coûte trop cher (> 50 ms de calcul, ou plus de 80 ms entre deux images à cause de la
  // peinture), l'animation saccaderait et bloquerait la page. Après deux images lentes, on
  // saute directement à l'arrivée.
  var imagesLentes = 0;
  function allerVers(cible, duree, fini) {
    arreterAnimation();
    if (imagesLentes >= 2) {
      vue = cible; dessinerEnDouceur(fini);
      return;
    }
    var depart = vue || cible, t0 = performance.now(), precedente = 0;
    animation = { fini: fini };
    var interpCentre = d3.geoInterpolate([depart.lon, depart.lat], [cible.lon, cible.lat]);
    function pas(now) {
      var t = Math.min(1, (now - t0) / duree), e = adoucir(t);
      // On dézoome un peu en route pour un effet « caméra » plus vivant.
      var bosse = Math.sin(Math.PI * t) * 0.12;
      var c = interpCentre(e);
      vue = {
        lon: c[0], lat: c[1],
        k: Math.exp(Math.log(depart.k) + (Math.log(cible.k) - Math.log(depart.k)) * e) * (1 - bosse),
        x: depart.x + (cible.x - depart.x) * e, y: depart.y + (cible.y - depart.y) * e
      };
      var debut = performance.now(), ecart = precedente ? now - precedente : 0;
      precedente = now;
      dessiner('rapide');
      // Une première image vraiment très lente suffit pour savoir : inutile d'en bloquer une seconde
      if (performance.now() - debut > 150) imagesLentes = 2;
      if (t < 1 && (ecart > 80 || performance.now() - debut > 50) && ++imagesLentes >= 2) { vue = cible; t = 1; }
      if (t < 1) animation.id = requestAnimationFrame(pas);
      else { animation = null; dessinerEnDouceur(fini); }
    }
    animation.id = requestAnimationFrame(pas);
  }

  /* ---------- Dessin de la carte ---------- */
  /* d3 dessine droit dans le Path2D, sans passer par un long texte à relire.
     Les points à moins d'un demi-pixel du précédent ne se voient pas : on les saute (sur un
     téléphone, c'est la plus grande partie des côtes). La fermeture est un simple trait de
     retour : closePath() remesure tout le tracé à chaque appel. */
  function cheminDe(objet) {
    var c = new Path2D(), x0 = 0, y0 = 0, px = 0, py = 0, sx = 0, sy = 0, saute = false;
    function finir() { if (saute) { c.lineTo(sx, sy); saute = false; } }
    d3.geoPath(projection, {
      moveTo: function (x, y) { finir(); x0 = px = x; y0 = py = y; c.moveTo(x, y); },
      lineTo: function (x, y) {
        if (Math.abs(x - px) + Math.abs(y - py) < 0.5) { sx = x; sy = y; saute = true; return; }
        saute = false; px = x; py = y; c.lineTo(x, y);
      },
      arc: function (x, y, r, a, b) { c.moveTo(x + r, y); c.arc(x, y, r, a, b); },
      closePath: function () { saute = false; c.lineTo(x0, y0); }
    })(objet);
    finir();
    return c;
  }

  // D'un seul coup : images du survol, changement de taille d'écran
  function dessiner(qualite) {
    if (!topo) return;
    arreterFinition();
    var devant = ctx, net = dpr, g = etapesDessin(qualite);
    if (qualite === 'rapide') { // pendant le mouvement, moitié moins fin : 4 fois moins de pixels à peindre
      if (!brouillon) brouillon = document.createElement('canvas').getContext('2d');
      var l = Math.round(toile.width / 2), h = Math.round(toile.height / 2);
      if (brouillon.canvas.width !== l || brouillon.canvas.height !== h) { brouillon.canvas.width = l; brouillon.canvas.height = h; }
      ctx = brouillon; dpr = net / 2;
    }
    while (!g.next().done);
    if (ctx !== devant) {
      ctx = devant; dpr = net;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(brouillon.canvas, 0, 0, toile.width, toile.height);
    }
    finirDessin();
  }
  var brouillon = null;

  /* L'image complète, faite par petits morceaux sur une toile à part puis posée d'un coup :
     la page reste fluide et répond au doigt pendant ce temps. */
  var finition = null, coulisse = null;
  function dessinerEnDouceur(fini) {
    arreterFinition();
    if (!coulisse) coulisse = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    coulisse.canvas.width = toile.width; coulisse.canvas.height = toile.height;
    var devant = ctx, g = etapesDessin('complet'), moi = finition = { fini: fini };
    (function suite() {
      if (finition !== moi) return;
      var debut = performance.now(), fait;
      ctx = coulisse;
      do {
        fait = g.next().done;
        // Le navigateur garde les dessins en attente et peindrait tout à la fin, d'un bloc :
        // lire un point l'oblige à peindre ce morceau maintenant.
        coulisse.getImageData(0, 0, 1, 1);
      } while (!fait && performance.now() - debut < 8);
      ctx = devant;
      if (!fait) { setTimeout(suite, 0); return; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(coulisse.canvas, 0, 0);
      coulisse.canvas.width = 0; // rend la mémoire
      finition = null;
      finirDessin();
      if (fini) fini();
    })();
  }
  // Interrompue (nouveau mouvement, écran tourné) : ce qui devait suivre se fait tout de suite.
  function arreterFinition() {
    if (!finition) return;
    var fini = finition.fini; finition = null;
    if (fini) fini();
  }
  function finirDessin() { plateau.classList.add('pret'); placerPings(); }

  // Chaque « yield » est un endroit où le dessin peut faire une pause.
  function* etapesDessin(qualite) {
    var T = THEMES[theme], complet = qualite !== 'rapide';
    appliquerVue(vue);
    var k = projection.scale();
    var e = Math.max(0.35, Math.min(1.6, k / 1300));   // facteur d'échelle du décor

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1; ctx.filter = 'none';
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = complet ? 'high' : 'low';

    // Fond (au-delà du globe)
    var gm = ctx.createLinearGradient(0, 0, 0, hauteur);
    gm.addColorStop(0, T.merHaut); gm.addColorStop(1, T.merBas);
    ctx.fillStyle = k < 700 ? '#07090b' : gm; ctx.fillRect(0, 0, largeur, hauteur);
    var sphere = cheminDe({ type: 'Sphere' });
    ctx.save(); ctx.clip(sphere);
    ctx.fillStyle = gm; ctx.fillRect(0, 0, largeur, hauteur);

    // Relief réel (altitudes et fonds marins), reprojeté pixel par pixel
    var relief = yield* calculerRelief(complet ? 0.5 : 0.14);
    yield;
    if (relief) ctx.drawImage(relief.mer, 0, 0, largeur, hauteur);
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = ctx.createPattern(motifTeinte(T.vague), 'repeat'); ctx.fillRect(0, 0, largeur, hauteur); ctx.restore();

    var terre = cheminDe(terres);
    yield;

    // Liseré d'eau claire le long des côtes
    if (complet) {
      ctx.save(); ctx.globalAlpha = 0.55;
      ctx.drawImage(coteFloue(terre, T.hautFondFin, 6 * e, Math.max(2, Math.round(4 * e)), 0, 0), 0, 0, largeur, hauteur);
      ctx.restore();
      yield;
    }

    // Épaisseur des terres (falaise), vue légèrement de face grâce à l'inclinaison
    var ep = Math.max(2, Math.round(6 * e));
    for (var i = ep; i >= 1; i -= complet ? 1 : 2) {
      ctx.save(); ctx.translate(0, i);
      ctx.fillStyle = melange(T.falaise, T.falaiseClaire, 1 - i / ep);
      ctx.fill(terre); ctx.restore();
    }
    yield;

    // Dessus des terres : le relief réel, coloré selon l'altitude et la saison
    ctx.save(); ctx.clip(terre);
    if (relief) ctx.drawImage(relief.terre, 0, 0, largeur, hauteur);
    else { ctx.fillStyle = T.terreA; ctx.fill(terre); }
    // Lumière douce venue du nord-ouest
    var gl = ctx.createLinearGradient(0, 0, largeur, hauteur);
    gl.addColorStop(0, T.lumiere); gl.addColorStop(0.6, 'rgba(0,0,0,0)'); gl.addColorStop(1, 'rgba(0,0,0,0.15)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, largeur, hauteur);
    // Biseau : ombre intérieure le long des côtes
    if (complet) {
      yield;
      ctx.drawImage(coteFloue(terre, T.ombreCote, 9 * e, Math.round(4 * e), -2 * e, -3 * e), 0, 0, largeur, hauteur);
    }
    ctx.restore();
    ctx.strokeStyle = T.reflet; ctx.lineWidth = 1; ctx.stroke(terre);

    yield;
    if (complet && details) yield* dessinerEaux(T, e);
    yield;

    if (complet) {
      // Frontières
      ctx.save(); ctx.setLineDash([4 * e + 1, 3 * e + 1]);
      ctx.strokeStyle = T.frontiere; ctx.lineWidth = Math.max(0.6, 1 * e);
      ctx.stroke(cheminDe(frontieres)); ctx.restore();
      yield;
      dessinerEtiquettes(T, e);
      yield;
      ctx.save(); ctx.globalAlpha = T.grain; ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = ctx.createPattern(grain, 'repeat'); ctx.fillRect(0, 0, largeur, hauteur);
      ctx.restore();
    }
    ctx.restore(); // clip sphère
  }

  // Côte floutée, peinte à la moitié de la taille : le flou cache la différence et coûte 4 fois moins.
  function coteFloue(terre, couleur, trait, flou, dx, dy) {
    var c = document.createElement('canvas'), f = dpr / 2, g = c.getContext('2d');
    c.width = Math.round(toile.width / 2); c.height = Math.round(toile.height / 2);
    g.setTransform(f, 0, 0, f, dx * f, dy * f);
    g.filter = 'blur(' + flou / 2 + 'px)';
    g.strokeStyle = couleur; g.lineWidth = trait; g.stroke(terre);
    return c;
  }

  /* ---------- Relief réel ----------
     Deux images préparées à partir de vraies altitudes (tuiles Terrarium, SRTM/ETOPO) :
     R = ombrage (lumière du nord-ouest), G = altitude codée (128-255 terre, 0-127 profondeur).
     relief-europe : 0,04° de -26 à 46° E et de 27 à 72° N ; relief-monde : 0,25°, de -60 à 84° N. */
  var RASTERS = {
    coeur: { url: 'relief-coeur.webp', lon0: -7, lon1: 18, lat0: 41, lat1: 57, pas: 0.02 },
    europe: { url: 'relief-europe.webp', lon0: -26, lon1: 46, lat0: 27, lat1: 72, pas: 0.04 },
    monde: { url: 'relief-monde.webp', lon0: -180, lon1: 180, lat0: -60, lat1: 84, pas: 0.25 }
  };
  function chargerRasters() {
    return Promise.all(Object.keys(RASTERS).map(function (cle) {
      var r = RASTERS[cle];
      return new Promise(function (ok) {
        var img = new Image();
        img.onload = function () {
          var c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
          var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
          r.w = img.width; r.h = img.height; r.data = g.getImageData(0, 0, img.width, img.height).data;
          ok();
        };
        img.onerror = function () { ok(); };
        img.src = r.url;
      });
    }));
  }

  // Couleurs selon l'altitude (m) : plaines sombres et chaudes, roche claire en altitude.
  var RAMPE_TERRE = [[0, [60, 50, 37]], [150, [70, 59, 43]], [500, [86, 73, 53]], [1000, [108, 93, 70]], [1800, [134, 120, 98]], [2800, [160, 150, 134]], [4500, [178, 170, 158]]];
  var RAMPE_MER = [[0, [36, 62, 68]], [120, [28, 50, 57]], [600, [19, 36, 42]], [2500, [13, 25, 30]], [6000, [9, 17, 21]]];
  /* Limite des neiges (m) : ~5 200 m sous les tropiques, ~3 000 m à 45°, ~1 800 m à 60° en été,
     puis elle descend selon la saison (surtout aux latitudes moyennes). Saisons inversées au sud. */
  var LIMITE_ETE = [[0, 5400], [28, 5400], [36, 4300], [45, 3000], [60, 1800], [75, 500], [90, 0]];
  var DECALAGE_SAISON = { ete: 0, automne: -500, printemps: -700, hiver: -1700 };
  var INVERSE = { ete: 'hiver', hiver: 'ete', printemps: 'automne', automne: 'printemps' };
  function limiteNeige(lat) {
    var a = Math.abs(lat), base = 0;
    for (var i = 1; i < LIMITE_ETE.length; i++) if (a <= LIMITE_ETE[i][0]) {
      var p = LIMITE_ETE[i - 1], q = LIMITE_ETE[i]; base = p[1] + (q[1] - p[1]) * (a - p[0]) / (q[0] - p[0]); break;
    }
    var s = lat < 0 ? INVERSE[saison] : saison;
    return base + DECALAGE_SAISON[s] * Math.max(0, Math.min(1, (a - 20) / 25));
  }

  /* Végétation par grandes zones de climat (sombre, pour l'ambiance Crépuscule) et par saison.
     Désert : toujours sable. Méditerranée : verte l'hiver, sèche et dorée l'été.
     Tempéré : vert tendre au printemps, profond l'été, roux l'automne, terne l'hiver.
     Boréal : conifères sombres toute l'année. Toundra : brun-gris. */
  var TEINTES = {
    printemps: { desert: [104, 84, 52], med: [72, 92, 46], temp: [70, 104, 46], boreal: [38, 58, 40], toundra: [78, 72, 58] },
    ete:       { desert: [112, 88, 54], med: [116, 94, 54], temp: [80, 84, 42], boreal: [34, 54, 36], toundra: [72, 76, 52] },
    automne:   { desert: [108, 86, 52], med: [92, 80, 48], temp: [100, 72, 42], boreal: [40, 54, 36], toundra: [96, 72, 46] },
    hiver:     { desert: [100, 82, 52], med: [64, 76, 46], temp: [66, 62, 54], boreal: [34, 46, 40], toundra: [70, 68, 64] }
  };
  function melangeRvb(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function lisse(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function vegetation(lat) {
    var T = TEINTES[lat < 0 ? INVERSE[saison] : saison], a = Math.abs(lat);
    var c = melangeRvb(T.med, T.temp, lisse(40, 45, a));
    c = melangeRvb(c, T.boreal, lisse(57, 62, a));
    return melangeRvb(c, T.toundra, lisse(67, 71, a));
  }
  // Glace de mer en hiver (et un peu au printemps) : golfes de Botnie et de Finlande, Arctique.
  function glaceDeMer(lon, lat) {
    var s = lat < 0 ? INVERSE[saison] : saison, g = 0;
    if (s === 'hiver') {
      if (lon > 16 && lon < 31 && lat < 67) g = Math.max(lisse(62.2, 64, lat), lon > 21 ? lisse(59.4, 60.4, lat) : 0);
      g = Math.max(g, lisse(74, 78, lat));
    } else if (s === 'printemps') {
      if (lon > 19 && lon < 27) g = lisse(64.6, 65.4, lat);
      g = Math.max(g, lisse(78, 81, lat));
    } else g = lisse(81, 84, lat);
    return g * 0.85;
  }

  function rampe(r, v) {
    for (var i = 1; i < r.length; i++) if (v <= r[i][0]) {
      var a = r[i - 1], b = r[i], t = (v - a[0]) / (b[0] - a[0]);
      return [a[1][0] + (b[1][0] - a[1][0]) * t, a[1][1] + (b[1][1] - a[1][1]) * t, a[1][2] + (b[1][2] - a[1][2]) * t];
    }
    return r[r.length - 1][1];
  }

  /* Tables préparées une fois : le relief se calcule pixel par pixel (jusqu'à un million), et
     refaire les mélanges de couleurs à chaque pixel bloquait les téléphones près d'une seconde. */
  var tAlt = null, tLat = {};
  function tablesAltitude() {
    if (tAlt) return tAlt;
    var K = 16, n = 255 * K + 1;
    tAlt = { finesse: K, alt: new Float32Array(n), mer: new Float32Array(n * 3), terre: new Float32Array(n * 3) };
    for (var i = 0; i < n; i++) {
      var code = i / K;
      tAlt.alt[i] = code >= 128 ? Math.pow((code - 128) / 127, 2) * 6500 : 0;
      tAlt.mer.set(rampe(RAMPE_MER, code < 128 ? Math.pow(1 - code / 127, 2) * 6000 : 0), i * 3);
      tAlt.terre.set(rampe(RAMPE_TERRE, tAlt.alt[i]), i * 3);
    }
    return tAlt;
  }
  function tablesLatitude() { // une ligne tous les 0,05 degré, pour la saison affichée
    if (tLat.saison === saison) return tLat;
    var n = 180 * 20 + 1;
    tLat = { saison: saison, veg: new Float32Array(n * 3), desert: new Float32Array(n), neige: new Float32Array(n), sable: TEINTES[saison].desert };
    for (var i = 0; i < n; i++) {
      var lat = i / 20 - 90;
      tLat.veg.set(vegetation(lat), i * 3);
      // Grands déserts : Sahara, Arabie, Moyen-Orient (bande 15-32° N ; la longitude est vérifiée au pixel)
      tLat.desert[i] = lat > 12 ? lisse(35, 31, lat) * lisse(12, 17, lat) : 0;
      tLat.neige[i] = limiteNeige(lat);
    }
    return tLat;
  }

  var cacheRelief = { cle: null };
  function* calculerRelief(f) {
    var C = RASTERS.coeur, E = RASTERS.europe, M = RASTERS.monde;
    if (!E.data && !M.data) return null;
    var w = Math.max(2, Math.round(largeur * f)), h = Math.max(2, Math.round(hauteur * f));
    var cle = [w, h, vue.lon.toFixed(4), vue.lat.toFixed(4), vue.k.toFixed(2), vue.x.toFixed(1), vue.y.toFixed(1), saison].join('|');
    if (cacheRelief.cle === cle) return cacheRelief;
    cacheRelief.cle = null; // en cours : rien de réutilisable tant que ce n'est pas fini
    if (!cacheRelief.mer || cacheRelief.mer.width !== w || cacheRelief.mer.height !== h) {
      cacheRelief.mer = document.createElement('canvas'); cacheRelief.terre = document.createElement('canvas');
      cacheRelief.mer.width = cacheRelief.terre.width = w; cacheRelief.mer.height = cacheRelief.terre.height = h;
    }
    var gm = cacheRelief.mer.getContext('2d'), gt = cacheRelief.terre.getContext('2d');
    var im = gm.createImageData(w, h), it = gt.createImageData(w, h), dm = im.data, dt = it.data;
    var TA = tablesAltitude(), TL = tablesLatitude(), K = TA.finesse;
    var inv = 1 / f, DEG = 180 / Math.PI, k = vue.k, sinLat = Math.sin(vue.lat / DEG), cosLat = Math.cos(vue.lat / DEG);
    for (var y = 0; y < h; y++) {
      if (y % 24 === 23) yield;
      var yy = (vue.y - (y + 0.5) * inv) / k;
      for (var x = 0; x < w; x++) {
        // Projection à l'envers (azimutale équivalente), écrite à la main : même résultat que
        // projection.invert, sans créer d'objets pour chaque pixel
        var xx = ((x + 0.5) * inv - vue.x) / k, z2 = xx * xx + yy * yy;
        if (z2 >= 4) continue;
        var q = Math.sqrt(1 - z2 / 4), av = 1 - z2 / 2, est = xx * q, nord = yy * q;
        var lon = vue.lon + Math.atan2(est, av * cosLat - nord * sinLat) * DEG;
        var lat = Math.asin(Math.max(-1, Math.min(1, av * sinLat + nord * cosLat))) * DEG;
        if (lon > 180) lon -= 360; else if (lon < -180) lon += 360;
        var R = null, u, v;
        if (C.data && lon >= C.lon0 && lon < C.lon1 && lat >= C.lat0 && lat < C.lat1) R = C;
        else if (E.data && lon >= E.lon0 && lon < E.lon1 && lat >= E.lat0 && lat < E.lat1) R = E;
        else if (M.data && lat >= M.lat0 && lat < M.lat1) R = M;
        if (!R) continue;
        // Lecture bilinéaire (4 voisins) pour un relief lisse même de près
        var fu = (lon - R.lon0) / R.pas - 0.5, fv = (R.lat1 - lat) / R.pas - 0.5;
        u = Math.max(0, Math.min(R.w - 2, Math.floor(fu))); v = Math.max(0, Math.min(R.h - 2, Math.floor(fv)));
        var tu = Math.max(0, Math.min(1, fu - u)), tv = Math.max(0, Math.min(1, fv - v));
        var o00 = (v * R.w + u) * 4, o10 = o00 + 4, o01 = o00 + R.w * 4, o11 = o01 + 4, D = R.data;
        var ombre = ((D[o00] * (1 - tu) + D[o10] * tu) * (1 - tv) + (D[o01] * (1 - tu) + D[o11] * tu) * tv) / 255;
        var code = (D[o00 + 1] * (1 - tu) + D[o10 + 1] * tu) * (1 - tv) + (D[o01 + 1] * (1 - tu) + D[o11 + 1] * tu) * tv;
        var j = (y * w + x) * 4, n = Math.round(code * K), n3 = n * 3;
        // Mer : profondeur réelle, relief des fonds très doux
        var r = TA.mer[n3], g = TA.mer[n3 + 1], b = TA.mer[n3 + 2], lm = 1 + (ombre - 0.6) * 1.3;
        var gel = lat > 59 ? glaceDeMer(lon, lat) : 0;
        if (gel > 0) { r += (178 - r) * gel; g += (192 - g) * gel; b += (200 - b) * gel; }
        dm[j] = r * lm; dm[j + 1] = g * lm; dm[j + 2] = b * lm; dm[j + 3] = 255;
        // Terre : altitude réelle, ombrage marqué, neige selon saison et latitude
        var alt = TA.alt[n];
        r = TA.terre[n3]; g = TA.terre[n3 + 1]; b = TA.terre[n3 + 2];
        // Végétation : couleur réelle du climat à cette latitude et cette saison, en plaine surtout
        var i = Math.round((lat + 90) * 20), i3 = i * 3, poids = 0.62 * Math.max(0, 1 - alt / 1700);
        if (poids > 0) {
          var sable = lon > -18 && lon < 60 ? TL.desert[i] : 0;
          var vr = TL.veg[i3], vg = TL.veg[i3 + 1], vb = TL.veg[i3 + 2];
          if (sable > 0) { vr += (TL.sable[0] - vr) * sable; vg += (TL.sable[1] - vg) * sable; vb += (TL.sable[2] - vb) * sable; }
          r += (vr - r) * poids; g += (vg - g) * poids; b += (vb - b) * poids;
        }
        var blanc = Math.max(0, Math.min(1, (alt - TL.neige[i]) / 350)) * 0.85;
        if (blanc > 0) { r += (226 - r) * blanc; g += (224 - g) * blanc; b += (220 - b) * blanc; }
        var lt = Math.max(0.35, Math.min(1.75, 1 + (ombre - 0.7) * 2.6));
        dt[j] = r * lt; dt[j + 1] = g * lt; dt[j + 2] = b * lt; dt[j + 3] = 255;
      }
    }
    gm.putImageData(im, 0, 0); gt.putImageData(it, 0, 0);
    cacheRelief.cle = cle;
    return cacheRelief;
  }

  /* ---------- Fleuves et lacs réels (Natural Earth 1:10m) ---------- */
  var details = null, lacs = null, fleuves = null, etiquettes = null;
  function* dessinerEaux(T, e) {
    var hiver = saison === 'hiver';
    // Lacs
    ctx.save();
    ctx.fillStyle = hiver ? '#3b5560' : '#22414a';
    ctx.strokeStyle = 'rgba(160,200,205,0.45)'; ctx.lineWidth = Math.max(0.5, 0.8 * e);
    var cl = cheminDe(lacs); ctx.fill(cl); ctx.stroke(cl);
    ctx.restore();
    // Fleuves : plus le rang est petit, plus le fleuve est important
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var couleur = hiver ? 'rgba(170,200,212,0.8)' : 'rgba(96,146,158,0.85)';
    var seuil = e < 0.6 ? 4 : e < 0.9 ? 6 : 7;
    for (var i = 0; i < fleuves.features.length; i++) {
      if (i % 20 === 19) yield;
      var f = fleuves.features[i], r = f.properties.r;
      if (r > seuil) continue;
      var c = cheminDe(f);
      ctx.lineWidth = Math.max(0.6, (2.2 - r * 0.22) * e);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.save(); ctx.translate(0.6, 0.8); ctx.stroke(c); ctx.restore();
      ctx.strokeStyle = couleur; ctx.stroke(c);
    }
    ctx.restore();
  }

  /* ---------- Noms : mers, pays, massifs, sommets (Natural Earth, noms français) ---------- */
  function dessinerEtiquettes(T, e) {
    var poses = [];
    function libre(x, y, w, h) {
      for (var i = 0; i < poses.length; i++) {
        var p = poses[i];
        if (x < p[0] + p[2] && x + w > p[0] && y < p[1] + p[3] && y + h > p[1]) return false;
      }
      poses.push([x, y, w, h]); return true;
    }
    function texte(nom, c, police, couleur, espacement, ombre) {
      var p = projection(c); if (!visible(p)) return false;
      ctx.font = police;
      if ('letterSpacing' in ctx) ctx.letterSpacing = espacement + 'px';
      var w = ctx.measureText(nom).width, h = parseInt(police.match(/(\d+)px/)[1], 10);
      if (!libre(p[0] - w / 2 - 4, p[1] - h / 2 - 2, w + 8, h + 4)) return false;
      if (ombre) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(nom, p[0] + 1, p[1] + 1); }
      ctx.fillStyle = couleur; ctx.fillText(nom, p[0], p[1]);
      return true;
    }
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Mers
    MERS.forEach(function (m) {
      var t = Math.max(9, Math.round(15 * e * m.taille));
      texte(m.nom.toUpperCase(), [m.lon, m.lat], 'italic 400 ' + t + 'px Fraunces, Georgia, serif', T.etiquette, Math.round(t * 0.25), false);
    });
    // Massifs
    var rangMassif = e >= 1.55 ? 5 : e >= 0.75 ? 4 : 2;
    etiquettes.massifs.slice().sort(function (a, b) { return a.r - b.r; }).forEach(function (m) {
      if (m.r > rangMassif) return;
      var t = Math.max(8, Math.round((m.r <= 2 ? 13 : m.r <= 3 ? 11.5 : 10) * e));
      texte(m.nom.toUpperCase(), m.c, 'italic 600 ' + t + 'px Fraunces, Georgia, serif', 'rgba(236,214,178,0.78)', Math.round(t * 0.3), true);
    });
    // Sommets
    etiquettes.sommets.forEach(function (s) {
      if (!(s.r <= 3 && e >= 0.75) && e < 1.55) return; // en vue Europe : seulement les plus grands
      var p = projection(s.c); if (!visible(p)) return;
      var t = Math.max(8, Math.round(9.5 * e));
      ctx.font = 'italic 400 ' + t + 'px Fraunces, Georgia, serif';
      var nom = s.nom + ' ' + s.alt.toLocaleString('fr-BE') + ' m', w = ctx.measureText(nom).width;
      if (!libre(p[0] - 5, p[1] - t - 6, w + 14, t + 10)) return;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.beginPath(); ctx.moveTo(p[0] - 3.5, p[1] + 1); ctx.lineTo(p[0], p[1] - 5); ctx.lineTo(p[0] + 3.5, p[1] + 1); ctx.fill();
      ctx.fillStyle = '#f2e6cf';
      ctx.beginPath(); ctx.moveTo(p[0] - 3, p[1]); ctx.lineTo(p[0], p[1] - 5.5); ctx.lineTo(p[0] + 3, p[1]); ctx.fill();
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillText(nom, p[0] + 6, p[1] - 2);
      ctx.fillStyle = 'rgba(242,230,207,0.85)'; ctx.fillText(nom, p[0] + 5, p[1] - 3);
      ctx.textAlign = 'center';
    });
    // Pays
    var rangPays = e >= 1.55 ? 4 : e >= 0.75 ? 3 : 2;
    etiquettes.pays.slice().sort(function (a, b) { return a.r - b.r; }).forEach(function (p) {
      if (p.r > rangPays) return;
      var t = Math.max(8, Math.round((p.r <= 2 ? 13 : 11) * e));
      texte(p.nom.toUpperCase(), p.c, '500 ' + t + 'px Cinzel, Georgia, serif', 'rgba(229,170,100,0.5)', Math.round(t * 0.35), false);
    });
    ctx.restore();
  }

  var motifsTeintes = {};
  function motifTeinte(couleur) {
    // Le motif de vagues est blanc : on le teinte une fois par couleur.
    if (motifsTeintes[couleur]) return motifsTeintes[couleur];
    var c = document.createElement('canvas'); c.width = motifVagues.width; c.height = motifVagues.height;
    var g = c.getContext('2d');
    g.drawImage(motifVagues, 0, 0);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = couleur; g.fillRect(0, 0, c.width, c.height);
    return (motifsTeintes[couleur] = c);
  }

  function visible(p) { return p && p[0] > -40 && p[0] < largeur + 40 && p[1] > -40 && p[1] < hauteur + 40; }

  /* ---------- Pings ---------- */
  function groupes() {
    var parVille = {};
    messages.forEach(function (m) { if (!m.attente) (parVille[m.ville] = parVille[m.ville] || []).push(m); });
    return parVille;
  }

  var elements = {}; // clé -> élément DOM

  function construirePings(nouveauId) {
    calquePings.innerHTML = ''; elements = {};
    var g = groupes();
    Object.keys(g).forEach(function (ville) {
      var liste = g[ville];
      if (liste.length >= seuil) {
        var el = creerPing('groupe', ville, liste, liste.some(function (m) { return m.id === nouveauId; }));
        elements['g:' + ville] = { el: el, ville: ville, dx: 0, dy: 0 };
      } else {
        liste.forEach(function (m, i) {
          // Petits décalages en cercle pour ne pas empiler les points d'une même ville.
          var a = i * 2.4, r = liste.length > 1 ? 11 : 0;
          var el = creerPing('seul', ville, [m], m.id === nouveauId);
          elements['m:' + m.id] = { el: el, ville: ville, dx: Math.cos(a) * r, dy: Math.sin(a) * r * 0.6 };
        });
      }
    });
    if (typeof Formulaire !== 'undefined') Formulaire.remettreFantome();
    majCompteur();
    placerPings();
  }

  function creerPing(type, ville, liste, neuf) {
    var el = document.createElement('div');
    el.className = 'ping ' + type + (neuf ? ' neuf' : '') + (type === 'seul' && liste[0].enLecture ? ' en-lecture' : '');
    var debout = type === 'groupe'
      ? '<div class="debout" role="button" tabindex="0" aria-label="' + echapper(VILLES[ville].nom + ', ' + liste.length + ' messages') + '">' +
          '<div class="tete"><div class="halo"></div><div class="blason"><div class="lisere"><div class="ecusson">' + liste.length + '</div></div></div></div><div class="tige"></div><div class="ville-nom">' + echapper(VILLES[ville].nom) + '</div></div>'
      : '<div class="debout" role="button" tabindex="0" aria-label="' + echapper('Message de ' + liste[0].qui + ', posé en ' + NOMS_SAISONS[saisonDuPing(liste[0])]) + '">' +
          '<div class="tete"><div class="halo"></div><div class="orbe">' + symbole(saisonDuPing(liste[0])) + '</div></div><div class="tige"></div></div>';
    el.innerHTML = '<div class="lueur"></div><div class="socle"></div><div class="sol"></div><div class="sol deux"></div>' + debout +
      (neuf ? '<div class="choc"></div><div class="rayon"></div>' : '');
    var cible = el.querySelector('.debout');
    function ouvrir(ev) { ev.stopPropagation(); ouvrirBulle(el, ville, liste, type); }
    cible.addEventListener('click', ouvrir);
    cible.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ouvrir(ev); } });
    calquePings.appendChild(el);
    if (neuf) setTimeout(function () { el.classList.remove('neuf'); var r = el.querySelector('.rayon'), c = el.querySelector('.choc'); r && r.remove(); c && c.remove(); }, 1800);
    return el;
  }

  // Routes en boucle, en pleine mer (lon, lat), parcourues à ~0,25° par seconde.
  // Chaque route reste à plus de 0,3° (~30 km) de toute côte, sinon le bateau a l'air de rouler sur la terre.
  var BATEAUX = [
    { route: [[-5.8, 49.3], [-3.5, 49.75], [-1.0, 50.2], [0.2, 50.2], [-1.6, 50.25], [-4.0, 49.85]] },     // Manche (sans le pas de Calais, trop étroit)
    { route: [[3.2, 52.6], [4.0, 54.4], [6.5, 55.6], [3.5, 56.6], [1.6, 55.2], [2.2, 53.2]] },             // mer du Nord
    { route: [[-8.5, 46.5], [-4.6, 46.0], [-2.6, 44.6], [-5.5, 44.2], [-10.5, 45.4]] },                     // golfe de Gascogne
    { route: [[4.3, 42.6], [6.5, 42.2], [7.8, 40.8], [6.0, 39.6], [4.8, 40.6]] }                           // Méditerranée (au large des Baléares)
  ];
  function avancerBateaux(dt) {
    decor.forEach(function (o) {
      var r = o.route, a = r[o.i], b = r[(o.i + 1) % r.length];
      var d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      o.t += dt * 0.12 / d;
      if (o.t >= 1) { o.t = 0; o.i = (o.i + 1) % r.length; a = r[o.i]; b = r[(o.i + 1) % r.length]; }
      o.lon = a[0] + (b[0] - a[0]) * o.t; o.lat = a[1] + (b[1] - a[1]) * o.t;
      var cap = b[0] - a[0];
      if (vue) {
        var p = d3.geoDistance([o.lon, o.lat], [vue.lon, vue.lat]) < 2.5 ? projection([o.lon, o.lat]) : null;
        if (!visible(p)) { o.el.classList.add('cache'); return; }
        o.el.classList.remove('cache');
        o.el.style.left = p[0] + 'px'; o.el.style.top = p[1] + 'px';
        o.el.classList.toggle('vers-ouest', cap < 0);
      }
    });
  }
  function construireDecor() {
    BATEAUX.forEach(function (b, i) {
      var depart = i % b.route.length;
      var el = document.createElement('div');
      el.className = 'ping decor';
      el.innerHTML = '<div class="sillage"></div><div class="debout bateau" style="animation-delay:-' + (i * 1.3) + 's">' +
        '<svg viewBox="0 0 40 40" width="46" height="46" aria-hidden="true">' +
        '<path d="M20 4 L20 28" stroke="#3b2a1c" stroke-width="1.6"/>' +
        '<path d="M21 6 Q31 15 21 25 Z" fill="#efe4cc"/><path d="M19 9 Q12 17 19 24 Z" fill="#d9c9a8"/>' +
        '<path d="M20 4 L26 6 L20 8 Z" fill="#e58e26"/>' +
        '<path d="M7 28 L33 28 L29 34 L11 34 Z" fill="#5a3b22"/><path d="M7 28 L33 28 L32 29.5 L8 29.5 Z" fill="#8a5d36"/>' +
        '</svg></div>';
      el.style.pointerEvents = 'none';
      el.querySelector('.debout').style.pointerEvents = 'none';
      calqueDecor.appendChild(el);
      decor.push({ el: el, route: b.route, i: depart, t: 0.3, lon: b.route[depart][0], lat: b.route[depart][1] });
    });
  }
  var decor = [];
  var calqueDecor = document.getElementById('decor');

  function placerPings() {
    avancerBateaux(0);
    Object.keys(elements).forEach(function (cle) {
      var o = elements[cle], v = VILLES[o.ville];
      var d = d3.geoDistance([v.lon, v.lat], [vue.lon, vue.lat]);
      var p = d < 2.5 ? projection([v.lon, v.lat]) : null;
      if (!visible(p)) { o.el.classList.add('cache'); return; }
      o.el.classList.remove('cache');
      o.el.style.left = (p[0] + o.dx) + 'px';
      o.el.style.top = (p[1] + o.dy) + 'px';
      o.el.style.zIndex = Math.round(p[1]);
    });
  }

  function majCompteur() {
    // Le compteur ne compte que les mots publiés (pas le sien, encore en attente).
    var g = {};
    messages.forEach(function (m) { if (!m.attente && !m.enLecture) g[m.ville] = 1; });
    var villes = Object.keys(g);
    var paysVus = {};
    villes.forEach(function (v) {
      var f = pays && pays.features.find(function (p) { return d3.geoContains(p, [VILLES[v].lon, VILLES[v].lat]); });
      if (f) paysVus[f.properties.name] = 1;
    });
    var np = Object.keys(paysVus).length;
    var n = messages.filter(function (m) { return !m.attente && !m.enLecture; }).length;
    document.getElementById('compteur').textContent = n === 0 ? 'Aucun message pour l\'instant'
      : (n === 1 ? '1 message' : n + ' messages') + ' · ' + (villes.length === 1 ? '1 ville' : villes.length + ' villes') + ' · ' + (np === 1 ? '1 pays' : np + ' pays');
    // Carte encore vide : une invitation à poser le tout premier ping.
    document.getElementById('invitation').hidden = messages.length > 0;
    document.body.classList.toggle('carte-vide', messages.length === 0);
    Passages.maj();
  }

  /* ---------- Phrase d'accueil : elle suit la date, sans rien à régler ----------
     Avant le départ : compte à rebours. Le jour J, puis chaque jour sur la route.
     La date de départ et les km viennent de l'API publique du site (comme Niamh),
     avec le 1er avril 2027 en secours. ?date=AAAA-MM-JJ pour tester. */
  var Accroche = (function () {
    var depart = new Date(2027, 3, 1), kmFaits = 0, forcee = null;
    var JOUR = 86400000;
    var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    function lireDate(t) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; }
    function minuit(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
    function aujourdhui() { return forcee || lireDate(new URLSearchParams(location.search).get('date')) || new Date(); }
    function nombre(n) { return Math.round(n).toLocaleString('fr-FR'); }
    function afficher() {
      var reste = Math.round((minuit(depart) - minuit(aujourdhui())) / JOUR);
      var jourMois = (depart.getDate() === 1 ? '1er' : depart.getDate()) + ' ' + MOIS[depart.getMonth()];
      var texte, horloge;
      if (reste > 1) {
        texte = 'Le ' + jourMois + ', je pars à vélo, sans point de chute. Laisse-moi un mot pour la route : je les lirai le soir, au bivouac.';
        horloge = 'Départ dans <b>' + reste + '</b> jours';
      } else if (reste === 1) {
        texte = 'Demain, je pars à vélo, sans point de chute. Laisse-moi un mot pour la route : je les lirai le soir, au bivouac.';
        horloge = 'Départ <b>demain</b>';
      } else if (reste === 0) {
        texte = 'C\'est aujourd\'hui : je pars à vélo, sans point de chute. Laisse-moi un mot pour la route, je le lirai ce soir au bivouac.';
        horloge = '<b>Jour 1</b> sur la route';
      } else {
        texte = 'Je suis quelque part sur la route, à vélo, sans point de chute. Laisse-moi un mot : je les lis le soir, au bivouac.';
        horloge = '<b>Jour ' + (1 - reste) + '</b> sur la route' + (kmFaits > 0 ? ' · ' + nombre(kmFaits) + ' km parcourus' : '');
      }
      document.getElementById('accroche').textContent = texte;
      document.getElementById('horloge').innerHTML = horloge;
    }
    function charger() {
      var api = (window.B88 && window.B88.API) || 'https://script.google.com/macros/s/AKfycbyptX2-OXsxh8yXqk9Hi_ygvcxP1_4vD0AT-KzZPcTFzR9AfEKHbQnBvgi3Pvw5a-LL/exec';
      var ctrl = window.AbortController ? new AbortController() : null;
      if (ctrl) setTimeout(function () { ctrl.abort(); }, 6000);
      fetch(api + '?public=1', { cache: 'no-store', signal: ctrl && ctrl.signal }).then(function (r) { return r.json(); }).then(function (d) {
        var dd = lireDate(String(d.depart || (d.totaux && d.totaux.depart) || ''));
        if (dd) depart = dd;
        kmFaits = Number(d.totaux && d.totaux.km_faits) || 0;
        afficher();
      }).catch(function () { /* hors ligne ou API muette : on garde le 1er avril */ });
    }
    return { afficher: afficher, charger: charger, forcer: function (t) { forcee = lireDate(t); afficher(); } };
  })();

  /* ---------- Derniers passages : les mots se lisent sans cliquer ----------
     Un message à la fois, du plus récent au plus ancien ; son ping s'allume sur la carte. */
  var Passages = (function () {
    var boite = document.getElementById('passages'), bouton = document.getElementById('p-msg');
    var liste = [], i = 0, minuterie = null, pause = false, courant = null;
    function elementDe(m) {
      var e = elements['m:' + m.id] || elements['g:' + m.ville];
      return e && e.el;
    }
    function eteindre() { if (courant) { var el = elementDe(courant); el && el.classList.remove('eclaire'); } }
    function montrer() {
      if (!liste.length) return;
      eteindre();
      courant = liste[i % liste.length];
      var t = courant.texte.length > 90 ? courant.texte.slice(0, 88).replace(/\s+\S*$/, '') + '…' : courant.texte;
      bouton.innerHTML = '<span class="p-texte">« ' + echapper(t) + ' »</span><span class="p-qui">' +
        echapper(courant.qui) + ', ' + echapper(VILLES[courant.ville].nom) + ' · ' + symbole(saisonDuPing(courant), 'mini') + echapper(courant.quand) + '</span>';
      void bouton.offsetWidth; // le nouveau texte part de « effacé »…
      bouton.classList.remove('sort'); // …puis apparaît en fondu
      var el = elementDe(courant);
      el && el.classList.add('eclaire');
    }
    // Fondu doux : le mot s'efface, le suivant apparaît. Rien ne tourne s'il n'y a qu'un mot.
    function tourner() {
      if (pause || liste.length < 2) return;
      bouton.classList.add('sort');
      setTimeout(function () { i++; montrer(); }, 900);
    }
    function maj() {
      eteindre();
      liste = messages.filter(function (m) { return !m.attente; })
        .sort(function (a, b) { return b.ordre - a.ordre; }).slice(0, 10);
      boite.hidden = !liste.length;
      i = 0; montrer();
      clearInterval(minuterie);
      if (liste.length > 1) minuterie = setInterval(tourner, 11000);
    }
    boite.addEventListener('mouseenter', function () { pause = true; });
    boite.addEventListener('mouseleave', function () { pause = false; });
    bouton.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (courant) ouvrirMessage(courant);
    });
    return { maj: maj };
  })();

  // Ouvre la bulle qui contient ce message (son ping, ou le groupe de sa ville).
  function ouvrirMessage(m) {
    var g = elements['g:' + m.ville], s = elements['m:' + m.id];
    var el = (g || s) && (g || s).el; if (!el) return;
    var meme = messages.filter(function (x) { return x.ville === m.ville && !x.attente; });
    ouvrirBulle(el, m.ville, g ? meme : [m], g ? 'groupe' : 'seul');
  }

  /* ---------- Jalons : 50, 100, 500, 1000 mots… ----------
     Quand le livre d'or passe un cap, la carte se rallume ping après ping, dans l'ordre
     où les mots sont arrivés. Annoncé en direct, ou une fois à chaque visiteur
     (le dernier cap atteint seulement, retenu dans le navigateur). ?jalon pour tester. */
  var Jalons = (function () {
    var PALIERS = [50, 100, 500, 1000];
    var bandeau = document.getElementById('jalon'), minuterie, fetes = {};
    function palier(n) {
      var p = 0;
      PALIERS.forEach(function (x) { if (n >= x) p = x; });
      if (n >= 2000) p = Math.floor(n / 1000) * 1000;
      return p;
    }
    function vu() { try { return +localStorage.getItem('lbf-livre-jalon') || 0; } catch (e) { return 0; } }
    function retenir(p) { try { localStorage.setItem('lbf-livre-jalon', p); } catch (e) {} }
    function feter(p) {
      bandeau.innerHTML = '<span class="j-orne">✦</span><strong>' + p + ' mots laissés sur la carte</strong><span class="j-orne">✦</span>' +
        '<em>Merci, vraiment. Chacun d\'eux fait un bout de route avec moi.</em>';
      bandeau.hidden = false; bandeau.classList.remove('sort'); void bandeau.offsetWidth;
      clearTimeout(minuterie);
      minuterie = setTimeout(function () { bandeau.classList.add('sort'); minuterie = setTimeout(function () { bandeau.hidden = true; }, 700); }, 6500);
      // La vague : chaque ping s'allume à son tour, du plus ancien au plus récent.
      var vus = [];
      messages.filter(function (m) { return !m.attente; }).sort(function (a, b) { return a.ordre - b.ordre; }).forEach(function (m) {
        var e = elements['m:' + m.id] || elements['g:' + m.ville];
        if (e && vus.indexOf(e.el) < 0) vus.push(e.el);
      });
      var pas = Math.min(160, 2600 / Math.max(1, vus.length));
      vus.forEach(function (el, i) {
        setTimeout(function () {
          el.classList.remove('fete'); void el.offsetWidth; el.classList.add('fete');
          setTimeout(function () { el.classList.remove('fete'); }, 1200);
        }, 600 + i * pas);
      });
      retenir(Math.max(p, vu()));
    }
    return {
      // À l'arrivée : le dernier cap, s'il n'a pas encore été montré à ce visiteur.
      accueil: function () {
        var n = messages.length, p = palier(n);
        if (/[?&]jalon/.test(location.search)) return feter(Math.max(50, p));
        if (p && p > vu()) feter(p);
      },
      // En direct : un nouveau message fait passer un cap.
      // (chaque cap n'est fêté qu'une fois par visite, même si deux mots arrivent pendant un mouvement de caméra)
      apres: function (avant, apres) { var p = palier(apres); if (p > palier(avant) && !fetes[p]) { fetes[p] = 1; feter(p); } },
      tester: function () { feter(Math.max(50, palier(messages.length))); }
    };
  })();

  /* ---------- Mon ping ----------
     Après avoir posé le sien, le bouton devient « Retrouver mon ping » (rien de plus à l'écran).
     Sur le site, l'identifiant sera retenu dans le navigateur ; ?ping=<id> ouvre la carte sur un message. */
  var monPing = null;
  function majBoutonPoser() {
    document.getElementById('poser').innerHTML = monPing
      ? '<span class="icone">✦</span> Retrouver mon ping'
      : '<span class="icone">✦</span> Poser mon ping';
  }
  function retrouverMonPing() {
    var m = messages.filter(function (x) { return x.id === monPing; })[0];
    if (!m) { monPing = null; majBoutonPoser(); return; }
    var e = elements['m:' + m.id] || elements['g:' + m.ville];
    if (e) { e.el.classList.remove('fete'); void e.el.offsetWidth; e.el.classList.add('fete'); }
    ouvrirMessage(m);
  }

  /* ---------- Bulle ---------- */
  var pingActif = null;
  function ouvrirBulle(el, ville, liste, type) {
    if (pingActif) pingActif.classList.remove('actif');
    pingActif = el; el.classList.add('actif');
    var tete = type === 'groupe'
      ? '<strong>' + echapper(VILLES[ville].nom) + '</strong><span>' + liste.length + ' messages</span>'
      : '<strong>' + echapper(VILLES[ville].nom) + '</strong><span>1 message</span>';
    var corps = liste.slice().reverse().map(function (m) {
      return '<div class="msg' + (m.id === monPing ? ' mien' : '') + '"><span class="qui">' + echapper(m.qui) + (m.membre ? ' <small class="membre" title="Écrit avec un compte Lost but Free">· membre</small>' : '') + (m.id === monPing ? ' <small>(toi)</small>' : '') + '</span><span class="quand">' + symbole(saisonDuPing(m), 'mini') + echapper(m.quand) + '</span><p>' + echapper(m.texte) + '</p>' +
        (m.enLecture
          ? '<span class="lu attente">En attente de lecture par Tito (visible pour toi seul d\'ici là)</span></div>'
          : '<span class="lu" title="Tito a lu ce message avant de le publier">✓ lu par Tito</span></div>');
    }).join('');
    bulle.innerHTML = '<div class="b-tete">' + tete + '<button type="button" aria-label="Fermer">×</button></div><div class="b-liste">' + corps + '</div>';
    bulle.hidden = false;
    bulle.querySelector('button').addEventListener('click', fermerBulle);
    // Position : à côté du marqueur, dans l'écran
    var r = el.querySelector('.tete').getBoundingClientRect();
    var bw = bulle.offsetWidth, bh = bulle.offsetHeight;
    var x = r.right + 14, y = r.top + r.height / 2 - bh / 2;
    if (x + bw > window.innerWidth - 12) x = r.left - bw - 14;
    y = Math.max(12, Math.min(window.innerHeight - bh - 12, y));
    bulle.style.left = Math.max(12, x) + 'px'; bulle.style.top = y + 'px';
  }
  function fermerBulle() {
    bulle.hidden = true;
    if (pingActif) { pingActif.classList.remove('actif'); pingActif = null; }
  }
  document.addEventListener('click', function (ev) { if (!bulle.contains(ev.target)) fermerBulle(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') fermerBulle(); });

  /* ---------- Ajout simulé d'un message ---------- */
  function ajouter(def, opts) {
    fermerBulle();
    var m = { id: 'n' + Date.now() + Math.random(), ville: def[0], qui: def[1], texte: def[2], quand: 'à l\'instant', date: new Date(), ordre: 1e13 + Date.now() }; // toujours plus récent que les messages fictifs
    if (opts && opts.enLecture) m.enLecture = true; // pas encore lu par Tito : visible pour son auteur seulement
    var avant = messages.filter(function (x) { return !x.attente && !x.enLecture; }).length;
    var compte = m.enLecture ? 0 : 1;
    messages.push(m);
    var cible = cadrageCible();
    var bouge = Math.abs(cible.k - vue.k) / vue.k > 0.03 || d3.geoDistance([cible.lon, cible.lat], [vue.lon, vue.lat]) > 0.01;
    if (bouge) {
      // La carte s'élargit d'abord, puis le ping tombe du ciel.
      // Le message compte déjà pour le cadrage, mais reste invisible jusqu'à l'arrivée.
      m.attente = true;
      construirePings();
      allerVers(cible, 1800, function () { m.attente = false; construirePings(m.id); Jalons.apres(avant, avant + compte); });
    } else {
      construirePings(m.id);
      Jalons.apres(avant, avant + compte);
    }
    return m;
  }

  /* ---------- Formulaire : « Laisse-moi un mot » ----------
     Panneau à droite (en bas sur téléphone), la carte reste visible : un ping « fantôme »
     flotte au-dessus de la ville pendant qu'on écrit.
     Ville : GPS du navigateur puis nom de la ville via OpenStreetMap (Nominatim) ; si refus
     ou échec, on tape sa ville. Seule la ville est gardée, jamais la position.
     Langues : fr, en, it, es, de selon le navigateur (?lang=de pour tester).
     Anti-spam invisible : champ piège, délai minimum, un mot par navigateur.
     Maquette : rien n'est envoyé, le mot n'existe que dans cette page. */
  var TEXTES = {
    fr: {
      titre: 'Laisse-moi un mot', depuis: 'Tu m\'écris depuis', cherche: 'je cherche ta ville…', changer: 'pas tout à fait ?',
      ville_ph: 'Ta ville', chercher: 'Chercher', ville_note: 'Seule ta ville apparaîtra sur la carte.',
      refus: 'Je n\'ai pas pu te localiser : tape simplement ta ville.', aucune: 'Aucune ville trouvée, essaie une autre orthographe.',
      choisir: 'Choisis ta ville :', pseudo: 'Ton prénom ou pseudo', mot: 'Ton mot',
      exemples: ['Un encouragement pour la route…', 'Un conseil, un coin à ne pas rater…', 'D\'où tu m\'écris, ce que tu vis là-bas…'],
      email: 'Ton email (facultatif)', email_note: 'Privé, jamais affiché. Seulement pour que je puisse te répondre.',
      consent: 'J\'accepte que mon email soit gardé pour me répondre. Je peux demander sa suppression à tout moment.',
      envoyer: 'Poser mon ping',
      mention: 'Je lis chaque mot avant qu\'il apparaisse sur la carte. Ta position sert seulement à trouver ta ville (avec OpenStreetMap) : elle n\'est jamais enregistrée.',
      err_ville: 'Indique d\'abord ta ville.', err_pseudo: 'Il me faut un prénom ou un pseudo.', err_mot: 'Ton mot est un peu court.',
      err_email: 'Cet email ne semble pas valide.', err_consent: 'Coche la case pour que je puisse garder ton email, ou laisse-le vide.', err_envoi: 'L\'envoi n\'a pas marché. Vérifie ta connexion et réessaie.', vie: 'Vie privée', vie_texte: 'Sur la carte : ton pseudo, ton mot, ta ville et la date. Jamais ton email ni ta position exacte. Ton email (si tu le donnes) reste dans mon classeur privé, seulement pour te répondre, jamais partagé. Pour faire effacer ton mot ou ton email, laisse-moi un nouveau mot qui le demande : je le lirai sans le publier.', fermer: 'Fermer'
    },
    en: {
      titre: 'Leave me a note', depuis: 'You\'re writing from', cherche: 'looking for your town…', changer: 'not quite?',
      ville_ph: 'Your town', chercher: 'Search', ville_note: 'Only your town will appear on the map.',
      refus: 'I couldn\'t locate you: just type your town.', aucune: 'No town found, try another spelling.',
      choisir: 'Pick your town:', pseudo: 'Your first name or nickname', mot: 'Your note',
      exemples: ['A word of encouragement for the road…', 'A tip, a place not to miss…', 'Where you\'re writing from, what life is like there…'],
      email: 'Your email (optional)', email_note: 'Private, never shown. Only so I can reply to you.',
      consent: 'I agree that my email is kept so I can be answered. I can ask for it to be deleted at any time.',
      envoyer: 'Drop my pin',
      mention: 'I read every note before it appears on the map. Your location is only used to find your town (with OpenStreetMap): it is never stored.',
      err_ville: 'First tell me your town.', err_pseudo: 'I need a first name or nickname.', err_mot: 'Your note is a bit short.',
      err_email: 'This email doesn\'t look valid.', err_consent: 'Tick the box so I can keep your email, or leave it empty.', err_envoi: 'Sending didn\'t work. Check your connection and try again.', vie: 'Privacy', vie_texte: 'On the map: your nickname, your note, your town and the date. Never your email or your exact location. Your email (if you give it) stays in my private spreadsheet, only to reply to you, never shared. To have your note or email deleted, leave me a new note asking for it: I\'ll read it without publishing it.', fermer: 'Close'
    },
    it: {
      titre: 'Lasciami un messaggio', depuis: 'Mi scrivi da', cherche: 'cerco la tua città…', changer: 'non proprio?',
      ville_ph: 'La tua città', chercher: 'Cerca', ville_note: 'Sulla mappa apparirà solo la tua città.',
      refus: 'Non sono riuscito a localizzarti: scrivi semplicemente la tua città.', aucune: 'Nessuna città trovata, prova un\'altra grafia.',
      choisir: 'Scegli la tua città:', pseudo: 'Il tuo nome o soprannome', mot: 'Il tuo messaggio',
      exemples: ['Un incoraggiamento per la strada…', 'Un consiglio, un posto da non perdere…', 'Da dove mi scrivi, com\'è la vita lì…'],
      email: 'La tua email (facoltativa)', email_note: 'Privata, mai mostrata. Solo per poterti rispondere.',
      consent: 'Accetto che la mia email venga conservata per potermi rispondere. Posso chiederne la cancellazione in qualsiasi momento.',
      envoyer: 'Lascia il mio segno',
      mention: 'Leggo ogni messaggio prima che appaia sulla mappa. La tua posizione serve solo a trovare la tua città (con OpenStreetMap): non viene mai salvata.',
      err_ville: 'Prima indicami la tua città.', err_pseudo: 'Mi serve un nome o un soprannome.', err_mot: 'Il tuo messaggio è un po\' corto.',
      err_email: 'Questa email non sembra valida.', err_consent: 'Spunta la casella perché io possa conservare la tua email, oppure lasciala vuota.', err_envoi: 'L\'invio non è riuscito. Controlla la connessione e riprova.', vie: 'Privacy', vie_texte: 'Sulla mappa: il tuo soprannome, il tuo messaggio, la tua città e la data. Mai la tua email né la tua posizione esatta. La tua email (se la lasci) resta nel mio foglio privato, solo per risponderti, mai condivisa. Per far cancellare il tuo messaggio o la tua email, lasciami un nuovo messaggio che lo chiede: lo leggerò senza pubblicarlo.', fermer: 'Chiudi'
    },
    es: {
      titre: 'Déjame unas palabras', depuis: 'Me escribes desde', cherche: 'busco tu ciudad…', changer: '¿no exactamente?',
      ville_ph: 'Tu ciudad', chercher: 'Buscar', ville_note: 'En el mapa solo aparecerá tu ciudad.',
      refus: 'No he podido localizarte: escribe tu ciudad.', aucune: 'No se encontró ninguna ciudad, prueba otra ortografía.',
      choisir: 'Elige tu ciudad:', pseudo: 'Tu nombre o apodo', mot: 'Tu mensaje',
      exemples: ['Unos ánimos para el camino…', 'Un consejo, un lugar que no hay que perderse…', 'Desde dónde me escribes, cómo es la vida allí…'],
      email: 'Tu email (opcional)', email_note: 'Privado, nunca se muestra. Solo para poder responderte.',
      consent: 'Acepto que se guarde mi email para poder responderme. Puedo pedir que se borre en cualquier momento.',
      envoyer: 'Dejar mi marca',
      mention: 'Leo cada mensaje antes de que aparezca en el mapa. Tu ubicación solo sirve para encontrar tu ciudad (con OpenStreetMap): nunca se guarda.',
      err_ville: 'Primero indícame tu ciudad.', err_pseudo: 'Necesito un nombre o un apodo.', err_mot: 'Tu mensaje es un poco corto.',
      err_email: 'Este email no parece válido.', err_consent: 'Marca la casilla para que pueda guardar tu email, o déjalo vacío.', err_envoi: 'El envío no ha funcionado. Revisa tu conexión e inténtalo de nuevo.', vie: 'Privacidad', vie_texte: 'En el mapa: tu apodo, tu mensaje, tu ciudad y la fecha. Nunca tu email ni tu ubicación exacta. Tu email (si lo dejas) se queda en mi hoja privada, solo para responderte, nunca se comparte. Para borrar tu mensaje o tu email, déjame un nuevo mensaje pidiéndolo: lo leeré sin publicarlo.', fermer: 'Cerrar'
    },
    de: {
      titre: 'Hinterlass mir ein paar Worte', depuis: 'Du schreibst mir aus', cherche: 'ich suche deinen Ort…', changer: 'nicht ganz?',
      ville_ph: 'Dein Ort', chercher: 'Suchen', ville_note: 'Auf der Karte erscheint nur dein Ort.',
      refus: 'Ich konnte dich nicht orten: gib einfach deinen Ort ein.', aucune: 'Kein Ort gefunden, versuch eine andere Schreibweise.',
      choisir: 'Wähle deinen Ort:', pseudo: 'Dein Vorname oder Spitzname', mot: 'Deine Nachricht',
      exemples: ['Ein paar aufmunternde Worte für unterwegs…', 'Ein Tipp, ein Ort, den man nicht verpassen sollte…', 'Von wo du schreibst, wie das Leben dort ist…'],
      email: 'Deine E-Mail (freiwillig)', email_note: 'Privat, wird nie angezeigt. Nur damit ich dir antworten kann.',
      consent: 'Ich bin einverstanden, dass meine E-Mail gespeichert wird, damit mir geantwortet werden kann. Ich kann jederzeit ihre Löschung verlangen.',
      envoyer: 'Meinen Pin setzen',
      mention: 'Ich lese jede Nachricht, bevor sie auf der Karte erscheint. Dein Standort dient nur dazu, deinen Ort zu finden (mit OpenStreetMap): er wird nie gespeichert.',
      err_ville: 'Sag mir zuerst deinen Ort.', err_pseudo: 'Ich brauche einen Vornamen oder Spitznamen.', err_mot: 'Deine Nachricht ist etwas kurz.',
      err_email: 'Diese E-Mail scheint ungültig.', err_consent: 'Setz das Häkchen, damit ich deine E-Mail behalten darf, oder lass das Feld leer.', err_envoi: 'Das Senden hat nicht geklappt. Prüf deine Verbindung und versuch es noch einmal.', vie: 'Datenschutz', vie_texte: 'Auf der Karte: dein Spitzname, deine Nachricht, dein Ort und das Datum. Nie deine E-Mail oder dein genauer Standort. Deine E-Mail (falls du sie angibst) bleibt in meiner privaten Tabelle, nur um dir zu antworten, und wird nie weitergegeben. Um deine Nachricht oder E-Mail löschen zu lassen, hinterlass mir eine neue Nachricht mit dieser Bitte: Ich lese sie, ohne sie zu veröffentlichen.', fermer: 'Schließen'
    }
  };
  var villeFantome = null; // ville choisie dans le formulaire, encore sans message

  var Formulaire = (function () {
    var NOMINATIM = 'https://nominatim.openstreetmap.org/';
    var panneau = document.getElementById('formulaire');
    var $ = function (id) { return document.getElementById(id); };
    var langue = (function () {
      var q = new URLSearchParams(location.search).get('lang');
      var l = (q || navigator.language || 'fr').slice(0, 2).toLowerCase();
      return TEXTES[l] ? l : 'en';
    })();
    var T = TEXTES[langue];
    var ouvertA = 0, ville = null, exemple = 0, minuterieEx = null, demande = 0;

    // Textes de l'interface dans la langue du visiteur.
    panneau.setAttribute('lang', langue);
    [].forEach.call(panneau.querySelectorAll('[data-t]'), function (el) { el.textContent = T[el.dataset.t]; });
    $('f-ville-saisie').placeholder = T.ville_ph;
    $('f-fermer').setAttribute('aria-label', T.fermer);

    function normal(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
    function nomDe(r) {
      var a = r.address || {};
      return a.city || a.town || a.village || a.municipality || a.hamlet || a.county || r.name || (r.display_name || '').split(',')[0];
    }
    function majVille(texte, chargement) {
      $('f-ville-nom').textContent = texte;
      $('f-ville-nom').classList.toggle('chargement', !!chargement);
    }
    function montrerRecherche(note) {
      $('f-recherche').hidden = false;
      $('f-ville-note').textContent = note || T.ville_note;
      $('f-ville-saisie').focus();
    }
    function choisir(v) {
      ville = v;
      majVille(v.nom);
      $('f-recherche').hidden = true; $('f-resultats').innerHTML = '';
      $('f-ville-note').textContent = T.ville_note;
      // La même ville qu'un ping existant (même nom, à moins de 30 km) : on rejoint ce ping.
      var cle = cleVille(v.nom, v.lat, v.lon, v.pays);
      ville.cle = cle;
      villeFantome = cle;
      remettreFantome();
      allerVers(cadrageCible(), 1400);
    }
    function chercherVille(lat, lon) {
      var n = ++demande;
      majVille(T.cherche, true);
      // Position arrondie (~1 km) : assez pour trouver la ville, pas plus.
      fetch(NOMINATIM + 'reverse?format=jsonv2&zoom=10&addressdetails=1&accept-language=' + langue +
        '&lat=' + lat.toFixed(2) + '&lon=' + lon.toFixed(2))
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (n !== demande) return;
          var nom = r && !r.error && nomDe(r);
          if (!nom) throw new Error('aucune ville');
          choisir({ nom: nom, lat: +r.lat, lon: +r.lon, pays: (r.address && r.address.country_code || '').toUpperCase() });
        })
        .catch(function () { if (n === demande) { majVille('…'); montrerRecherche(T.refus); } });
    }
    function localiser() {
      if (!navigator.geolocation) { majVille('…'); return montrerRecherche(T.refus); }
      majVille(T.cherche, true);
      navigator.geolocation.getCurrentPosition(
        function (p) { chercherVille(p.coords.latitude, p.coords.longitude); },
        function () { majVille('…'); montrerRecherche(T.refus); },
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
    }
    function rechercher() {
      var q = $('f-ville-saisie').value.trim();
      if (q.length < 2) return;
      var n = ++demande, liste = $('f-resultats');
      liste.innerHTML = '<li class="info">' + echapper(T.cherche) + '</li>';
      fetch(NOMINATIM + 'search?format=jsonv2&addressdetails=1&limit=6&featureType=settlement&accept-language=' + langue + '&q=' + encodeURIComponent(q))
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (n !== demande) return;
          var vus = {};
          res = (res || []).filter(function (r) { var k = nomDe(r) + '|' + (r.address && r.address.country); if (vus[k]) return false; vus[k] = 1; return true; });
          if (!res.length) { liste.innerHTML = '<li class="info">' + echapper(T.aucune) + '</li>'; return; }
          liste.innerHTML = '<li class="info">' + echapper(T.choisir) + '</li>';
          res.forEach(function (r) {
            var a = r.address || {}, li = document.createElement('li'), b = document.createElement('button');
            b.type = 'button';
            b.innerHTML = '<strong>' + echapper(nomDe(r)) + '</strong> <span>' + echapper([a.state, a.country].filter(Boolean).join(', ')) + '</span>';
            b.addEventListener('click', function () {
              choisir({ nom: nomDe(r), lat: +r.lat, lon: +r.lon, pays: (a.country_code || '').toUpperCase() });
            });
            li.appendChild(b); liste.appendChild(li);
          });
        })
        .catch(function () { if (n === demande) liste.innerHTML = '<li class="info">' + echapper(T.aucune) + '</li>'; });
    }

    // Le ping fantôme : semi-transparent, symbole de la saison du jour, nom de la ville.
    function remettreFantome() {
      if (elements.fantome) { elements.fantome.el.remove(); delete elements.fantome; }
      if (!villeFantome || panneau.hidden) return;
      var el = document.createElement('div');
      el.className = 'ping seul fantome';
      el.innerHTML = '<div class="socle"></div><div class="sol"></div><div class="debout"><div class="tete"><div class="halo"></div><div class="orbe">' +
        symbole(saisonDuPing({ ville: villeFantome, date: new Date() })) + '</div></div><div class="tige"></div><div class="ville-nom">' +
        echapper(VILLES[villeFantome].nom) + '</div></div>';
      calquePings.appendChild(el);
      elements.fantome = { el: el, ville: villeFantome, dx: 0, dy: 0 };
      if (vue) placerPings();
    }

    function tournerExemples() {
      var mot = $('f-mot');
      mot.placeholder = T.exemples[exemple++ % T.exemples.length];
    }
    function compter() { $('f-compte').textContent = $('f-mot').value.length + ' / 280'; }

    function ouvrir() {
      fermerBulle();
      panneau.hidden = false; document.body.classList.add('form-ouvert');
      ouvertA = Date.now();
      $('f-erreur').textContent = '';
      tournerExemples(); clearInterval(minuterieEx); minuterieEx = setInterval(tournerExemples, 4000);
      compter();
      // Compte Lost but Free : le pseudo choisi dans « Mon espace » est déjà rempli (lu sur l'appareil, sans réseau)
      if (!$('f-pseudo').value) {
        try {
          var LBFP = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
          var sCompte = JSON.parse(localStorage.getItem(LBFP + 'lif_session') || 'null');
          if (sCompte && sCompte.emailVerified && localStorage.getItem(LBFP + 'pseudo')) $('f-pseudo').value = localStorage.getItem(LBFP + 'pseudo');
        } catch (e) {}
      }
      if (!ville) localiser(); else remettreFantome();
      setTimeout(function () { (ville ? $('f-pseudo') : $('f-fermer')).focus(); }, 50);
    }
    function fermer() {
      panneau.hidden = true; document.body.classList.remove('form-ouvert');
      clearInterval(minuterieEx);
      villeFantome = null; remettreFantome();
      allerVers(cadrageCible(), 1200);
    }
    function erreur(t, champ) { $('f-erreur').textContent = t; champ && champ.focus(); return false; }

    function envoyer(ev) {
      ev.preventDefault();
      var pseudo = $('f-pseudo').value.trim().replace(/\s+/g, ' '), mot = $('f-mot').value.trim(), email = $('f-email').value.trim();
      if (!ville) return erreur(T.err_ville, $('f-ville-saisie'));
      if (pseudo.length < 2) return erreur(T.err_pseudo, $('f-pseudo'));
      if (mot.length < 3) return erreur(T.err_mot, $('f-mot'));
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return erreur(T.err_email, $('f-email'));
      if (email && !$('f-consent').checked) return erreur(T.err_consent, $('f-consent'));
      // Anti-spam invisible : champ piège rempli, ou formulaire envoyé en moins de 3 secondes
      // = un robot. On fait comme si tout allait bien, et rien n'est gardé.
      var duree = Date.now() - ouvertA;
      var robot = $('f-site').value !== '' || duree < 3000;
      var cle = ville.cle, choisie = ville;
      function poser() {
        villeFantome = null;
        panneau.hidden = true; document.body.classList.remove('form-ouvert'); clearInterval(minuterieEx);
        remettreFantome();
        if (robot) { allerVers(cadrageCible(), 1200); return; }
        var m = ajouter([cle, pseudo, mot], { enLecture: true });
        monPing = m.id; majBoutonPoser();
        try {
          localStorage.setItem(CLE_MON_MOT, JSON.stringify({ pseudo: pseudo, texte: mot, date: Date.now(),
            ville: { nom: choisie.nom, lat: choisie.lat, lon: choisie.lon, pays: choisie.pays } }));
        } catch (e) {}
        setTimeout(retrouverMonPing, 2400);
      }
      // Un robot (piège rempli, envoi éclair) croit avoir réussi : rien ne part.
      if (DEMO || robot) return poser();
      // Envoi vers le classeur (Apps Script) : ligne « En attente » dans l'onglet Livre d'or d'AppSheet.
      var bouton = $('f-envoyer');
      bouton.disabled = true; bouton.classList.add('envoi');
      fetch(API_LIVRE, { method: 'POST', body: JSON.stringify({
        action: 'livre', pseudo: pseudo, texte: mot, email: email, accord: !!(email && $('f-consent').checked), langue: langue,
        ville: { nom: choisie.nom, lat: choisie.lat, lon: choisie.lon, pays: choisie.pays },
        website: $('f-site').value, duree: duree, visitorId: idVisiteur()
      }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d || !d.ok) throw new Error((d && d.erreur) || 'refus');
          if (compteConnecte()) {
            chargerCompte().then(function () { return Promise.all([LIFAccount.freshSession(), empreinte(pseudo, mot)]); })
              .then(function (r) { if (r[1]) return LIFSync.setMembreLivre(r[0], r[1]); }).catch(function () {});
          }
          poser();
        })
        .catch(function () { erreur(T.err_envoi); })
        .finally(function () { bouton.disabled = false; bouton.classList.remove('envoi'); });
    }
    // Même identifiant de navigateur que les commentaires des étapes (un seul par visiteur).
    function idVisiteur() {
      function nouvel() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
          var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
        });
      }
      try {
        var id = localStorage.getItem('b88-comment-visitor');
        if (!id) { id = nouvel(); localStorage.setItem('b88-comment-visitor', id); }
        return id;
      } catch (e) { return nouvel(); }
    }

    $('f-fermer').addEventListener('click', fermer);
    $('f-changer').addEventListener('click', function () { montrerRecherche(); });
    $('f-chercher').addEventListener('click', rechercher);
    $('f-ville-saisie').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); rechercher(); } });
    $('f-mot').addEventListener('input', compter);
    $('f-email').addEventListener('input', function () { $('f-consent-l').hidden = !$('f-email').value.trim(); });
    $('f-form').addEventListener('submit', envoyer);
    panneau.addEventListener('click', function (ev) { ev.stopPropagation(); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !panneau.hidden) fermer(); });

    return { ouvrir: ouvrir, remettreFantome: remettreFantome, ouvert: function () { return !panneau.hidden; } };
  })();

  /* ---------- Nuages ---------- */
  /* ---------- Réglages ---------- */
  function changerTheme(t) {
    theme = t;
    document.body.className = 'theme-' + t;
    dessiner('complet');
  }
  var minuterieIncl;
  function changerInclinaison(v) {
    inclinaison = +v;
    document.documentElement.style.setProperty('--incl', v + 'deg');
    document.getElementById('v-incl').textContent = v + '°';
    if (!topo) return;
    // Le plateau change de taille avec l'inclinaison : on recadre
    // (et on coupe un mouvement de caméra en cours, qui visait l'ancien cadrage).
    arreterAnimation();
    mesurer(); vue = cadrageCible(); dessiner('rapide');
    clearTimeout(minuterieIncl);
    minuterieIncl = setTimeout(function () { dessiner('complet'); }, 200);
  }

  function brancherReglages() {
    var incl = document.getElementById('r-incl');
    incl.value = window.innerWidth < 640 ? 26 : 30;
    changerInclinaison(incl.value);
    incl.addEventListener('input', function () { changerInclinaison(incl.value); });
    document.getElementById('r-theme').addEventListener('change', function (e) { changerTheme(e.target.value); });
    var rsa = document.getElementById('r-saison');
    var qs = new URLSearchParams(location.search).get('saison');
    if (SAISONS[qs]) saison = qs;
    rsa.value = saison;
    rsa.addEventListener('change', function () { saison = rsa.value; Vie.saison(saison); if (topo) dessiner('complet'); });
    var rs = document.getElementById('r-seuil');
    document.getElementById('v-seuil').textContent = rs.value;
    rs.addEventListener('input', function () {
      seuil = +rs.value; document.getElementById('v-seuil').textContent = rs.value; fermerBulle(); construirePings();
    });
    document.getElementById('r-nuages').addEventListener('change', function (e) { Vie.nuages(e.target.checked); });
    var rd = document.getElementById('r-date');
    rd.value = new URLSearchParams(location.search).get('date') || '';
    if (![].some.call(rd.options, function (o) { return o.value === rd.value; })) rd.value = '';
    rd.addEventListener('change', function () { Accroche.forcer(rd.value); });
    var rv = document.getElementById('r-vide');
    rv.checked = carteVide;
    rv.addEventListener('change', function () {
      carteVide = rv.checked; nbLoin = nbProches = 0; monPing = null; majBoutonPoser(); remplirDepart(); fermerBulle();
      if (topo) { construirePings(); allerVers(cadrageCible(), 1400); }
    });
    document.getElementById('premier').addEventListener('click', function (ev) {
      ev.stopPropagation();
      document.getElementById('poser').click();
    });
    var lumiere = document.getElementById('lumiere');
    lumiere.className = 'saison-' + saison;
    rsa.addEventListener('change', function () { lumiere.className = 'saison-' + saison; });
    document.getElementById('r-loin').addEventListener('click', function () {
      ajouter(SIMULES_LOIN[nbLoin++ % SIMULES_LOIN.length]);
    });
    document.getElementById('r-reset').addEventListener('click', function () {
      nbLoin = nbProches = 0; carteVide = false; document.getElementById('r-vide').checked = false;
      monPing = null; majBoutonPoser();
      remplirDepart(); fermerBulle(); construirePings(); allerVers(cadrageCible(), 1400);
    });
    // « Poser mon ping » simule TON message (en attendant le formulaire), puis devient « Retrouver mon ping ».
    document.getElementById('poser').addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (monPing) return retrouverMonPing();
      Formulaire.ouvrir();
    });
    document.getElementById('r-proche').addEventListener('click', function () {
      ajouter(SIMULES_PROCHES[nbProches++ % SIMULES_PROCHES.length]);
    });
    document.getElementById('r-jalon').addEventListener('click', function (ev) { ev.stopPropagation(); fermerBulle(); Jalons.tester(); });
    // Les visiteurs ne règlent rien : le panneau n'existe que pour Tito, avec ?reglages dans l'adresse.
    var panneau = document.getElementById('reglages');
    if (!/[?&]reglages/.test(location.search)) panneau.remove();
    else if (window.innerWidth >= 900) panneau.open = true;
    // Paramètre d'URL pour les captures : ?theme=parchemin
    var q = new URLSearchParams(location.search);
    if (THEMES[q.get('theme')]) { document.getElementById('r-theme').value = q.get('theme'); theme = q.get('theme'); document.body.className = 'theme-' + theme; }
  }

  var minuterie;
  window.addEventListener('resize', function () {
    clearTimeout(minuterie);
    minuterie = setTimeout(function () { mesurer(); vue = cadrageCible(); dessiner('complet'); }, 150);
  });

  /* ---------- Vie : oiseaux, courants d'air, reflets, particules de saison ----------
     Un canvas plein écran au-dessus de la carte (coordonnées écran). */
  var Vie = (function () {
    var c2 = vie.getContext('2d'), W = 0, H = 0, r = 1;
    var oiseaux = [], vents = [], reflets = [], grains = [], nuages = [];
    var nuagesActifs = true, tAurore = 0;
    var calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dernier = 0, prochainVol = 2, prochainVent = 1;

    function mer(sx, sy) {
      // Le point d'écran tombe-t-il sur la mer ? (pour les reflets)
      var p = ecranVersPlateau(sx, sy), ll = projection.invert(p);
      if (!ll) return false;
      // L'altitude est déjà dans les images du relief : la lire est instantané, alors que chercher le
      // point dans tous les pays du monde bloquait un téléphone jusqu'à 0,1 s
      for (var i = 0; i < 3; i++) {
        var R = RASTERS[['coeur', 'europe', 'monde'][i]];
        if (!R.data || ll[0] < R.lon0 || ll[0] >= R.lon1 || ll[1] <= R.lat0 || ll[1] > R.lat1) continue;
        var cx = Math.min(R.w - 1, Math.floor((ll[0] - R.lon0) / R.pas)), cy = Math.min(R.h - 1, Math.floor((R.lat1 - ll[1]) / R.pas));
        return R.data[(cy * R.w + cx) * 4 + 1] < 128;
      }
      return !d3.geoContains(terres, ll);
    }

    function nouveauVol() {
      var gauche = Math.random() < 0.6, n = 3 + Math.floor(Math.random() * 4);
      var y0 = H * (0.25 + Math.random() * 0.5), vx = (gauche ? 1 : -1) * (38 + Math.random() * 22);
      var vy = (Math.random() - 0.5) * 12;
      for (var i = 0; i < n; i++) {
        var rang = Math.ceil(i / 2), cote = i % 2 ? 1 : -1;
        oiseaux.push({
          x: (gauche ? -40 : W + 40) - Math.sign(vx) * rang * 18, y: y0 + cote * rang * 11,
          vx: vx, vy: vy, phase: Math.random() * 6, taille: 5 + Math.random() * 2.5
        });
      }
    }

    function nouveauVent() {
      vents.push({
        x: Math.random() * W * 0.7, y: H * (0.2 + Math.random() * 0.7),
        long: 160 + Math.random() * 220, ampl: 6 + Math.random() * 10, t: 0, duree: 3.2 + Math.random() * 1.8,
        boucle: Math.random() < 0.6
      });
    }

    function grainSaison(init) {
      var s = saison, g = { x: Math.random() * W, y: init ? Math.random() * H : -10, t: Math.random() * 6 };
      if (s === 'hiver') { g.vy = 18 + Math.random() * 22; g.vx = -6 + Math.random() * 10; g.r = 0.8 + Math.random() * 1.8; }
      else if (s === 'automne') { g.vy = 22 + Math.random() * 18; g.vx = 10 + Math.random() * 14; g.r = 3 + Math.random() * 2; g.c = ['#c8641e', '#a8401a', '#d9952e'][Math.floor(Math.random() * 3)]; }
      else if (s === 'printemps') { g.vy = 14 + Math.random() * 12; g.vx = 12 + Math.random() * 12; g.r = 2 + Math.random() * 1.5; g.c = Math.random() < 0.7 ? '#f6c4d2' : '#fff4f6'; }
      else { g.y = init ? Math.random() * H : H * (0.3 + Math.random() * 0.7); g.vy = -4 - Math.random() * 5; g.vx = -3 + Math.random() * 6; g.r = 1.3 + Math.random() * 1.6; g.vie = 0; g.max = 4 + Math.random() * 4; }
      return g;
    }
    function combienDeGrains() {
      var base = { hiver: 90, automne: 26, printemps: 34, ete: 55 }[saison];
      return Math.round(base * Math.min(1, W * H / (1440 * 900)) * (calme ? 0.3 : 1));
    }

    function taille() {
      r = finesseVie();
      W = window.innerWidth; H = window.innerHeight;
    }

    // Nuages : amas de bulles douces, avec leur ombre portée sur la carte (décalée vers le bas).
    function nouveauNuage(init) {
      var n = { x: init ? Math.random() * W : -260, y: H * (0.12 + Math.random() * 0.8), v: 6 + Math.random() * 6, bulles: [] };
      var k = 5 + Math.floor(Math.random() * 6), l = 120 + Math.random() * 160;
      for (var i = 0; i < k; i++) n.bulles.push([(i / (k - 1) - 0.5) * l + (Math.random() - 0.5) * 30, (Math.random() - 0.6) * 26, 34 + Math.random() * 40]);
      return n;
    }
    // Chaque nuage est peint une seule fois sur sa petite toile, puis simplement posé à chaque image.
    function peindreNuage(n, couleur, alpha) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, c = document.createElement('canvas'), g = c.getContext('2d');
      n.bulles.forEach(function (b) { x0 = Math.min(x0, b[0] - b[2]); x1 = Math.max(x1, b[0] + b[2]); y0 = Math.min(y0, b[1] - b[2]); y1 = Math.max(y1, b[1] + b[2]); });
      c.width = Math.ceil(x1 - x0); c.height = Math.ceil(y1 - y0);
      n.bulles.forEach(function (b) {
        var gx = b[0] - x0, gy = b[1] - y0, gr = g.createRadialGradient(gx, gy, 0, gx, gy, b[2]);
        gr.addColorStop(0, 'rgba(' + couleur + ',' + alpha + ')'); gr.addColorStop(1, 'rgba(' + couleur + ',0)');
        g.fillStyle = gr; g.beginPath(); g.arc(gx, gy, b[2], 0, Math.PI * 2); g.fill();
      });
      return { toile: c, x: x0, y: y0 };
    }
    function dessinerNuage(n, dx, dy, couleur, alpha) {
      var i = n[couleur] || (n[couleur] = peindreNuage(n, couleur, alpha));
      c2.drawImage(i.toile, n.x + dx + i.x, n.y + dy + i.y);
    }
    // Aurores boréales : rideaux lumineux qui ondulent au-dessus du nord (nuits d'automne et d'hiver).
    function dessinerAurore(dt) {
      if (saison !== 'hiver' && saison !== 'automne') return;
      tAurore += dt;
      var force = saison === 'hiver' ? 1 : 0.6, haut = H * 0.02, bas = H * 0.3;
      // Peinte six fois plus petite puis étirée : elle est floue de toute façon
      if (!aurore) aurore = document.createElement('canvas').getContext('2d');
      var l = Math.ceil(W / 6), h = Math.ceil(H * 0.42 / 6);
      // Elle ondule très lentement : la repeindre une image sur quatre suffit
      if (imageAurore++ % 4 === 0 || aurore.canvas.width !== l || aurore.canvas.height !== h) peindreAurore(l, h, force, haut, bas);
      c2.save(); c2.globalCompositeOperation = 'lighter';
      c2.drawImage(aurore.canvas, 0, 0, l * 6, h * 6);
      c2.restore();
    }
    function peindreAurore(l, h, force, haut, bas) {
      aurore.canvas.width = l; aurore.canvas.height = h; // vide aussi la toile
      for (var x = 0; x < l; x++) {
        var u = x / l, ondule = Math.sin(u * 7 + tAurore * 0.35) * 0.5 + Math.sin(u * 17 - tAurore * 0.6) * 0.25;
        var a = Math.max(0, Math.sin(u * 3.1 + tAurore * 0.12) * 0.6 + 0.4) * 0.11 * force * lisse(0, 0.25, u) * lisse(1, 0.55, u);
        if (a <= 0.004) continue;
        var y0 = (haut + (ondule + 1) * H * 0.035) / 6, y1 = (bas + ondule * H * 0.04) / 6;
        var gr = aurore.createLinearGradient(0, y0, 0, y1);
        gr.addColorStop(0, 'rgba(140,90,200,0)'); gr.addColorStop(0.25, 'rgba(120,110,210,' + a * 0.6 + ')');
        gr.addColorStop(0.7, 'rgba(70,230,160,' + a + ')'); gr.addColorStop(1, 'rgba(70,230,160,0)');
        aurore.fillStyle = gr; aurore.fillRect(x, y0, 1, y1 - y0);
      }
    }
    var aurore = null, imageAurore = 0;
    var cadence = 30, avant = 0, lentes = 0;
    function pas(now) {
      // Appareil qui n'y arrive pas : on espace les images pour lui laisser le temps de répondre au doigt
      if (dernier && !animation && !finition) lentes = now - avant > 45 ? lentes + 1 : Math.max(0, lentes - 1);
      if (lentes > 8) cadence = 120;
      avant = now;
      // 30 images par seconde suffisent à ces mouvements lents, et la batterie dure plus longtemps
      if (dernier && now - dernier < cadence) { requestAnimationFrame(pas); return; }
      var dt = Math.min(0.05, (now - (dernier || now)) / 1000); dernier = now;
      if (vie.width !== Math.round(W * r)) taille();
      c2.setTransform(r, 0, 0, r, 0, 0);
      c2.clearRect(0, 0, W, H);
      avancerBateaux(calme ? 0 : dt);
      dessinerAurore(calme ? 0 : dt);
      // Ombres des nuages sur la carte, puis les nuages eux-mêmes (plus haut, plus clairs)
      if (nuagesActifs) {
        var voulus = saison === 'hiver' ? 7 : saison === 'ete' ? 3 : 5;
        while (nuages.length < voulus) nuages.push(nouveauNuage(nuages.length < voulus && !nuages.ok));
        nuages.ok = true;
        nuages = nuages.filter(function (n) { n.x += n.v * (calme ? 0 : dt); return n.x < W + 320; });
        nuages.forEach(function (n) { dessinerNuage(n, 34, 58, '0,0,0', 0.13); });
        nuages.forEach(function (n) { dessinerNuage(n, 0, 0, saison === 'hiver' ? '225,230,240' : '236,226,210', 0.1); });
      }
      if (!calme) {
        prochainVol -= dt; prochainVent -= dt;
        if (prochainVol <= 0 && topo) { nouveauVol(); prochainVol = 9 + Math.random() * 12; }
        if (prochainVent <= 0) { nouveauVent(); prochainVent = 2.5 + Math.random() * 3.5; }
        if (topo && reflets.length < 26 && Math.random() < 0.25) {
          var sx = Math.random() * W, sy = H * (0.15 + Math.random() * 0.85);
          if (mer(sx, sy)) reflets.push({ x: sx, y: sy, t: 0, d: 1.2 + Math.random() * 1.4 });
        }
      }
      // Reflets sur l'eau : petites étincelles qui naissent et s'éteignent.
      reflets = reflets.filter(function (g) {
        g.t += dt; var k = g.t / g.d; if (k >= 1) return false;
        var a = Math.sin(Math.PI * k) * 0.5, l = 1.5 + 3 * Math.sin(Math.PI * k);
        c2.strokeStyle = 'rgba(255,214,160,' + a + ')'; c2.lineWidth = 1;
        c2.beginPath(); c2.moveTo(g.x - l, g.y); c2.lineTo(g.x + l, g.y); c2.moveTo(g.x, g.y - l * 0.45); c2.lineTo(g.x, g.y + l * 0.45); c2.stroke();
        return true;
      });
      // Courants d'air : une traînée blanche qui file, avec parfois une petite boucle.
      vents = vents.filter(function (v) {
        v.t += dt; var k = v.t / v.duree; if (k >= 1) return false;
        var tete = Math.min(1, k * 1.6), queue = Math.max(0, k * 1.6 - 0.6);
        c2.lineCap = 'round';
        var n = 40, prec = null;
        for (var i = 0; i <= n; i++) {
          var u = queue + (tete - queue) * i / n, p = pointVent(v, u);
          if (prec) {
            c2.strokeStyle = 'rgba(255,240,220,' + (0.32 * (i / n) * Math.sin(Math.PI * Math.min(1, k * 1.2))) + ')';
            c2.lineWidth = 0.6 + 1.6 * (i / n);
            c2.beginPath(); c2.moveTo(prec[0], prec[1]); c2.lineTo(p[0], p[1]); c2.stroke();
          }
          prec = p;
        }
        return true;
      });
      // Particules de saison
      var voulu = combienDeGrains();
      while (grains.length < voulu) grains.push(grainSaison(grains.length < voulu * 0.9 && !grains.ok));
      grains.ok = true;
      grains = grains.filter(function (g) {
        g.t += dt; g.x += (g.vx + Math.sin(g.t * 1.3) * 8) * dt; g.y += g.vy * dt;
        if (saison === 'ete') {
          g.vie += dt; if (g.vie > g.max) return false;
          var a = Math.sin(Math.PI * g.vie / g.max) * (0.5 + 0.5 * Math.sin(g.t * 5));
          c2.fillStyle = 'rgba(255,200,110,' + (a * 0.8) + ')';
          c2.shadowColor = 'rgba(255,170,60,0.9)'; c2.shadowBlur = 8;
          c2.beginPath(); c2.arc(g.x, g.y, g.r, 0, Math.PI * 2); c2.fill();
          c2.shadowBlur = 0;
          return true;
        }
        if (g.y > H + 12 || g.x > W + 20 || g.x < -20) return false;
        if (saison === 'hiver') {
          c2.fillStyle = 'rgba(240,246,255,' + (0.35 + g.r * 0.18) + ')';
          c2.beginPath(); c2.arc(g.x, g.y, g.r, 0, Math.PI * 2); c2.fill();
        } else {
          c2.save(); c2.translate(g.x, g.y); c2.rotate(g.t * (saison === 'automne' ? 2.2 : 1.4)); c2.scale(1, Math.abs(Math.cos(g.t * 2)) * 0.7 + 0.3);
          c2.fillStyle = g.c; c2.globalAlpha = 0.85;
          c2.beginPath(); c2.ellipse(0, 0, g.r * 1.4, g.r * 0.7, 0, 0, Math.PI * 2); c2.fill();
          c2.restore();
        }
        return true;
      });
      // Oiseaux, avec leur ombre sur la carte en dessous.
      oiseaux = oiseaux.filter(function (o) {
        o.x += o.vx * dt; o.y += o.vy * dt; o.phase += dt * 9;
        if (o.x < -80 || o.x > W + 80) return false;
        var bat = Math.sin(o.phase), t = o.taille, sens = Math.sign(o.vx);
        dessinerOiseau(o.x + 26 * sens * 0.2, o.y + 46, t * 0.9, bat, 'rgba(0,0,0,0.22)');
        dessinerOiseau(o.x, o.y, t, bat, 'rgba(250,236,214,0.92)');
        return true;
      });
      requestAnimationFrame(pas);
    }

    function pointVent(v, u) {
      var x = v.x + u * v.long, y = v.y + Math.sin(u * Math.PI * 2) * v.ampl;
      if (v.boucle && u > 0.7) { // petite boucle en fin de traînée
        var a = (u - 0.7) / 0.3 * Math.PI * 2;
        x = v.x + 0.7 * v.long + Math.sin(a) * 14 + (u - 0.7) * v.long * 0.4;
        y = v.y + Math.sin(0.7 * Math.PI * 2) * v.ampl - (1 - Math.cos(a)) * 9;
      }
      return [x, y];
    }

    function dessinerOiseau(x, y, t, bat, couleur) {
      c2.strokeStyle = couleur; c2.lineWidth = 1.5; c2.lineCap = 'round';
      var h = bat * t * 0.75;
      c2.beginPath();
      c2.moveTo(x - t, y - h); c2.quadraticCurveTo(x - t * 0.4, y - h * 0.2 - 1, x, y);
      c2.quadraticCurveTo(x + t * 0.4, y - h * 0.2 - 1, x + t, y - h);
      c2.stroke();
    }

    return {
      demarrer: function () { taille(); requestAnimationFrame(pas); },
      saison: function () { grains = []; nuages = []; },
      nuages: function (oui) { nuagesActifs = oui; if (!oui) nuages = []; },
      volMaintenant: function () { nouveauVol(); }
    };
  })();

  /* ---------- Démarrage ---------- */
  fabriquerMotifs();
  brancherReglages();
  Accroche.afficher();
  Accroche.charger();
  // Le plateau prend sa taille tout de suite (sinon la carte « saute » quand
  // elle arrive), et le gros travail ne démarre qu'après le premier affichage
  // du titre et de l'accroche.
  mesurer();
  var json = function (u) { return fetch(u).then(function (r) { return r.json(); }); };
  var apresPremierAffichage = function (fn) { requestAnimationFrame(function () { setTimeout(fn, 0); }); };
  var donnees = Promise.all([json('pays.json'), json('details.json'), json('etiquettes.json'), chargerRasters(), chargerLivre()]);
  // La préparation se fait en plusieurs fois, avec une pause entre chaque : la page répond pendant ce temps.
  var pause = function (v) { return new Promise(function (ok) { setTimeout(ok, 0, v); }); };
  apresPremierAffichage(function () { donnees.then(function (res) {
    remplirDepart();
    details = res[1]; etiquettes = res[2];
    fleuves = topojson.feature(details, details.objects.fleuves);
    lacs = topojson.feature(details, details.objects.lacs);
    lacs.features.forEach(function (f) { // un anneau mal orienté couvrirait tout le globe
      if (d3.geoArea(f) > 2 * Math.PI) f.geometry.coordinates = f.geometry.type === 'Polygon'
        ? f.geometry.coordinates.map(function (r) { return r.slice().reverse(); })
        : f.geometry.coordinates.map(function (p) { return p.map(function (r) { return r.slice().reverse(); }); });
    });
    return pause(res[0]);
  }).then(function (t) {
    // L'Antarctique est écarté : en projection azimutale, son contour inversé recouvrirait tout le globe.
    var geos = t.objects.countries.geometries.filter(function (g) { return g.id !== '010'; });
    terres = topojson.merge(t, geos);
    return pause(geos).then(function () {
      pays = topojson.feature(t, { type: 'GeometryCollection', geometries: geos });
      return pause();
    }).then(function () {
      frontieres = topojson.mesh(t, t.objects.countries, function (a, b) { return a !== b; });
      return pause(t);
    });
  }).then(function (t) {
    topo = t;
    mesurer();
    construireDecor();
    return pause();
  }).then(function () {
    Vie.demarrer();
    var cible = cadrageCible();
    // Arrivée : on part d'un peu plus haut et plus loin, puis la caméra se pose.
    vue = { lon: cible.lon - 6, lat: cible.lat + 4, k: cible.k * 0.55, x: cible.x, y: cible.y };
    construirePings();
    var lancer = function () {
      allerVers(cible, 2200, function () {
        // ?ping=m3 : la carte s'ouvre sur ce message (lien à partager).
        var id = new URLSearchParams(location.search).get('ping');
        var m = id && messages.filter(function (x) { return x.id === id; })[0];
        if (m) { var e = elements['m:' + m.id] || elements['g:' + m.ville]; e && e.el.classList.add('fete'); ouvrirMessage(m); }
        Jalons.accueil();
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(lancer); else lancer();
  }); });
})();

/* Retour à la page d'où l'on vient (carnet, spots…). Depuis le hub ou un lien extérieur, le logo suffit. */
(function () {
  'use strict';
  var a = document.getElementById('avant'), u;
  try { u = new URL(document.referrer); } catch (e) { return; }
  var racine = new URL('../', location.href);
  if (u.origin !== racine.origin || u.pathname.indexOf(racine.pathname) !== 0) return;
  var noms = { 'bivouac88/journal.html': 'Retour au carnet', 'bivouac88/carte-poi.html': 'Retour aux spots', 'vie-privee/': 'Retour à Vie privée' };
  var nom = noms[u.pathname.slice(racine.pathname.length).replace(/index\.html$/, '')];
  if (!nom) return;
  a.href = u.href; a.textContent = '← ' + nom; a.hidden = false;
  a.addEventListener('click', function (e) {   // même effet que le bouton retour : la page revient là où on l'avait laissée
    if (e.ctrlKey || e.metaKey || e.shiftKey || history.length < 2) return;
    e.preventDefault(); history.back();
  });
})();
