/* Mes coulisses : les outils de Niamh, puis visites, comptes, recherches Google et communauté.
   Tout vient du relais (salon/relais/worker.js, /chiffres), qui ne répond qu'au compte de Tito.
   La page se relit toute seule chaque minute tant qu'elle est à l'écran. */
(function () {
  'use strict';
  var RELAIS = 'https://lbf-salon-test.lostbutfree.workers.dev/chiffres', DEMO = window.CHIFFRES_DEMO;
  var etat = document.getElementById('etat'), zone = document.getElementById('chiffres'), minuterie = null, moduleP = null, arret = false;
  var nf = new Intl.NumberFormat('fr-BE'), pays = null;
  try { pays = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) {}
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function n(v) { return v == null ? '?' : nf.format(Math.round(v)); }
  function pl(v, mot) { return n(v) + ' ' + mot + (v > 1 ? 's' : ''); }

  function script(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = '../compte/' + src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); }); }
  function jeton() {
    moduleP = moduleP || script('kv.js').then(function () { return script('crypto.js'); }).then(function () { return script('sync_firebase.js'); }).then(function () { return script('account.js'); });
    return moduleP.then(function () { return window.LIFAccount.freshSession(); }).then(function (s) { return s.idToken; });
  }

  function tuile(valeur, nom, detail, classe) { return '<div class="tuile ' + (classe || '') + '"><b>' + valeur + '</b><span>' + nom + '</span>' + (detail ? '<small>' + detail + '</small>' : '') + '</div>'; }
  function carte(titre, corps, lien, classe) { return '<section class="carte panneau' + (classe ? ' ' + classe : '') + '"><h2>' + titre + '</h2>' + corps + (lien ? '<p class="ailleurs"><a href="' + lien[0] + '" target="_blank" rel="noopener">Voir en détail sur ' + lien[1] + '</a></p>' : '') + '</section>'; }
  function manque(x) { return x.absent ? '<p>Pas encore branché.</p>' : x.panne ? '<p>Cette source ne répond pas pour l’instant. Les autres chiffres restent justes.</p><p class="aide">' + esc(x.panne) + '</p>' : ''; }
  function rang(titre, lignes, vide) {
    return '<div><h3>' + titre + '</h3>' + (lignes.length ? '<table class="rang">' + lignes.map(function (l) { return '<tr><td>' + esc(l[0]) + '</td><td>' + l[1] + '</td></tr>'; }).join('') + '</table>' : '<p class="aide">' + (vide || 'Rien pour l’instant.') + '</p>') + '</div>';
  }

  // Les adresses regroupées par espace
  var ESPACES = [['/bivouac88/', 'Bivouac88'], ['/lost-in-frames/', 'Lost in Frames'], ['/radio/', 'Lost in Waves'], ['/popote/', 'Lost in Sauce'], ['/livre-dor/', 'Livre d’or'], ['/suivre/', 'Être prévenu'], ['/vie-privee/', 'Vie privée']];
  function espaces(pages) {
    var t = {};
    pages.forEach(function (p) { var e = ESPACES.filter(function (x) { return p.nom.indexOf(x[0]) === 0; })[0], nom = e ? e[1] : p.nom === '/' || p.nom === '/index.html' ? 'Accueil' : 'Autres pages'; t[nom] = (t[nom] || 0) + p.pages; });
    return Object.keys(t).sort(function (a, b) { return t[b] - t[a]; }).map(function (k) { return [k, n(t[k])]; });
  }
  function jours30(v) {
    var par = {}, l = [], t = Date.now();
    v.jours.forEach(function (j) { par[j.nom] = j; });
    for (var i = 29; i >= 0; i--) { var d = new Date(t - i * 864e5).toISOString().slice(0, 10); l.push(par[d] || { nom: d, visites: 0, pages: 0 }); }
    return l;
  }
  function somme(l, k) { return l.reduce(function (a, x) { return a + x[k]; }, 0); }
  function dateFr(d) { return new Date(d + 'T12:00:00Z').toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' }); }
  var APPAREILS = { mobile: 'Téléphone', desktop: 'Ordinateur', tablet: 'Tablette' };

  function visites(v) {
    var lien = ['https://dash.cloudflare.com/?to=/:account/web-analytics', 'Cloudflare'];
    if (!v.jours) return carte('Visites', manque(v), lien, 'large');
    var l = jours30(v), sept = l.slice(-7), avant = l.slice(-14, -7), max = Math.max.apply(null, l.map(function (j) { return j.visites; }).concat(1)), s7 = somme(sept, 'visites'), s14 = somme(avant, 'visites');
    return carte('Visites', '<div class="tuiles">' +
      tuile(n(v.direct.visites), 'en ce moment', 'ces 30 dernières minutes', 'vif') + tuile(n(l[29].visites), 'aujourd’hui', pl(l[29].pages, 'page') + ' vue' + (l[29].pages > 1 ? 's' : '')) +
      tuile(n(s7), 'sur 7 jours', 'les 7 d’avant : ' + n(s14)) + tuile(n(somme(l, 'visites')), 'sur 30 jours', pl(somme(l, 'pages'), 'page') + ' vue' + (somme(l, 'pages') > 1 ? 's' : '')) + '</div>' +
      '<div class="graphe"><p class="bulle" id="bulle">Visites par jour. Touche une barre pour le détail.</p><div class="barres">' + l.map(function (j) {
        var texte = dateFr(j.nom) + ' : ' + pl(j.visites, 'visite') + ', ' + pl(j.pages, 'page');
        return '<button type="button" data-texte="' + esc(texte) + '" aria-label="' + esc(texte) + '"><i style="height:' + (j.visites ? Math.max(2, j.visites / max * 100) : 0) + '%"></i></button>';
      }).join('') + '</div><div class="axe"><span>' + dateFr(l[0].nom) + '</span><span>aujourd’hui</span></div></div>', lien, 'large') +
      carte('D’où ils viennent, où ils vont', '<div class="colonnes">' +
        rang('Pages vues par espace', espaces(v.pages)) +
        rang('Venus de', v.sources.slice(0, 8).map(function (x) { return [x.nom || 'Adresse directe', n(x.visites)]; })) +
        rang('Pays', v.pays.map(function (x) { var nom = x.nom; try { nom = pays.of(x.nom); } catch (e) {} return [nom || 'Inconnu', n(x.visites)]; })) +
        rang('Appareils', v.appareils.map(function (x) { return [APPAREILS[x.nom] || x.nom || 'Inconnu', n(x.visites)]; })) + '</div>', null, 'large');
  }
  // Ce qui a changé depuis une semaine, d'après les relevés quotidiens du relais
  function depuis(releves, cle, valeur) {
    var limite = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
    var j = Object.keys(releves || {}).filter(function (d) { return d <= limite && releves[d][cle] != null; }).sort().pop();
    if (!j || valeur == null) return '';
    var e = valeur - releves[j][cle];
    return e === 0 ? 'stable sur 7 jours' : (e > 0 ? '+' : '−') + n(Math.abs(e)) + ' en 7 jours';
  }
  function montrer(d) {
    var c = d.comptes, r = d.recherches, m = d.communaute, rel = d.releves;
    var foyer = document.activeElement && zone.contains(document.activeElement);
    if (foyer && document.activeElement.dataset.texte) return;   // il lit une barre : ne pas la lui enlever
    zone.innerHTML = visites(d.visites) +
      carte('Comptes', c.total == null ? manque(c) : '<div class="tuiles">' + tuile(n(c.total), c.total > 1 ? 'comptes créés' : 'compte créé', depuis(rel, 'comptes', c.total)) + '</div>', ['https://console.firebase.google.com/project/lost-in-frames/authentication/users', 'Firebase']) +
      carte('Recherches Google', r.clics == null ? manque(r) : '<div class="tuiles">' + tuile(n(r.clics), 'clics', 'sur 28 jours') + tuile(n(r.vues), 'fois affiché') + tuile(r.position ? r.position.toFixed(1).replace('.', ',') : '?', 'place moyenne') + '</div><br>' +
        rang('Ce que les gens tapent', r.mots.map(function (x) { return [x.nom, pl(x.clics, 'clic')]; }), 'Google n’a encore rien à montrer.') + '<p class="aide">Google donne ces chiffres avec un à trois jours de retard.</p>', ['https://search.google.com/search-console', 'Search Console']) +
      carte('Communauté', m.panne ? manque(m) : '<div class="tuiles">' + tuile(n(m.membres), 'membres sur Discord', depuis(rel, 'membres', m.membres) || (m.enLigne != null ? n(m.enLigne) + ' en ligne' : '')) +
        tuile(n(m.abonnes), 'abonnés aux notifications', depuis(rel, 'abonnes', m.abonnes)) + tuile(n(m.livre), 'mots au livre d’or') + tuile(n(m.carnet), 'pages de carnet') + '</div>');
    zone.hidden = false;
    etat.textContent = 'À jour à ' + new Date(d.t).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) + '. La page se met à jour toute seule, chaque minute.';
  }
  function outils(oui) { document.getElementById('outils').hidden = !oui; }
  function dire(html) { arret = true; clearInterval(minuterie); zone.hidden = true; etat.innerHTML = html; }

  // Site de test : le relais ne connaît pas ses comptes. La porte est donc la connexion GitHub de Tito, vérifiée par Cloudflare.
  function porteEssai() {
    clearInterval(minuterie); arret = true;
    var jetonAdmin = null;
    try { jetonAdmin = sessionStorage.getItem('b88_admin_session'); } catch (e) {}
    if (!jetonAdmin) return dire('Cette page est réservée à Tito. <a href="../bivouac88/resume.html?edit=bivouac88admin&amp;outil=coulisses">Se connecter avec GitHub</a>');
    import('../assistant-bivouac88/js/admin-auth.js').then(function (m) { return m.authenticateAdmin(); }).then(function (oui) {
      if (!oui) return dire('Cette page est réservée à Tito.');
      outils(true); dire('Les chiffres ne s’affichent que sur le vrai site.');
    }).catch(function (e) { console.warn(e); dire('Pas de réponse pour l’instant.'); });
  }

  // Rien ne s'affiche avant la réponse du serveur : aucune marque gardée dans le navigateur n'ouvre la page.
  function lire() {
    if (arret || document.hidden) return;
    if (DEMO) { outils(true); return montrer(DEMO); }
    var prefixe = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:', session = null;
    if (prefixe === 'lbf-test:') return porteEssai();
    try { session = localStorage.getItem(prefixe + 'lif_session'); } catch (e) {}
    if (!session) return dire('Cette page est réservée à Tito. <a href="../espace/">Se connecter</a>');
    jeton().then(function (t) { return fetch(RELAIS, { credentials: 'omit', cache: 'no-store', headers: { Authorization: 'Bearer ' + t } }); }).then(function (r) {
      if (r.status === 401 || r.status === 403) { outils(false); return dire('Cette page est réservée à Tito. <a href="../index.html">Retour à l’accueil</a>'); }
      if (r.status === 404) return dire('Le relais n’a pas encore sa mise à jour : la page se remplira après.');
      if (!r.ok) throw new Error(r.status);
      outils(true);
      return r.json().then(montrer);
    }).catch(function (e) { console.warn(e); etat.textContent = zone.hidden ? 'Pas de réponse pour l’instant. Nouvel essai dans une minute.' : 'Pas de réponse : ce sont les derniers chiffres reçus.'; });
  }
  function bulle(e) { var b = e.target.closest('[data-texte]'), z = document.getElementById('bulle'); if (b && z) z.textContent = b.dataset.texte; }
  zone.addEventListener('pointerover', bulle); zone.addEventListener('focusin', bulle); zone.addEventListener('click', bulle);
  document.addEventListener('visibilitychange', lire);
  minuterie = setInterval(lire, 60e3);
  lire();
})();
