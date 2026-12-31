/* =====================================================================
   ambiance.js — un peu de vie sur les pages qui ont <body class="ambiance">
   (voir ambiance.css). Quatre choses, toutes discrètes :
   1. les coins ornés des panneaux (.panneau) ;
   2. l'apparition douce des blocs (.apparait) quand on les fait défiler ;
   3. quelques particules de saison derrière le contenu, comme sur la
      carte du livre d'or : feuilles en automne, flocons en hiver,
      pétales au printemps, lucioles en été.
   4. sur les cases marquées data-saison-jeu, la neige et les feuilles
      mortes qu'on pousse à la souris (saison-jeu.js, chargé à la demande).
   Mêmes dates de saisons que Niamh (assistant-bivouac88/js/saison.js).
   Pour tester : ?saison=printemps|ete|automne|hiver   ·   ?vie=0 pour couper.
   Rien ne bouge si le visiteur a demandé « réduire les animations ».
   ===================================================================== */
(function () {
  'use strict';
  var corps = document.body;
  if (!corps || !corps.classList.contains('ambiance')) return;
  var ICI = document.currentScript && document.currentScript.src;
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var params = new URLSearchParams(location.search);

  // ---- 1. Coins ornés ----
  function coins(racine) {
    (racine || document).querySelectorAll('.panneau, .avec-coins').forEach(function (p) {
      if (p.querySelector(':scope > .coins')) return;
      var c = document.createElement('span');
      c.className = 'coins';
      c.setAttribute('aria-hidden', 'true');
      p.appendChild(c);
    });
  }
  coins();

  // ---- 1 bis. Mode jour : soleil et ombre de feuillage sur la page ----
  // (affiché seulement en mode clair, par ambiance.css ; rien en sombre)
  if (corps.classList.contains('charte-jour')) {
    var lumiere = document.createElement('div');
    lumiere.className = 'jour-lumiere';
    lumiere.setAttribute('aria-hidden', 'true');
    lumiere.innerHTML = '<i></i><i></i>';
    corps.appendChild(lumiere);
  }
  window.B88Ambiance = { coins: coins };

  // ---- 2. Apparition au défilement ----
  if (!reduit && 'IntersectionObserver' in window) {
    corps.classList.add('js-apparition');
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('vu'); obs.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    var observer = function () {
      document.querySelectorAll('.apparait:not(.vu)').forEach(function (el) { obs.observe(el); });
    };
    observer();
    window.B88Ambiance.apparition = observer;
    // Filet de sécurité : la visite guidée ou un lien #ancre peut sauter
    // directement à un bloc ; au bout de 4 s tout est visible quoi qu'il arrive.
    setTimeout(function () {
      document.querySelectorAll('.apparait').forEach(function (el) { el.classList.add('vu'); });
    }, 4000);
  }

  // ---- 3. Saison (teinte de l'horizon) et particules ----
  var DEBUTS = [[3, 20, 'printemps'], [6, 21, 'ete'], [9, 22, 'automne'], [12, 21, 'hiver']];
  function saisonDuJour(d) {
    var j = (d.getMonth() + 1) * 100 + d.getDate(), s = 'hiver';
    DEBUTS.forEach(function (x) { if (j >= x[0] * 100 + x[1]) s = x[2]; });
    return s;
  }
  var saison = params.get('saison');
  if (['printemps', 'ete', 'automne', 'hiver'].indexOf(saison) < 0) saison = saisonDuJour(new Date());
  corps.setAttribute('data-saison', saison);
  // Pas de particules sur une page qui a son propre ciel (Météo-pêche :
  // la vraie météo, pas la saison) : <body data-vie="non">.
  if (reduit || params.get('vie') === '0' || corps.dataset.vie === 'non') return;

  // ---- 4. Neige et feuilles à pousser (cases marquées data-saison-jeu) ----
  if (ICI && (saison === 'hiver' || saison === 'automne') && document.querySelector('[data-saison-jeu]')) {
    var jeu = document.createElement('script');
    jeu.src = new URL('saison-jeu.js', ICI).href;
    corps.appendChild(jeu);
  }

  var toile = document.createElement('canvas');
  toile.id = 'ambiance-vie';
  toile.setAttribute('aria-hidden', 'true');
  corps.insertBefore(toile, corps.firstChild);
  var ctx = toile.getContext('2d');
  var L = 0, H = 0, dpr = 1, items = [];

  function clair() { return document.documentElement.getAttribute('data-theme') === 'light'; }
  function hasard(a, b) { return a + Math.random() * (b - a); }

  // Peu d'éléments : c'est une ambiance, pas une animation.
  function combien() {
    var base = { automne: 18, hiver: 38, printemps: 18, ete: 24 }[saison];
    // Mode jour : moitié moins d'éléments, sinon ils font des taches sur le papier.
    var jour = clair() && document.body.classList.contains('charte-jour') ? .5 : 1;
    return Math.round(base * jour * Math.min(1, Math.max(0.45, L / 1400)));
  }

  var COULEURS_FEUILLES = ['#c8742a', '#a4541c', '#d99a3a', '#8a5a2b', '#b86b2e'];
  function nouveau(partout) {
    var p = { x: hasard(0, L), y: partout ? hasard(0, H) : -20, t: hasard(0, 1000) };
    if (saison === 'automne') {
      p.taille = hasard(6, 12); p.vy = hasard(.25, .55); p.vx = hasard(-.15, .2);
      p.ang = hasard(0, 6.28); p.vang = hasard(-.02, .02); p.balance = hasard(.6, 1.4);
      p.coul = COULEURS_FEUILLES[Math.floor(Math.random() * COULEURS_FEUILLES.length)];
      p.alpha = hasard(.35, .7);
    } else if (saison === 'hiver') {
      p.taille = hasard(1, 2.8); p.vy = hasard(.2, .6); p.vx = hasard(-.1, .1);
      p.balance = hasard(.3, 1); p.alpha = hasard(.3, .8);
    } else if (saison === 'printemps') {
      p.taille = hasard(4.5, 7.5); p.vy = hasard(.12, .3); p.vx = hasard(.1, .35);
      p.ang = hasard(0, 6.28); p.vang = hasard(-.015, .015); p.balance = hasard(.5, 1.2);
      p.coul = Math.random() < .6 ? '#f3d6dc' : '#fbeed6'; p.alpha = hasard(.35, .7);
    } else { // été : lucioles
      if (!partout) p.y = hasard(H * .3, H);
      p.taille = hasard(1.2, 2.4); p.vy = hasard(-.12, .08); p.vx = hasard(-.12, .12);
      p.phase = hasard(0, 6.28); p.vitesse = hasard(.008, .02); p.alpha = 0;
    }
    return p;
  }

  function dimensionner() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    L = window.innerWidth; H = window.innerHeight;
    toile.width = Math.round(L * dpr); toile.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = combien();
    while (items.length < n) items.push(nouveau(true));
    items.length = n;
  }

  function feuille(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang);
    ctx.scale(1, .55 + .45 * Math.abs(Math.sin(p.t * .03)));   // la feuille tourne sur elle-même
    ctx.globalAlpha = p.alpha * (clair() ? 1 : .85);
    ctx.fillStyle = p.coul;
    ctx.beginPath();
    ctx.moveTo(-p.taille, 0);
    ctx.quadraticCurveTo(0, -p.taille * .7, p.taille, 0);
    ctx.quadraticCurveTo(0, p.taille * .7, -p.taille, 0);
    ctx.fill();
    ctx.globalAlpha *= .5;
    ctx.strokeStyle = '#3a2412';
    ctx.lineWidth = .6;
    ctx.beginPath(); ctx.moveTo(-p.taille, 0); ctx.lineTo(p.taille, 0); ctx.stroke();
    ctx.restore();
  }

  var dernier = 0, actif = true;
  function image(t) {
    if (!actif) return;
    requestAnimationFrame(image);
    var dt = dernier ? Math.min(3, (t - dernier) / 16.67) : 1;
    dernier = t;
    ctx.clearRect(0, 0, L, H);
    var c = clair();
    for (var i = 0; i < items.length; i++) {
      var p = items[i];
      p.t += dt;
      if (saison === 'ete') {
        p.phase += p.vitesse * dt;
        p.x += (p.vx + Math.sin(p.t * .01) * .15) * dt;
        p.y += (p.vy + Math.cos(p.t * .013) * .1) * dt;
        var lueur = Math.max(0, Math.sin(p.phase)) ;
        var r = p.taille * 5;
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        var teinte = c ? '170, 140, 20' : '235, 230, 120';
        g.addColorStop(0, 'rgba(' + teinte + ',' + (.85 * lueur) + ')');
        g.addColorStop(.25, 'rgba(' + teinte + ',' + (.3 * lueur) + ')');
        g.addColorStop(1, 'rgba(' + teinte + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.29); ctx.fill();
        if (p.x < -30 || p.x > L + 30 || p.y < -30 || p.y > H + 30) items[i] = nouveau(true);
        continue;
      }
      p.x += (p.vx + Math.sin(p.t * .02) * .35 * p.balance) * dt;
      p.y += p.vy * dt;
      if (p.ang !== undefined) p.ang += p.vang * dt;
      if (saison === 'hiver') {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = c ? '#8c9aa8' : '#e8eef5';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.taille, 0, 6.29); ctx.fill();
      } else if (saison === 'automne') {
        feuille(p);
      } else {
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.ang);
        ctx.globalAlpha = p.alpha * (c ? .95 : .8);
        ctx.fillStyle = c ? '#d9a3ae' : p.coul;
        ctx.beginPath(); ctx.ellipse(0, 0, p.taille, p.taille * .55, 0, 0, 6.29); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (p.y > H + 20 || p.x > L + 30 || p.x < -30) items[i] = nouveau(false);
    }
  }

  dimensionner();
  window.addEventListener('resize', dimensionner);
  document.addEventListener('visibilitychange', function () {
    actif = !document.hidden;
    if (actif && lance) { dernier = 0; requestAnimationFrame(image); }
  });
  // Les particules attendent que la page soit chargée : le contenu d'abord.
  var lance = false;
  function lancer() {
    if (lance) return;
    lance = true;
    requestAnimationFrame(image);
  }
  if (document.readyState === 'complete') setTimeout(lancer, 600);
  else window.addEventListener('load', function () { setTimeout(lancer, 600); }, { once: true });
})();
