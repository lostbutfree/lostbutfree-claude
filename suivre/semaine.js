/* La lettre de la semaine : s'ouvre depuis la notification du dimanche.
   Le relais dit ce que la lettre contient (numéro, dates, pages, étapes) ; les textes et
   les photos viennent du carnet déjà publié. Une étape n'a que ses chiffres : jamais de lieu.
   Sur le site de test, ?exemple=1 montre une lettre avec des étapes inventées. */
(function () {
  'use strict';
  var RELAIS = 'https://lbf-salon-test.lostbutfree.workers.dev';
  var API = 'https://script.google.com/macros/s/AKfycbyptX2-OXsxh8yXqk9Hi_ygvcxP1_4vD0AT-KzZPcTFzR9AfEKHbQnBvgi3Pvw5a-LL/exec';   // la même que dans commun.js
  var ESSAI = /^\/lostbutfree-claude\//.test(location.pathname) || location.hostname === 'localhost';
  var EXEMPLE = ESSAI && /[?&]exemple=1/.test(location.search);
  // Décor tiré au numéro de la lettre, jamais du contenu : il ne dit rien de l'endroit.
  var SCENES = ['route', 'bivouac', 'lac', 'velo', 'montagnes', 'foret', 'village'];
  var MOTIFS = ['boussole', 'feuille', 'plume', 'gland', 'fougere', 'bouquet'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var hote = document.getElementById('lettre');

  function el(tag, classe, texte) { var n = document.createElement(tag); if (classe) n.className = classe; if (texte != null) n.textContent = texte; return n; }
  function mettre(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  function image(src, classe) { var i = el('img', classe); i.src = src; i.alt = ''; i.decoding = 'async'; return i; }
  function lien(href, classe, texte) { var a = el('a', classe, texte); a.href = href; return a; }
  function nombre(n) { return Number(n || 0).toLocaleString('fr-BE', { maximumFractionDigits: 1 }); }
  function lire(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }); }

  function periode(t) {
    var au = new Date(t), du = new Date(t); du.setDate(au.getDate() - 6);
    var premier = function (d) { return d.getDate() === 1 ? '1er' : String(d.getDate()); };
    return 'du ' + premier(du) + (du.getMonth() !== au.getMonth() ? ' ' + MOIS[du.getMonth()] : '') + ' au ' + premier(au) + ' ' + MOIS[au.getMonth()];
  }
  function extrait(blocs) {
    var t = (blocs || []).map(function (b) { return b.texte || ''; }).join(' ').replace(/(^|\s)>\s*/g, '$1').replace(/\*(\S(?:[^*]*\S)?)\*/g, '$1').replace(/\s+/g, ' ').trim();   // sans les signes du carnet (*souligné*, > en grand)
    if (t.length <= 190) return t;
    return t.slice(0, 190).replace(/\s+\S*$/, '').replace(/[\s,;:.!?…]+$/, '') + '…';
  }
  function cachet(t) {
    var d = new Date(t), jour = d.getDate() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear();
    var b = el('div');
    b.innerHTML = '<svg class="cachet" viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor"><defs><path id="arc-h" d="M18 60a42 42 0 0 1 84 0"/><path id="arc-b" d="M14 60a46 46 0 0 0 92 0"/></defs>' +
      '<circle cx="60" cy="60" r="56" stroke-width="2.4"/><circle cx="60" cy="60" r="35" stroke-width="1.4"/><path d="M28 50h64M28 71h64" stroke-width="1.2"/>' +
      '<g fill="currentColor" stroke="none" font-family="IBM Plex Mono, monospace" font-weight="500" text-anchor="middle"><text font-size="11.5" letter-spacing="1.6"><textPath href="#arc-h" startOffset="50%">LOST BUT FREE</textPath></text><text font-size="10" letter-spacing="1.4"><textPath href="#arc-b" startOffset="50%">BIVOUAC88</textPath></text><text x="60" y="64.5" font-size="10.5"></text></g></svg>';
    b.querySelector('text:last-of-type').textContent = jour;
    return b.firstChild;
  }

  // La lettre s'ouvre tout de suite ; les pages du carnet, plus lentes à venir, prennent ensuite leur place.
  function dessiner(l, carnet) {
    var tour = Math.max(0, (l.numero || 1) - 1);
    hote.textContent = '';
    hote.removeAttribute('aria-busy');
    if (EXEMPLE) hote.appendChild(el('p', 'exemple', 'Exemple : les étapes et les dates sont inventées.'));

    var timbre = mettre(el('div', 'timbre'), mettre(el('div'), image('../images/carnet/motif-' + MOTIFS[tour % MOTIFS.length] + '.webp')));
    hote.appendChild(mettre(el('header', 'haut'),
      mettre(el('div'), el('p', 'expediteur', 'Lost but Free · n° ' + (l.numero || 1)), el('h1', '', 'La lettre de la semaine'), el('p', 'dates', periode(l.t))),
      mettre(el('div', 'affranchi'), timbre, cachet(l.t))));
    var scene = image('../images/carnet/scene-' + SCENES[tour % SCENES.length] + '.webp', 'scene');
    scene.width = 1000; scene.height = 467;
    hote.appendChild(scene);

    if (l.pages.length) {
      var s = mettre(el('section', 'du-carnet'), el('p', 'rubrique', 'Dans le carnet'), el('p', 'jour', 'Ouverture du carnet…'));
      s.style.setProperty('--n', l.pages.length);
      s.setAttribute('aria-busy', 'true');
      hote.appendChild(s);
      carnet.then(function (pages) { remplir(s, l, pages); });
    }
    if (l.etapes.length) {
      var km = 0, d = 0, dl = el('dl', 'chiffres'), ul = el('ul', 'etapes');
      l.etapes.forEach(function (e) {
        km += Number(e.km) || 0; d += Number(e.denivele) || 0;
        ul.appendChild(mettre(el('li'), mettre(lien('../bivouac88/etape.html?n=' + encodeURIComponent(e.jour)), el('b', '', 'Étape ' + e.jour),
          el('span', '', [e.km ? nombre(e.km) + ' km' : '', e.denivele ? '+' + nombre(e.denivele) + ' m' : ''].filter(Boolean).join(' · ')))));
      });
      [[l.etapes.length, l.etapes.length > 1 ? 'étapes' : 'étape'], [km && nombre(km), 'kilomètres'], [d && '+' + nombre(d), 'mètres de montée']].forEach(function (c) {
        if (c[0]) dl.appendChild(mettre(el('div'), el('dt', '', c[1]), el('dd', '', c[0])));
      });
      hote.appendChild(mettre(el('section'), el('p', 'rubrique', 'Sur la route'), dl, ul));
    }
    hote.appendChild(mettre(el('footer', 'fin'), el('p', '', 'La prochaine lettre partira un dimanche, s’il y a quelque chose à raconter.'),
      image('../images/carnet/motif-' + MOTIFS[(tour + 3) % MOTIFS.length] + '.webp')));
  }
  function remplir(s, l, pages) {
    var choisies = EXEMPLE ? pages.slice(-2) : pages.filter(function (p) { return l.pages.indexOf(String(p.id)) >= 0; });
    s.removeChild(s.lastChild);
    s.removeAttribute('aria-busy');
    choisies.forEach(function (p) {
      var bloc = (p.blocs || []).filter(function (b) { return /^https:\/\/lh3\.googleusercontent\.com\//.test(b.photo || ''); })[0];
      var a = el('article', 'page' + (bloc ? ' photo' : '')), txt = el('div');
      if (bloc) a.appendChild(mettre(el('figure', 'polaroid'), image(bloc.photo + '=w800')));
      mettre(txt, p.tampon ? el('p', 'jour', p.tampon) : null, el('h2', '', p.titre || 'Une page de plus'));
      var e = extrait(p.blocs); if (e) txt.appendChild(el('p', 'extrait', e));
      txt.appendChild(lien('../bivouac88/journal.html#p=' + encodeURIComponent(p.id), 'lire', 'Lire la page'));
      s.appendChild(mettre(a, txt));
    });
    // Carnet injoignable : la lettre reste utile
    if (!choisies.length) s.appendChild(mettre(el('p'), lien('../bivouac88/journal.html', 'lire', 'Ouvrir le carnet')));
  }
  function message(texte, href, action) {
    hote.textContent = '';
    hote.removeAttribute('aria-busy');
    mettre(hote, el('p', 'attente', texte), mettre(el('p'), lien(href, 'lire', action)));
    hote.lastChild.style.textAlign = 'center';
  }

  // L'API d'abord, la copie du relais si elle ne répond pas
  var carnet = lire(API + '?journal=1').then(function (d) { if (!Array.isArray(d.pages)) throw new Error('format'); return d; })
    .catch(function () { return lire(RELAIS + '/copie/journal'); }).then(function (d) { return Array.isArray(d.pages) ? d.pages : []; }, function () { return []; });
  if (EXEMPLE) {
    dessiner({ numero: 1, t: new Date(2027, 3, 11, 18).getTime(), pages: ['1', '2'],
      etapes: [{ jour: 5, km: 48.2, denivele: 410 }, { jour: 6, km: 61.5, denivele: 730 }, { jour: 7, km: 32, denivele: 180 }] }, carnet);
    return;
  }
  lire(RELAIS + '/suivre').then(function (d) {
    var l = d.dernier;
    if (!l || !l.t) { message('La première lettre n’est pas encore partie.', './', 'Être prévenu quand elle part'); return; }
    dessiner(l, carnet);
  }).catch(function () { message('La lettre ne s’ouvre pas pour l’instant.', '../bivouac88/journal.html', 'Ouvrir le carnet'); });
})();
