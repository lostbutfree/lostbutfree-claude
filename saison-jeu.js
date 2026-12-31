/* =====================================================================
   saison-jeu.js — la neige et les feuilles mortes qu'on pousse à la souris
   Chargé par ambiance.js, seulement en hiver et en automne, et seulement
   sur une page qui a au moins une case marquée :
     data-saison-jeu="toit"  la matière se pose SUR la case, au-dessus du
                             bord : elle ne passe jamais devant le texte ;
     data-saison-jeu="sol"   elle se pose au fond de la case, sous le texte.
   Hiver : la neige qu'on pousse s'amasse en boule, qui grossit en roulant.
   Automne : les feuilles s'envolent, retombent et refont des tas.
   Au doigt, ça marche aussi pendant qu'on fait défiler.
   La toile ne reçoit aucun clic : la case reste un lien comme avant.
   Pour tester : ?saison=hiver   ·   ?saison=automne   ·   ?vie=0 pour couper.
   Rien n'est calculé quand la case est hors de l'écran ou que tout est posé.
   ===================================================================== */
(function () {
  'use strict';
  var saison = document.body.getAttribute('data-saison');
  if (saison !== 'hiver' && saison !== 'automne') return;

  var PAS = 3;             // largeur d'une colonne de neige ou de feuilles, en px
  var GRAVITE = .32;
  var COULEURS = ['#c8742a', '#a4541c', '#d99a3a', '#8a5a2b', '#b86b2e', '#9c3f1c', '#c99632'];
  var scenes = [];

  function hasard(a, b) { return a + Math.random() * (b - a); }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function jour() { return document.documentElement.getAttribute('data-theme') === 'light'; }

  function Scene(boite) {
    this.boite = boite;
    this.toit = boite.getAttribute('data-saison-jeu') === 'toit';
    this.toile = document.createElement('canvas');
    this.toile.setAttribute('aria-hidden', 'true');
    this.toile.style.cssText = 'position:absolute;pointer-events:none;max-width:none;z-index:' + (this.toit ? 3 : 0);
    boite.appendChild(this.toile);
    this.ctx = this.toile.getContext('2d');
    this.visible = false; this.tourne = false; this.dernier = 0; this.attente = 0;
    this.main = null;      // dernière position de la souris ou du doigt
    this.mesurer();
  }

  Scene.prototype.mesurer = function () {
    var l = this.boite.clientWidth, h = this.boite.clientHeight;
    if (!l || !h || (l === this.l && (this.toit || h === this.h))) return;
    this.l = l; this.h = h;
    // Le toit déborde un peu de chaque côté : ce qu'on pousse trop loin tombe.
    this.marge = this.toit ? Math.min(28, Math.max(8, this.boite.getBoundingClientRect().left - 2)) : 0;
    this.haut = this.toit ? 112 : h;                   // hauteur de toile au-dessus du sol
    this.bas = this.toit ? 46 : 0;                     // et en dessous, pour les chutes
    if (this.toit) this.max = 15;
    else {
      // Au fond d'une case, la matière s'arrête sous la dernière ligne de texte.
      var bas = 0, cadre = this.boite.getBoundingClientRect();
      this.boite.querySelectorAll('b, small, p').forEach(function (e) { bas = Math.max(bas, e.getBoundingClientRect().bottom - cadre.top); });
      this.max = borne((h - bas) * .5, 8, 30);
    }
    this.rayonMax = this.toit ? 15 : borne(this.max * .8, 8, 20);
    this.L = l + this.marge * 2; this.H = this.haut + this.bas;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.toile.width = Math.round(this.L * dpr); this.toile.height = Math.round(this.H * dpr);
    this.toile.style.width = this.L + 'px'; this.toile.style.height = this.H + 'px';
    this.toile.style.left = -this.marge + 'px'; this.toile.style.top = (this.toit ? -this.haut : 0) + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.remplir();
    this.dessiner();
  };

  // Le sol va de g à d ; x et y sont dans le repère de la toile.
  Scene.prototype.remplir = function () {
    this.g = this.marge; this.d = this.marge + this.l;
    var n = Math.ceil(this.l / PAS) + 1, i;
    this.but = new Float32Array(n); this.tas = new Float32Array(n);
    var a = hasard(0, 9), b = hasard(0, 9);
    for (i = 0; i < n; i++) {
      var x = i * PAS, bord = Math.min(1, Math.min(x, this.l - x) / 26);
      var houle = .62 + .24 * Math.sin(x / 71 + a) + .14 * Math.sin(x / 27 + b);
      this.but[i] = this.max * houle * Math.sqrt(Math.max(0, bord));
    }
    this.boules = []; this.flocons = []; this.eclats = []; this.feuilles = [];
    if (saison === 'hiver') { for (i = 0; i < n; i++) this.tas[i] = this.but[i] * .85; return; }
    var combien = Math.round(this.l / (this.toit ? 7 : 5));
    for (i = 0; i < combien; i++) {
      var f = this.feuille(); f.x = hasard(this.g + 8, this.d - 8); f.alpha = 1;
      this.poser(f); this.feuilles.push(f);
    }
  };

  Scene.prototype.colonne = function (x) { return borne(Math.round((x - this.g) / PAS), 0, this.tas.length - 1); };
  Scene.prototype.surface = function (x) { return this.haut - this.tas[this.colonne(x)]; };
  Scene.prototype.dedans = function (x) { return x >= this.g && x <= this.d; };

  /* ---------------- Souris et doigt ---------------- */
  Scene.prototype.passer = function (cx, cy) {
    var r = this.toile.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, m = this.main, t = performance.now();
    this.main = { x: x, y: y, t: t };
    if (!m || t - m.t > 120) return;                   // le geste commence ici
    var dx = x - m.x, dy = y - m.y;
    if (Math.max(x, m.x) < -30 || Math.min(x, m.x) > this.L + 30 || Math.max(y, m.y) < this.haut - 50 || Math.min(y, m.y) > this.haut + 24) return;
    // Un geste rapide saute des pixels : on le rejoue par petits pas.
    var pas = Math.min(40, Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8)));
    var force = 16.67 / Math.max(8, t - m.t);
    for (var i = 1; i <= pas; i++) {
      var px = m.x + dx * i / pas, py = m.y + dy * i / pas;
      if (saison === 'hiver') this.pousserNeige(px, py, dx / pas, dx * force, dy * force);
      else this.pousserFeuilles(px, py, dx * force, dy * force);
    }
    this.reveiller();
  };

  Scene.prototype.pousserNeige = function (x, y, dx, vx, vy) {
    var i, b, sens = dx < 0 ? -1 : 1, R = 13;
    // 1. Une boule touchée part devant la main.
    for (i = 0; i < this.boules.length; i++) {
      b = this.boules[i];
      var ex = b.x - x, ey = b.y - y, d = Math.hypot(ex, ey), mini = b.r + R;
      if (d >= mini) continue;
      if (Math.abs(vx) > .3) { b.vx = borne(b.vx + (borne(vx * .8, -9, 9) - b.vx) * .5, -9, 9); b.x += sens * Math.min(3, (mini - d) * .3); }
      if (vy < -5 && b.pose) { b.vy = borne(vy * .35, -5, 0); b.pose = false; }
    }
    // 2. La neige sous la main s'enlève et passe dans la boule de devant.
    if (Math.abs(dx) < .4 || y < this.surface(x) - R || y > this.haut + 20) return;
    var prise = 0, c = this.colonne(x), larg = Math.round(R / PAS);
    if (!this.dedans(x)) return;
    for (i = Math.max(0, c - larg); i <= Math.min(this.tas.length - 1, c + larg); i++) {
      var q = (this.tas[i] - 1.2) * .4;
      if (q > 0) { this.tas[i] -= q; prise += q * PAS; }
    }
    if (prise < 2) return;
    var devant = null;
    for (i = 0; i < this.boules.length; i++) {
      b = this.boules[i];
      var ecart = (b.x - x) * sens;
      if (!b.tombe && ecart > -b.r && ecart < 46 + b.r) devant = b;
    }
    if (!devant && this.boules.length < (this.l > 500 ? 5 : 2)) {
      devant = { x: borne(x + sens * (R + 5), this.g, this.d), y: 0, r: 3, vx: vx * .4, vy: 0, ang: 0, pose: true, tombe: false, alpha: 1, grain: hasard(0, 6) };
      devant.y = this.surface(devant.x) - devant.r;
      this.boules.push(devant);
    }
    if (devant) prise -= this.grossir(devant, prise);
    // Le surplus gicle en poudre et retombe plus loin.
    for (i = 0; i < 2 && prise > 6 && this.eclats.length < 70; i++) this.poudre(x + sens * 8, this.surface(x) - 3, sens * hasard(.6, 2.4), hasard(-2.4, -.7), Math.min(prise / 2, 10));
  };

  Scene.prototype.grossir = function (b, aire) {
    if (b.r >= this.rayonMax) return 0;
    b.r = Math.min(this.rayonMax, Math.sqrt(b.r * b.r + aire * .17 / Math.PI));
    return aire;
  };

  Scene.prototype.poudre = function (x, y, vx, vy, masse) {
    this.eclats.push({ x: x, y: y, vx: vx, vy: vy, r: hasard(.8, 1.9), masse: masse || 0 });
  };

  Scene.prototype.pousserFeuilles = function (x, y, vx, vy) {
    var R = 24, elan = Math.hypot(vx, vy);
    if (elan < .5) return;
    for (var i = 0; i < this.feuilles.length; i++) {
      var f = this.feuilles[i], ex = f.x - x, ey = f.y - y, d = Math.hypot(ex, ey);
      if (d > R) continue;
      var p = 1 - d / R * .6;
      if (f.posee) this.lever(f);
      f.vx = borne(f.vx + vx * .22 * p + hasard(-.5, .5), -7, 7);
      f.vy = borne(f.vy + vy * .12 * p - hasard(.3, 1) * Math.min(2.2, .5 + elan * .12) * p, this.toit ? -3.2 : -2.6, 3);
      f.vang = hasard(-.16, .16);
    }
  };

  /* ---------------- Feuilles ---------------- */
  Scene.prototype.feuille = function () {
    return {
      x: hasard(this.g + 6, this.d - 6), y: this.toit ? hasard(36, 48) : hasard(this.haut * .45, this.haut * .6), vx: hasard(-.4, .4), vy: .2,
      ang: hasard(0, 6.28), vang: hasard(-.05, .05), t: hasard(0, 999), taille: hasard(5, this.toit ? 8 : 7),
      forme: Math.floor(hasard(0, 3)), coul: COULEURS[Math.floor(hasard(0, COULEURS.length))], alpha: 0, posee: false, plat: hasard(.55, .95)
    };
  };
  // Chaque feuille posée relève un peu le tas sur sa largeur ; soulevée, elle le rabaisse.
  Scene.prototype.epaisseur = function (f, signe) {
    var c = this.colonne(f.x), n = Math.round(f.taille / PAS);
    for (var i = Math.max(0, c - n); i <= Math.min(this.tas.length - 1, c + n); i++) this.tas[i] = Math.max(0, this.tas[i] + signe * 2.1);
  };
  Scene.prototype.poser = function (f) {
    // Sur une pente trop raide, la feuille glisse vers le creux.
    for (var k = 0; k < 14; k++) {
      var c = this.colonne(f.x), ici = this.tas[c], g = this.tas[Math.max(0, c - 3)], d = this.tas[Math.min(this.tas.length - 1, c + 3)];
      if (ici > this.max * 1.7 && this.toit || ici - Math.min(g, d) > 4) f.x += (g < d ? -1 : 1) * PAS * 2; else break;
    }
    f.x = borne(f.x, this.g + 3, this.d - 3);
    f.y = this.surface(f.x) - 1.5; f.vx = f.vy = 0; f.posee = true;
    this.epaisseur(f, 1);
  };
  Scene.prototype.lever = function (f) {
    f.posee = false; this.epaisseur(f, -1);
    // Celles du dessus n'ont plus d'appui : elles redescendent.
    for (var i = 0; i < this.feuilles.length; i++) {
      var o = this.feuilles[i];
      if (o.posee && Math.abs(o.x - f.x) < 9 && o.y < this.surface(o.x) - 4) { o.posee = false; this.epaisseur(o, -1); }
    }
  };

  /* ---------------- Une image ---------------- */
  Scene.prototype.avancerNeige = function (dt) {
    var i, b, tas = this.tas, n = tas.length, bouge = false;
    // La neige qui tombe comble doucement ce qu'on a enlevé.
    var manque = 0;
    for (i = 0; i < n; i += 4) manque += Math.max(0, this.but[i] - tas[i]);
    manque = manque * 4 / n;
    if (manque > .35) {
      bouge = true;
      if (this.flocons.length < this.l / 16 && Math.random() < .3 * dt * Math.min(1, this.l / 700)) {
        // Elle vise surtout les endroits dégagés.
        var ci = Math.floor(hasard(0, n)), cj = Math.floor(hasard(0, n));
        if (this.but[cj] - tas[cj] > this.but[ci] - tas[ci]) ci = cj;
        this.flocons.push({ x: this.g + ci * PAS, y: this.toit ? hasard(36, 54) : hasard(this.haut * .35, this.haut * .6), r: hasard(1, 2.2), v: hasard(.4, .8), t: hasard(0, 99), a: 0 });
      }
    }
    for (i = this.flocons.length - 1; i >= 0; i--) {
      var f = this.flocons[i]; bouge = true;
      f.t += dt; f.a = Math.min(.9, f.a + .03 * dt); f.y += f.v * dt; f.x += Math.sin(f.t * .04) * .25 * dt;
      if (f.y >= this.surface(f.x)) { if (this.dedans(f.x)) this.deposer(f.x, 14, true); this.flocons.splice(i, 1); }
    }
    for (i = this.eclats.length - 1; i >= 0; i--) {
      var e = this.eclats[i]; bouge = true;
      e.vy += .16 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
      if (this.dedans(e.x) && e.y >= this.surface(e.x) && e.vy > 0) { this.deposer(e.x, e.masse, false); this.eclats.splice(i, 1); }
      else if (e.y > this.H + 5 || e.x < -5 || e.x > this.L + 5) this.eclats.splice(i, 1);
    }
    for (i = this.boules.length - 1; i >= 0; i--) {
      b = this.boules[i];
      if (!this.toit) {                                // au fond d'une case, les bords arrêtent la boule
        if (b.x < this.g + b.r) { b.x = this.g + b.r; b.vx = Math.abs(b.vx) * .4; }
        if (b.x > this.d - b.r) { b.x = this.d - b.r; b.vx = -Math.abs(b.vx) * .4; }
      }
      b.x += b.vx * dt; b.ang += b.vx * dt / b.r;
      if (!b.tombe && !this.dedans(b.x)) { b.tombe = true; b.pose = false; b.vx = borne(b.vx, -2.2, 2.2) + (b.x < this.g ? -.5 : .5); }
      if (b.tombe) {
        b.vy += GRAVITE * dt; b.y += b.vy * dt; bouge = true;
        if (b.y > this.haut + this.bas * .3) b.alpha -= .09 * dt;
        if (b.alpha <= 0 || b.y > this.H + b.r) this.boules.splice(i, 1);
        continue;
      }
      var sol = this.surface(b.x) - b.r + Math.min(3, b.r * .25);
      if (!b.pose) {
        b.vy += GRAVITE * dt; b.y += b.vy * dt; bouge = true;
        if (b.y >= sol && b.vy > 0) {
          if (b.vy > 2) for (var k = 0; k < 5; k++) this.poudre(b.x + hasard(-b.r, b.r), sol + b.r - 3, hasard(-1.5, 1.5), hasard(-1.6, -.5), 0);
          b.pose = true; b.vy = 0; b.y = sol;
        }
      } else {
        b.y += (sol - b.y) * Math.min(1, .4 * dt);
        b.vx *= Math.pow(.955, dt);
        if (Math.abs(b.vx) < .05) b.vx = 0; else {
          bouge = true;
          // En roulant, elle ramasse la neige de son passage.
          var c = this.colonne(b.x), pris = 0, lg = Math.max(1, Math.round(b.r * .4 / PAS));
          if (b.r < this.rayonMax) for (var j = Math.max(0, c - lg); j <= Math.min(n - 1, c + lg); j++) { var q = Math.max(0, (tas[j] - 2) * .12 * dt); tas[j] -= q; pris += q * PAS; }
          this.grossir(b, pris);
        }
      }
    }
    // Deux boules ne se traversent pas.
    for (i = 0; i < this.boules.length; i++) for (var m = i + 1; m < this.boules.length; m++) {
      var p = this.boules[i], o = this.boules[m];
      if (p.tombe || o.tombe) continue;
      var ec = o.x - p.x, chevauche = p.r + o.r - Math.abs(ec);
      if (chevauche <= 0 || Math.abs(o.y - p.y) > p.r + o.r) continue;
      var s = ec < 0 ? -1 : 1, v = (p.vx + o.vx) / 2, diff = (p.vx - o.vx) * .4;
      p.x -= s * chevauche / 2; o.x += s * chevauche / 2;
      p.vx = v - diff; o.vx = v + diff; bouge = true;
    }
    // Les bords trop raides s'affaissent.
    for (i = 1; i < n; i++) {
      var pente = tas[i] - tas[i - 1], trop = Math.abs(pente) - 2.6;
      if (trop > 0) { var dep = trop * .25 * (pente > 0 ? 1 : -1); tas[i] -= dep; tas[i - 1] += dep; if (trop > .2) bouge = true; }
    }
    return bouge;
  };

  Scene.prototype.deposer = function (x, masse, borner) {
    var c = this.colonne(x);
    for (var i = -3; i <= 3; i++) {
      var j = c + i; if (j < 0 || j >= this.tas.length) continue;
      var h = this.tas[j] + masse * (4 - Math.abs(i)) / 16 / PAS;
      this.tas[j] = Math.max(this.tas[j], Math.min(h, borner ? this.but[j] : this.max * 1.5));
    }
  };

  Scene.prototype.avancerFeuilles = function (dt) {
    var bouge = false;
    for (var i = 0; i < this.feuilles.length; i++) {
      var f = this.feuilles[i];
      if (f.posee) continue;
      bouge = true; f.t += dt;
      if (!f.finie) f.alpha = Math.min(1, f.alpha + .03 * dt);
      f.vx += Math.sin(f.t * .07) * .05 * dt;
      f.vx *= Math.pow(.965, dt);
      f.vy = Math.min(f.vy + .085 * dt, 1.5 + .5 * Math.sin(f.t * .09));
      f.x += f.vx * dt; f.y += f.vy * dt; f.ang += f.vang * dt;
      if (!this.toit && (f.x < 4 || f.x > this.L - 4)) { f.x = borne(f.x, 4, this.L - 4); f.vx *= -.4; }
      if (this.dedans(f.x) && !f.finie) { if (f.vy > 0 && f.y >= this.surface(f.x) - 1.5) this.poser(f); }
      else if (f.y > this.haut) f.finie = true;
      if (f.finie) {
        f.alpha -= .035 * dt;
        if (f.alpha <= 0 || f.y > this.H + 10) this.feuilles[i] = this.feuille();   // une autre tombe à sa place
      }
    }
    return bouge;
  };

  /* ---------------- Dessin ---------------- */
  Scene.prototype.dessiner = function () {
    if (!this.tas) return;                             // case encore cachée (le compteur attend ses chiffres)
    var c = this.ctx; c.clearRect(0, 0, this.L, this.H);
    if (saison === 'hiver') this.dessinerNeige(c, jour()); else for (var i = 0; i < this.feuilles.length; i++) dessinerFeuille(c, this.feuilles[i]);
  };

  Scene.prototype.dessinerNeige = function (c, clair) {
    var i, n = this.tas.length, sol = this.haut, self = this;
    var g = c.createLinearGradient(0, sol - this.max * 1.2, 0, sol + 4);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.55, clair ? '#eaf1f8' : '#e3ebf4'); g.addColorStop(1, clair ? '#b9c9da' : '#a9b8c9');
    function crete(depart) {
      for (var k = 0; k < n; k++) {
        var x = Math.min(self.g + k * PAS, self.d), y = sol - self.tas[k];
        if (!k && depart) c.moveTo(x, y); else c.lineTo(x, y);
      }
    }
    c.fillStyle = g;
    c.beginPath(); c.moveTo(this.g, sol); crete(false); c.lineTo(this.d, sol);
    // Sur un toit, la neige déborde un peu du bord, en petites vagues.
    if (this.toit) for (i = n - 1; i >= 0; i--) c.lineTo(Math.min(this.g + i * PAS, this.d), sol + Math.min(3.5, this.tas[i] * .3) * (.6 + .4 * Math.sin(i * .37)));
    c.closePath(); c.fill();
    // Un filet d'ombre détache la neige du papier clair ; de nuit, un filet de lune.
    c.lineWidth = 1; c.strokeStyle = clair ? 'rgba(92,116,142,.55)' : 'rgba(255,255,255,.8)';
    c.beginPath(); crete(true); c.stroke();
    for (i = 0; i < this.boules.length; i++) {
      var b = this.boules[i];
      c.save(); c.globalAlpha = Math.max(0, b.alpha); c.translate(b.x, b.y);
      var o = c.createRadialGradient(-b.r * .35, -b.r * .4, b.r * .1, 0, 0, b.r);
      o.addColorStop(0, '#ffffff'); o.addColorStop(.6, '#e6edf5'); o.addColorStop(1, clair ? '#93a9c0' : '#9fb1c5');
      c.fillStyle = o; c.beginPath(); c.arc(0, 0, b.r, 0, 6.29); c.fill();
      // Quelques creux qui tournent avec elle : on la voit rouler.
      c.rotate(b.ang + b.grain); c.fillStyle = 'rgba(120,142,168,.38)';
      for (var k = 0; k < 4; k++) { c.beginPath(); c.arc(Math.cos(k * 1.9) * b.r * .58, Math.sin(k * 1.9) * b.r * .58, b.r * (.1 + .035 * k), 0, 6.29); c.fill(); }
      c.restore();
    }
    c.fillStyle = clair ? '#8c9aa8' : '#eef3f9';
    this.flocons.forEach(function (f) { c.globalAlpha = f.a; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.29); c.fill(); });
    c.globalAlpha = .9;
    this.eclats.forEach(function (e) { c.beginPath(); c.arc(e.x, e.y, e.r, 0, 6.29); c.fill(); });
    c.globalAlpha = 1;
  };

  // Trois silhouettes, dessinées pour une demi-longueur de 1 : hêtre, chêne, érable.
  var FORMES = [
    new Path2D('M-1 0Q-.3-.72 1 0Q-.3 .72-1 0Z'),
    new Path2D('M-1 0Q-.8-.3-.55-.22Q-.45-.6-.15-.36Q.05-.7 .3-.36Q.6-.5 .65-.2Q1-.15 1 0Q1 .15 .65 .2Q.6 .5 .3 .36Q.05 .7-.15 .36Q-.45 .6-.55 .22Q-.8 .3-1 0Z'),
    new Path2D('M-.8 0L-.6-.4L-.75-.8L-.25-.62L0-1L.2-.5L.62-.62L.5-.28L1 0L.5 .28L.62 .62L.2 .5L0 1L-.25 .62L-.75 .8L-.6 .4Z')
  ];
  function dessinerFeuille(c, f) {
    c.save(); c.globalAlpha = Math.max(0, f.alpha); c.translate(f.x, f.y); c.rotate(f.ang);
    c.scale(f.taille, f.taille * (f.posee ? f.plat : .4 + .6 * Math.abs(Math.sin(f.t * .06))));
    c.fillStyle = f.coul; c.fill(FORMES[f.forme]);
    c.strokeStyle = 'rgba(45,25,10,.5)'; c.lineWidth = .11; c.stroke(FORMES[f.forme]);
    c.beginPath(); c.moveTo(-1.35, 0); c.lineTo(.75, 0); c.stroke();
    c.restore();
  }

  /* ---------------- Marche et arrêt ---------------- */
  Scene.prototype.reveiller = function () {
    if (this.tourne || !this.tas || !this.visible || document.hidden) return;
    this.tourne = true; this.dernier = 0; this.calme = 0;
    var self = this;
    requestAnimationFrame(function image(t) {
      if (!self.visible || document.hidden) { self.tourne = false; return; }
      var dt = self.dernier ? Math.min(2.5, (t - self.dernier) / 16.67) : 1;
      self.dernier = t;
      var bouge = saison === 'hiver' ? self.avancerNeige(dt) : self.avancerFeuilles(dt);
      self.dessiner();
      self.calme = bouge ? 0 : self.calme + 1;
      if (self.calme > 30) { self.tourne = false; return; }     // tout est posé : on dort
      requestAnimationFrame(image);
    });
  };

  document.querySelectorAll('[data-saison-jeu]').forEach(function (b) { scenes.push(new Scene(b)); });
  if (!scenes.length) return;

  var vue = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      scenes.forEach(function (s) { if (s.boite === e.target) { s.visible = e.isIntersecting; s.reveiller(); } });
    });
  }, { rootMargin: '80px' });
  var taille = new ResizeObserver(function () { scenes.forEach(function (s) { s.mesurer(); s.reveiller(); }); });
  scenes.forEach(function (s) { vue.observe(s.boite); taille.observe(s.boite); });

  function geste(x, y) { scenes.forEach(function (s) { if (s.visible && s.tas) s.passer(x, y); }); }
  window.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') geste(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) geste(t.clientX, t.clientY); }, { passive: true });
  document.addEventListener('visibilitychange', function () { scenes.forEach(function (s) { s.reveiller(); }); });
  // Changement jour / nuit : la neige change de teinte même endormie.
  new MutationObserver(function () { scenes.forEach(function (s) { s.dessiner(); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.B88SaisonJeu = scenes;
})();
