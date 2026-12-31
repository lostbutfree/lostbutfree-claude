/* Lecteur radio : un simple <audio>, avec les commandes sur l'écran verrouillé
   (Media Session). Aucun service extérieur : le téléphone parle directement au
   serveur de la radio choisie.

   Une station : { n: nom, u: flux, u2: autre adresse, c: codec, d: débit kb/s,
                   g: styles (lettres), v: ville, l: flux léger, ld: son débit }
   Mode Éco (Lecteur.eco) : on joue le flux léger quand il existe.
   Un flux http:// ne peut pas jouer dans une page https : il passe par notre
   relais (relais/worker.js).

   Sur le téléphone, Android ne laisse vivre la page en arrière-plan que tant que
   la notification du lecteur est là, et le navigateur la retire une demi-seconde
   après la fin d'un flux. Pendant une connexion ou une coupure de réseau, une
   piste muette (silence.mp3) joue donc à la place de la radio et garde la notification. */
(function () {
  'use strict';

  var audio = new Audio();
  audio.preload = 'none';

  // Le son sort au volume choisi, multiplié par le fondu de la minuterie. Au
  // carré : l'oreille entend alors le milieu du curseur comme « moitié moins fort ».
  // Sur iPhone, une page n'a pas le droit de régler le son : volumeReglable = false.
  var volume = 1, fondu = 1;
  audio.volume = .5;
  var volumeReglable = audio.volume === .5;
  function doser() { audio.volume = volume * volume * fondu; }
  doser();

  var RELAIS = 'https://lbf-radio.lostbutfree.workers.dev/?u=';
  function adresse(u) { return /^http:/.test(u) ? RELAIS + encodeURIComponent(u) : u; }

  var station = null, file = [], eco = false, dejaJoue = false;
  var voulu = false;            // l'utilisateur veut du son (≠ le son sort)
  var coupee = false;           // le téléphone a pris le son
  var essais = 0, minuteur = null, garde = null, autre = false;
  var abonnes = [], secours = null;
  var ATTENTES = [1, 3, 6, 12, 20, 30, 45, 60]; // secondes entre deux reprises : environ 3 min

  var silence = new Audio('silence.mp3'), tenir = false;
  silence.preload = 'none'; silence.loop = true;   // chargé à la première écoute, pas à l'ouverture
  function tenirNotif(oui) {
    tenir = oui;
    if (oui) silence.preload = 'auto';
    if (!oui) silence.pause();
    else if (silence.paused) { var p = silence.play(); if (p) p.catch(function () {}); }
  }

  function dire(etat) { abonnes.forEach(function (f) { f(etat, station); }); }
  function oublier() { clearTimeout(minuteur); clearTimeout(garde); minuteur = garde = null; }

  function brancher() {
    oublier();
    tenirNotif(true);
    // Toujours rouvrir le flux : après une pause, on reprend le direct et non la vieille mémoire tampon.
    var leger = eco && station.l;
    audio.src = adresse(autre ? (leger ? station.u : station.u2 || station.u) : (leger || station.u));
    dire('connexion');
    garde = setTimeout(rebrancher, 20000);
    var p = audio.play();
    if (p) p.catch(function (e) {
      // Lecture refusée par le navigateur (pas de geste) : inutile d'insister
      if (e.name === 'NotAllowedError') { arreter(); dire('pause'); }
    });
  }

  // Coupure (tunnel, réseau perdu, serveur qui lâche) : on réessaie, de plus en plus espacé.
  function rebrancher() {
    if (!voulu || minuteur) return;
    clearTimeout(garde);
    // Jamais entendue : trois essais suffisent. Coupée en route : on insiste plus longtemps.
    if (essais >= (dejaJoue ? ATTENTES.length : 3)) { arreter(); dire('echec'); return; }
    autre = !autre;
    tenirNotif(true);
    dire('reprise');
    minuteur = setTimeout(function () { minuteur = null; brancher(); }, ATTENTES[essais++] * 1000);
  }

  function arreter() {
    voulu = false; coupee = false; oublier();
    audio.pause(); tenirNotif(false);
    etatSysteme();
  }

  /* Une autre appli (appel, vidéo) a pris le son : le navigateur a mis la page en
     pause sans passer par nos boutons. Même chose pour un casque débranché : pas
     question alors de relancer nous-mêmes, le son sortirait du haut-parleur. La
     notification reste, et la radio repart quand le téléphone rend le son. */
  function interrompre() {
    voulu = false; coupee = true; oublier(); tenir = false;
    etatSysteme(); dire('coupee');
  }
  function rendu() { if (coupee) jouer(); }

  function etatSysteme() {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = voulu ? 'playing' : 'paused';
  }

  function jouer(s, liste) {
    if (!s && !dejaJoue) s = station;   // station préparée, jamais jouée : la notification n'a pas encore son nom
    if (s) {
      station = s; autre = false; dejaJoue = false;
      if (liste) file = liste.slice();
      if ('mediaSession' in navigator && window.MediaMetadata) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: s.n, artist: s.v || 'Radio', album: 'Lost in Waves',
          artwork: [192, 512].map(function (t) {
            return { src: new URL('icone-' + t + '.png', location.href).href, sizes: t + 'x' + t, type: 'image/png' };
          })
        });
      }
    }
    if (!station) return;
    voulu = true; coupee = false; essais = 0;
    etatSysteme();
    brancher();
  }
  function pause() { arreter(); dire('pause'); }
  function voisine(pas) {
    if (!station) return;
    if (file.length < 2 && secours) { secours(); return; }   // rien à côté : la page en choisit une autre
    if (!file.length) return;
    var i = file.findIndex(function (x) { return x.u === station.u; });
    jouer(file[i < 0 ? 0 : (i + pas + file.length) % file.length]);
  }

  audio.addEventListener('playing', function () { if (!voulu) return; oublier(); tenirNotif(false); essais = 0; dejaJoue = true; dire('lecture'); });
  audio.addEventListener('waiting', function () {
    if (!voulu || minuteur) return;
    dire('connexion');
    clearTimeout(garde); garde = setTimeout(rebrancher, 15000);
  });
  audio.addEventListener('error', rebrancher);
  audio.addEventListener('ended', rebrancher);   // une radio ne finit pas : c'est une coupure
  // Pause que nous n'avons pas demandée. « paused » écarte une vieille pause, annoncée après la relance.
  audio.addEventListener('pause', function () {
    if (voulu && !minuteur && audio.paused && !audio.ended && !audio.error) interrompre();
  });
  silence.addEventListener('pause', function () { if (voulu && tenir && silence.paused) { audio.pause(); interrompre(); } });
  audio.addEventListener('play', rendu);
  silence.addEventListener('play', rendu);
  window.addEventListener('online', function () {
    if (voulu && minuteur) { oublier(); essais = 0; brancher(); }
  });

  if ('mediaSession' in navigator) {
    [['play', function () { jouer(); }], ['pause', pause], ['stop', pause],
     ['previoustrack', function () { voisine(-1); }], ['nexttrack', function () { voisine(1); }]]
      .forEach(function (a) { try { navigator.mediaSession.setActionHandler(a[0], a[1]); } catch (e) {} });
  }

  window.Lecteur = {
    jouer: jouer, pause: pause, voisine: voisine,
    preparer: function (s, liste) { station = s; file = liste || [s]; dire('pause'); },
    basculer: function () { if (voulu) pause(); else jouer(); },
    suivre: function (f) { abonnes.push(f); },
    set secours(f) { secours = f; },
    get station() { return station; },
    volumeReglable: volumeReglable,
    get volume() { return volume; },
    set volume(v) { volume = Math.min(1, Math.max(0, v)); doser(); },
    set fondu(v) { fondu = v; doser(); },
    debit: function (s) { return eco && s.l ? s.ld : s.d; },
    get eco() { return eco; },
    set eco(v) { eco = v; if (voulu && station.l) jouer(); else if (station) dire(voulu ? 'lecture' : 'pause'); },
    get actif() { return voulu; }
  };
})();
