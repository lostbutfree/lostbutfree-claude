/*
 * Visite guidée de Lost but Free.
 *
 * Une seule visite, courte, sur le hub : elle montre où se trouve chaque
 * chose, sans promener le visiteur de page en page (choix de Tito, 23/12/2026).
 * Demandée depuis une autre page (par Niamh), elle ramène au hub.
 *
 * Pour la modifier : le tableau « etapes » ci-dessous, rien d'autre. Une
 * étape dont la cible n'existe pas (ou n'est pas visible) est sautée.
 */

(function () {
  'use strict';

  if (window.B88Tour) return;
  // Page affichée dans l'Atelier de Niamh : pas de visite guidée.
  if (new URLSearchParams(location.search).get('atelier') === '1' && window.parent !== window) return;

  var PARAM_RELANCE = new URLSearchParams(location.search).get('visite');
  // Chemin relatif vers la racine du site (utile depuis peche/)
  var RACINE = (window.B88 && window.B88.racine) || '';

  var SUR_LE_HUB = !!document.querySelector('.hub-hero');

  var etapes = !SUR_LE_HUB ? [] : [
    {
      target: '.hub-hero',
      title: 'Bienvenue',
      text: 'Lost but Free, c’est une vie sur la route, à vélo et sous la tente. Le voyage, les gens et les outils sont réunis ici. Je te montre où tout se trouve.'
    },
    {
      target: '.hub-eco-grille',
      title: 'Quatre portes',
      text: 'Bivouac88 pour suivre le voyage. Lost in Waves pour les radios du monde. Lost in Frames pour tes films et séries. Lost in Sauce pour cuisiner au réchaud. Lost & Found pour discuter.'
    },
    {
      target: '.hub-direct',
      title: 'Où en est le voyage',
      text: 'D’abord le compte à rebours. Une fois en route, les étapes et les kilomètres se mettent à jour tout seuls.'
    },
    {
      target: '.hub-cards',
      title: 'Bivouac88',
      text: 'Le tour d’Europe à vélo : le voyage d’un coup d’œil, les étapes une par une, et le journal de bord. Une fois dedans, son menu ouvre aussi les stats, la météo-pêche et les spots. Les prochaines étapes restent secrètes.'
    },
    {
      target: '#salon',
      title: 'Le salon',
      text: 'La même conversation que sur Discord. Tout le monde peut lire. Pour écrire, il faut un compte.'
    },
    {
      target: '#mon-espace',
      title: 'Mon espace',
      text: 'Un seul compte pour les quatre : ton pseudo, ton avatar, tes spots, tes prises, tes films et tes radios. Gratuit, jamais obligatoire. Il est aussi en haut de chaque page.'
    },
    {
      target: '.hub-nav-actions',
      title: 'En haut de la page',
      text: 'Mon espace, les réglages et les couleurs, de jour ou de nuit. Chaque espace a ses propres onglets une fois ouvert. Bonne balade !'
    }
  ];

  var index = 0;
  var actif = false;
  var overlay = null;
  var carte = null;
  var cibles = [];
  var observateur = null;
  var attente = null;

  // État partagé avec scene-reader.js.
  // Il reste disponible même si le moteur de scènes se charge plus tard.
  var etatVisite = window.B88TourState = {
    active: false,
    step: null,
    generation: 0
  };

  function publierEtatVisite(step) {
    etatVisite.active = actif;
    etatVisite.step = step || null;
    etatVisite.generation++;

    if (step) {
      document.dispatchEvent(new CustomEvent(step));

      // Signal générique pour Niamh automatique (scene-reader.js) : elle
      // se place seule près des blocs présentés quand aucune scène
      // enregistrée n'écoute « step ».
      // Gardé dans l'état : si Niamh se charge après le début de la
      // visite, scene-reader.js rejoue ce signal.
      etatVisite.detail = {
        nom: step,
        index: index,
        total: etapes.length,
        cibles: cibles.slice(),
        carte: carte
      };

      document.dispatchEvent(new CustomEvent('b88:visite-etape', {
        detail: etatVisite.detail
      }));
    }
  }

  // Attend que le défilement soit réellement terminé avant
  // de déclencher la pose de Niamh.
  function attendreFinDefilement(generation, callback) {
    var dernierScroll = Date.now();
    var termine = false;
    var delai = null;
    var limite = null;

    function nettoyer() {
      clearTimeout(delai);
      clearTimeout(limite);
      window.removeEventListener('scroll', auDefilement);
    }

    function finaliser() {
      if (termine) return;
      termine = true;
      nettoyer();

      if (actif && generation === etatVisite.generation) {
        callback();
      }
    }

    function verifier() {
      if (!actif || generation !== etatVisite.generation) {
        nettoyer();
        return;
      }

      if (Date.now() - dernierScroll >= 140) {
        finaliser();
      } else {
        delai = setTimeout(verifier, 50);
      }
    }

    function auDefilement() {
      dernierScroll = Date.now();
      clearTimeout(delai);
      delai = setTimeout(verifier, 150);
    }

    window.addEventListener('scroll', auDefilement, { passive: true });

    // Sécurité si aucun événement scroll n'est émis.
    delai = setTimeout(verifier, 160);
    limite = setTimeout(finaliser, 2500);
  }

  function injecterStyle() {
    if (document.getElementById('b88-tour-style')) return;

    var style = document.createElement('style');
    style.id = 'b88-tour-style';
    style.textContent = `
      /* Le voile n'est jamais posé par-dessus la cible : il est découpé en
         quatre panneaux autour d'elle (haut, bas, gauche, droite). Un
         simple z-index ne suffisait pas, car un parent qui crée un
         contexte d'empilement (transform, filter, position) enferme la
         cible sous le voile : les zones encadrées restaient sombres. */
      .b88-tour-overlay {
        position: fixed;
        inset: 0;
        z-index: 10000;
        pointer-events: none;
      }
      .b88-tour-panneau {
        position: fixed;
        background: rgba(0,0,0,.72);
      }
      .b88-tour-highlight {
        outline: 3px solid #e58e26 !important;
        outline-offset: 4px;
        border-radius: 5px;
        box-shadow: 0 0 25px rgba(229,142,38,.5) !important;
      }
      .b88-tour-card {
        position: fixed;
        z-index: 10003;
        left: 50%;
        bottom: 25px;
        transform: translateX(-50%);
        width: min(520px, calc(100vw - 30px));
        max-height: calc(100vh - 50px);
        max-height: calc(100svh - 50px);
        overflow-y: auto;
        padding: 22px;
        border: 1px solid var(--or-trait, rgba(217,166,90,.4));
        border-radius: 10px;
        background: linear-gradient(180deg, color-mix(in srgb, var(--lbf-or, #d9a65a) 9%, var(--carte, #1b1612)), var(--carte, #1b1612));
        color: var(--papier, #f2ebd9);
        box-shadow: 0 18px 50px rgba(0,0,0,.6);
        font-family: 'Fraunces', Georgia, serif;
        pointer-events: auto;
      }
      .b88-tour-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .b88-tour-label {
        color: var(--lbf-or, #d9a65a);
        font: 600 12px/1.4 'Cinzel', Georgia, serif;
        letter-spacing: .14em;
      }
      .b88-tour-close {
        border: 0;
        background: transparent;
        color: inherit;
        width: 44px;
        height: 44px;
        margin: -12px -12px -12px 0;
        font-size: 26px;
        cursor: pointer;
      }
      .b88-tour-counter {
        margin: 0 auto 0 12px;
        color: var(--discret, #a89c86);
        font-size: 14px;
      }
      .b88-tour-title {
        margin: 10px 0 6px;
        color: inherit;
        font-size: 24px;
        font-weight: 600;
      }
      .b88-tour-description {
        margin: 0;
        color: var(--papier-doux, #ded2bd);
        font-size: 16px;
        line-height: 1.5;
      }
      .b88-tour-controls {
        margin-top: 22px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }
      .b88-tour-controls > div {
        display: flex;
        gap: 8px;
      }
      /* Couleurs et relief : boutons.css */
      .b88-tour-controls button {
        min-height: 44px;
        padding: 9px 16px;
        border-radius: 7px;
        font: 600 15px/1.2 'Fraunces', Georgia, serif;
        cursor: pointer;
      }
      .b88-tour-controls button:disabled {
        opacity: .35;
        cursor: default;
      }
      @media (max-width: 480px) {
        .b88-tour-card {
          bottom: 12px;
          padding: 17px;
        }
        .b88-tour-controls {
          align-items: flex-end;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function poser(element, gauche, haut, largeur, hauteur) {
    element.style.left = Math.max(0, gauche) + 'px';
    element.style.top = Math.max(0, haut) + 'px';
    element.style.width = Math.max(0, largeur) + 'px';
    element.style.height = Math.max(0, hauteur) + 'px';
  }

  // Replace les quatre panneaux du voile autour des cibles de l'étape.
  // Rien n'est jamais dessiné par-dessus elles : elles restent nettes.
  function majTrou() {
    if (!overlay) return;

    var p = overlay.children;
    var L = window.innerWidth;
    var H = window.innerHeight;
    var trou = null;

    cibles.forEach(function (element) {
      var b = element.getBoundingClientRect();
      if (!b.width || !b.height) return;

      if (!trou) {
        trou = { haut: b.top, gauche: b.left, droite: b.right, bas: b.bottom };
      } else {
        trou.haut = Math.min(trou.haut, b.top);
        trou.gauche = Math.min(trou.gauche, b.left);
        trou.droite = Math.max(trou.droite, b.right);
        trou.bas = Math.max(trou.bas, b.bottom);
      }
    });

    if (!trou) {
      // Étape sans cible : le voile couvre tout l'écran.
      poser(p[0], 0, 0, L, H);
      poser(p[1], 0, 0, 0, 0);
      poser(p[2], 0, 0, 0, 0);
      poser(p[3], 0, 0, 0, 0);
      return;
    }

    // Marge : le contour fait 3 px avec 4 px de décalage.
    var m = 9;
    var haut = Math.max(0, trou.haut - m);
    var bas = Math.min(H, trou.bas + m);
    var gauche = Math.max(0, trou.gauche - m);
    var droite = Math.min(L, trou.droite + m);

    poser(p[0], 0, 0, L, haut);                        // au-dessus
    poser(p[1], 0, bas, L, H - bas);                   // en dessous
    poser(p[2], 0, haut, gauche, bas - haut);          // à gauche
    poser(p[3], droite, haut, L - droite, bas - haut); // à droite
  }

  var trouDemande = false;

  function replacerTrou() {
    if (!actif || trouDemande) return;
    trouDemande = true;
    requestAnimationFrame(function () {
      trouDemande = false;
      majTrou();
    });
  }

  function nettoyerCibles() {
    cibles.forEach(function (element) {
      element.classList.remove('b88-tour-highlight');
    });
    cibles = [];
  }

  function terminer() {
    actif = false;

    // Invalide tous les déclenchements différés d'une ancienne étape.
    publierEtatVisite(null);

    // Informe scene-reader.js que la visite est terminée.
    document.dispatchEvent(new CustomEvent('b88:tour-end'));
    document.removeEventListener('keydown', toucheClavier);
    window.removeEventListener('scroll', replacerTrou);
    window.removeEventListener('resize', replacerTrou);

    if (observateur) {
      observateur.disconnect();
      observateur = null;
    }

    if (attente) {
      clearTimeout(attente);
      attente = null;
    }

    nettoyerCibles();

    if (overlay) {
      overlay.remove();
      overlay = null;
    }

    if (carte) {
      carte.remove();
      carte = null;
    }
  }

  function creerPanneau() {
    overlay = document.createElement('div');
    overlay.className = 'b88-tour-overlay';

    // Quatre panneaux : haut, bas, gauche, droite. Le trou entre eux
    // laisse la zone mise en avant en pleine lumière.
    for (var n = 0; n < 4; n++) {
      var panneau = document.createElement('div');
      panneau.className = 'b88-tour-panneau';
      overlay.appendChild(panneau);
    }

    carte = document.createElement('div');
    carte.className = 'b88-tour-card';
    carte.setAttribute('role', 'dialog');
    carte.setAttribute('aria-modal', 'true');
    carte.setAttribute('aria-label', 'Visite guidée');

    carte.innerHTML = `
      <div class="b88-tour-top">
        <span class="b88-tour-label">Visite guidée</span>
        <span class="b88-tour-counter"></span>
        <button class="b88-tour-close" type="button"
                aria-label="Quitter la visite">×</button>
      </div>
      <h3 class="b88-tour-title"></h3>
      <p class="b88-tour-description"></p>
      <div class="b88-tour-controls">
        <button class="b88-tour-skip" type="button">Quitter</button>
        <div>
          <button class="b88-tour-previous" type="button">Retour</button>
          <button class="b88-tour-next" type="button">Suivant</button>
        </div>
      </div>
    `;

// Posés sur <body> et non dans <main> : à l'intérieur de la page, un
    // bloc mis en avant peut passer devant la carte de la visite et rendre
    // le bouton « Suivant » impossible à toucher (vu sur petit écran).
    document.body.appendChild(overlay);
    document.body.appendChild(carte);

    carte.querySelector('.b88-tour-close')
      .addEventListener('click', function () {
        terminer();
      });

    carte.querySelector('.b88-tour-skip')
      .addEventListener('click', function () {
        terminer();
      });

    carte.querySelector('.b88-tour-previous')
      .addEventListener('click', precedent);

    carte.querySelector('.b88-tour-next')
      .addEventListener('click', suivant);

    document.addEventListener('keydown', toucheClavier);
  }

  function toucheClavier(event) {
    if (!actif) return;

    if (event.key === 'Escape') {
      document.removeEventListener('keydown', toucheClavier);
      terminer();
    }
  }

  function trouverCibles(etape) {
    var selecteurs = etape.targets || (etape.target ? [etape.target] : []);

    return selecteurs.map(function (selecteur) {
      return document.querySelector(selecteur);
    }).filter(function (element) {
      if (!element) return false;

      var style = getComputedStyle(element);
      return style.display !== 'none' &&
             style.visibility !== 'hidden' &&
             element.getBoundingClientRect().width > 0;
    });
  }

  // Amène le bloc présenté dans la place libre au-dessus de la carte de la
  // visite ; s'il est plus haut que cette place, on montre son début.
  function amenerCible() {
    var haut = 0;
    if (cibles.length) {
      var b = cibles[0].getBoundingClientRect();
      var libre = carte.getBoundingClientRect().top - 24;
      haut = window.scrollY + b.top - Math.max(16, (libre - b.height) / 2);
    }
    var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, haut), behavior: calme ? 'auto' : 'smooth' });
  }

  function afficherEtape() {
    if (!actif || !carte) return;

    // Invalide le déclenchement éventuel de l'étape précédente.
    publierEtatVisite(null);
    var generation = etatVisite.generation;

    nettoyerCibles();

    var etape = etapes[index];

    if (!etape) {
      terminer();   // tout a été sauté (page pas encore prête)
      return;
    }

    var trouvees = trouverCibles(etape);

    // Une étape avec cible est ignorée si son élément n'existe pas
    // ou n'est pas visible.
    if ((etape.target || etape.targets) && !trouvees.length) {
      index++;
      afficherEtape();
      return;
    }

    cibles = trouvees;

    cibles.forEach(function (element) {
      element.classList.add('b88-tour-highlight');
    });

    carte.querySelector('.b88-tour-counter').textContent =
      rang(index) + ' / ' + rang(etapes.length - 1);

    carte.querySelector('.b88-tour-title').textContent = etape.title;
    carte.querySelector('.b88-tour-description').textContent = etape.text;

    carte.querySelector('.b88-tour-previous').disabled = index === 0;

    var dernier = prochaineVisible(index) < 0;
    carte.querySelector('.b88-tour-next').textContent = dernier ? 'Terminer' : 'Suivant';
    amenerCible();
    majTrou();

    // La scène de Niamh ne démarre qu'une fois le défilement terminé.
    attendreFinDefilement(generation, function () {
      majTrou();
      publierEtatVisite('b88:' + (index + 1) + 'sur' + etapes.length);
    });
  }

  // Prochaine étape affichable après i (son bloc existe et se voit), ou -1.
  // Un bloc caché (ex. les chiffres du voyage sans réseau) est passé.
  function prochaineVisible(i) {
    for (var j = i + 1; j < etapes.length; j++) {
      var e = etapes[j];
      if (!(e.target || e.targets) || trouverCibles(e).length) return j;
    }
    return -1;
  }

  // Numéro affiché : seules les étapes visibles comptent.
  function rang(i) {
    return etapes.slice(0, i + 1).filter(function (e) { return trouverCibles(e).length; }).length;
  }

  function suivant() {
    if (!actif) return;

    var prochaine = prochaineVisible(index);
    if (prochaine >= 0) {
      index = prochaine;
      afficherEtape();
      return;
    }

    document.removeEventListener('keydown', toucheClavier);
    terminer();

    document.dispatchEvent(new CustomEvent('b88:visite-fin'));
  }

  function precedent() {
    if (!actif || index <= 0) return;
    // Un bloc caché est sauté aussi en revenant en arrière
    do { index--; } while (index > 0 && !trouverCibles(etapes[index]).length);
    afficherEtape();
  }

  // Demandée depuis une autre page : le hub vient d'être chargée et
  // certains blocs (carte, graphiques) n'ont pas encore leur taille. Lancer
  // la visite tout de suite ferait sauter les étapes faute de cible visible.
  function demarrerQuandPret() {
    var premiere = etapes[0];
    var attendCible = !!(premiere && (premiere.target || premiere.targets));

    function essayer(restants) {
      if (!attendCible || restants <= 0 || trouverCibles(premiere).length) {
        demarrer();
        return;
      }
      setTimeout(function () { essayer(restants - 1); }, 250);
    }

    if (document.readyState === 'complete') essayer(16);
    else window.addEventListener('load', function () { essayer(16); }, { once: true });
  }

  function demarrer() {
    if (!SUR_LE_HUB) {
      location.href = RACINE + 'index.html?visite=1';
      return true;
    }

    if (actif) terminer();

    injecterStyle();

    index = 0;
    actif = true;

    // Informe immédiatement scene-reader.js que la visite commence.
    publierEtatVisite(null);
    document.dispatchEvent(new CustomEvent('b88:tour-start'));

    creerPanneau();

    window.addEventListener('scroll', replacerTrou, { passive: true });
    window.addEventListener('resize', replacerTrou);

    afficherEtape();

    return true;
  }

  // Permet à dialogue.js de lancer le moteur canonique de la visite.
  document.addEventListener('b88:start-tour', function () {
    demarrer();
  });
  
function initialiser() {
    if (!SUR_LE_HUB) return;

    // Demandée depuis une autre page : elle démarre toute seule
    if (PARAM_RELANCE === '1') {
      demarrerQuandPret();
      // L'adresse est nettoyée : un rafraîchissement ne relance pas la visite
      try {
        var propre = location.pathname + location.hash;
        history.replaceState(null, '', propre);
      } catch (e) {}
      return;
    }
  }

  window.B88Tour = {
    start: demarrer,
    stop: function () {
      document.removeEventListener('keydown', toucheClavier);
      terminer();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialiser);
  } else {
    initialiser();
  }

})();
