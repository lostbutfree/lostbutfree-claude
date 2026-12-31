import * as THREE from '../lib/three-0.160.0.module.min.js';
import { GLTFLoader } from '../lib/three-GLTFLoader-0.160.0.min.js';
import { DRACOLoader } from '../lib/three-DRACOLoader-0.160.0.min.js';
import { accrocher, EMPLACEMENTS, poserJupe, retirerJupe, JUPES } from './accessoires.js';
import { tenueDemandee } from './saison.js';
import { ajusterCouches } from './garde-robe-couches.js';
import { installerDecor } from './decor3d.js';
import { avancer as avancerRessorts } from './ressorts.js';
import { redresser } from './redresser.js';

const CONFIG = {
  // Niamh seule (maillage, squelette, textures), sans aucune animation.
  modelUrl: new URL('../Assets/Niamh.glb', import.meta.url).href,
  // Liste de ses animations : une par fichier, chargée seulement au moment
  // où elle sert (voir « Animations » plus bas).
  animationsUrl: new URL('../Assets/animations/animations.json', import.meta.url).href,
  heightPx: 45,
  // Nouvelle Niamh (VRM) : hauteur visible et largeur de repère reprises de
  // l'ancienne (mesurées le 2026-12-06 : 275 px, repère 57,5 px).
  // Agrandie à 330 px le 2026-12-06 (Tito : « trop petite pour voir ses
  // yeux et sa bouche ») ; les repères grandissent dans la même proportion.
  // Le 2026-12-06 (15 h), Tito la trouve encore trop discrète sur son
  // portable 15" : sur ordinateur, elle suit maintenant la hauteur de la
  // fenêtre (46 %, entre 330 et 480 px ; ≈ 420 px sur un 15").
  vrmHauteurPx: window.innerWidth < 768 ? 330 : Math.round(Math.min(480, Math.max(330, window.innerHeight * 0.46))),
  get vrmLargeurRepere() { return 57.5 * this.vrmHauteurPx / 275; },
  canvasHeightPx: 220,
  bottomOffsetPx: 6,

  // Zone de clic du personnage
  hitboxWidthPx: 130,
  hitboxHeightPx: 145,
  hitboxOffsetXPx: 0,
  hitboxOffsetYPx: 0,
};

// Sur téléphone, Niamh est réduite : à taille PC (environ 275 px), elle
// couvrait un tiers de l'écran. La zone cliquable suit la même échelle.
const ECHELLE = window.innerWidth < 768 ? 0.6 : 1;
window.characterScale = ECHELLE;
// Hauteur à l'écran à la taille 1 (studio photo)
window.characterHauteurPx = new URLSearchParams(location.search).has('ancienne') ? 270 : CONFIG.vrmHauteurPx;

// --- Canvas pleine page ---
const container = document.createElement('div');
container.id = 'b88-character';
Object.assign(container.style, {
  position: 'fixed',
  // inset seul (pas 100vh) : dans Instagram ou Safari, 100vh compte aussi
  // la place des barres du navigateur et ses pieds passeraient dessous.
  inset: '0',
  pointerEvents: 'none',
  zIndex: '9999',
});
document.body.appendChild(container);

const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true,
});

// La nouvelle Niamh (VRM) a beaucoup de petits détails : sur les téléphones
// à écran très dense (×3), on dessine à la vraie densité, sinon elle paraît floue.
const MODE_VRM_RENDU = !new URLSearchParams(window.location.search).has('ancienne');
renderer.setPixelRatio(Math.min(window.devicePixelRatio, MODE_VRM_RENDU && window.innerWidth < 768 ? 3 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);
window.characterCanvas = renderer.domElement; // studio photo : rogné au cadre
// Nouvelle Niamh : invisible tant qu'elle n'est pas habillée et animée
// (sinon on la voit en pose T, en sous-vêtements). Pas de délai de secours :
// tant que sa tenue n'est pas là, elle n'apparaît pas du tout (Tito 31/12).
if (MODE_VRM_RENDU) {
  renderer.domElement.style.opacity = '0';
  renderer.domElement.style.transition = 'opacity 0.6s ease';
}
let apparue = !MODE_VRM_RENDU;
function apparaitre() {
  if (apparue) return;
  apparue = true;
  // Effacée devant une zone à laisser libre : elle le reste. Avant, elle
  // réapparaissait quand même, visible mais sourde aux clics.
  renderer.domElement.style.opacity = canvasCache ? '0' : '1';
  document.dispatchEvent(new CustomEvent('b88:niamh-visible'));
}

Object.assign(renderer.domElement.style, {
  width: '100%',
  height: '100%',
});

// --- Scène et caméra ---

const scene = new THREE.Scene();

// Profondeur : de quoi poser du décor 3D loin derrière elle (decor3d.js).
const camera = new THREE.OrthographicCamera(
  0, 1, 1, 0, -1000, 4000
);

camera.position.set(0, 0, 500);

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2.2));

const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(-200, 400, 300);
scene.add(sun);

// --- Dimensions de l'écran ---

let width = window.innerWidth;
let height = window.innerHeight;

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;

  renderer.setSize(width, height, false);

  camera.left = 0;
  camera.right = width;
  camera.top = height;
  camera.bottom = 0;

  camera.updateProjectionMatrix();
}

resize();
window.addEventListener('resize', resize);

// --- État du personnage ---

let runner = null;
let mixer = null;

const actions = {};
let currentAction = null;

// Position de départ : bas droite
let posX = width - 120;
let posY = CONFIG.bottomOffsetPx;

// Zone cliquable (hitbox) et dernière position connue de la souris —
// déclarées ici, avant la boucle d'animation, car tick() les utilise dès
// son tout premier appel (synchrone, avant le reste du fichier plus bas).
const initialHitbox = window.B88_INITIAL_HITBOX || {};

let currentHitbox = {
  width: Number(initialHitbox.width) > 0
    ? Number(initialHitbox.width) : 140,
  height: Number(initialHitbox.height) > 0
    ? Number(initialHitbox.height) : 145,
  offsetX: Number.isFinite(Number(initialHitbox.offsetX))
    ? Number(initialHitbox.offsetX) : 0,
  offsetY: Number.isFinite(Number(initialHitbox.offsetY))
    ? Number(initialHitbox.offsetY) : 0,
};
let lastMouseX = -Infinity;
let lastMouseY = -Infinity;

// --- Vitesse des animations ---
// Certaines animations ont été exportées avec deux fois plus d'images par
// seconde que les autres : dans le GLB, elles durent deux fois trop
// longtemps et paraissent au ralenti. Repérées en mesurant le lissage des
// clés (2026-11-29). On les rejoue simplement deux fois plus vite.
// Pour corriger une animation : ajuster son chiffre ici (1 = normal).
const VITESSE = {
  'Blow_a_Kiss': 2,
  'Climbing A Rope': 2,
  'Flying Bicycle Kick': 2,
  'Getting Up': 2,
  'Happy.001': 2,
  'Hip Hop Dancing': 2,
  'Hockey Pockey': 2,
  'Loser.': 2,
  'Ninja Idle': 2,
  'Reaching Out': 2,
  'Shuffling': 2,
  'Sitting move legth': 2,
  'Standing': 2,
  'Swimming': 2,
  'Terrified': 2,
  'Thankfull': 2,
};

// --- Animations ---
// Chaque animation est un petit fichier à part dans Assets/animations/,
// listé dans animations.json (nom, fichier, durée). Niamh s'affiche sans
// attendre ; une animation n'est téléchargée que la première fois qu'on la
// demande, puis gardée. Celles de PRECHARGER partent tout de suite, pour
// ne jamais attendre au début ni en marchant.
//
// animations.json et les fichiers ont été tirés de Nouvelle_IA.glb (le
// fichier d'origine, dans l'historique git, commit d84a090) par
// outils/decouper-glb.mjs ; les animations Mixamo ajoutées ensuite, par
// outils/cuire-mixamo.cjs.
const PRECHARGER = ['Standing', 'Angry', 'Running'];

// Pour essayer un FBX Mixamo brut sans le cuire : le déposer dans
// Assets/animations/ et ajouter une ligne ici.
//   fichier : chemin depuis ce dossier js/ (.fbx tel que Mixamo le donne)
//   nom     : le nom utilisé dans les scènes, les humeurs et l'outil admin
//   vitesse : 1 = normal (même principe que VITESSE ci-dessus)
//   boucle  : false = jouée une fois puis figée sur la dernière image
// Sur Mixamo : FBX Binary, Skin « Without Skin », 30 images/s, In Place
// coché pour les marches et courses.
const ANIMATIONS_EN_PLUS = [
  // { fichier: '../Assets/animations/Waving.fbx', nom: 'Salut', boucle: false },
];

// --- Tenues de saison ---
// Niamh est un seul maillage avec une seule texture de couleur (512 x 512,
// Ch34_1001_Diffuse). Une tenue de saison = une copie repeinte de cette
// texture : même modèle, même squelette, mêmes animations, rien d'autre à
// refaire. Laisser une saison vide = le look de base.
//
//   texture : image qui remplace la texture de couleur (même découpage que
//             l'originale, exportée sans la retourner)
//   teinte  : couleur multipliée sur toute la texture, ex. '#ffd8b0'
//             (plus rapide qu'une texture, mais touche aussi la peau)
//   accessoires : objets 3D accrochés à son squelette (fabriqués dans
//             js/accessoires.js), ex. ['bonnet', 'echarpe']
//   jupe    : jupe ou robe fabriquée en code et liée à son squelette
//             (js/accessoires.js, JUPES), ex. 'soiree', ou plusieurs
//             superposées, ex. ['voile_hiver', 'givre']. Sans : la jupe
//             courte d'origine seule.
//   masque  : ce qu'on cache du corps de Niamh sous la robe
//             (Assets/saisons/masque-<nom>.png, outils/masque-jupe.py) :
//             'sans-jupe' (jupe courte d'origine), 'sans-cuisses' (+ haut
//             des cuisses, robe courte), 'sans-jambes' (+ cuisses jusqu'au
//             genou, robe longue). Les jambes ne traversent plus la robe.
//   modele  : un autre fichier .glb complet, seulement si un jour une
//             saison a vraiment besoin d'une autre forme. Il doit garder le
//             squelette mixamorig de Niamh.
const SAISONS = {
  printemps: {
    texture: '../Assets/saisons/printemps.jpg', // feuilles vert pastel, ceinture rose
    accessoires: ['couronne', 'fleur'],
  },
  ete: {
    texture: '../Assets/saisons/ete.jpg', // feuilles vert profond, ceinture rouge
    accessoires: ['chapeau'],
  },
  automne: {
    texture: '../Assets/saisons/automne.jpg', // feuilles rousses, ceinture cuir
    accessoires: ['parapluie'],
  },
  hiver: {
    texture: '../Assets/saisons/hiver.jpg', // feuilles givrées, haut en pull
    accessoires: ['bonnet', 'echarpe'],
    jupe: ['voile_hiver', 'givre'], // robe blanche lisse, surjupe de givre
    masque: 'sans-jambes',
  },
  // Jours spéciaux (js/saison.js, FETES) : une tenue de saison retouchée.
  samhain: {
    texture: '../Assets/saisons/automne.jpg',
    accessoires: ['chapeau_pointu', 'lanterne'],
    jupe: 'lambeaux', // robe courte en lambeaux
    masque: 'sans-cuisses',
  },
  fin_annee: {
    texture: '../Assets/saisons/hiver.jpg',
    accessoires: ['bonnet_fetes', 'echarpe'],
    jupe: ['voile_hiver', 'givre'],
    masque: 'sans-jambes',
  },
  nouvel_an: {
    texture: '../Assets/saisons/soiree.jpg', // haut bleu nuit, col et ceinture dorés
    accessoires: ['diademe'],
    jupe: 'soiree', // robe de soirée longue
    masque: 'sans-jambes',
  },
};


// La saison suit la date (js/saison.js), forçable avec ?saison=hiver.
let saisonActuelle = tenueDemandee();
const MODELE_SAISON = SAISONS[saisonActuelle]?.modele
  ? new URL(SAISONS[saisonActuelle].modele, import.meta.url).href
  : CONFIG.modelUrl;

// --- Nouvelle Niamh (VRM, faite par Tito dans VRoid Studio) ---
// Par défaut, c'est elle qui s'affiche ; ?ancienne=1 remet l'ancienne
// Niamh (Niamh.glb, tenues de saison peintes, jupes et accessoires en code).
// Sa garde-robe : un corps de base (en sous-vêtements) + des vêtements
// séparés, chacun dans un petit .vrm (voir Assets/vrm/garde-robe/ et
// essai-garde-robe.html). La tenue du moment se choisit selon la saison
// (« par_saison » dans garde-robe.json, « defaut » sinon) ; le visiteur ne
// télécharge que le corps et les pièces de cette tenue. Ses expressions
// (joie, colère…), ses clignements, son regard et sa bouche sont gérés ici ;
// les animations de l'ancienne Niamh sont reportées sur son squelette au
// chargement (cuireClipVrm) et recopiées sur chaque vêtement (habiller).
// Les jupes, accessoires et textures de saison de l'ancienne Niamh ne
// s'appliquent pas à elle.
const MODE_VRM = !new URLSearchParams(window.location.search).has('ancienne');
window.characterModeVrm = MODE_VRM;
const DOSSIER_GARDE_ROBE = new URL('../Assets/vrm/garde-robe/', import.meta.url).href;
let catalogueGardeRobe = null;
function lireGardeRobe() {
  catalogueGardeRobe ||= fetch(DOSSIER_GARDE_ROBE + 'garde-robe.json', { cache: 'no-cache' }).then(r => r.json())
    .catch(e => { catalogueGardeRobe = null; throw e; }); // réseau coupé : à redemander
  return catalogueGardeRobe;
}
if (MODE_VRM) lireGardeRobe().catch(() => {}); // part tout de suite

// --- Gestion des animations ---
let currentName = null;

// Poses refusées par Tito (08/12) : jambes écartées ou genoux levés face
// au visiteur, en jupe on verrait sa culotte. Sur les pages du site (et
// dans l'aperçu de l'Atelier), elles sont remplacées par une pose sage.
// Le studio photo (sans data-page) les garde.
const POSES_REFUSEES = {
  'Male Laying Pose': 'Pose couche vers gauche',
  'Laying_Position': 'Pose couche vers gauche',
  'Sitting_Pose': 'Assi jambes croise',
  'Sitting move legth': 'Assi jambes croise gauche',
  'Flying Bicycle Kick': 'Jump',
  'Situps': 'Standing',
  'Cycle_Crunch': 'Standing',
  'Kip Up': 'Standing',
  'Breakdance Freeze Var 3': 'Standing',
  'Breakdance Ending 1': 'Standing',
};
const PUDEUR = !!document.body.dataset.page;

// Robe de fêtes (réveillon, 31/12 et 1/1) : courte et ample, elle se soulève
// dès qu'elle s'assoit, s'accroupit ou danse (Tito 31/12). Avec elle, seuls
// les gestes debout vérifiés en images sont permis ; les autres sont
// remplacés par le plus proche, « Standing » par défaut.
const TENUES_SOBRES = ['nouvel_an'];
const GESTES_SOBRES = new Set([
  'Standing', 'Happy', 'Thankfull', 'Blow_a_Kiss', 'Reaching Out', 'Clapping',
  'Debout mains dos', 'Debout jambes croise',
]);
const REMPLACANTS_SOBRES = {
  'Shuffling': 'Happy',
  'Excited': 'Clapping',
  'Hip Hop Dancing': 'Clapping',
  'Styling_Flip': 'Clapping',
  'Angry': 'Debout jambes croise',
  'Pose cool': 'Debout jambes croise',
  'Pose chill main tete': 'Debout jambes croise',
  'Classique_Pose': 'Debout mains dos',
  'Terrified': 'Debout mains dos',
  'Pointe_Doigt_Gauche': 'Reaching Out',
  'Loser.': 'Reaching Out',
};
const tenueSobre = () => MODE_VRM && PUDEUR && TENUES_SOBRES.includes(saisonActuelle);

// Le geste réellement joué pour un nom demandé, selon la tenue portée
function gestePermis(name) {
  if (PUDEUR && POSES_REFUSEES[name]) name = POSES_REFUSEES[name];
  if (tenueSobre() && !GESTES_SOBRES.has(name)) name = REMPLACANTS_SOBRES[name] || 'Standing';
  return name;
}
window.characterGestePermis = gestePermis; // dialogue.js
window.characterTenueSobre = tenueSobre;   // ni souche ni feu (scene-reader.js), ni course vers la tente (bivouac.js)

// Plus de place réservée sous le pied de page (Tito 08/12 : on pouvait
// défiler dans le vide de toute sa hauteur). C'est elle qui s'efface
// devant les cartes (ZONES_EVITEES plus bas). Devant le pied de page, elle
// reste dans son coin (Tito 24/12).
window.characterPosesRefusees = PUDEUR ? Object.keys(POSES_REFUSEES) : [];

function playAnimation(name) {
  name = gestePermis(name);
  if (!actions[name]) {
    if (!catalogue.has(name)) {
      console.warn('[character] animation introuvable :', name);
      return;
    }
    // Pas encore téléchargée : on la charge, et on la lance si elle est
    // toujours celle demandée à son arrivée.
    currentName = name;
    chargerClip(name).then(() => {
      if (currentName === name) playAnimation(name);
    });
    return;
  }

  if (currentAction === actions[name]) return;
  if (currentAction) {
    currentAction.fadeOut(0.3);
  }

  actions[name].reset().fadeIn(0.3).play();
  currentAction = actions[name];
  currentName = name;
  if (MODE_VRM) visage.expression = expressionDe(name);
  else montrerAccessoires(name);
  console.info('[character] animation :', name);
}

// --- Ajout des animations au mélangeur ---
let personnage = null;
let hipsBase = null;
let hipsRepos = null; // position du bassin au repos, lue avant toute animation
const reposNiamh = new Map(); // rotation de chaque os au repos, idem

// Studio photo : une course ou une roulade avance, puis revient d'un coup au
// début de chaque tour. On retire cette avancée, elle reste dans le cadre.
function retirerAvancee(clip) {
  const bassin = vrm.humanoid.getNormalizedBoneNode('hips').name;
  const piste = clip.tracks.find(t => t.name === bassin + '.position');
  if (!piste) return;
  const v = piste.values, n = piste.times.length, t0 = piste.times[0], duree = piste.times[n - 1] - t0;
  const dx = v[3 * n - 3] - v[0], dz = v[3 * n - 1] - v[2];
  if (!duree || Math.hypot(dx, dz) < 0.25) return;
  for (let i = 0; i < n; i++) {
    const part = (piste.times[i] - t0) / duree;
    v[3 * i] -= dx * part;
    v[3 * i + 2] -= dz * part;
  }
}

function ajouterClip(clip, { nom, vitesse, boucle } = {}) {
  if (nom) clip.name = nom;
  if (!PUDEUR && vrm) retirerAvancee(clip);
  const action = mixer.clipAction(clip);
  if (boucle === false) {
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
  } else {
    action.setLoop(THREE.LoopRepeat, Infinity);
  }
  action.timeScale = vitesse || 1;
  actions[clip.name] = action;
  clipsPrets.set(clip.name, { clip, vitesse, boucle });
  return clip.name;
}
const clipsPrets = new Map(); // pour les rebrancher quand la tenue VRM change

// Une animation venue d'un fichier Mixamo séparé ne peut pas être jouée
// telle quelle : le fichier Mixamo et le GLB de Niamh (passé par Blender)
// n'orientent pas les os de la même façon au repos, ni dans les mêmes
// unités. Joué brut, elle aurait les jambes à l'horizontale ou
// s'envolerait. On « reporte » donc le mouvement : pour chaque os, on
// mesure de combien il tourne par rapport à sa pose de repos dans le
// fichier, et on applique la même rotation à l'os de Niamh. Le bassin
// (Hips) garde aussi ses déplacements, remis à la taille de Niamh.

// Rotation d'un os dans le repère du personnage entier, pose de repos.
function rotationGlobale(os, racine, reposLocaux) {
  const rotation = new THREE.Quaternion();
  let courant = os;
  while (courant && courant !== racine) {
    const locale = reposLocaux?.get(courant.name) || courant.quaternion;
    rotation.premultiply(locale);
    courant = courant.parent;
  }
  return rotation;
}

function matriceDuParent(os, racine, reposLocaux) {
  const matrice = new THREE.Matrix4();
  let courant = os.parent;
  while (courant && courant !== racine) {
    const locale = new THREE.Matrix4().compose(
      courant.position,
      reposLocaux?.get(courant.name) || courant.quaternion,
      courant.scale
    );
    matrice.premultiply(locale);
    courant = courant.parent;
  }
  return matrice;
}

function adapterClip(clip, racine) {
  if (!racine || !personnage) return clip;
  const pistes = new Map(); // nom de l'os -> piste de rotation
  let pisteBassin = null;
  for (const piste of clip.tracks) {
    const [os, propriete] = piste.name.split('.');
    if (propriete === 'quaternion') pistes.set(os, piste);
    if (os === 'mixamorigHips' && propriete === 'position') pisteBassin = piste;
  }

  // Os présents des deux côtés, parents avant enfants.
  const ordre = [];
  personnage.traverse(objet => {
    if (pistes.has(objet.name) && racine.getObjectByName(objet.name)) ordre.push(objet.name);
  });
  if (!ordre.length) return clip;

  const repos = {};
  for (const nom of ordre) {
    const source = racine.getObjectByName(nom);
    const cible = personnage.getObjectByName(nom);
    repos[nom] = {
      source: rotationGlobale(source, racine),
      cible: rotationGlobale(cible, personnage, reposNiamh),
      parentCible: rotationGlobale(cible.parent, personnage, reposNiamh),
      parentSource: rotationGlobale(source.parent, racine),
      nomParent: ordre.includes(source.parent.name) ? source.parent.name : null,
    };
    repos[nom].inverseSource = repos[nom].source.clone().invert();
  }

  // Les clés de Mixamo tombent aux mêmes instants pour tous les os.
  const temps = pistes.get(ordre[0]).times;
  const lecteurs = Object.fromEntries(ordre.map(nom => [nom, pistes.get(nom).createInterpolant()]));
  const valeurs = Object.fromEntries(ordre.map(nom => [nom, new Float32Array(temps.length * 4)]));
  const globaleSource = {};
  const globaleCible = {};
  const locale = new THREE.Quaternion();

  for (let k = 0; k < temps.length; k++) {
    for (const nom of ordre) {
      const r = repos[nom];
      locale.fromArray(lecteurs[nom].evaluate(temps[k]));
      const parentSource = r.nomParent ? globaleSource[r.nomParent] : r.parentSource;
      const parentCible = r.nomParent ? globaleCible[r.nomParent] : r.parentCible;
      globaleSource[nom] = parentSource.clone().multiply(locale);
      // Rotation par rapport au repos dans le fichier, appliquée au repos de Niamh.
      globaleCible[nom] = globaleSource[nom].clone().multiply(r.inverseSource).multiply(r.cible);
      parentCible.clone().invert().multiply(globaleCible[nom]).toArray(valeurs[nom], k * 4);
    }
  }

  const nouvellesPistes = ordre.map(nom =>
    new THREE.QuaternionKeyframeTrack(`${nom}.quaternion`, temps, valeurs[nom]));

  // Déplacements du bassin : repère du fichier -> repère de Niamh, à sa taille.
  const hipsSource = racine.getObjectByName('mixamorigHips');
  if (pisteBassin && hipsSource && hipsBase && hipsRepos) {
    const versSource = matriceDuParent(hipsSource, racine);
    const versCible = matriceDuParent(hipsBase, personnage, reposNiamh);
    const hauteurSource = hipsSource.position.clone().applyMatrix4(versSource).y;
    const hauteurCible = hipsRepos.clone().applyMatrix4(versCible).y;
    const echelle = hauteurSource ? hauteurCible / hauteurSource : 1;
    const inverseCible = versCible.clone().invert();
    const position = new THREE.Vector3();
    const valeursBassin = new Float32Array(pisteBassin.values.length);
    for (let i = 0; i < pisteBassin.values.length; i += 3) {
      position.fromArray(pisteBassin.values, i).applyMatrix4(versSource)
        .multiplyScalar(echelle).applyMatrix4(inverseCible).toArray(valeursBassin, i);
    }
    nouvellesPistes.push(new THREE.VectorKeyframeTrack(
      'mixamorigHips.position', pisteBassin.times, valeursBassin));
  }

  return new THREE.AnimationClip(clip.name, clip.duration, nouvellesPistes);
}

// Catalogue : nom -> { fichier, duree, vitesse, boucle, mixamo }
const catalogue = new Map();
const chargements = new Map();

const catalogueCharge = fetch(CONFIG.animationsUrl)
  .then(reponse => reponse.json())
  .then(liste => {
    for (const entree of liste) {
      catalogue.set(entree.nom, {
        url: new URL(entree.fichier, CONFIG.animationsUrl).href,
        duree: entree.duree,
      });
    }
    for (const entree of ANIMATIONS_EN_PLUS) {
      catalogue.set(entree.nom, {
        url: new URL(entree.fichier, import.meta.url).href,
        duree: 0, // connue une fois chargée
        vitesse: entree.vitesse,
        boucle: entree.boucle,
        mixamo: /\.fbx$/i.test(entree.fichier),
      });
    }
  })
  .catch(erreur => console.error('[character] liste des animations illisible :', erreur));

async function lireFichier(entree) {
  // Lecteur FBX chargé seulement pour un essai : aucun visiteur n'en a besoin
  const { FBXLoader } = entree.mixamo ? await import('../lib/three-FBXLoader-0.160.0.min.js') : {};
  return new Promise((resolve, reject) => {
    if (entree.mixamo) {
      new FBXLoader().load(entree.url, objet => resolve({
        clips: objet.animations,
        racine: objet,
      }), undefined, reject);
    } else {
      loader.load(entree.url, gltf => resolve({
        clips: gltf.animations,
        racine: gltf.scene,
      }), undefined, reject);
    }
  });
}

function chargerClip(nom) {
  if (actions[nom]) return Promise.resolve();
  if (!chargements.has(nom)) {
    const entree = catalogue.get(nom);
    chargements.set(nom, lireFichier(entree).then(async ({ clips, racine }) => {
      if (!clips || !clips.length) throw new Error('fichier sans animation');
      // Un fichier Mixamo n'a pas les os orientés comme Niamh : on reporte
      // le mouvement. Ses propres fichiers, eux, se jouent tels quels.
      let clip;
      if (MODE_VRM) {
        if (entree.mixamo) throw new Error('FBX Mixamo brut pas encore pris en charge pour la nouvelle Niamh');
        await vrmPret;
        clip = cuireClipVrm(clips[0], racine);
      } else {
        clip = entree.mixamo ? adapterClip(clips[0], racine) : clips[0];
      }
      ajouterClip(clip, {
        nom,
        vitesse: entree.vitesse || VITESSE[nom],
        boucle: entree.boucle,
      });
    }).catch(erreur => {
      chargements.delete(nom); // pourra être retentée plus tard
      console.warn('[character] animation non chargée :', nom, erreur);
    }));
  }
  return chargements.get(nom);
}

// --- Application d'une tenue de saison ---
let materiaux = [];
let accessoiresPortes = [];
let jupesPortees = [];
let texturesDeBase = new Map();
const texturesSaison = new Map();

// Rotation de chaque os au début d'une animation (pour placer un objet
// tenu en main d'après cette pose).
function poseDebut(nomAnimation) {
  const pose = new Map(reposNiamh);
  const clip = actions[nomAnimation]?.getClip();
  for (const piste of clip?.tracks || []) {
    const [os, propriete] = piste.name.split('.');
    if (propriete === 'quaternion') {
      pose.set(os, new THREE.Quaternion().fromArray(piste.values, 0));
    }
  }
  return pose;
}

function montrerAccessoires(animation) {
  for (const accessoire of accessoiresPortes) {
    const pendant = accessoire.userData.pendant;
    accessoire.visible = !pendant || pendant.includes(animation);
  }
}

function memoriserMateriaux() {
  if (materiaux.length || !personnage) return;
  personnage.traverse(objet => {
    if (!objet.isMesh) return;
    for (const materiau of [].concat(objet.material)) {
      if (!materiaux.includes(materiau)) {
        materiaux.push(materiau);
        texturesDeBase.set(materiau, {
          map: materiau.map,
          color: materiau.color.clone(),
          alphaMap: materiau.alphaMap,
          alphaTest: materiau.alphaTest,
        });
      }
    }
  });
}

function chargerTexture(fichier) {
  const url = new URL(fichier, import.meta.url).href;
  if (!texturesSaison.has(url)) {
    texturesSaison.set(url, new THREE.TextureLoader().loadAsync(url).then(texture => {
      // Mêmes réglages que les textures lues dans le GLB.
      texture.flipY = false;
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    }));
  }
  return texturesSaison.get(url);
}

async function appliquerSaison(nom) {
  const tenue = SAISONS[nom];
  if (!tenue || !personnage) return;
  memoriserMateriaux();
  saisonActuelle = nom;

  let texture = null;
  if (tenue.texture) {
    try {
      texture = await chargerTexture(tenue.texture);
    } catch (erreur) {
      console.warn('[character] texture de saison introuvable :', tenue.texture, erreur);
    }
  }
  // Masque qui cache la jupe courte d'origine (robes qui partent de la taille).
  let masque = null;
  if (tenue.masque) {
    try {
      // Blanc = visible, noir = caché.
      masque = await chargerTexture(`../Assets/saisons/masque-${tenue.masque}.png`);
    } catch (erreur) {
      console.warn('[character] masque de jupe introuvable :', erreur);
    }
  }
  if (saisonActuelle !== nom) return; // une autre saison a été demandée entre-temps

  for (const materiau of materiaux) {
    const base = texturesDeBase.get(materiau);
    if (texture) {
      // Garder le placement de l'originale (répétition, filtrage).
      if (base.map) {
        texture.wrapS = base.map.wrapS;
        texture.wrapT = base.map.wrapT;
      }
      materiau.map = texture;
    } else {
      materiau.map = base.map;
    }
    materiau.alphaMap = masque || base.alphaMap;
    materiau.alphaTest = masque ? 0.5 : base.alphaTest;
    materiau.color.copy(base.color);
    if (tenue.teinte) materiau.color.multiply(new THREE.Color(tenue.teinte));
    materiau.needsUpdate = true;
  }

  jupesPortees.forEach(retirerJupe);
  jupesPortees = [];
  for (const nomJupe of [].concat(tenue.jupe || [])) {
    const jupe = poserJupe(personnage, JUPES[nomJupe]);
    if (jupe) jupesPortees.push(jupe);
    else console.warn('[character] jupe inconnue :', nomJupe);
  }

  for (const accessoire of accessoiresPortes) accessoire.removeFromParent();
  accessoiresPortes = [];
  for (const type of tenue.accessoires || []) {
    // Un objet tenu en main se place d'après la pose de son animation.
    const pendant = EMPLACEMENTS[type]?.pendant;
    let pose = reposNiamh;
    if (pendant) {
      await catalogueCharge;
      await chargerClip(pendant[0]);
      if (saisonActuelle !== nom) return;
      pose = poseDebut(pendant[0]);
    }
    const accessoire = accrocher(type, personnage, reposNiamh, {}, pose);
    if (accessoire) accessoiresPortes.push(accessoire);
    else console.warn('[character] accessoire inconnu :', type);
  }
  montrerAccessoires(currentName);
  console.info('[character] tenue :', nom);
  document.dispatchEvent(new CustomEvent('b88:saison', { detail: { saison: nom } }));
}

// --- Nouvelle Niamh : animations reportées sur le squelette VRM ---
// Les fichiers d'animation contiennent le squelette Mixamo complet, en
// pose de repos en T. Le squelette « normalisé » d'un VRM est aussi en T,
// avec des os sans rotation au repos : pour chaque image, on recopie de
// combien chaque os Mixamo a tourné par rapport à son repos (dans le
// repère du monde), puis on en tire la rotation locale de l'os VRM. Le
// résultat est une animation ordinaire du VRM : fondus, pause, image
// précise et vitesse marchent comme avant.
const OS_VRM = {
  Hips: 'hips', Spine: 'spine', Spine1: 'chest', Spine2: 'upperChest', Neck: 'neck', Head: 'head',
  LeftShoulder: 'leftShoulder', LeftArm: 'leftUpperArm', LeftForeArm: 'leftLowerArm', LeftHand: 'leftHand',
  RightShoulder: 'rightShoulder', RightArm: 'rightUpperArm', RightForeArm: 'rightLowerArm', RightHand: 'rightHand',
  LeftUpLeg: 'leftUpperLeg', LeftLeg: 'leftLowerLeg', LeftFoot: 'leftFoot', LeftToeBase: 'leftToes',
  RightUpLeg: 'rightUpperLeg', RightLeg: 'rightLowerLeg', RightFoot: 'rightFoot', RightToeBase: 'rightToes',
};
for (const cote of ['Left', 'Right']) {
  const c = cote.toLowerCase();
  OS_VRM[`${cote}HandThumb1`] = `${c}ThumbMetacarpal`;
  OS_VRM[`${cote}HandThumb2`] = `${c}ThumbProximal`;
  OS_VRM[`${cote}HandThumb3`] = `${c}ThumbDistal`;
  for (const [mx, vr] of [['Index', 'Index'], ['Middle', 'Middle'], ['Ring', 'Ring'], ['Pinky', 'Little']]) {
    OS_VRM[`${cote}Hand${mx}1`] = `${c}${vr}Proximal`;
    OS_VRM[`${cote}Hand${mx}2`] = `${c}${vr}Intermediate`;
    OS_VRM[`${cote}Hand${mx}3`] = `${c}${vr}Distal`;
  }
}

function cuireClipVrm(clip, racine) {
  const humanoide = vrm.humanoid;
  redresser(racine);
  racine.updateMatrixWorld(true);
  const os = [];
  racine.traverse(noeud => { // parents avant enfants
    const nomVrm = OS_VRM[noeud.name.replace(/^mixamorig:?/, '')];
    const cible = nomVrm && humanoide.getNormalizedBoneNode(nomVrm);
    if (!cible) return;
    os.push({ noeud, cible, reposInverse: noeud.getWorldQuaternion(new THREE.Quaternion()).invert() });
  });
  const parNoeud = new Map(os.map(o => [o.noeud, o]));
  for (const o of os) {
    let p = o.noeud.parent;
    while (p && !parNoeud.has(p)) p = p.parent;
    o.parent = p ? parNoeud.get(p) : null;
  }
  const bassin = os.find(o => o.cible === humanoide.getNormalizedBoneNode('hips'));
  const reposBassin = bassin ? bassin.noeud.getWorldPosition(new THREE.Vector3()) : null;
  const reposBassinVrm = new THREE.Vector3().fromArray(humanoide.normalizedRestPose.hips.position);
  const echelle = reposBassin && reposBassin.y ? reposBassinVrm.y / reposBassin.y : 1;

  // 30 images par seconde, comme les fichiers Mixamo.
  const n = Math.max(2, Math.round(clip.duration * 30) + 1);
  const temps = new Float32Array(n);
  for (let k = 0; k < n; k++) temps[k] = clip.duration * k / (n - 1);

  const lecteur = new THREE.AnimationMixer(racine);
  const action = lecteur.clipAction(clip);
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();

  const valeurs = os.map(() => new Float32Array(n * 4));
  const valeursBassin = new Float32Array(n * 3);
  const monde = new Map();
  const q = new THREE.Quaternion();
  const position = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    action.time = Math.min(temps[k], clip.duration - 1e-4);
    lecteur.update(0);
    racine.updateMatrixWorld(true);
    os.forEach((o, i) => {
      const delta = o.noeud.getWorldQuaternion(new THREE.Quaternion()).multiply(o.reposInverse);
      monde.set(o, delta);
      const locale = o.parent ? q.copy(monde.get(o.parent)).invert().multiply(delta) : delta;
      locale.toArray(valeurs[i], k * 4);
    });
    if (bassin) {
      bassin.noeud.getWorldPosition(position).sub(reposBassin).multiplyScalar(echelle)
        .add(reposBassinVrm).toArray(valeursBassin, k * 3);
    }
  }
  lecteur.stopAllAction();
  lecteur.uncacheRoot(racine);

  const pistes = os.map((o, i) =>
    new THREE.QuaternionKeyframeTrack(`${o.cible.name}.quaternion`, temps, valeurs[i]));
  if (bassin) {
    pistes.push(new THREE.VectorKeyframeTrack(`${bassin.cible.name}.position`, temps, valeursBassin));
  }
  return new THREE.AnimationClip(clip.name, clip.duration, pistes);
}

// --- Nouvelle Niamh : cheveux et vêtements qui bougent ---
// La physique des cheveux (spring bones) compte en unités du monde. Ici,
// Niamh est agrandie des centaines de fois (la scène est en pixels) : la
// raideur, la gravité et les rayons de collision doivent suivre, sinon les
// cheveux s'envolent à l'horizontale.
const originesRessorts = new WeakMap();
function ajusterRessorts() {
  if (!vrm || !personnage) return;
  const facteur = personnage.scale.x * (runner ? runner.scale.x : 1);
  for (const v of [vrm, ...habits.pieces.map(p => p.vrm)]) ajusterRessortsDe(v, facteur);
}
function ajusterRessortsDe(vrm, facteur) {
  if (!vrm?.springBoneManager) return;
  for (const joint of vrm.springBoneManager.joints) {
    if (!originesRessorts.has(joint)) originesRessorts.set(joint, { stiffness: joint.settings.stiffness, gravityPower: joint.settings.gravityPower, hitRadius: joint.settings.hitRadius });
    const d = originesRessorts.get(joint);
    joint.settings.stiffness = d.stiffness * facteur;
    joint.settings.gravityPower = d.gravityPower * facteur;
    joint.settings.hitRadius = d.hitRadius * facteur;
  }
  for (const collider of vrm.springBoneManager.colliders) {
    const forme = collider.shape;
    if (!('radius' in forme)) continue;
    if (!originesRessorts.has(forme)) originesRessorts.set(forme, forme.radius);
    forme.radius = originesRessorts.get(forme) * facteur;
  }
  vrm.springBoneManager.reset?.();
}

// Studio photo : pas réguliers et tissu déjà posé après un changement de pose (ressorts.js)
let aPoser = false;
const avancer = (v, dt) => (PUDEUR ? v.update(dt) : avancerRessorts(v, dt, aPoser));

// --- Nouvelle Niamh : l'habiller (garde-robe) ---
// Les vêtements sont des VRM à part, posés dans un groupe qui suit le corps.
// À chaque image, la pose du corps est recopiée sur leur squelette.
const habits = { groupe: null, racineCorps: null, pieces: [], talon: 0, demande: 0 };
const decalageBassin = new THREE.Vector3();
const reposBassinCorps = new THREE.Vector3();

async function changerTenueVrm(saison) {
  saisonActuelle = saison;
  if (vrm) await habillerPour(saison);
  document.dispatchEvent(new CustomEvent('b88:saison', { detail: { saison } }));
}

// Toutes les pièces du catalogue : fichier -> { piece, tenue, talonExport }
// (une tenue composée peut prendre ses pièces dans plusieurs tenues).
let indexPieces = null;
function indexerPieces() {
  return indexPieces ||= (async () => {
    const cat = await lireGardeRobe();
    const index = new Map();
    const tenues = await Promise.all(cat.tenues.map(async tenue => {
      const infos = await (await fetch(DOSSIER_GARDE_ROBE + tenue.fichier, { cache: 'no-cache' })).json();
      for (const piece of infos.pieces) index.set(piece.fichier, { piece, tenue, talonExport: infos.talon || 0 });
      return { nom: tenue.nom.replace(/\s*\(.*\)$/, ''), titre: tenue.nom, fichier: tenue.fichier, pieces: infos.pieces.map(p => p.fichier) };
    }));
    // tenues composées par Tito (pièces de plusieurs tenues + couleurs)
    const composees = (cat.composees || []).map(t => ({ ...t, titre: t.nom + ' (tenue composée)' }));
    return { index, tenues, composees };
  })().catch(e => { indexPieces = null; throw e; }); // réseau coupé : à redemander
}

// Télécharge et prépare une liste de pièces (sans toucher à Niamh) :
// peut partir avant même que son corps soit arrivé.
async function chargerPieces(entrees) {
  const cat = await lireGardeRobe();
  const version = '?v=' + (cat.version || 1);
  return Promise.all(entrees.map(async ({ piece, tenue, talonExport }) => {
    const gltf = await loader.loadAsync(DOSSIER_GARDE_ROBE + piece.fichier + version);
    const v = preparerVrm(gltf, false);
    return {
      fichier: piece.fichier,
      vrm: v,
      talon: piece.talon || 0,
      talonExport,
      // jambières, rubans, chaussettes : le pied reste visible (les sandales
      // apportent leurs propres pieds, voir outils/ajouter-pieds.py)
      // + vêtements qui couvrent le pied comme un collant (combinaison de l'archère)
      chaussures: (piece.type === 'shoes' && !(cat.pieds_visibles || []).includes(piece.fichier)) || (cat.couvre_pieds || []).includes(piece.fichier),
      couche: (tenue.couches && tenue.couches[piece.fichier]) ?? 1,
      couvrePieds: (cat.couvre_pieds || []).includes(piece.fichier),
      reposBassin: new THREE.Vector3().fromArray(v.humanoid.normalizedRestPose.hips.position),
    };
  }));
}

// La tenue de la saison (garde-robe.json « par_saison »)
async function chargerTenue(saison) {
  const cat = await lireGardeRobe();
  const choix = (cat.par_saison && (cat.par_saison[saison] || cat.par_saison.defaut)) || cat.tenues[0].fichier;
  // par_saison peut nommer une tenue composée (garde-robe.json « composees »)
  const composee = (cat.composees || []).find(t => t.nom === choix);
  if (composee) return { ...(await chargerListe(composee.pieces, composee.nom)), couleurs: composee.couleurs };
  const tenue = cat.tenues.find(t => t.fichier === choix) || cat.tenues[0];
  const infos = await (await fetch(DOSSIER_GARDE_ROBE + tenue.fichier, { cache: 'no-cache' })).json();
  const pieces = await chargerPieces(infos.pieces.map(piece => ({ piece, tenue, talonExport: infos.talon || 0 })));
  return { tenue, pieces };
}

// N'importe quelle liste de pièces, de n'importe quelles tenues
async function chargerListe(fichiers, nom) {
  const { index } = await indexerPieces();
  const cat = await lireGardeRobe();
  // pièces qui vont ensemble (sandale + ses brides) : l'une entraîne l'autre
  const paires = Object.entries(cat.paires || {});
  const liste = [...new Set(fichiers.flatMap(f => [f, ...paires.filter(p => p.includes(f)).flat()]))];
  const entrees = liste.map(f => index.get(f)).filter(Boolean);
  // Une pièce manque : pas de tenue à moitié mise sur le site
  if (PUDEUR && entrees.length < liste.length) throw new Error('pièce absente du catalogue : ' + liste.filter(f => !index.has(f)).join(', '));
  return { tenue: { nom }, pieces: await chargerPieces(entrees) };
}

async function habillerPour(saison, dejaCharge = null) {
  const demande = ++habits.demande;
  const { tenue, pieces, couleurs } = await (dejaCharge || chargerTenue(saison));
  if (PUDEUR && !pieces.length) throw new Error('tenue vide');
  if (demande !== habits.demande) { // une autre tenue a été demandée entre-temps
    for (const p of pieces) window.__VRMUtils.deepDispose(p.vrm.scene);
    return false;
  }
  for (const p of habits.pieces) {
    p.vrm.scene.removeFromParent();
    window.__VRMUtils.deepDispose(p.vrm.scene);
  }
  habits.pieces = pieces;
  habits.talon = Math.max(0, ...pieces.map(p => p.talon));
  for (const p of pieces) {
    p.vrm.scene.position.y = habits.talon - p.talonExport;
    habits.groupe.add(p.vrm.scene);
  }
  ajusterCouches(pieces.map(p => ({ racine: p.vrm.scene, couche: p.couche, talonExport: p.talonExport })));
  // Pieds nus rentrés dans les chaussures (sinon les orteils traversent)
  const chausse = pieces.some(p => p.chaussures);
  // sous une combinaison qui couvre le pied, les pieds fournis avec les
  // sandales passeraient au travers : on les cache
  const couvert = pieces.some(p => p.couvrePieds);
  for (const p of pieces) p.vrm.scene.traverse(o => { if (o.isMesh && /Pieds_SKIN/.test([].concat(o.material)[0]?.name)) o.visible = !couvert; });
  for (const cote of ['leftFoot', 'rightFoot']) {
    vrm.humanoid.getRawBoneNode(cote)?.scale.setScalar(chausse ? 0.3 : 1);
  }
  // talons : VRoid remonte le corps d'autant (model, lui, reste posé au sol)
  habits.racineCorps.position.y = habits.talon * personnage.scale.y;
  ajusterRessorts();
  if (couleurs) {
    try {
      const { teindrePiece } = await import('./garde-robe-couleurs.js');
      for (const p of pieces) teindrePiece(p.vrm.scene, couleurs[p.fichier]);
    } catch (e) { console.warn('[character] couleurs non appliquées :', e); }
  }
  // Habillée : son corps peut se montrer (caché depuis le chargement)
  habits.racineCorps.visible = true;
  console.info('[character] tenue :', tenue.nom, `(${saison})`);
  return true;
}

// Première tenue. Sans elle (hors connexion, réseau coupé en route), Niamh
// reste absente ; on réessaie deux fois, puis à chaque retour du réseau.
async function habillerDAbord() {
  for (let essai = 0, charge = premiereTenue; ; essai++, charge = null) {
    try {
      await habillerPour(saisonActuelle, charge);
      if (habits.racineCorps.visible) return;
    } catch (e) {
      console.warn('[character] tenue pas encore là, Niamh reste cachée :', e);
    }
    await new Promise(suite => {
      window.addEventListener('online', suite, { once: true });
      if (essai < 2) setTimeout(suite, 15000);
    });
  }
}

function habiller(dt) {
  if (!habits.pieces.length) return;
  habits.groupe.position.copy(personnage.position);
  habits.groupe.quaternion.copy(personnage.quaternion);
  habits.groupe.scale.copy(personnage.scale);
  decalageBassin.copy(vrm.humanoid.getNormalizedBoneNode('hips').position).sub(reposBassinCorps);
  for (const p of habits.pieces) {
    for (const nom of Object.keys(p.vrm.humanoid.humanBones)) {
      const os = vrm.humanoid.getNormalizedBoneNode(nom);
      const osPiece = p.vrm.humanoid.getNormalizedBoneNode(nom);
      if (os && osPiece) osPiece.quaternion.copy(os.quaternion);
    }
    p.vrm.humanoid.getNormalizedBoneNode('hips').position.copy(p.reposBassin).add(decalageBassin);
    avancer(p.vrm, dt);
  }
}

// --- Nouvelle Niamh : son visage ---
// L'expression suit l'animation en cours (EXPRESSIONS_ANIMATION), elle
// cligne des yeux toute seule, suit la souris du regard et remue les
// lèvres quand une réplique s'affiche (window.characterParler).
const EXPRESSIONS_ANIMATION = {
  'Angry': 'angry',
  'Happy': 'happy', 'Happy.001': 'happy', 'Excited': 'malicieux', 'Clapping': 'happy',
  'Blow_a_Kiss': 'clin_oeil', 'Thankfull': 'happy', 'Jump': 'happy', 'Jump.001': 'happy',
  'Terrified': 'ecarquilles', 'Hit To Side Of Body': 'surprised', 'Wall_Crash': 'surprised',
  'Falling Flat Impac': 'surprised', 'Fall_to_Roll': 'surprised',
  'Loser.': 'sad', 'Rejected': 'moue',
  'Sleeping': 'relaxed', 'Laying_Position': 'relaxed', 'Pose chill main tete': 'relaxed',
  'Fishing': 'relaxed', 'Sitting_Pose': 'relaxed',
};
const EXPRESSIONS = ['neutral', 'happy', 'angry', 'sad', 'relaxed', 'surprised'];
// Expressions en plus, composées avec les morceaux de visage de VRoid
// gardés dans niamh-base.vrm (outils/alleger-visage.py).
const EXPRESSIONS_PERSO = {
  clin_oeil: { Fcl_EYE_Close_R: 1, Fcl_MTH_Fun: 0.6, Fcl_BRW_Fun: 0.5 },
  malicieux: { Fcl_BRW_Angry: 0.35, Fcl_MTH_SkinFung_R: 1, Fcl_MTH_Fun: 0.5, Fcl_EYE_Joy_R: 0.4 },
  moue: { Fcl_MTH_Sorrow: 0.6, Fcl_MTH_Small: 0.8, Fcl_BRW_Angry: 0.5 },
  ecarquilles: { Fcl_EYE_Spread: 1, Fcl_BRW_Surprised: 0.8, Fcl_MTH_Small: 0.5 },
};
let visagesPerso = []; // morceaux du visage qui portent ces formes
function trouverVisages(racine) {
  const liste = [];
  racine.traverse(o => { if (o.morphTargetDictionary && 'Fcl_MTH_Fun' in o.morphTargetDictionary) liste.push(o); });
  return liste;
}
const VOYELLES = ['aa', 'ih', 'ou', 'ee', 'oh'];
function expressionDe(nom) {
  if (EXPRESSIONS_ANIMATION[nom]) return EXPRESSIONS_ANIMATION[nom];
  if (/danc|hip hop|salsa|samba|shuffl|soul|breakdance|styling/i.test(nom)) return 'happy';
  return 'neutral';
}
const visage = {
  expression: 'neutral',
  poids: Object.fromEntries([...EXPRESSIONS, ...Object.keys(EXPRESSIONS_PERSO)].map(e => [e, 0])),
  bouche: Object.fromEntries(VOYELLES.map(v => [v, 0])),
  voyelle: null, prochaineVoyelle: 0, parleJusqua: 0,
  prochainClin: 2, clin: -1, temps: 0,
};
const cibleRegard = new THREE.Object3D();
scene.add(cibleRegard);

const REGARDS = { objectif: [0, 0], gauche: [-1, 0.1], droite: [1, 0.1], ciel: [0.2, 1], sol: [0.1, -0.9] };
let regardFixe = null;
window.characterRegard = (mode) => { regardFixe = REGARDS[mode] ? mode : null; };
window.characterExpressions = () => [...EXPRESSIONS, ...Object.keys(EXPRESSIONS_PERSO)];
window.characterExpression = (nom) => {
  if (nom === 'auto') visage.expression = expressionDe(currentName); // celle de l'animation
  else if (EXPRESSIONS.includes(nom) || EXPRESSIONS_PERSO[nom]) visage.expression = nom;
};
window.characterParler = (texte) => {
  const duree = Math.min(4, 0.6 + String(texte || '').length * 0.035);
  visage.parleJusqua = visage.temps + duree;
};
// Bouche pilotée par le texte qui s'écrit (parole.js) : 'aa', 'ih', 'ou',
// 'ee', 'oh', null (fermée) ou 'garde' (la forme reste, consonne).
window.characterBouche = (forme) => {
  const v = visage;
  v.pilotee = v.temps + 0.35;
  v.parleJusqua = v.temps + 0.35;
  if (forme === 'garde') return;
  v.voyelle = VOYELLES.includes(forme) ? forme : null;
  v.ouverture = 0.55 + Math.random() * 0.3;
};

function animerVisage(dt, fige = false) {
  const v = visage;
  v.temps += dt;
  // image figée (studio photo) : le visage change encore d'expression,
  // mais ne cligne plus des yeux et ne parle plus
  if (fige) { v.clin = -1; v.prochainClin = v.temps + 1; v.parleJusqua = 0; v.pilotee = 0; }
  const gestion = vrm.expressionManager;
  for (const nom of EXPRESSIONS) {
    v.poids[nom] += ((nom === v.expression ? 1 : 0) - v.poids[nom]) * Math.min(1, dt * 8);
    gestion.setValue(nom, v.poids[nom]);
  }
  // Clignement (yeux fermés quand elle dort)
  let fermeture = 0;
  if (v.clin < 0 && v.temps > v.prochainClin) v.clin = 0;
  if (v.clin >= 0) {
    v.clin += dt;
    fermeture = Math.sin(Math.min(v.clin / 0.18, 1) * Math.PI);
    if (v.clin > 0.18) { v.clin = -1; v.prochainClin = v.temps + 2 + Math.random() * 3; }
  }
  if (currentName === 'Sleeping') fermeture = 1;
  gestion.setValue('blink', Math.max(fermeture * (1 - v.poids.happy * 0.7), currentName === 'Sleeping' ? 1 : 0));
  // Bouche qui parle
  const pilotee = v.temps < (v.pilotee || 0);
  if (!pilotee && v.temps < v.parleJusqua && v.temps > v.prochaineVoyelle) {
    v.voyelle = Math.random() < 0.15 ? null : VOYELLES[Math.floor(Math.random() * VOYELLES.length)];
    v.prochaineVoyelle = v.temps + 0.08 + Math.random() * 0.1;
  }
  if (v.temps >= v.parleJusqua) v.voyelle = null;
  for (const voy of VOYELLES) {
    v.bouche[voy] += ((voy === v.voyelle ? (pilotee ? v.ouverture : 0.7) : 0) - v.bouche[voy]) * Math.min(1, dt * 22);
    gestion.setValue(voy, v.bouche[voy]);
  }
  // Regard : quand elle parle, elle regarde le visiteur dans les yeux
  // (jusqu'à un instant après la fin de sa phrase) ; sinon elle suit la
  // souris si elle est sur la page, sinon droit devant. Le studio photo
  // peut le fixer : objectif, gauche, droite, ciel, sol.
  const decalage = REGARDS[regardFixe] || (v.temps < v.parleJusqua + 0.8 ? REGARDS.objectif : null);
  const voulu = v.regardVoulu || (v.regardVoulu = new THREE.Vector3());
  let viser = true;
  if (decalage && runner) {
    const t = (window.__charHeight || 45) * 4;
    voulu.set(posX + decalage[0] * t, posY + (window.__charHeight || 45) * 0.9 + decalage[1] * t, 600);
  } else if (Number.isFinite(lastMouseX) && lastMouseX >= 0) {
    voulu.set(lastMouseX, height - lastMouseY, 600);
  } else if (runner) {
    voulu.set(posX, posY + (window.__charHeight || 45) * 0.9, 600);
  } else viser = false;
  // Les yeux glissent vers leur cible au lieu de sauter (sauf image figée)
  if (viser) {
    if (fige || !v.regardPret) { cibleRegard.position.copy(voulu); v.regardPret = true; }
    else cibleRegard.position.lerp(voulu, Math.min(1, dt * 9));
  }
  avancer(vrm, dt);
  // Expressions en plus : posées après celles de VRM (qui réécrivent les formes)
  for (const [nom, formes] of Object.entries(EXPRESSIONS_PERSO)) {
    v.poids[nom] += ((nom === v.expression ? 1 : 0) - v.poids[nom]) * Math.min(1, dt * 8);
    if (v.poids[nom] < 0.001) continue;
    for (const maille of visagesPerso) {
      for (const [forme, valeur] of Object.entries(formes)) {
        const i = maille.morphTargetDictionary[forme];
        if (i !== undefined) maille.morphTargetInfluences[i] = Math.max(maille.morphTargetInfluences[i], valeur * v.poids[nom]);
      }
    }
  }
  habiller(dt);
}

// --- Chargement du modèle GLB ---
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(new URL('../lib/draco/', import.meta.url).href);

const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

// Décor 3D (tente, feu, arbres…) dans la même scène qu'elle
const decor3d = installerDecor({
  scene,
  loader,
  // 1 mètre à l'écran, en pixels (Niamh mesure ~1,55 m)
  pxParMetre: () => (personnage ? personnage.scale.x * (runner ? runner.scale.x : 1) : CONFIG.vrmHauteurPx * ECHELLE / 1.55),
  pieds: () => ({ x: posX + garde.x, y: posY + garde.y }),
});

let vrm = null;
let signalerVrmPret;
const vrmPret = new Promise(resolve => { signalerVrmPret = resolve; });

async function preparerChargeur() {
  if (!MODE_VRM) return;
  const { VRMLoaderPlugin, VRMUtils } = await import('../lib/three-vrm-3.6.1.module.min.js');
  loader.register(parser => new VRMLoaderPlugin(parser));
  window.__VRMUtils = VRMUtils;
}

const chargeurPret = preparerChargeur();
// Tout part en même temps que le corps : la tenue du jour et les premières
// animations. Niamh n'apparaît qu'une fois habillée et en mouvement.
const premiereTenue = MODE_VRM ? chargeurPret.then(() => chargerTenue(saisonActuelle)) : null;
premiereTenue?.catch(() => {});
if (MODE_VRM) {
  catalogueCharge.then(() => {
    for (const nom of PRECHARGER) if (catalogue.has(nom)) chargerClip(nom);
  });
}

// Prépare un VRM fraîchement chargé (allègement, regard, pas de disparition
// quand il sort du cadre).
function preparerVrm(gltf, regard = true) {
  const nouveau = gltf.userData.vrm;
  window.__VRMUtils.removeUnnecessaryVertices(gltf.scene);
  window.__VRMUtils.combineSkeletons(gltf.scene);
  const anisotropie = renderer.capabilities.getMaxAnisotropy();
  gltf.scene.traverse(objet => {
    objet.frustumCulled = false;
    for (const materiau of [].concat(objet.material || [])) {
      // Textures nettes même quand elle est dessinée petite.
      for (const cle of ['map', 'shadeMultiplyTexture', 'normalMap', 'emissiveMap']) {
        if (materiau[cle]) materiau[cle].anisotropy = anisotropie;
      }
      // Le contour « manga » de VRoid fait moins d'un pixel à cette taille :
      // sur téléphone il crénelle les bords au lieu de les souligner.
      if (materiau.isOutline && ECHELLE < 1) materiau.visible = false;
    }
  });
  if (regard && nouveau.lookAt) nouveau.lookAt.target = cibleRegard;
  return nouveau;
}

chargeurPret.then(() => loader.load(
  MODE_VRM ? DOSSIER_GARDE_ROBE + 'niamh-base.vrm?v=5' : MODELE_SAISON, // ?v= : à changer quand le corps change

  async (gltf) => {
    if (MODE_VRM) vrm = preparerVrm(gltf);
    const model = gltf.scene;

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());

    // L'ancienne Niamh mesure environ 275 px à l'écran (PC) mais ses repères
    // (__charWidth, __charHeight, zone de clic, scènes) ont été calés sur
    // des chiffres plus petits. La nouvelle prend la même taille visible et
    // garde les mêmes repères, pour que scènes et visite restent en place.
    const scale = MODE_VRM
      ? CONFIG.vrmHauteurPx / size.y * ECHELLE
      : CONFIG.heightPx / size.y * ECHELLE;
    model.scale.setScalar(scale);

    window.__charWidth = MODE_VRM ? CONFIG.vrmLargeurRepere * ECHELLE : size.x * scale;
    window.__charHeight = CONFIG.heightPx;

    const scaledBox = new THREE.Box3().setFromObject(model);
    const center = scaledBox.getCenter(new THREE.Vector3());

    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= scaledBox.min.y;

    runner = new THREE.Group();
    runner.position.set(posX, posY, 0);
    runner.add(model);
    scene.add(runner);

    mixer = new THREE.AnimationMixer(model);
    personnage = model;
    if (MODE_VRM) {
      // Le corps est placé : ses vêtements suivent dans un groupe voisin.
      reposBassinCorps.fromArray(vrm.humanoid.normalizedRestPose.hips.position);
      const racineCorps = habits.racineCorps = new THREE.Group(); // le talon s'applique ici
      // Jamais de corps sans vêtements, quoi qu'il arrive : habillerPour() le montre
      racineCorps.visible = false;
      model.parent.add(racineCorps);
      racineCorps.add(model);
      habits.groupe = new THREE.Group();
      runner.add(habits.groupe);
      ajusterRessorts();
      visagesPerso = trouverVisages(model);
      signalerVrmPret();
      document.dispatchEvent(new CustomEvent('b88:saison', { detail: { saison: saisonActuelle } }));
    } else {
      hipsBase = model.getObjectByName('mixamorigHips');
      hipsRepos = hipsBase ? hipsBase.position.clone() : null;
      model.traverse(objet => reposNiamh.set(objet.name, objet.quaternion.clone()));
      appliquerSaison(saisonActuelle);
    }

    await catalogueCharge;
    for (const nom of PRECHARGER) {
      if (catalogue.has(nom)) chargerClip(nom);
    }
    // Elle apparaît au repos, souriante (plus « en colère » comme l'ancienne)
    const ANIM_ARRIVEE = catalogue.has('Standing') ? 'Standing' : 'Angry';
    playAnimation(ANIM_ARRIVEE);
    if (MODE_VRM) {
      await habillerDAbord();
      await chargerClip(ANIM_ARRIVEE);
      // l'animation démarre en fondu depuis la pose T : on laisse passer ce fondu
      await new Promise(r => setTimeout(r, 400));
      apparaitre();
    }

    window.characterAnimations = [...catalogue.keys()].filter(n => !(PUDEUR && POSES_REFUSEES[n]));
    console.info('[character] animations disponibles :', window.characterAnimations);
    document.dispatchEvent(new CustomEvent('b88:animations-ready', {
      detail: { animations: window.characterAnimations }
    }));
  },

  undefined,
  (error) => {
    console.error('[character] chargement impossible :', error);
  }
));

// --- Jamais coupée par l'écran (décision de Tito, 08/12) ---
// Sur les pages du site, on mesure à chaque image où sont sa tête, ses
// mains et ses pieds ; si un bout sort de la fenêtre, elle glisse
// doucement vers l'intérieur (et revient à sa place quand ce n'est plus
// nécessaire). Pas dans le studio photo, qui cadre comme il veut.
const garde = { x: 0, y: 0 };
const GARDE_ACTIVE = !!document.body.dataset.page && new URLSearchParams(location.search).get('edit') !== 'bivouac88admin';
const GARDE_MARGE = 8;
const OS_GARDE = ['head', 'leftHand', 'rightHand', 'leftFoot', 'rightFoot', 'leftToes', 'rightToes',
  'leftLowerArm', 'rightLowerArm', 'leftLowerLeg', 'rightLowerLeg', 'hips'];
const pointGarde = new THREE.Vector3();

// --- Ne pas gêner la vue (décision de Tito, 08/12) ---
// Zones devant lesquelles elle ne reste pas : les cartes et le panneau de
// filtres. Une page peut en ajouter avec l'attribut data-niamh-evite.
// Les liens du pied de page n'y sont plus : elle glissait vers le milieu en
// bas de page, alors qu'elle doit rester dans son coin (Tito 24/12).
const ZONES_EVITEES = '#panneau, [data-niamh-evite]';
// Devant une carte, elle peut rester dans son coin et on peut lui parler
// (Tito 25/12) ; elle s'écarte seulement des boutons posés dessus. Une
// carte en plein écran reste dégagée.
const CARTES = '.leaflet-container';
const BOUTONS_CARTE = '.leaflet-control:not(.leaflet-control-attribution)';
function zonesEvitees() {
  const plein = document.querySelector('.plein .leaflet-container');
  return ZONES_EVITEES + ', ' + (plein ? CARTES : BOUTONS_CARTE);
}
const EVITE_MARGE = 10;
const evite = { t: 0, dx: 0, cache: false };
let canvasCache = false;
function cacherCanvas(oui) {
  if (oui === canvasCache) return;
  canvasCache = oui;
  if (!apparue) return; // pas encore habillée : apparaitre() en tiendra compte
  const c = renderer.domElement;
  c.style.transition = 'opacity .35s';
  c.style.opacity = oui ? '0' : '';
}
function evitement(gauche, droite, bas, haut) {
  // Pas pendant la visite guidée ni quand elle parle : là, on la regarde.
  const occupee = document.querySelector('.b88-tour-overlay, .b88-dialogue.active');
  const maintenant = performance.now();
  if (maintenant - evite.t > 150) {
    evite.t = maintenant;
    evite.dx = 0; evite.cache = false;
    if (!occupee) {
      // Rectangle de Niamh à l'écran (y depuis le haut)
      const nHaut = height - haut, nBas = height - bas, larg = droite - gauche;
      const genants = [];
      document.querySelectorAll(zonesEvitees()).forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        if (r.right <= gauche || r.left >= droite || r.bottom <= nHaut || r.top >= nBas) return;
        genants.push(r);
      });
      if (genants.length) {
        const g = Math.min(...genants.map((r) => r.left));
        const d = Math.max(...genants.map((r) => r.right));
        const versDroite = d + EVITE_MARGE + larg <= width - GARDE_MARGE ? d + EVITE_MARGE - gauche : null;
        const versGauche = g - EVITE_MARGE - larg >= GARDE_MARGE ? g - EVITE_MARGE - droite : null;
        if (versDroite === null && versGauche === null) evite.cache = true;
        else if (versGauche === null || (versDroite !== null && Math.abs(versDroite) <= Math.abs(versGauche))) evite.dx = versDroite;
        else evite.dx = versGauche;
      }
    }
  }
  cacherCanvas(evite.cache);
  return evite;
}

// Rectangle de son corps à l'écran d'après son squelette, donc juste dans
// toutes les poses (y depuis le bas). null si elle n'est pas prête.
function cadreCorps() {
  if (!vrm || !runner || !personnage) return null;
  runner.updateWorldMatrix(true, true);
  const echelle = personnage.scale.x * runner.scale.x;
  let gauche = Infinity, droite = -Infinity, bas = Infinity, haut = -Infinity;
  for (const nom of OS_GARDE) {
    const os = vrm.humanoid.getRawBoneNode(nom);
    if (!os) continue;
    os.getWorldPosition(pointGarde);
    // marge autour de chaque os : cheveux, mains, semelles
    const r = (nom === 'head' ? 0.2 : nom.endsWith('Toes') || nom.endsWith('Foot') ? 0.1 : 0.07) * echelle;
    gauche = Math.min(gauche, pointGarde.x - r);
    droite = Math.max(droite, pointGarde.x + r);
    bas = Math.min(bas, pointGarde.y - r);
    haut = Math.max(haut, pointGarde.y + r);
  }
  return Number.isFinite(gauche) ? { gauche, droite, bas, haut, echelle } : null;
}

function gardeEcran(dt) {
  if (!GARDE_ACTIVE || !runner) return;
  const cadre = cadreCorps();
  if (!cadre) return;
  let { gauche, droite, bas, haut } = cadre;
  // la mesure inclut le décalage actuel : on raisonne sans lui
  gauche -= garde.x; droite -= garde.x; bas -= garde.y; haut -= garde.y;
  // Elle ne se met pas devant une carte ou les filtres : elle s'écarte sur
  // le côté libre, ou s'efface s'il n'y a pas la place (décision Tito 08/12).
  const ev = evitement(gauche, droite, bas, haut);
  gauche += ev.dx; droite += ev.dx;
  let cx = ev.dx, cy = 0;
  if (droite - gauche > width - 2 * GARDE_MARGE) cx += width / 2 - (gauche + droite) / 2;
  else if (gauche < GARDE_MARGE) cx += GARDE_MARGE - gauche;
  else if (droite > width - GARDE_MARGE) cx += width - GARDE_MARGE - droite;
  if (bas < GARDE_MARGE) cy = GARDE_MARGE - bas;
  else if (haut > height - GARDE_MARGE) cy = height - GARDE_MARGE - haut;
  const k = garde.pret ? Math.min(1, dt * 6) : 1;
  garde.pret = true;
  garde.x += (cx - garde.x) * k;
  garde.y += (cy - garde.y) * k;
  runner.position.set(posX + garde.x, posY + garde.y, 0);
}

// --- Canne à pêche (page Météo & pêche, bivouac.js) ---
// Une vraie petite canne en 3D, tenue à deux mains pendant l'animation
// « Fishing » : elle part de la main la plus basse, passe par l'autre et
// file vers l'avant ; le fil tombe du scion jusqu'au bouchon, devant elle.
let canne = null;
let canneVoulue = false;
const LONGUEUR_CANNE = 1.15; // mètres (Niamh mesure ~1,55 m)
function fabriquerCanne() {
  const g = new THREE.Group();
  const brin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.011, LONGUEUR_CANNE, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b2a1a, roughness: 0.6 })
  );
  brin.position.y = LONGUEUR_CANNE / 2;
  g.add(brin);
  const poignee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.26, 10),
    new THREE.MeshStandardMaterial({ color: 0xc9a06a, roughness: 0.9 })
  );
  poignee.position.y = 0.05;
  g.add(poignee);
  const moulinet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14),
    new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0.6, roughness: 0.4 })
  );
  moulinet.rotation.z = Math.PI / 2;
  moulinet.position.set(0.03, 0.2, 0);
  g.add(moulinet);
  const fil = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.85 })
  );
  fil.frustumCulled = false;
  const bouchon = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9412b, roughness: 0.5 })
  );
  return { g, fil, bouchon };
}
window.characterCanne = (oui) => { canneVoulue = !!oui; };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _dir = new THREE.Vector3(), _haut = new THREE.Vector3(0, 1, 0);
let tempsCanne = 0;
function animerCanne(dt) {
  const visible = canneVoulue && currentName === 'Fishing' && vrm && personnage;
  if (!visible) {
    if (canne) canne.g.visible = canne.fil.visible = canne.bouchon.visible = false;
    return;
  }
  if (!canne) {
    canne = fabriquerCanne();
    personnage.add(canne.g, canne.fil, canne.bouchon);
  }
  tempsCanne += dt;
  const md = vrm.humanoid.getRawBoneNode('rightHand');
  const mg = vrm.humanoid.getRawBoneNode('leftHand');
  if (!md || !mg) return;
  personnage.updateWorldMatrix(true, true);
  personnage.worldToLocal(md.getWorldPosition(_a));
  personnage.worldToLocal(mg.getWorldPosition(_b));
  const bas = _a.y < _b.y ? _a : _b;
  const haut = bas === _a ? _b : _a;
  // l'axe des deux mains, penché vers l'avant (vers l'eau)
  _dir.subVectors(haut, bas);
  if (_dir.lengthSq() < 1e-6) _dir.set(0, 1, 0);
  _dir.normalize().multiplyScalar(0.7).add(new THREE.Vector3(0, 0.25, 0.75)).normalize();
  canne.g.position.copy(bas).addScaledVector(_dir, -0.12);
  canne.g.quaternion.setFromUnitVectors(_haut, _dir);
  const scion = canne.g.position.clone().addScaledVector(_dir, LONGUEUR_CANNE);
  // le bouchon flotte devant elle, au sol de la scène, et dandine un peu
  // Il tombe au centre de la mare si elle est posée (decor3d.js), sinon
  // un peu devant le scion.
  const flotte = window.__ciblePeche
    ? personnage.worldToLocal(window.__ciblePeche.clone())
    : new THREE.Vector3(scion.x + _dir.x * 0.5, 0.13, scion.z + _dir.z * 0.5);
  flotte.y += 0.02 + Math.sin(tempsCanne * 2.3) * 0.012;
  canne.bouchon.position.copy(flotte);
  const pos = canne.fil.geometry.attributes.position;
  pos.setXYZ(0, scion.x, scion.y, scion.z);
  pos.setXYZ(1, flotte.x, flotte.y + 0.03, flotte.z);
  pos.needsUpdate = true;
  canne.g.visible = canne.fil.visible = canne.bouchon.visible = true;
  // repère du bouchon à l'écran, pour poser la mare (bivouac.js)
  canne.bouchon.getWorldPosition(_a);
  window.__bouchonEcran = { x: _a.x, y: height - _a.y };
}

// Repères à l'écran pour le décor du bivouac (bivouac.js)
// Pieds : x à l'écran, y depuis le BAS de la fenêtre (comme characterMoveTo).
window.characterPieds = () => ({ x: posX + garde.x, y: posY + garde.y });
// Un os (nom VRM : hips, head, leftFoot…) à l'écran, y depuis le HAUT.
window.characterOsEcran = (nom) => {
  const os = vrm?.humanoid.getRawBoneNode(nom);
  if (!os) return null;
  os.getWorldPosition(_b);
  return { x: _b.x, y: height - _b.y };
};
// Fondu de Niamh (elle entre dans sa tente…)
window.characterOpacite = (valeur, duree = 0.5) => {
  container.style.transition = `opacity ${duree}s`;
  container.style.opacity = String(valeur);
};

// --- Boucle d'animation ---
const clock = new THREE.Clock();
let enPause = false; // studio photo : figer Niamh sur une image
const SUR_PLACE = new Set(['Running', 'Fast_Run']);
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.1);
  if (mixer && !enPause) mixer.update(dt);
  // Courses jouées sur place : l'animation Mixamo avance d'elle-même puis
  // revient en arrière à chaque boucle (Niamh « sautait »). Le bassin
  // reste au-dessus de ses pieds ; c'est le code qui la déplace.
  if (vrm && SUR_PLACE.has(currentName)) {
    const bassin = vrm.humanoid.getNormalizedBoneNode('hips');
    bassin.position.x = reposBassinCorps.x;
    bassin.position.z = reposBassinCorps.z;
  }
  if (runner) runner.position.set(posX + garde.x, posY + garde.y, 0);
  if (vrm) gardeEcran(dt);
  if (vrm) { animerVisage(dt, enPause); aPoser = false; }
  if (vrm) animerCanne(dt);
  decor3d.animer(dt);
  updatePointerEvents();
  renderer.render(scene, camera);
}
tick();

// --- API publique ---
window.characterPlay = (name) => {
  enPause = false; // une nouvelle animation repart toujours
  playAnimation(name);
};

// Studio photo : changement net, sans fondu. Entre deux poses très
// différentes, le fondu la tordait dans tous les sens.
window.characterPoser = async (name) => {
  if (!catalogue.has(name) && !actions[name]) return;
  currentName = name;
  await chargerClip(name);
  if (currentName !== name || !actions[name]) return; // une autre a été demandée entre-temps
  enPause = false;
  mixer.stopAllAction();
  currentAction = null;
  playAnimation(name);
  currentAction.stopFading().setEffectiveWeight(1);
  mixer.update(0);
  aPoser = true;
};

// Pose figée : l'animation est chargée, lancée puis arrêtée sur l'image
// demandée (en secondes). Sert aux poses de l'Atelier de Niamh.
window.characterPlayAt = async (name, secondes = 0) => {
  name = gestePermis(name);
  if (!catalogue.has(name) && !actions[name]) {
    console.warn('[character] animation introuvable :', name);
    return;
  }
  currentName = name;
  await chargerClip(name);
  if (currentName !== name) return; // une autre animation a été demandée entre-temps
  enPause = false;
  playAnimation(name);
  enPause = true;
  window.characterSetTime(secondes);
};

// Nom de l'animation en cours (dialogue.js : retour au repos sans écraser
// une scène qui aurait repris la main).
window.characterCurrentAnimation = () => currentName;

// Durée réelle d'une animation en secondes, vitesse comprise.
window.characterAnimationDuration = (name) => {
  const action = actions[name];
  if (action) return action.getClip().duration / (action.timeScale || 1);
  const entree = catalogue.get(name);
  if (!entree) return 0;
  return entree.duree / (entree.vitesse || VITESSE[name] || 1);
};

// Tenues de saison : saison en cours, liste, et changement à la main
// (outil admin, tests). Le changement de modèle complet, lui, demande de
// recharger la page avec ?saison=…
window.characterSaison = () => saisonActuelle;
window.characterSaisons = () => Object.keys(SAISONS);
window.characterSetSaison = (nom) => {
  if (!SAISONS[nom]) {
    console.warn('[character] saison inconnue :', nom);
    return;
  }
  if (MODE_VRM) changerTenueVrm(nom);
  else appliquerSaison(nom);
};

// Garde-robe (studio photo, Atelier) : habiller Niamh avec n'importe quelles
// pièces et couleurs, sans recharger la page.
//   characterHabiller(['robe-capuche-onepiece.vrm', …], { fichier: { 0: '#4a8c5c' } }, 'Ma tenue')
//   characterHabiller(null) : revient à la tenue de la saison
window.characterHabiller = async (fichiers, couleurs = {}, nom = 'Tenue perso') => {
  if (!MODE_VRM) return false;
  await chargeurPret;
  if (!fichiers) { await vrmPret; return habillerPour(saisonActuelle); }
  const charge = chargerListe(fichiers, nom).then(r => ({ ...r, couleurs: couleurs || {} }));
  await vrmPret;
  return habillerPour(nom, charge);
};
// Le catalogue : tenues toutes prêtes (avec leurs pièces) + celles de « Mes tenues »
window.characterGardeRobe = async () => {
  const { tenues, composees } = await indexerPieces();
  const { mesTenues } = await import('./garde-robe-couleurs.js');
  return { tenues, composees, mesTenues: mesTenues() };
};
window.characterTenuePortee = () => habits.pieces.map(p => p.fichier);

window.characterMoveTo = (x, y) => {
  posX = x;
  posY = y;
};

window.characterRotate = (x, y, z) => {
  if (runner) {
    runner.rotation.x = x * (Math.PI / 180);
    runner.rotation.y = y * (Math.PI / 180);
    runner.rotation.z = z * (Math.PI / 180);
  }
};

// Studio photo (studio-photo.html) : taille, pause, image précise.
window.characterSetSize = (facteur) => {
  if (runner && facteur > 0) runner.scale.setScalar(facteur);
  if (MODE_VRM) { ajusterRessorts(); aPoser = true; }
};
window.characterPause = (oui) => { enPause = !!oui; };
window.characterGetSize = () => (runner ? runner.scale.x : 1);
// Image de Niamh en haute définition (fond transparent), pour l'export du studio.
window.characterSnapshot = (ratio = 3) => {
  const ancien = renderer.getPixelRatio();
  renderer.setPixelRatio(ratio);
  renderer.setSize(width, height, false);
  renderer.render(scene, camera);
  const image = renderer.domElement.toDataURL('image/png');
  renderer.setPixelRatio(ancien);
  renderer.setSize(width, height, false);
  return image;
};
window.characterSetTime = (secondes) => {
  if (!currentAction || !mixer) return;
  currentAction.time = Math.max(0, secondes);
  // Fondu terminé : seule l'animation choisie compte pour l'image figée.
  mixer.stopAllAction();
  currentAction.play();
  currentAction.setEffectiveWeight(1);
  currentAction.time = Math.max(0, secondes);
  mixer.update(0);
  aPoser = true;
};

window.characterGetPosition = () => ({
  x: posX,
  y: posY,
  width: window.__charWidth || 40,
  height: window.__charHeight || 45,
});

// --- Limites du personnage à l'écran ---
window.characterGetScreenBounds = () => {
  if (!runner) return null;
  runner.updateWorldMatrix(true, true);
  camera.updateMatrixWorld(true);
  const rect = renderer.domElement.getBoundingClientRect();
  const halfWidth = (window.__charWidth || 40) / 2;
  const charHeight = window.__charHeight || CONFIG.heightPx;
  const corners = [
    new THREE.Vector3(-halfWidth, 0, 0),
    new THREE.Vector3(halfWidth, 0, 0),
    new THREE.Vector3(-halfWidth, charHeight, 0),
    new THREE.Vector3(halfWidth, charHeight, 0),
  ];

  const projected = corners.map(point => {
    point.applyMatrix4(runner.matrixWorld);
    point.project(camera);
    return {
      x: rect.left + (point.x + 1) * rect.width / 2,
      y: rect.top + (1 - point.y) * rect.height / 2,
    };
  });

  return {
    left: Math.min(...projected.map(point => point.x)),
    right: Math.max(...projected.map(point => point.x)),
    top: Math.min(...projected.map(point => point.y)),
    bottom: Math.max(...projected.map(point => point.y)),
  };
};

// --- Détection des clics et du drag (admin) sur le personnage ---
const CLICK_PADDING_PX = 50; // marge ajoutée autour du perso pour la zone cliquable
const DRAG_THRESHOLD_PX = 5; // distance avant de considérer que c'est un drag, pas un clic
const ADMIN_MODE = new URLSearchParams(window.location.search).get('edit') === 'bivouac88admin';
window.characterSetHitbox = (hitbox) => {
  if (!hitbox || typeof hitbox !== 'object') return;
  const width = Number(hitbox.width);
  const height = Number(hitbox.height);
  const offsetX = Number(hitbox.offsetX);
  const offsetY = Number(hitbox.offsetY);
  if (Number.isFinite(width) && width > 0) currentHitbox.width = width;
  if (Number.isFinite(height) && height > 0) currentHitbox.height = height;
  if (Number.isFinite(offsetX)) currentHitbox.offsetX = offsetX;
  if (Number.isFinite(offsetY)) currentHitbox.offsetY = offsetY;
};

// Nouvelle Niamh : zone de clic agrandie comme elle (réglée pour 275 px).
const FACTEUR_ZONE = MODE_VRM ? CONFIG.vrmHauteurPx / 275 : 1;

// Haut de sa tête à l'écran (nouvelle Niamh seulement), pour poser la bulle
// au-dessus d'elle plutôt que sur son corps.
window.characterGetHeadTop = () => {
  if (!vrm || !runner) return null;
  const point = vrm.humanoid.getNormalizedBoneNode('head').getWorldPosition(new THREE.Vector3());
  point.y += 0.2 * personnage.scale.x * runner.scale.x;
  point.project(camera);
  const rect = renderer.domElement.getBoundingClientRect();
  return rect.top + (1 - point.y) * rect.height / 2;
};

function isOverCharacter(mx, my) {
  if (!runner) return false;
  const bounds = window.characterGetScreenBounds();
  if (!bounds) return false;
  // bounds.bottom = les pieds : la zone se redimensionne autour d'eux.
  const pieds = bounds.bottom;
  const centerX = (bounds.left + bounds.right) / 2 + currentHitbox.offsetX * ECHELLE;
  const centerY = pieds + ((bounds.top + bounds.bottom) / 2 - pieds + currentHitbox.offsetY * FACTEUR_ZONE) * ECHELLE;
  const demiL = currentHitbox.width * FACTEUR_ZONE * ECHELLE / 2;
  const demiH = currentHitbox.height * FACTEUR_ZONE * ECHELLE / 2;
  return (
    mx >= centerX - demiL &&
    mx <= centerX + demiL &&
    my >= centerY - demiH &&
    my <= centerY + demiH
  );
}

// Y a-t-il vraiment un bout de Niamh sous le doigt ? Sa silhouette est suivie
// d'après son squelette : des segments entre deux os, avec une épaisseur (en
// mètres) à chaque bout. Surtout pas en relisant les pixels de l'image : Brave
// brouille cette lecture (protection contre le pistage) et le clic passait
// au travers d'elle.
const SILHOUETTE = [
  ['head', 'head', 0.19, 0.19, 0.08],
  ['head', 'hips', 0.13, 0.17],
  ['leftUpperArm', 'leftLowerArm', 0.08, 0.08], ['leftLowerArm', 'leftHand', 0.08, 0.09],
  ['rightUpperArm', 'rightLowerArm', 0.08, 0.08], ['rightLowerArm', 'rightHand', 0.08, 0.09],
  ['hips', 'leftLowerLeg', 0.17, 0.17], ['leftLowerLeg', 'leftFoot', 0.17, 0.17],
  ['hips', 'rightLowerLeg', 0.17, 0.17], ['rightLowerLeg', 'rightFoot', 0.17, 0.17],
];
function surSaSilhouette(mx, my, marge) {
  const x = mx, y = height - my;
  const echelle = personnage.scale.x * runner.scale.x;
  const os = (nom) => vrm.humanoid.getRawBoneNode(nom)?.getWorldPosition(new THREE.Vector3());
  return SILHOUETTE.some(([de, vers, r1, r2, monte = 0]) => {
    const a = os(de), b = os(vers);
    if (!a || !b) return false;
    const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy;
    const ay = a.y + monte * echelle;
    const t = l2 ? Math.min(1, Math.max(0, ((x - a.x) * vx + (y - ay) * vy) / l2)) : 0;
    return Math.hypot(x - a.x - t * vx, y - ay - t * vy) <= (r1 + (r2 - r1) * t) * echelle + marge;
  });
}

// Ce que l'appui vise. Sur elle : c'est pour elle, jamais pour le bouton caché
// derrière. Juste à côté : le lien ou le bouton visible garde son clic, et s'il
// n'y en a pas, c'est encore pour elle. Une fenêtre posée devant elle (sa
// bulle, son champ de question) passe toujours avant.
const CLIQUABLE = 'a, button, input, select, textarea, label, summary, [role="button"], [onclick], [tabindex="0"], .cliquable, .leaflet-container';
function appuiPourNiamh(mx, my, tactile) {
  // Son corps mesuré sur la pose du moment : la zone réglée scène par scène
  // laissait passer des clics sur son buste ou ses jambes.
  const c = cadreCorps();
  if (!c) return isOverCharacter(mx, my);
  const dans = (m) => mx >= c.gauche - m && mx <= c.droite + m && height - my >= c.bas - m && height - my <= c.haut + m;
  if (!dans(0.3 * c.echelle)) return false; // la robe déborde du squelette
  container.style.pointerEvents = 'auto';
  const devant = document.elementFromPoint(mx, my);
  container.style.pointerEvents = 'none';
  if (devant !== renderer.domElement && devant !== container) return false;
  if (surSaSilhouette(mx, my, tactile ? 10 : 4)) return true;
  if (!dans(0)) return false;
  const dessous = document.elementFromPoint(mx, my);
  return !(dessous && dessous.closest(CLIQUABLE));
}

// Bloquer « pointerdown » ne suffit pas : le navigateur envoie quand même le
// « click » qui suit à l'élément du dessous, et la page changeait.
let clicAAvaler = false;
window.addEventListener('click', (event) => {
  if (!clicAAvaler || event.detail === 0) return; // detail 0 : clavier
  clicAAvaler = false;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);

function updatePointerEvents() {
  // Le canvas ne bloque jamais les clics de la page.
  // La détection du personnage est faite au niveau du document.
  container.style.pointerEvents = 'none';
}

window.addEventListener('mousemove', (event) => {
  lastMouseX = event.clientX;
  lastMouseY = event.clientY;
  updatePointerEvents();
});

document.addEventListener('pointerdown', (event) => {
const mx = event.clientX;
const my = event.clientY;

  clicAAvaler = false;
  if (window.B88_NIAMH_CACHEE || canvasCache || renderer.domElement.style.opacity === '0') return;
  if (ADMIN_MODE ? !isOverCharacter(mx, my) : !appuiPourNiamh(mx, my, event.pointerType === 'touch')) return;
  clicAAvaler = !ADMIN_MODE;

  // Le clic concerne le personnage : on évite
  // qu'il soit transmis à l'élément situé dessous.
  event.preventDefault();
  event.stopPropagation();
  const startClientX = event.clientX;
  const startClientY = event.clientY;
  const startPosX = posX;
  const startPosY = posY;
  let dragged = false;

  function movePointer(moveEvent) {
    const dx = moveEvent.clientX - startClientX;
    const dy = moveEvent.clientY - startClientY;

    if (!dragged && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
      if (!ADMIN_MODE) return; // le drag n'est autorisé qu'en mode admin
      dragged = true;
    }
    if (!dragged) return;

    posX = startPosX + dx;
    posY = startPosY - dy; // axe Y inversé (coordonnées Three.js)
  }

  function stopPointer(fin) {
    document.removeEventListener('pointermove', movePointer);
    document.removeEventListener('pointerup', stopPointer);
    document.removeEventListener('pointercancel', stopPointer);

    // Le doigt a fait défiler la page en partant d'elle : ce n'est pas un appui.
    if (fin.type === 'pointercancel' && !dragged) { clicAAvaler = false; return; }

    if (dragged) {
      document.dispatchEvent(new CustomEvent('b88:character-drag'));
    } else {
      document.dispatchEvent(new CustomEvent('b88:character-click'));
    }
  }

  document.addEventListener('pointermove', movePointer);
  document.addEventListener('pointerup', stopPointer);
  document.addEventListener('pointercancel', stopPointer);
}, true);
