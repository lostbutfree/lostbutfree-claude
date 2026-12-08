// decor3d.js — le décor 3D de Niamh, dans la même scène qu'elle.
//
// Modèles libres de droits (CC0) préparés dans Assets/decor/ (Kenney
// Survival Kit, Quaternius Stylized Nature MegaKit), plus quelques objets
// fabriqués ici en code : sa tente, des flammes animées, une mare.
// Catalogue : Assets/decor/decor.json (noms français, groupes, tailles
// réelles en mètres).
//
// Un décor = une liste d'objets posés autour d'elle, en MÈTRES :
//   { id, dx, dz, dy, hauteur, rotY, rotX, rotZ, miroir, echelleXZ, teinte }
//   taille : multiplie la taille (après hauteur) ;
//   teinte : couleur qui multiplie celles du modèle (#rrggbb).
//   dx : à sa droite (+) ou sa gauche (−) à l'écran ; dz : devant (+) ou
//   derrière (−) elle ; hauteur : taille voulue (sinon celle du catalogue).
// Le décor suit ses pieds (ancre « pieds ») ou reste là où il a été posé
// (ancre « fixe »). Il est légèrement incliné vers le visiteur : ce qui est
// derrière elle apparaît un peu plus haut, comme dans un vrai paysage.
//
// API (installée par character.js) :
//   characterDecorCatalogue() → Promise<catalogue>
//   characterDecor(nom, objets, { ancre, incline, fondu, position }) → Promise
//     position : () => { x, y } (px, y depuis le bas) ; le décor suit ce point
//     au lieu de ses pieds (objets posés dans les scènes de l'Atelier)
//   characterDecorBoite(nom) → rectangle à l'écran
//   characterDecorEchelle() → pixels par mètre
//   characterDecorMaj(nom, objets, options) → même chose, sans recharger si
//     ce sont les mêmes objets (curseurs des outils)
//   characterDecorRetirer(nom, fondu)
//   characterDecorListe() → noms des décors posés

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm';

const DOSSIER = new URL('../Assets/decor/', import.meta.url).href;
const TEINTE_KENNEY = new THREE.Color(0.7, 0.58, 0.5);
export const INCLINAISON = THREE.MathUtils.degToRad(12);

export function installerDecor({ scene, loader, pxParMetre, pieds }) {
  let catalogue = null;
  const modeles = new Map(); // fichier → Promise<Object3D>
  const decors = new Map(); // nom → { racine, ancre, x0, y0, items }

  function lireCatalogue() {
    if (!catalogue) {
      catalogue = fetch(DOSSIER + 'decor.json', { cache: 'no-cache' })
        .then(r => r.json())
        .then(c => ({ ...c, parId: new Map(c.objets.map(o => [o.id, o])) }));
    }
    return catalogue;
  }

  function chargerModele(fiche) {
    if (fiche.fabrique) return Promise.resolve(FABRIQUES[fiche.fabrique]());
    if (!modeles.has(fiche.fichier)) {
      modeles.set(fiche.fichier, loader.loadAsync(DOSSIER + fiche.fichier).then(gltf => {
        const objet = gltf.scene;
        objet.traverse(o => {
          if (!o.isMesh) return;
          o.frustumCulled = false;
          // feuilles et herbes : textures à trous (alpha)
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(m => {
            if (m.map && m.alphaTest === 0 && m.transparent) { m.alphaTest = 0.5; m.transparent = false; }
            // Kenney : palette un peu saumon à côté d'elle → tons plus terre
            if (fiche.fichier.startsWith('k-')) m.color.multiply(TEINTE_KENNEY);
          });
        });
        return objet;
      }));
    }
    return modeles.get(fiche.fichier).then(o => o.clone(true));
  }

  // Transparence pour les fondus : chaque objet garde ses matières à lui.
  function preparerFondu(racine) {
    racine.traverse(o => {
      if (!o.isMesh) return;
      o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        m.userData.opaciteBase = m.opacity;
        m.userData.transparentBase = m.transparent;
        m.userData.depthWriteBase = m.depthWrite;
        // Feuilles découpées : le canevas est transparent sur la page, un bord
        // de feuille à demi opaque laisserait voir le fond (liseré clair).
        if (m.alphaTest > 0) {
          m.onBeforeCompile = (s) => {
            s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>',
              '#include <alphatest_fragment>\n\tdiffuseColor.a = opacity;');
          };
        }
      });
    });
  }
  function opacite(racine, k) {
    racine.traverse(o => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        m.transparent = k < 1 || m.userData.transparentBase;
        m.opacity = (m.userData.opaciteBase ?? 1) * k;
        m.depthWrite = k >= 1 && m.userData.depthWriteBase !== false;
      });
    });
    racine.traverse(o => { if (o.isLight) o.intensity = (o.userData.intensiteBase ?? o.intensity) * k; });
  }
  function fondre(racine, de, a, duree) {
    return new Promise(resolve => {
      if (!duree) { opacite(racine, a); return resolve(); }
      const t0 = performance.now();
      const pas = (t) => {
        const k = Math.min(1, (t - t0) / (duree * 1000));
        opacite(racine, de + (a - de) * k);
        if (k < 1) requestAnimationFrame(pas); else resolve();
      };
      requestAnimationFrame(pas);
    });
  }

  async function poser(nom, objets, options = {}) {
    retirer(nom, 0);
    const cat = await lireCatalogue();
    const racine = new THREE.Group();
    racine.name = 'decor-' + nom;
    racine.rotation.x = options.incline === false ? 0 : INCLINAISON;
    const contenu = new THREE.Group();
    racine.add(contenu);
    const p = pieds();
    const decor = { racine, ancre: options.ancre || 'pieds', x0: p.x, y0: p.y, position: options.position, items: [] };
    decors.set(nom, decor);

    const charges = await Promise.all((objets || []).map(async (spec) => {
      const fiche = cat.parId.get(spec.id);
      if (!fiche) { console.warn('[decor] objet inconnu :', spec.id); return null; }
      const modele = await chargerModele(fiche);
      const groupe = new THREE.Group();
      if (spec.teinte) {
        const teinte = new THREE.Color(spec.teinte);
        modele.traverse(o => {
          if (!o.isMesh) return;
          o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.color?.multiply(teinte));
        });
      }
      groupe.add(modele);
      // objets livrés ensemble (ex. feu de camp + ses flammes)
      const autres = [];
      for (const autre of fiche.avec || []) {
        const f = cat.parId.get(autre);
        if (!f) continue;
        const m = await chargerModele(f);
        groupe.add(m);
        autres.push({ m, f });
      }
      groupe.userData.modele = { modele, fiche, autres };
      disposer(groupe, spec);
      groupe.userData.spec = spec;
      return groupe;
    }));
    if (decors.get(nom) !== decor) return; // retiré entre-temps
    charges.filter(Boolean).forEach(g => { contenu.add(g); decor.items.push(g); });
    preparerFondu(racine);
    placer(decor);
    scene.add(racine);
    await fondre(racine, 0, 1, options.fondu ?? 0.6);
  }

  // Taille, place et rotation d'un objet d'après sa fiche
  function disposer(groupe, spec) {
    const { modele, fiche, autres } = groupe.userData.modele;
    const echelle = spec.hauteur && fiche.hauteur_m ? fiche.echelle * spec.hauteur / fiche.hauteur_m : fiche.echelle;
    modele.scale.setScalar(echelle * (spec.taille || 1));
    if (spec.echelleXZ) { modele.scale.x *= spec.echelleXZ; modele.scale.z *= spec.echelleXZ; }
    if (spec.miroir) modele.scale.x *= -1;
    for (const { m, f } of autres) m.scale.setScalar(f.echelle * (spec.taille || 1));
    groupe.position.set(spec.dx || 0, spec.dy || 0, spec.dz || 0);
    groupe.rotation.set(THREE.MathUtils.degToRad(spec.rotX || 0), THREE.MathUtils.degToRad(spec.rotY || 0), THREE.MathUtils.degToRad(spec.rotZ || 0));
    groupe.userData.spec = spec;
  }

  // Mise à jour sans recharger : si ce sont les mêmes objets (même ordre,
  // mêmes teintes), seules leurs places/tailles/rotations changent.
  function mettreAJour(nom, objets, options = {}) {
    const decor = decors.get(nom);
    const memes = decor && decor.items.length === (objets || []).length &&
      decor.items.every((g, i) => g.userData.spec.id === objets[i].id && (g.userData.spec.teinte || '') === (objets[i].teinte || ''));
    if (!memes) return poser(nom, objets, { fondu: 0, ...options });
    decor.items.forEach((g, i) => disposer(g, objets[i]));
    return Promise.resolve();
  }

  function retirer(nom, duree = 0.6) {
    const decor = decors.get(nom);
    if (!decor) return Promise.resolve();
    decors.delete(nom);
    let mare = false;
    decor.racine.traverse(o => { if (o.userData.estMare) mare = true; });
    if (mare) window.__ciblePeche = null;
    return fondre(decor.racine, 1, 0, duree).then(() => {
      scene.remove(decor.racine);
      decor.racine.traverse(o => {
        if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
      });
    });
  }

  function placer(decor) {
    const s = pxParMetre();
    const p = decor.position ? decor.position() : decor.ancre === 'fixe' ? { x: decor.x0, y: decor.y0 } : pieds();
    if (!p) return;
    decor.racine.position.set(p.x, p.y, 0);
    decor.racine.scale.setScalar(s);
  }

  // Animation : flammes, rides, lueurs ; à chaque image (character.js)
  let temps = 0;
  function animer(dt) {
    temps += dt;
    for (const decor of decors.values()) {
      placer(decor);
      decor.racine.traverse(o => { if (o.userData.animer) o.userData.animer(temps, dt); });
    }
  }

  window.characterDecorCatalogue = lireCatalogue;
  window.characterDecor = poser;
  window.characterDecorRetirer = retirer;
  window.characterDecorMaj = mettreAJour;
  window.characterDecorListe = () => [...decors.keys()];
  window.characterDecorEchelle = pxParMetre;
  // Rectangle d'un décor à l'écran (px, haut/gauche depuis le coin haut
  // gauche de la fenêtre), pour le saisir à la souris dans l'Atelier.
  const boite = new THREE.Box3();
  window.characterDecorBoite = (nom) => {
    const decor = decors.get(nom);
    if (!decor || !decor.items.length) return null;
    boite.setFromObject(decor.racine);
    if (boite.isEmpty()) return null;
    const H = window.innerHeight;
    return { left: boite.min.x, right: boite.max.x, top: H - boite.max.y, bottom: H - boite.min.y };
  };
  return { animer };
}

// ---------------------------------------------------------------
// Objets fabriqués en code
// ---------------------------------------------------------------

const FEU_VERTEX = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FEU_FRAGMENT = `
  uniform float t; uniform float graine; uniform float opacite; varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
  float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * n(p); p *= 2.03; a *= 0.5; } return v; }
  void main() {
    float y = vUv.y;
    float x = (vUv.x - 0.5) * 2.0;
    float bruit = fbm(vec2(x * 1.8 + graine, y * 2.6 - t * 2.4 + graine));
    x += (bruit - 0.5) * 0.9 * y;
    // goutte : large en bas, pointue en haut
    float largeur = pow(1.0 - y, 0.9) * smoothstep(0.0, 0.22, y + 0.06) * 0.95;
    float forme = 1.0 - abs(x) / max(largeur, 0.001);
    float i = forme - bruit * y * 1.25 + 0.15;
    if (i <= 0.0) discard;
    float a = smoothstep(0.0, 0.35, i);
    vec3 c = mix(vec3(0.75, 0.12, 0.03), vec3(1.0, 0.48, 0.08), smoothstep(0.1, 0.5, i));
    c = mix(c, vec3(1.0, 0.86, 0.45), smoothstep(0.55, 0.95, i) * (1.0 - y * 0.6));
    gl_FragColor = vec4(c * a * opacite, a * opacite);
  }`;

let haloTexture = null;
function textureHalo() {
  if (haloTexture) return haloTexture;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const d = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(255,170,80,0.9)');
  d.addColorStop(0.4, 'rgba(230,110,40,0.35)');
  d.addColorStop(1, 'rgba(120,40,10,0)');
  x.fillStyle = d;
  x.fillRect(0, 0, 128, 128);
  haloTexture = new THREE.CanvasTexture(c);
  haloTexture.colorSpace = THREE.SRGBColorSpace;
  return haloTexture;
}

function toile(couleur, options = {}) {
  return new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.85, side: THREE.DoubleSide, ...options });
}

export const FABRIQUES = {
  // Sa tente : une canadienne en toile vert forêt, porte ouverte, une
  // petite lanterne allumée dedans. Origine au sol, au centre ; la porte
  // regarde le visiteur (+z). 1,25 m de haut, 1,9 m de large, 2,2 m de long.
  tente() {
    const g = new THREE.Group();
    const L = 2.2, l = 1.9, h = 1.25, porte = 0.36;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    // une face plane à partir de ses coins (dans l'ordre)
    const face = (pts, materiau) => {
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const idx = [];
      for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, materiau);
      g.add(m);
      return m;
    };
    const dehors = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.FrontSide });
    const dedans = new THREE.MeshStandardMaterial({ color: '#1b2a20', roughness: 1, side: THREE.BackSide });
    const AVG = V(-l / 2, 0, L / 2), AVD = V(l / 2, 0, L / 2), ARG = V(-l / 2, 0, -L / 2), ARD = V(l / 2, 0, -L / 2);
    const FAV = V(0, h, L / 2), FAR = V(0, h, -L / 2);
    // toit (deux pans) : vert dehors, sombre dedans
    const panG = [AVG, FAV, FAR, ARG], panD = [AVD, ARD, FAR, FAV];
    face(panG, dehors('#4a7c55')); face(panG, dedans);
    face(panD, dehors('#355e40')); face(panD, dedans);
    // fond
    face([ARG, FAR, ARD], dehors('#2e5238')); face([ARG, FAR, ARD], dedans);
    // sol de la tente, sombre
    face([AVG, ARG, ARD, AVD].reverse(), new THREE.MeshStandardMaterial({ color: '#2a2418', roughness: 1, side: THREE.DoubleSide }));
    // façade : deux rabats, la porte ouverte au milieu
    const PG = V(-porte, 0, L / 2 + 0.001), PD = V(porte, 0, L / 2 + 0.001), FAV2 = V(0, h, L / 2 + 0.001);
    const rabat = new THREE.MeshStandardMaterial({ color: '#5b8c62', roughness: 0.85, side: THREE.DoubleSide });
    face([V(-l / 2, 0, L / 2 + 0.001), PG, FAV2], rabat);
    face([PD, V(l / 2, 0, L / 2 + 0.001), FAV2], rabat);
    // coutures : faîtière et bords
    const fil = new THREE.LineBasicMaterial({ color: '#24402c' });
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([FAV, FAR]), fil));
    // mât, tendeur, sardine
    const bois = new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.9 });
    const mat = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, h + 0.12, 6), bois);
    mat.position.set(0, (h + 0.12) / 2, L / 2 + 0.03);
    g.add(mat);
    const corde = new THREE.LineBasicMaterial({ color: '#e8dfc8' });
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, h + 0.1, L / 2 + 0.03), V(0, 0, L / 2 + 0.85)]), corde));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, h + 0.1, -L / 2 - 0.03), V(0, 0, -L / 2 - 0.85)]), corde));
    // fanion orange (touche du site)
    const fanion = face([V(0, h + 0.12, L / 2 + 0.03), V(0.24, h + 0.07, L / 2 + 0.03), V(0, h + 0.01, L / 2 + 0.03)],
      new THREE.MeshBasicMaterial({ color: '#e58e26', side: THREE.DoubleSide }));
    fanion.userData.animer = (t) => { fanion.rotation.y = Math.sin(t * 3) * 0.2; };
    // lanterne au fond, et sa lueur
    const lanterne = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a' }));
    lanterne.position.set(0.2, 0.25, -L / 2 + 0.45);
    g.add(lanterne);
    const lueur = new THREE.PointLight('#ffb347', 1.2, 2.5, 2);
    lueur.userData.intensiteBase = 1.2;
    lueur.position.copy(lanterne.position);
    g.add(lueur);
    return g;
  },

  // Flammes de feu de camp, à poser sur « Feu de camp » (k-campfire-pit).
  // Des langues de feu dessinées par un petit shader (bruit qui monte,
  // dégradé rouge → orange → jaune, lumière additive), un halo au sol,
  // des braises, et une lumière chaude qui vacille (elle éclaire Niamh).
  flammes() {
    const g = new THREE.Group();
    const langues = [
      { x: 0, z: 0.02, l: 0.42, h: 0.62, graine: 0.0 },
      { x: -0.08, z: -0.03, l: 0.3, h: 0.45, graine: 3.1 },
      { x: 0.09, z: -0.02, l: 0.28, h: 0.4, graine: 7.4 },
    ];
    langues.forEach((k) => {
      const mat = new THREE.ShaderMaterial({
        uniforms: { t: { value: 0 }, graine: { value: k.graine }, opacite: { value: 1 } },
        vertexShader: FEU_VERTEX, fragmentShader: FEU_FRAGMENT,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(k.l, k.h), mat);
      m.position.set(k.x, k.h / 2 + 0.02, k.z);
      m.renderOrder = 2;
      m.userData.animer = (t) => {
        const u = m.material.uniforms;
        u.t.value = t;
        u.opacite.value = m.material.opacity;
        // toujours face au visiteur, même dans un décor tourné
        m.quaternion.copy(g.parent ? g.parent.getWorldQuaternion(new THREE.Quaternion()).invert() : new THREE.Quaternion());
      };
      g.add(m);
    });
    // halo chaud au sol
    const halo = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({
      map: textureHalo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55,
    }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.03;
    halo.userData.animer = (t) => { halo.scale.setScalar(1 + Math.sin(t * 9) * 0.04 + Math.sin(t * 5.3) * 0.03); };
    g.add(halo);
    // braises qui montent
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffcf70', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const decal = i / 7;
      b.userData.animer = (t) => {
        const k = (t * 0.45 + decal) % 1;
        b.position.set(Math.sin((t + i) * 1.7) * 0.1 * k + (i % 3 - 1) * 0.04, 0.25 + k * 0.8, 0.03);
        b.scale.setScalar(1.2 - k);
      };
      g.add(b);
    }
    const lumiere = new THREE.PointLight('#ff9a3c', 1.8, 4.5, 2);
    lumiere.position.y = 0.35;
    lumiere.userData.intensiteBase = 1.8;
    lumiere.userData.animer = (t) => {
      lumiere.intensity = lumiere.userData.intensiteBase * (0.85 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.07) * (lumiere.userData.facteur ?? 1);
    };
    g.add(lumiere);
    return g;
  },

  // Une petite mare (vue un peu de haut grâce à l'inclinaison du décor),
  // avec des rides qui s'élargissent autour du bouchon.
  mare() {
    const g = new THREE.Group();
    const berge = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: '#5c7a4a', roughness: 1 }));
    berge.scale.set(1.25, 0.85, 1);
    berge.rotation.x = -Math.PI / 2;
    g.add(berge);
    const eau = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: '#5e93a3', roughness: 0.15, metalness: 0.2 }));
    eau.scale.set(1.15, 0.75, 1);
    eau.rotation.x = -Math.PI / 2;
    eau.position.y = 0.01;
    g.add(eau);
    g.userData.estMare = true;
    // centre de la mare, pour que le bouchon de sa canne s'y pose
    const centre = new THREE.Vector3();
    g.userData.animer = () => { g.getWorldPosition(centre); window.__ciblePeche = centre; };
    for (let i = 0; i < 2; i++) {
      const ride = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.115, 32), new THREE.MeshBasicMaterial({ color: '#eaf6f8', transparent: true }));
      ride.rotation.x = -Math.PI / 2;
      ride.position.y = 0.02;
      ride.userData.animer = (t) => {
        const k = (t * 0.45 + i * 0.5) % 1;
        ride.scale.setScalar(0.6 + k * 3.2);
        ride.material.opacity = 0.8 * (1 - k);
      };
      g.add(ride);
    }
    return g;
  },
};
