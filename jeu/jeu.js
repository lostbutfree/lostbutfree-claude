/* « Lost in Games », le jeu de gestion et de vélo de Lost but Free (prototype).
   physique.js fait rouler, parcours.js dit où, decor.js et cycliste.js dessinent, sons.js chante. Ici : la partie. */
import { pouces, Panneaux, recul as reculDoigt, DEVANT, enGrand, couche } from './mobile.js';
import { T, Pate, BOIS, TEMPS, VENT } from './formes.js';
import { LISTE, construire, routeDeLaSemaine, etape } from './parcours.js';
import { CHAPITRES, OUVRE } from './courses.js';
import { cetteSemaine, hebdo } from './jour.js';
import { Fantome, Trace, lire as lireFantome, garder as garderFantome, effacer as effacerFantomes } from './fantome.js';
import { relever, annoncer } from './trophees.js';
import { COULEURS, LAMPES, lampe, pastilles, verifier, teinte, ouvrir as exploits, recompense, prochain, annonce, aVoir } from './exploits.js';
import { Velo, PALIERS, DUREE_BOOST, EQUILIBRE } from './physique.js';
import { Cycliste } from './cycliste.js';
import { Decor, DECALE } from './decor.js';
import * as sons from './sons.js';
import { developper } from './brut.js';
import { PERSOS, NOMS, image, copainDe } from './persos.js';
import { temps, ouvrir as classement, vainqueur, publierTout, entrer, dePassage, podium, formulaire, inscrit, connecte, visible, maFiche, montrerMaFiche, effacerEnLigne } from './classement.js';
import * as sauvegarde from './sauvegarde.js';
import { surveiller } from './maj.js';
import * as V from './voyage.js';
import { Camp } from './camp.js';
import { Meteo } from './meteo.js';
import * as G from './gestion.js';
import { Clairiere, METEO } from './clairiere.js';
import { valide as histoireValide, chapitre } from './histoire.js';
import { Figures, valeur } from './figures.js';
import { NOMS_OR, paliers, medaille, gagnees, but, detail, manque } from './medailles.js';
import { Ecole, LECONS, DEFIS, MODULES, bases, parc } from './ecole.js';
import { bulles, geste } from './bulles.js';
import { niamh, animer, assis } from './elfes.js';
import { charger } from './humain.js';
import { chargerObjets } from './objets.js';
import { ouverte as enFenetre, valider } from './fenetres.js';

const $ = s => document.querySelector(s), montre = (e, oui) => { e.hidden = !oui; };
const MOTS = { renard: 'Le Renard. J’ai un vélo, des collets, et pas de questions.', hibou: 'Le Hibou. Je dors mal, autant que ça serve : je prends le guet.', ours: 'L’Ours. Je porte ce que tu ne portes plus.', cerf: 'Le Cerf. Je connais ces bois. Enfin, je les connaissais.', grenouille: 'La Grenouille. Il y a des truites plus bas, j’ai vu les ronds.', raton: 'Le Raton. Je récupère, je répare, je ne vole pas.', herisson: 'Le Hérisson. Je roule derrière, et je parle peu.', loutre: 'La Loutre. Pose le camp près de l’eau, je fais le reste.', abeille: 'L’Abeille. J’ai perdu mes ruches, pas la main.', tito: 'Lost, but free !' };
const CLE = (/^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:') + 'jeu';
let memo = { perso: 'tito', records: {}, muet: false }; try { Object.assign(memo, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch (e) { /* stockage refusé : on joue quand même */ }
const garder = () => { annoncer(relever(memo), () => etat !== 'joue' && etat !== 'pause' && !(camp && camp.joue)); memo.quand = Date.now(); sauvegarde.noter(); try { localStorage.setItem(CLE, JSON.stringify(memo)); } catch (e) { /* idem */ } };
function saine() { if (!PERSOS[memo.perso]) memo.perso = 'tito'; if (!V.valide(memo.voyage)) memo.voyage = null; memo.clairiere = G.migrer(memo.clairiere); if (!G.valide(memo.clairiere) || !histoireValide(memo.clairiere.h)) memo.clairiere = null; if (!memo.records) memo.records = {};
  for (const p of LISTE) { const r = memo.records[p.id]; if (r && (r.v || 1) !== p.edition) memo.records[p.id] = { t: 1e5, e: r.e, v: p.edition }; } } saine();      // route redessinée : elle reste finie, mais l'ancien temps ne vaut plus

/* ---------- Image ---------- */
let rendu;
try { rendu = new T.WebGLRenderer({ canvas: $('#scene'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#attente').classList.add('rate'); $('#attente p').textContent = 'Ton navigateur ne sait pas afficher la 3D, désolé.'; throw e; }
const tactile = matchMedia('(pointer: coarse)').matches;
rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap; rendu.autoClear = true; developper(rendu, 1.45);
const scene = new T.Scene(), FOV = 32, cam = new T.PerspectiveCamera(FOV, 1, .5, 700); let ratio = 1, loin = 15, finesse = Math.min(devicePixelRatio || 1, tactile ? 1.75 : 2);
const phare = new T.SpotLight('#ffe2a8', 0, 26, .5, .7, 1); scene.add(phare, phare.target);
function taille() { const l = innerWidth, h = innerHeight; rendu.setPixelRatio(finesse); rendu.setSize(l, h, false); ratio = l / h; cam.aspect = ratio; const t = 2 * Math.tan(FOV * Math.PI / 360); loin = Math.max(13.2, 7.2 / (t * ratio)); cam.updateProjectionMatrix(); if (decor) pixels(); if (vueMenu && etat === 'menu') cadrer(); }
const pixels = () => { decor.air.material.uniforms.px.value = innerHeight * finesse / (2 * Math.tan(FOV * Math.PI / 360)); };
addEventListener('resize', taille);

/* ---------- Poussière, neige et éclaboussures ---------- */
const NP = 90, grains = []; let gi = 0; const gGeo = new T.IcosahedronGeometry(1, 0), nuee = new T.InstancedMesh(gGeo, new T.MeshLambertMaterial(), NP), mz = new T.Matrix4(); nuee.frustumCulled = false; scene.add(nuee);
for (let i = 0; i < NP; i++) { grains.push({ v: 0 }); nuee.setColorAt(i, new T.Color('#fff')); }
function jeter(n, x, y, c, vx, vy, t = .09) { const k = new T.Color(c); for (let i = 0; i < n; i++) { const g = grains[gi]; Object.assign(g, { x: x + (Math.random() - .5) * .3, y, z: (Math.random() - .5) * .5, vx: vx + (Math.random() - .5) * 2, vy: vy * (.4 + Math.random()), vz: (Math.random() - .5) * 1.5, v: 1, t: t * (.5 + Math.random()) }); nuee.setColorAt(gi, k); gi = (gi + 1) % NP; } nuee.instanceColor.needsUpdate = true; }
function pousser(dt) { grains.forEach((g, i) => { if (g.v > 0) { g.v -= dt * 1.7; g.vy -= 7 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; } const s = g.v > 0 ? g.t * Math.sin(Math.min(1, g.v) * Math.PI * .9 + .1) : 0; mz.makeScale(s, s, s).setPosition(g.x || 0, g.y || 0, g.z || 0); nuee.setMatrixAt(i, mz); }); nuee.instanceMatrix.needsUpdate = true; }

/* ---------- La partie ---------- */
let vueMenu = null, fantome, trace, nbBoucles = 0, voyage = null, camp, clairiere, meteo, elfe, figures = new Figures(), defi = null, vol = 0, ecole = null; const cleDe = p => `${p.id}-${p.edition}`;
let decor, parcours, velo, perso, etat = 'menu', amis = [], sauves = [], nbLucioles = 0, cx = 0, cy = 0, zoom = 1, tourne = 0, vitesseVue = 0;
const SABLE = { foret: '#6d5742', cote: '#8a7557', col: '#c8cfd5', volcan: '#4a3e3a' }, sable = () => SABLE[parcours.decor] || decor.d.terre;
/* v : le voyage en cours, ou rien pour une course libre */
function preparer(id, v = null) {
  if (camp) camp.quitter(); if (clairiere) clairiere.fermer(); voyage = v; const C = v ? V.conditions(v) : undefined;
  if (decor) decor.fermer(); amis.forEach(a => { scene.remove(a.g); a.g.traverse(o => { if (o.skeleton) o.skeleton.dispose(); if (o.isMesh && o !== a.t) o.geometry.dispose(); }); }); parcours = construire(id); const ciel = v ? V.ciel(v) : parcours.ciel || 'soleil', M = V.METEOS[ciel]; if (C) parcours.duree = Math.round(parcours.duree * C.jour); decor = new Decor(scene, parcours); decor.ombres(rendu.shadowMap.enabled); pixels(); decor.temps = M; meteo.choisir(ciel); VENT.value = 1 + (M.souffle || 0) * 2.2; $('#brume').style.opacity = M.brume ? M.brume ** 1.5 * .8 : 0;
  const rang = LISTE.findIndex(p => p.id === id); const qui = v && (v.qui || V.attendus(v, parcours.copains.length)); amis = (v ? parcours.copains.slice(0, qui.length) : parcours.copains).map((c, i) => { const nom = v ? qui[i] : copainDe(rang, i, memo.perso), { g, t, y } = assis(nom, 'debout', 'lanterne'), bas = decor.sol(c.x, -1.2), haut = c.y - bas > 2 ? c.y - .9 : bas; g.position.set(c.x, haut, -1.2); g.rotation.y = -.5; if (haut > bas) g.add(perchoir(haut - bas)); scene.add(g); return { ...c, nom, g, t, h: y, pris: false }; });
  velo = new Velo(parcours, C); perso.choisir(memo.perso); habiller(); perso.sol = x => parcours.vu(x); perso.vider(); if (v) v.bande.forEach(n => perso.charger(n)); trace = new Trace(); figures = new Figures(); vol = 0; nbBoucles = nbCanons = 0; fantome.preparer(memo.fantome === false || v ? null : lireFantome(cleDe(parcours))); sauves = []; nbLucioles = 0; meilleurWheeling = 0; decor.assis = null;
  $('#amis').replaceChildren(...amis.map(a => { const i = new Image(); i.src = image(a.nom); i.alt = NOMS[a.nom]; return i; })); $('#lucioles span').textContent = 0; $('#lucioles small').textContent = '/' + parcours.lucioles.length; $('#ecart').textContent = ''; dernierEcart = 0; $('#points').textContent = ''; $('#m-velo img').src = image(memo.perso); ecole = id === 'terrain' ? new Ecole(parcours, memo.ecole || (memo.ecole = [])) : null; document.body.classList.toggle('ecole', !!ecole); if (ecole) publicDuTerrain(); zv = 0; penche = 0; chrono(); cx = velo.x; cy = velo.y; zoom = 1; dejaVu.clear(); elfe.g.visible = !parcours.id.startsWith('clairiere'); elfe.g.position.set(11, decor.sol(11, -1.75), -1.75); elfe.g.rotation.y = -.35;
}
/* Un affût de rondins, pour ceux qu'on attrape en sautant */
function perchoir(h) { const p = new Pate(), B = '#54463a'; for (const x of [-.42, .42]) for (const z of [-.3, .3]) p.barre([x * 1.25, -h - .3, z * 1.2], [x, 0, z], .055, B, .045, 7); for (let i = 0; i < 6; i++) p.poser(new T.BoxGeometry(.16, .05, .8), i % 2 ? '#6b5a48' : '#5f5040', [-.42 + i * .168, -.02, 0]); p.barre([-.5, -h * .7, .32], [.45, -h * .2, .31], .03, B, .03, 6); for (let y = .45; y < h; y += .45) p.barre([.44, -y, .31], [.44, -y, -.31], .025, B, .025, 5); const m = new T.Mesh(p.fin(), BOIS); m.castShadow = true; return m; }
/* Le terrain d'essai : trois copains regardent, à l'atterrissage des grands modules */
function publicDuTerrain() { const l = G.TOUS.filter(n => n !== memo.perso), z = i => parcours.zones[i].x; [[z(4) + 62, -2.5, .2], [z(4) + 64, -2.8, -.2], [z(5) + 27, -3.3, .3], [z(7) + 34, -2.6, .1], [z(9) + 46, -2.9, .2]].forEach(([x, Z, a], i) => { const q = assis(l[i * 2], 'debout'); q.g.position.set(x, decor.sol(x, Z), Z); q.g.rotation.y = a; decor.g.add(q.g); }); }
/* Les bases d'un côté, le bike park de l'autre : on ne montre que les six modules du côté où l'on roule, et un bouton pour passer en face */
function lecons() {
  const L = MODULES[ecole.ici], e = $('#lecons'), fou = ecole.ici >= LECONS.length, D = fou ? LECONS.length : 0, l = fou ? DEFIS : LECONS;
  e.replaceChildren(...l.map((q, i) => { const b = document.createElement('button'), su = ecole.su.includes(q.id); b.type = 'button'; b.dataset.aide = `${q.nom}|${q.pour}.|Clic ou touche ${i + 1} : aller directement à ce module`; b.textContent = `${su ? '✓' : i + 1} ${q.nom}`; b.className = (i + D === ecole.ici ? 'ici ' : '') + (su ? 'su' : ''); b.onclick = () => { module(i + D); b.blur(); }; return b; }));
  const v = document.createElement('button'); v.type = 'button'; v.className = 'face'; v.textContent = fou ? 'Les bases' : 'Le bike park'; v.onclick = () => { module(fou ? 0 : LECONS.length); v.blur(); }; e.append(v);
  $('#lecon b').textContent = tactile || doigt ? L.doigt : L.touche; $('#lecon span').textContent = L.pour;
}
function module(i) { if (!ecole || etat !== 'joue') return; ecole.aller(velo, i); perso.vider(); figures.chute(); cx = velo.x; cy = velo.y; lecons(); }
/* Au bout du terrain : on repart au début ou sur une vraie route */
function finTerrain() {
  garder(); finT = setTimeout(() => { montre($('#hud'), false); const n = bases(ecole.su), m = parc(ecole.su), reste = MODULES.filter(l => !ecole.su.includes(l.id)).map(l => l.nom.toLowerCase()), tout = !reste.length;
    montre($('#medaille'), false); $('#fin h2').textContent = tout ? 'Le bike park est à toi' : n === LECONS.length ? 'Tu sais tout faire, ou presque' : 'Le tour du terrain est fait'; $('#etoiles').replaceChildren(...(m || n === LECONS.length ? DEFIS : LECONS).map(l => { const x = document.createElement('li'); x.textContent = l.nom; if (ecole.su.includes(l.id)) x.className = 'oui'; return x; })); $('#gagnes').replaceChildren(); $('#chiffres').textContent = tout ? 'La même physique t’attend sur les routes, avec un chrono.' : `Il te reste : ${reste.slice(0, 6).join(', ')}${reste.length > 6 ? '…' : ''}. Les six défis du bike park donnent un vélo.`; $('#r-defi').textContent = $('#rang').textContent = ''; montre($('#b-pecher'), false); montre($('#b-classement'), false);
    montre($('#b-suite'), true); $('#b-suite').textContent = `Rouler pour de vrai : ${LISTE[0].nom}`; $('#b-menu').classList.remove('grand'); $('#b-menu').textContent = 'Accueil'; montre($('#fin'), true); $('#fin .boite').focus({ preventScroll: true }); }, 2600);
}
const dejaVu = new Set(); let fb, nbCanons = 0;
const CHUTES = { eau: ['Glacé ! On remonte sur la rive', 'Plouf, et pas la petite flaque', 'L’eau était plus près que prévu'], vide: ['C’était le vide', 'Longue, cette chute', 'En bas, il n’y a rien. Vérifié'], spores: ['Ça chatouille, et ça colle', 'Les spores te recrachent', 'Trop court, vise le chapeau'], chocolat: ['Du chocolat jusqu’aux oreilles', 'Ça colle, mais c’est bon', 'Il fallait sauter la sauce'] };
/* Un mot avant chaque piège nouveau, une fois par course */
const PIEGES = { glace: 'De la glace : plus de freins. Prends ta vitesse avant', feuilles: 'Feuilles mouillées : ça glisse, freine tôt', tapis: 'Les flèches te lancent : laisse-toi faire', fusee: 'Une fusée ! Accroche-toi, ne freine surtout pas', souffle: 'Un courant d’air : entre dedans, il te porte', gravite: 'Ton poids vient de changer', brise: 'Le vent pousse : profite, et saute au bord' }, MOUVANTS = { pendule: 'Un balancier : fonce quand sa lampe passe au vert', chute: 'Le cercle au sol dit où la pierre tombe', boule: 'Elle va et vient : saute quand elle arrive', presse: 'Une presse : fonce quand sa lampe passe au vert' };
function prevenir() { const x = velo.x, e = parcours.effets.find(e => PIEGES[e.genre] && e.x0 > x && e.x0 - x < 11 && !dejaVu.has(e.genre)); if (e) { conseil(e.genre, PIEGES[e.genre], 2600); return; } const d = parcours.dangers.find(d => d.x > x && d.x - x < 14 && !dejaVu.has(d.type)); if (d) { conseil(d.type, MOUVANTS[d.type], 2800); return; } const o = parcours.objets.find(o => (o.type === 'champi' || o.type === 'canon') && o.x > x && o.x - x < 12 && !dejaVu.has(o.type)); if (o) conseil(o.type, o.type === 'canon' ? 'Un canon. Entre dedans, il fait le reste' : 'Ça rebondit tout seul. Saute en touchant : encore plus haut', 2800); }
/* Une route est ouverte si on l'a déjà finie, ou si on a fini assez de routes du chapitre d'avant. ?tout les ouvre toutes, pour essayer */
const TOUT = new URLSearchParams(location.search).has('tout'), finies = i => CHAPITRES[i].routes.filter(id => memo.records[id]).length, chapitreOuvert = i => TOUT || i === 0 || finies(i - 1) >= OUVRE && chapitreOuvert(i - 1), ouverte = p => chapitreOuvert(p.chapitre) || !!memo.records[p.id];
const PORTRAITS = { niamh: '../images/niamh-bulle.webp', aidan: '../images/aidan-112.webp' };
function dire(t, d = 2600, qui = null) { const b = $('#bulle'); b.textContent = geste(t); if (qui) { const i = new Image(); i.src = PORTRAITS[qui]; i.alt = qui === 'niamh' ? 'Niamh' : 'Aidan'; b.prepend(i); } b.classList.toggle('elfe', !!qui); b.classList.add('la'); clearTimeout(fb); fb = setTimeout(() => b.classList.remove('la'), d); }
const conseil = (cle, t, d) => { if (dejaVu.has(cle)) return; dejaVu.add(cle); dire(t, d); };

/* x : essai d'un endroit précis, depuis les plans. Rien n'est alors enregistré. */
let essai = null;
/* Le décompte : 3, 2, 1, le vélo et le chrono ne bougent pas, et on peut déjà tenir Pédaler. pas : la durée d'un chiffre ; plus court quand on recommence. */
let depart = 0, pasDepart = 0, dernier = null;
function compter(pas) { pasDepart = pas; depart = pas * 3; affiche3(pas ? '3' : ''); viser(); if (pas) sons.jouer('compte'); }
/* Les étoiles à gagner : rappelées pendant le décompte, puis un seul petit repère sous le chrono, le meilleur palier encore possible au temps qui passe */
let vises = null; const sansEtoiles = () => !!ecole || !!voyage || essai !== null;
function viser() { vises = sansEtoiles() ? null : paliers(parcours); montre($('#cible'), !!vises); const d = $('#decompte small'); d.textContent = vises && depart ? `Pour l’or ★★★ : ${but(vises[2], parcours).join(' · ')}` : ''; cibler(); }
function cibler() { if (!vises) return; let n = 3; while (n && velo.temps > vises[n - 1].t) n--; const x = n ? `${'★'.repeat(n)} ${temps(vises[n - 1].t * 1000).replace(/,0+$/, '')}` : 'La nuit est tombée', e = $('#cible'); if (e.textContent !== x) e.textContent = x; }
function affiche3(t) { const e = $('#decompte'), b = e.firstElementChild; if (b.textContent === t) return; b.textContent = t; if (t === 'Go !') e.lastElementChild.textContent = ''; e.hidden = !t; b.classList.remove('bat'); void b.offsetWidth; b.classList.add('bat'); }
function decompter(dt) { const n = Math.ceil(depart / pasDepart); depart -= dt; const m = Math.ceil(depart / pasDepart); cmd.saut = cmd.boost = false; if (robot) depart = 0; if (depart > 0) { if (m !== n) { affiche3(`${m}`); sons.jouer('compte'); } return true; } depart = 0; affiche3(robot ? '' : 'Go !'); if (!robot) { sons.jouer('compte', 1); setTimeout(() => { if (!depart) affiche3(''); }, 650); } return false; }
function demarrer(id, x = null, v = null) { enGrand(); sons.reveiller(); if (!defi || defi.route !== id || defi.fait) defi = null; preparer(id, v); if (x === null && !defi && id !== 'terrain') { const d = V.defi(id, amis.length, Math.random, parcours.chapitre > 1); defi = { ...d, route: id, fait: false }; } if (v && !v.sortie) defi = null; montre($('#defi'), x === null && (!!defi || !!v && !!V.objectifs(v).length)); objectifs(); if (defi) $('#defi').textContent = defi.texte; $('#defi').className = ''; essai = x; if (x !== null) { velo.sur = [x]; velo.poser(x); velo.vx = 5; velo.boosts = 2; cx = velo.x; cy = velo.y; } etat = 'joue'; compter(id === 'terrain' || x !== null ? 0 : id === dernier ? .55 : .8); dernier = id; montre($('#menu'), false); montre($('#fin'), false); montre($('#pause'), false); montre($('#hud'), true); montre($('#touches'), tactile || doigt); Object.assign(cmd, { pedale: false, frein: false, saut: false, boost: false, cabre: false }); if (document.activeElement) document.activeElement.blur(); decor.heure(0); clearTimeout(astuceT); if (ecole) { lecons(); dire('Ici, pas de chrono. Tombe autant que tu veux, Tito a déjà tout testé avec ses genoux.', 4600, 'niamh'); return; } dire(tactile || doigt ? 'Garde le doigt sur Pédaler' : 'Garde la flèche droite enfoncée pour pédaler', 2600); if (x === null) conseilNiamh = 1; astuceT = setTimeout(() => { if (etat === 'joue' && !(tactile || doigt)) conseil('roue', 'Flèche du bas : lever la roue avant. Maj : boost, quand il est prêt', 4200); }, 9000); }
/* L'accueil : le bivouac à la tombée du jour, toute la bande autour du feu, dans la saison de la partie en cours */

function accueil() {
  const c = memo.clairiere; preparer('clairiere-' + (c ? G.saison(Math.min(G.FIN, c.jour)) : 2)); etat = 'menu'; amis.forEach(a => { a.g.visible = false; }); decor.monter(4); entourer(); cadrer(); cx = vueMenu.x; cy = vueMenu.y; hv = vueMenu.h; zoom = vueMenu.d * (ratio < 1 ? 1.25 : 1);
  velo.poser(decor.xfeu - (ratio > 1.2 ? 3.75 : 3.9)); velo.arrive = true; perso.corps.visible = true; const x = decor.xfeu + 3.5; elfe.g.visible = true; elfe.g.position.set(x, decor.sol(x, -1.1), -1.1); elfe.g.rotation.y = -.5;
}
function entourer() { (decor.assis || []).forEach(q => decor.g.remove(q.g)); decor.asseoir(G.TOUS.filter(n => n !== memo.perso)); }
function habiller() { const [, c] = LAMPES[lampe(memo)]; perso.repeindre(teinte(memo)); perso.eclairer(c); phare.color.set(c); }
function cadrer() { if ($('#menu').dataset.volet === 'm-qui') { const L = ratio < 1 ? Math.max(2.9, 7.2 * ratio) : 3.1 * ratio, H = L / ratio; vueMenu = { x: velo.x + (ratio < 1 ? 0 : -L * .2), y: velo.y + (ratio < 1 ? .25 - H * .25 : .3), h: -.55, d: L / (.573 * loin * ratio) / (ratio < 1 ? 1.25 : 1), pres: true }; return; }  const L = ratio < 1 ? 9.6 : Math.max(13, 8.6 * ratio), x = decor.xfeu; vueMenu = { x: ratio < 1 ? x - .2 : x - L * .29, y: decor.sol(x, 0) + (ratio < 1 ? -.7 : 2.1), h: .7, d: L / (.573 * loin * ratio) / (ratio < 1 ? 1.25 : 1) }; }
function volet(id = 'm-accueil', focus = true) { for (const e of document.querySelectorAll('#menu .volet')) montre(e, e.id === id); $('#menu').dataset.volet = id; for (const [b, v] of [['#b-accueil', 'm-accueil'], ['#b-qui', 'm-qui']]) $(b).toggleAttribute('aria-current', id === v); $('#menu').scrollTop = 0; if (id === 'm-routes') { feter(); envoyer(); } if (vueMenu && etat === 'menu') cadrer(); if (focus) { const b = $(id === 'm-qui' ? '#persos [aria-checked=true]' : `#${id} button`); if (b) b.focus({ preventScroll: true }); } }
/* La partie du compte arrive pendant qu'on joue : elle attend le retour au menu. memo reste le même objet, camp.js et clairiere.js le tiennent */
let recu = null; function accueillir() { if (!recu) return; const m = sauvegarde.fondre(memo, recu); recu = null; for (const k of Object.keys(memo)) delete memo[k]; Object.assign(memo, m); saine(); try { localStorage.setItem(CLE, JSON.stringify(memo)); } catch (e) { /* stockage refusé */ } if (perso) { perso.choisir(memo.perso); habiller(); } son(); }
function menu() { depart = 0; affiche3(''); accueillir(); accueil(); volet('m-accueil', false); clearTimeout(finT); montre($('#hud'), false); montre($('#touches'), false); montre($('#fin'), false); montre($('#pause'), false); $('#bulle').classList.remove('la'); dessinerMenu(); montre($('#menu'), true); perso.vider(); sons.dormir(false); }
function pause(oui) { if (oui && etat === 'joue') { etat = 'pause'; $('.rappel').replaceChildren(...(tactile || doigt ? [['Pédaler', 'pouce droit'], ['Freiner', 'glisse le pouce droit sur Frein'], ['Sauter, boost', 'pouce gauche'], ['Roue levée', 'pouce gauche, par petits appuis'], ['Salto', 'en l’air, Roue devient Salto : un appui pour un tour, garde pour plusieurs, glisse à gauche pour partir vers l’avant']] : [['Flèche droite', 'pédaler'], ['Flèche gauche', 'freiner'], ['Espace', 'sauter'], ['Flèche du bas', 'roue levée, par petits appuis'], ['Maj', 'boost'], ['En l’air', 'droite et gauche penchent le vélo'], ['R', 'repartir tout de suite']]).map(([a, b]) => { const l = document.createElement('li'), t = document.createElement('b'); t.textContent = a; l.append(t, ` ${b}`); return l; })); $('#pause details').open = false; $('#p-ou').textContent = ecole ? 'Le terrain d’essai' : parcours.nom; $('#p-etoiles').replaceChildren(...(vises || []).map((P, i) => { const l = document.createElement('li'), b = document.createElement('b'); b.textContent = '★'.repeat(i + 1) + '☆'.repeat(2 - i); l.append(b, but(P, parcours).join(' · ')); return l; }).reverse()); montre($('#b-autre'), !voyage); $('#b-autre').textContent = ecole ? 'Choisir une route' : 'Changer de route'; montre($('#b-fantome'), !ecole && !voyage && (!!fantome.f || memo.fantome === false)); montre($('#pause'), true); $('#b-reprendre').focus(); sons.dormir(true); } else if (!oui && etat === 'pause') { etat = 'joue'; if (!ecole && essai === null) compter(.45); montre($('#pause'), false); document.activeElement.blur(); sons.dormir(false); } }
/* La route d'après : la suivante si elle est ouverte, sinon celle qui manque pour ouvrir le chapitre */
function prochaine() { const i = LISTE.findIndex(p => p.id === parcours.id); if (i < 0) return null; const s = LISTE[i + 1]; return s && (ouverte(s) ? s : LISTE.find(p => ouverte(p) && !memo.records[p.id])) || null; }
let finT, astuceT, conseilNiamh = 0;
function arriver() {
  etat = 'camp'; sons.jouer('arrivee'); decor.asseoir(sauves); perso.vider(); cmd.pedale = false; montre($('#touches'), false); finT = setTimeout(() => montre($('#hud'), false), 900);
  if (ecole) { finTerrain(); return; }
  const t = velo.temps, course = { t, duree: parcours.duree, copains: sauves.length, amis: amis.length, lucioles: nbLucioles, chutes: velo.chutes, saltos: velo.saltos, wheeling: meilleurWheeling, points: figures.total, vol };
  if (defi && !defi.fait && essai === null && defi.ok(course)) { defi.fait = true; memo.defis = (memo.defis || 0) + 1; }
  if (voyage && voyage.sortie) { rentrer(course); return; }
  if (voyage) { arriverVoyage(course); return; }
  const fait = { t, l: nbLucioles, p: figures.total, a: sauves.length }, P = paliers(parcours), n = medaille(fait, P), r = memo.records[parcours.id], avantM = gagnees(r, parcours.duree), mieux = !r || t < r.t;
  const bat = essai === null && fantome.f && t < fantome.f.t; if (essai === null && (!lireFantome(cleDe(parcours)) || t < lireFantome(cleDe(parcours)).t)) garderFantome(cleDe(parcours), t, memo.perso, trace.p);
  const gagnes = essai === null ? verifier(memo, { route: parcours.id, jour: hebdo(parcours.id), t, duree: parcours.duree, copains: sauves.length, amis: amis.length, lucioles: nbLucioles, total: parcours.lucioles.length, chutes: velo.chutes, saltos: velo.saltos, wheeling: meilleurWheeling, boucles: nbBoucles, canons: nbCanons, finies: [...Object.keys(memo.records), parcours.id], fantome: bat, points: figures.total, defis: memo.defis || 0 }) : [];
  const F = memo.figures || (memo.figures = {}), avantF = F[parcours.id] || 0; if (essai === null && !hebdo(parcours.id)) F[parcours.id] = Math.max(avantF, figures.total);
  const oublies = amis.length - sauves.length, compte = Math.round((t + oublies * 10) * 1000);
  const nouveau = CHAPITRES.findIndex((_, i) => !chapitreOuvert(i)); if (essai === null) memo.records[parcours.id] = { t: Math.min(t, r ? r.t : 1e9), e: r ? r.e : n, m: Math.max(n, avantM), v: parcours.edition }; garder();
  finT = setTimeout(() => {
    montre($('#hud'), false); $('#fin h2').textContent = essai !== null ? 'Fin de l’essai' : t <= parcours.duree ? 'Arrivé avant la nuit !' : 'Arrivé à la lampe frontale';
    /* La médaille, puis ce que demande la suivante : ce qui est bon, ce qui manque */
    const vise = P[Math.min(2, n)], E = (k, x, c = '') => { const d = document.createElement(k); d.textContent = x; if (c) d.className = c; return d; }, M = $('#medaille'), reste = manque(fait, vise); montre(M, essai === null);
    M.replaceChildren(E('b', '★'.repeat(n) + '☆'.repeat(3 - n), 'grandes'), E('strong', `${NOMS_OR[n]}${n > avantM ? avantM || r ? ' : mieux que la dernière fois !' : ' !' : ''}`), E('span', n > 2 ? 'Tout est réussi dans la même course.' : `Pour ${['le bronze', 'l’argent', 'l’or'][n]}, il te manque ${reste.join(', ').replace(/, ([^,]*)$/, ' et $1')}.`));
    $('#etoiles').replaceChildren(...(essai !== null ? [] : detail(fait, vise).map(([k, a, b, ok]) => { const l = E('li', '', ok ? 'oui' : 'non'); l.append(E('span', k), E('b', `${a}`), E('small', `${k === 'Temps' ? 'en' : 'sur'} ${b}`)); return l; })));
    $('#chiffres').textContent = `${temps(t * 1000)}${essai !== null ? '' : mieux && r ? ' (ton record !)' : r && r.t < 1e5 ? ` (ton record : ${temps(r.t * 1000)})` : ''} · ${velo.chutes ? `${velo.chutes} chute${velo.chutes > 1 ? 's' : ''}` : 'sans une chute'}${velo.saltos ? ` · ${velo.saltos} salto${velo.saltos > 1 ? 's' : ''}` : ''}${meilleurWheeling > 1 ? ` · wheeling de ${meilleurWheeling.toFixed(1).replace('.', ',')} s` : ''}${figures.total > avantF && avantF ? ' · record de figures !' : ''}`; montre($('#b-pecher'), !!decor.etang && essai === null); $('#r-defi').textContent = defi && essai === null ? defi.fait ? `Défi de Niamh réussi : ${defi.texte.toLowerCase()}` : `Défi de Niamh manqué : ${defi.texte.toLowerCase()}. Elle le garde pour la prochaine fois.` : ''; auClassement(compte, oublies); $('#gagnes').replaceChildren(...gagnes.map(x => recompense(x, memo, () => { memo.couleur = x.couleur; garder(); repeindre(); })));
    { const s = essai === null && !gagnes.length && prochain(memo), b = $('#f-suivant'); montre(b, !!s); if (s) { b.replaceChildren(annonce(s)); b.onclick = () => voirExploits(s.id); } } if (essai === null && nouveau > 0 && chapitreOuvert(nouveau)) { const l = document.createElement('li'); l.textContent = `Chapitre ${nouveau + 1} ouvert : ${CHAPITRES[nouveau].nom}`; $('#gagnes').prepend(l); sons.jouer('arrivee'); } if (gagnes.length) sons.jouer('copain');
    $('#bulle').classList.remove('la'); montre($('#fin'), true); $('#fin .boite').focus({ preventScroll: true });   // pas de bouton choisi d'avance : la barre d'espace ne doit rien lancer
    // Après la dernière route, on ne relance rien tout seul : le bouton mis en avant ramène au choix des routes
    const jour = hebdo(parcours.id), derniere = parcours.id === LISTE[LISTE.length - 1].id, s = !jour && prochaine(), suite = essai === null && s; montre($('#b-suite'), !!suite); if (suite) $('#b-suite').textContent = `Route suivante : ${s.nom}`; $('#b-menu').classList.toggle('grand', !suite); $('#b-menu').textContent = suite ? 'Accueil' : 'Choisir une route';
    if (essai === null && derniere) $('#fin h2').textContent = 'Bravo, tu es au bout de la dernière route !';
  }, 3600);
}
/* ---------- Le voyage ---------- */
function gagnes(l) { if (l.length) { sons.jouer('copain'); dire(`★ Exploit : ${l.map(x => x.nom).join(', ')}`, 3600); } }
function arriverVoyage(c) {
  const v = voyage, l = verifier(memo, { ...c, route: parcours.id, total: parcours.lucioles.length, boucles: nbBoucles, canons: nbCanons, finies: Object.keys(memo.records), defis: memo.defis || 0 }); V.arriver(v, { ...c, copains: sauves, amis: amis.length, total: parcours.lucioles.length, defi: !!(defi && defi.fait) });
  if (V.fini(v) || v.j >= V.AVANT_DRAGON - 1) l.push(...verifier(memo, { voyage: true, bande: v.bande.length })); garder();
  finT = setTimeout(() => { montre($('#hud'), false); if (etat === 'camp') camp.soir(v, V.fini(v) ? undefined : c.copains < c.amis ? 'Il en manque. Ils attendront demain, ils ont l’habitude.' : undefined); gagnes(l); }, 3400);
}
function matin(v) { V.offrir(v); V.equiper(v, memo.clairiere && !memo.clairiere.fini ? memo.clairiere : null, G.niv); garder(); preparer(V.route(v), v); etat = 'matin'; cacherTout(); camp.matin(v); sons.dormir(false); }
function reprendre(v) {          // le voyage s'était arrêté un soir, au camp
  preparer(V.route(v), v); cacherTout(); velo.poser(parcours.fin + 3.3); velo.arrive = true; cx = velo.x; cy = velo.y; etat = 'camp'; campN = .86; perso.vider(); decor.asseoir(v.bande); camp.soir(v);
}
/* ---------- La clairière ---------- */
function preparerClairiere() { const c = memo.clairiere; preparer('clairiere-' + G.saison(Math.min(G.FIN, c.jour))); const m = METEO[c.temps]; decor.temps = V.METEOS[m]; meteo.choisir(m); VENT.value = 1 + (decor.temps.souffle || 0) * 2.2; cacherTout(); velo.poser(parcours.fin + 1.6); velo.arrive = true; etat = 'clairiere'; cx = velo.x; cy = velo.y; }
function allerClairiere() { enGrand(); sons.reveiller(); if (!memo.clairiere) memo.clairiere = G.nouvelle(); garder(); preparerClairiere(); clairiere.ouvrir(); sons.dormir(false); }
/* Une sortie : une route, avec le temps du jour, et un ou deux copains qui attendent */
function sortir(route) { const c = memo.clairiere, v = { ...V.nouveau(), sortie: true, forme: G.forme(c), usure: G.usure(c), routes: [route], meteos: [METEO[c.temps]], qui: G.absents(c) }; demarrer(route, null, v); }
function rentrer(k) {
  const c = memo.clairiere, en = c.entrain, b = G.revenir(c, { route: parcours.id, copains: sauves, lucioles: k.lucioles, total: parcours.lucioles.length, nuit: k.t > k.duree, chutes: k.chutes }), l = verifier(memo, { ...k, route: parcours.id, total: parcours.lucioles.length, boucles: nbBoucles, canons: nbCanons, finies: Object.keys(memo.records), defis: memo.defis || 0 }); garder(); const noms = G.STOCKS;
  const t = `Tu rapportes ${Object.entries(b).map(([q, n]) => `${n} ${noms[q]}`).join(', ')}.${c.entrain > en ? ` Et ${c.entrain - en} d’entrain : de quoi travailler encore ce soir.` : ''} ${sauves.length ? `${sauves.map((n, i) => i ? NOMS[n][0].toLowerCase() + NOMS[n].slice(1) : NOMS[n]).join(' et ')} ${sauves.length > 1 ? 's’installent' : 's’installe'} chez toi.` : ''}`;
  finT = setTimeout(() => { if (etat !== 'camp') return; nuit('Retour à la clairière', () => { preparerClairiere(); clairiere.ouvrir(t); if (l.length) setTimeout(() => gagnes(l), 4600); }); }, 2600);
}
const cacherTout = () => { for (const i of ['#menu', '#fin', '#pause', '#hud', '#touches', '#soir', '#matin', '#jeu-camp', '#gestion']) montre($(i), false); $('#bulle').classList.remove('la'); };
function partirEnVoyage() { enGrand(); sons.reveiller(); const v = V.completer(memo.voyage || (memo.voyage = V.nouveau())); garder(); v.etape === 'soir' ? reprendre(v) : matin(v); }
function nuit(t, suite) { const n = $('#nuit'); n.textContent = t; n.className = 'la'; setTimeout(() => { suite(); setTimeout(() => { n.className = ''; }, 350); }, 2100); }
function pecherLibre() { montre($('#fin'), false); clearTimeout(finT); camp.pecher(() => { montre($('#fin'), true); $('#fin .boite').focus({ preventScroll: true }); }); }
/* Le classement : temps de course, plus 10 secondes par copain laissé en route. Tout le monde le voit ; un nom suffit pour y entrer */
function auClassement(t, oublies) {
  const p = $('#rang'), b = $('#b-classement'), o = $('#podium'), f = $('#f-form'), dire = x => { p.textContent = x; }; dire(''); o.replaceChildren(); montre(f, false); montre(b, essai === null); montre(p, essai === null); if (essai !== null) return;
  const ligne = { t, c: sauves.length, l: nbLucioles, ch: velo.chutes, perso: memo.perso, ap: cmd.doux ? 't' : 'o' }, detail = oublies ? ` Temps au classement : ${temps(t)}, avec 10 s par copain oublié.` : '', course = velo;
  const m = memo.scores || (memo.scores = {}), cle = cleDe(parcours); if (!m[cle] || t < m[cle].t) m[cle] = ligne; garder(); b.textContent = 'Classement';
  const voir = async () => { const r = await podium(cle, m[cle], memo); if (velo !== course) return; o.replaceChildren(...r.lignes); const e = r.place > 50 ? 'au-delà de la 50e place' : r.place === 1 ? '1er' : `${r.place}e`; dire((r.dedans ? `Enregistré : tu es ${e}${dePassage(memo) ? ', au nom de « ??? ». Écris le tien' : ''}.` : inscrit(memo) ? `Ton meilleur temps te mettrait ${e}. Il partira à la prochaine occasion.` : `Ton meilleur temps te mettrait ${e}.`) + detail); montre(f, !inscrit(memo) || dePassage(memo)); if (!f.hidden) formulaire(f, toutes(), memo, garder, dire, voir); };
  entrer(memo); garder(); envoyer().then(voir).catch(() => { if (velo === course) dire('Le classement ne répond pas. Ton temps est gardé ici, il partira tout seul plus tard.' + detail); });
}
const semaine = () => routeDeLaSemaine(cetteSemaine()), toutes = () => [semaine(), ...LISTE];
/* Tout ce qui n'est pas encore en ligne part sans rien demander : à l'arrivée, et en revenant aux courses */
const envoyer = () => inscrit(memo) ? publierTout(toutes(), memo).then(garder, garder) : Promise.resolve();
const ouvrirClassement = id => classement(toutes().filter(p => hebdo(p.id) || ouverte(p) || p.id === id), id, memo, garder);
/* La dédicace : le premier de la semaine dernière, toute la semaine, sur l'écran des courses */
let gagnant = null, cherche = '', chapitreVu = null;
const MOTS_NIAMH = ['Tito demande une revanche. Tito demande toujours une revanche.', 'Tito a regardé ce temps, puis ses mollets. Il n’a rien dit.', 'J’ai applaudi. Tito aussi, mais plus lentement.', 'Moi, j’aurais fait pareil. En partant la veille.'];
function dedicace() { const d = document.createElement('div'), i = new Image(), t = document.createElement('p'), b = document.createElement('b'), m = document.createElement('span'); d.className = 'dedicace'; i.src = image(gagnant.perso); i.alt = ''; b.textContent = `${gagnant.pseudo}, plus rapide de la semaine dernière : ${temps(gagnant.t)}`; m.textContent = `« ${MOTS_NIAMH[gagnant.t % MOTS_NIAMH.length]} » Niamh`; t.append(b, m); d.append(i, t); return d; }
async function feter() { const id = cetteSemaine(new Date(), 1); if (cherche === id) return; cherche = id; try { gagnant = await vainqueur(id + '-1'); } catch (e) { cherche = ''; return; } const c = $('#parcours .jour'); document.querySelectorAll('.dedicace').forEach(x => x.remove()); if (gagnant && c) c.after(dedicace()); }
/* Les trois étoiles du voyage, cochées en direct */
let motObj = ''; function objectifs() {
  const e = $('#defi'); e.classList.toggle('trois', !!voyage && !voyage.sortie); if (!voyage || voyage.sortie) { motObj = ''; return; } const M = V.MISSIONS[voyage.mission]; if (!M) return; const reste = Math.max(0, parcours.duree - velo.temps) | 0, n = V.fautes({ ...voyage, tombes: velo.chutes }), luc = V.assez(parcours.lucioles.length);
  const l = [[reste ? `Avant la nuit : ${reste} s` : 'La nuit est tombée', reste ? '' : 'non'], amis.length ? [`Copains : ${sauves.length} sur ${amis.length}`, sauves.length === amis.length ? 'oui' : ''] : [`Lucioles : ${nbLucioles} sur ${luc}`, nbLucioles >= luc ? 'oui' : ''], [M.texte + (M.route && n ? ` (${n})` : ''), M.route && !M.ok({ ...voyage, tombes: velo.chutes }) ? 'non' : '']], t = l.join('|'); if (t === motObj) return; motObj = t;
  e.replaceChildren(...l.map(([t, k]) => { const s = document.createElement('span'); s.textContent = t; s.className = k; return s; }));
}
/* Ce qui suit le cycliste : lucioles ramassées, wheeling, boost */
const VP = new T.Vector3(); let suivreT = 0, meilleurWheeling = 0;
function suivreur(t, d = 1.1, genre = '') { const s = $('#suiveur'); s.textContent = t; s.className = 'la ' + genre; suivreT = d; }
let sal = false;
function boutonSalto() { const la = cmd.doux && etat === 'joue' && (velo.saltoPret || velo.air > 0 && !!velo.lance); if (la === sal) return; sal = la; const b = $('#t-cabre'); b.classList.toggle('salto', la); b.firstElementChild.textContent = la ? 'Salto' : 'Roue'; b.setAttribute('aria-label', la ? 'Salto' : 'Lever la roue'); if (la) conseil('bouton-salto', 'Assez haut pour un salto : appuie sur le bouton Salto', 2400); }
function placerSuiveur(dt) { const s = $('#suiveur'); if (suivreT <= 0) return; suivreT -= dt; if (suivreT <= 0 || etat !== 'joue') { s.className = ''; suivreT = 0; return; } VP.set(velo.x, velo.y + 1.75, 0).project(cam); s.style.transform = `translate(${((VP.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - VP.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%)`; }
/* La jauge du wheeling, à côté du vélo : vert on tient, orange on lâche, rouge on bascule */
let motEq = '';
function equilibre() {
  const e = $('#equilibre'), la = velo.cabre > .01 && !velo.tombe && etat === 'joue'; if (!la) { if (motEq) { motEq = ''; e.className = ''; } return; } const l = velo.leve, q = Math.max(0, Math.min(1, l / (EQUILIBRE.chute * 1.06))), g = l > EQUILIBRE.chute ? 'la chute' : l > EQUILIBRE.haut ? 'la haut' : l > EQUILIBRE.bas ? 'la bien' : 'la';
  VP.set(velo.x - 1.9, velo.y + .5, 0).project(cam); e.style.transform = `translate(${((VP.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - VP.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -50%)`; e.querySelector('b').style.bottom = q * 100 + '%';
  const s = `${velo.cabre.toFixed(1).replace('.', ',')} s`, t = l > EQUILIBRE.haut ? 'Lâche !' : l > EQUILIBRE.bas ? s : cmd.cabre ? 'Tiens !' : 'Appuie !', c = g + t; if (c !== motEq) { motEq = c; e.className = g; e.querySelector('span').textContent = t; }
}
function chrono() { const c = velo.temps * 10 | 0; $('#chrono b').textContent = `${c / 600 | 0}:${String((c / 10 | 0) % 60).padStart(2, '0')}`; $('#chrono small').textContent = ',' + c % 10; }
let dernierEcart = 0;
function ecart() { const e = $('#ecart'); if (!fantome.f) { if (e.textContent) e.textContent = ''; return; } const d = velo.temps - dernierEcart; if (d >= 0 && d < .35) return; dernierEcart = velo.temps; const q = fantome.ecart(velo.x, velo.temps); if (q === null) return; e.textContent = `${q > 0 ? '+' : '−'}${Math.abs(q).toFixed(1).replace('.', ',')}`; e.className = q > 0 ? 'retard' : 'avance'; }
function jaugeBoost() {
  const e = $('#boost'), n = velo.lucioles, i = PALIERS.findIndex(p => p > n), bas = i > 0 ? PALIERS[i - 1] : 0, pret = velo.boosts > 0;
  const q = velo.turbo > 0 ? velo.turbo / DUREE_BOOST : pret ? 1 : i < 0 ? 0 : (n - bas) / (PALIERS[i] - bas); e.className = velo.turbo > 0 ? 'feu' : pret ? 'pret' : ''; e.querySelector('b').style.transform = `scaleX(${Math.max(0, q)})`;
  const t = velo.turbo > 0 ? 'Boost !' : pret ? (tactile || doigt ? 'Boost prêt' : 'Boost : Maj') + (velo.boosts > 1 ? ` ×${velo.boosts}` : '') : i < 0 ? 'Boosts utilisés' : `Boost : ${n}/${PALIERS[i]} lucioles`, s = e.querySelector('span'); if (s.textContent !== t) s.textContent = t; { const b = $('#t-boost'), n = pret && velo.boosts > 1 ? `Boost ×${velo.boosts}` : 'Boost'; b.classList.toggle('pret', pret); b.classList.toggle('feu', velo.turbo > 0); if (b.textContent !== n) b.firstElementChild.textContent = n; }
}

/* ---------- Commandes : clavier, doigts, manette ---------- */
const cmd = { pedale: false, frein: false, saut: false, boost: false, cabre: false }, clavier = { pedale: false, frein: false, cabre: false }, toucher = { pedale: new Set(), frein: new Set(), cabre: new Set() }, manette = { pedale: false, frein: false, cabre: false, a: false, b: false, start: false }; let doigt = false, auClavier = false;
const TOUCHES = { ArrowRight: 'pedale', KeyD: 'pedale', ArrowLeft: 'frein', KeyA: 'frein', Space: 'saut', ArrowUp: 'saut', KeyW: 'saut', ArrowDown: 'cabre', KeyS: 'cabre', ShiftLeft: 'boost', ShiftRight: 'boost', KeyX: 'boost' };   // positions physiques : Q, D et Z sur un clavier belge ou français
addEventListener('keydown', e => { const k = TOUCHES[e.code]; if (/^(INPUT|SELECT)$/.test(e.target.tagName) || !$('#classement').hidden || !$('#exploits').hidden) return; if (camp && camp.joue) { if (e.code === 'Space' || e.code === 'Enter') { if (e.target === $('#j-stop')) return; e.preventDefault(); if (!e.repeat) camp.appui(true); } else if (k === 'pedale' || k === 'frein') { e.preventDefault(); camp.pencher(k === 'frein' ? -1 : 1); } else if (e.code === 'Escape' && !$('#j-stop').hidden) camp.finir(); return; } if (e.code === 'Escape' || e.code === 'KeyP') { pause(etat === 'joue'); return; } if (e.code === 'KeyR' && !$('#fin').hidden && !e.repeat && !e.ctrlKey && !e.metaKey) { $('#b-rejouer').click(); return; } if (etat !== 'joue') return; if (k) { auClavier = true; e.preventDefault(); if (k === 'saut' || k === 'boost') { if (!e.repeat) cmd[k] = true; } else clavier[k] = true; } else if (e.code === 'KeyB') sons.jouer('sonnette'); else if (ecole && /^(Digit|Numpad)[1-6]$/.test(e.code)) { e.preventDefault(); module(+e.code.slice(-1) - 1 + (ecole.ici >= LECONS.length ? LECONS.length : 0)); } else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) ecole ? module(ecole.ici) : demarrer(parcours.id, essai, voyage); });
addEventListener('keyup', e => { if (camp && camp.garde) { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); camp.appui(false); } else if (['pedale', 'frein'].includes(TOUCHES[e.code])) camp.pencher(0); } const k = TOUCHES[e.code]; if (k && k in clavier) clavier[k] = false; });
addEventListener('pointerdown', e => { if (!camp || !camp.joue || e.button > 0 || e.target === $('#j-stop')) return; e.preventDefault(); camp.appui(true); }); for (const f of ['pointerup', 'pointercancel']) addEventListener(f, () => { if (camp && camp.garde) camp.appui(false); });
addEventListener('blur', () => { if (camp && camp.garde) camp.relacher(); clavier.pedale = clavier.frein = clavier.cabre = false; for (const s of Object.values(toucher)) s.clear(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (etat === 'joue') pause(true); else sons.dormir(true); } else if (etat !== 'pause') sons.dormir(false); });
pouces({ actif: () => etat === 'joue', toucher, coup: k => { cmd[k] = true; }, avant: v => { cmd.avant = v; } });
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') auClavier = false; if (e.pointerType === 'touch' && !doigt) { doigt = true; document.body.classList.add('doigts'); if (etat === 'joue') montre($('#touches'), true); } }, true);
function lireManette() { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) { manette.pedale = manette.frein = manette.cabre = false; return; } const b = i => g.buttons[i] && g.buttons[i].value > .3; manette.pedale = b(7) || g.axes[0] > .5; manette.frein = b(6) || g.axes[0] < -.5; if (b(0) && !manette.a && enFenetre()) valider(); else if (b(0) !== manette.a && camp.joue) camp.appui(!!b(0)); if (b(0) && !manette.a && etat === 'joue') cmd.saut = true; if (camp.mode === 'peche' && Math.abs(g.axes[0]) > .5) camp.pencher(g.axes[0] < 0 ? -1 : 1); else if (manette.pench) camp.pencher(0); manette.pench = camp.mode === 'peche' && Math.abs(g.axes[0]) > .5; manette.a = b(0); if (b(2) && !manette.b && etat === 'joue') cmd.boost = true; manette.b = b(2); manette.cabre = b(1) || g.axes[1] > .6; if (b(9) && !manette.start) pause(etat === 'joue'); manette.start = b(9); }

/* ---------- Une image ---------- */
const OUILLE = ['Ouille ! On remonte en selle', 'Le sol va bien, merci', 'Belle figure, mauvaise fin', 'Rien de cassé. Enfin, presque', 'Le vélo a lâché le premier'];
function evenements(evt) {
  if (velo.vx > 20 && !velo.tombe && Math.random() < .6) jeter(1, velo.x - .8, velo.y - .4 + Math.random(), '#fff2dc', -2, .6, .035);      // la vitesse se voit
  for (const [n, x, genre] of evt) {
    const s = parcours.sol(velo.x), fig = valeur(n, x); if (n === 'vol') vol = Math.max(vol, x); if (['chute', 'bascule', 'lave', 'choc'].includes(n)) figures.chute();
    if (fig) { suivreur(figures.noter(...fig), 1.7, 'fort'); $('#points').textContent = `${figures.total.toLocaleString('fr-FR')} pts`; if (figures.suite > 2) sons.jouer('salto'); }
    if (n === 'saut') { sons.jouer('saut'); jeter(4, velo.x - .5, s + .1, sable(), -1, 2); }
    else if (n === 'reception') { sons.jouer('reception', x); jeter(Math.min(14, x * 2 | 0), velo.x, s + .1, sable(), 0, 2.6); }
    else if (n === 'plouf') { sons.jouer('plouf'); jeter(26, velo.x, s + .4, '#bfe6f2', velo.vx * .4, 5, .1); conseil('eau', 'Plouf ! L’eau ralentit : saute par-dessus'); }
    else if (n === 'chute') { sons.jouer('chute'); jeter(16, velo.x, s + .3, sable(), 1, 3.5, .13); dire(OUILLE[velo.chutes % OUILLE.length], 1500); }
    else if (n === 'tour') { if (x > 1) { suivreur(`${x} tours !`, .8, 'fort'); sons.jouer('luciole'); } }
    else if (n === 'rate') suivreur(Math.abs(x) > 9 ? 'Si près…' : 'Salto presque', 1.4);
    else if (n === 'salto') { sons.jouer('salto'); conseil('salto', 'Salto ! Ton souffle est plein. Garde la touche pour en faire plusieurs', 2600); tourne = 1; }
    else if (n === 'fuite') { sons.jouer('tonnerre'); dire({ lave: 'La lave arrive derrière toi. Roule !', neige: 'Avalanche ! Ne t’arrête pas', orage: 'La tempête avale la route. Fonce !', ombre: 'Ne te retourne pas' }[x], 2200); }
    else if (n === 'fusee') { sons.jouer('boost'); suivreur('Fusée !', 1.2, 'fort'); }
    else if (n === 'boost') { sons.jouer('boost'); suivreur('Boost !', 1.2, 'fort'); }
    else if (n === 'boucle') { nbBoucles++; sons.jouer('salto'); }
    else if (n === 'wheeling') { meilleurWheeling = Math.max(meilleurWheeling, x); if (x > 1.5) sons.jouer('copain'); }
    else if (n === 'bascule') { sons.jouer('chute'); jeter(16, velo.x, s + .3, sable(), 1, 3.5, .13); dire('Parti en arrière ! Lâche la touche dès que la jauge passe à l’orange', 2400); }
    else if (n === 'lave' && genre && genre !== 'lave') { sons.jouer(genre === 'eau' || genre === 'chocolat' ? 'plouf' : 'lave'); jeter(30, velo.x, velo.y - .3, { eau: '#bfd4da', spores: '#c080e8', chocolat: '#6c3a20' }[genre] || '#dfe6ea', 0, 6, .12); dire(CHUTES[genre][Math.random() * 3 | 0], 1700); }
    else if (n === 'choc') { sons.jouer('chute'); jeter(18, velo.x, velo.y, sable(), -2, 4, .13); dire({ pendule: 'Le balancier gagne cette manche. Attends la lampe verte', boule: 'Roulé ! Saute par-dessus', chute: 'Tombé du ciel. Passe juste après la pierre', presse: 'Aplati. Attends la lampe verte', lave: 'La lave court plus vite que toi', neige: 'L’avalanche t’a eu. Ne lâche pas la pédale', orage: 'La tempête t’a avalé', ombre: 'L’ombre t’a rattrapé' }[genre], 2000); }
    else if (n === 'rebond') { const q = x; sons.jouer('saut'); if (q) sons.jouer('luciole'); jeter(8, velo.x, s + .2, '#e8d0a0', 0, 3, .07); if (decor.delires) decor.delires.rebond(velo.x); if (q) suivreur('Parfait !', .9, 'fort'); }
    else if (n === 'charge') { sons.jouer('maillet'); perso.g.visible = false; if (decor.delires) decor.delires.canonner(velo.x, true); jeter(10, velo.x - 1.3, velo.y + .5, '#ffd45a', -1.5, 2.4, .07); }
    else if (n === 'canon') { nbCanons++; perso.g.visible = true; if (decor.delires) decor.delires.canonner(velo.x, false); sons.jouer('tonnerre'); jeter(40, velo.x + 1.2, velo.y + .6, Math.random() < .5 ? '#d8d0c4' : '#ffb060', velo.vx * .3, 4, .2); suivreur('Boum !', 1.2, 'fort'); }
    else if (n === 'boue') { sons.jouer('plouf'); jeter(18, velo.x, s + .2, '#4a3828', velo.vx * .2, 3.4, .09); conseil('boue', 'De la boue : prends ton élan avant, elle freine fort', 2800); }
    else if (n === 'lave') { sons.jouer('lave'); jeter(34, velo.x, velo.y - .3, '#ff7a22', 0, 7, .13); dire('Aïe, c’est chaud !', 1500); }
    else if (n === 'essouffle') conseil('souffle', 'À bout de souffle : lâche les pédales dans les descentes, il revient', 3800);
    else if (n === 'porte') conseil('porte', 'Trop haut pour rouler dessus : prends de l’élan ou saute', 3000);
    else if (n === 'arrivee') arriver();
  }
}
function jeu(dt) {
  cmd.pedale = clavier.pedale || toucher.pedale.size > 0 || manette.pedale; cmd.frein = clavier.frein || toucher.frein.size > 0 || manette.frein; cmd.cabre = clavier.cabre || toucher.cabre.size > 0 || manette.cabre; cmd.doux = !auClavier && !manette.pedale && (tactile || doigt); if (robot) robot(cmd, velo, parcours); if (depart > 0 && decompter(dt)) { chrono(); return; }
  const e = velo.avancer(dt, cmd).slice(); cmd.saut = cmd.boost = false; evenements(e); if (ecole && etat === 'joue') { const L = ecole.avancer(velo, e); if (L) { const g = verifier(memo, { parc: parc(ecole.su) }); garder(); sons.jouer('pret'); dire(L.bien, 3400, 'niamh'); if (g.length) setTimeout(() => gagnes(g), 3600); } if (L || ecole.change) lecons(); } if (velo.turbo > 0) jeter(2, velo.x - .8 * Math.cos(velo.a), velo.y - .25 - .8 * Math.sin(velo.a), Math.random() < .5 ? '#ffd45a' : '#ff7a22', velo.vx * .35, 1.6, .12); equilibre();
  const vx = velo.x + .05, vy = velo.y + .25;
  amis.forEach((a, i) => { if (!a.pris && Math.hypot(a.x - vx, a.y - vy) < 1.2 && !velo.tombe) { a.pris = true; sauves.push(a.nom); perso.charger(a.nom, a.x, () => { a.g.visible = false; }); sons.jouer('copain'); $('#amis').children[i].className = 'la'; jeter(14, a.x, a.y, '#ffe08a', velo.vx * .5, 3, .07); dire(MOTS[a.nom], 2600); } });
  parcours.lucioles.forEach((l, i) => { if (!l.pris && Math.abs(l.x - vx) < 1 && Math.hypot(l.x - vx, l.y - vy) < 1.05 && !velo.tombe) { l.pris = true; decor.pris.array[i] = .01; nbLucioles++; const pret = velo.luciole(); $('#lucioles span').textContent = nbLucioles; sons.jouer(pret ? 'pret' : 'luciole'); if (pret) { suivreur('Boost prêt !', 1.6, 'fort'); conseil('boost', tactile || doigt ? 'Assez de lucioles : ton boost est prêt' : 'Assez de lucioles : appuie sur Maj pour le boost', 3200); } else if (!velo.cabre) suivreur(`${nbLucioles}`); } });
  if (!velo.arrive && !ecole) { const d = k => parcours.objets.find(o => o.type === k && o.x > velo.x && o.x - velo.x < 9); prevenir(); if (d('tronc') || d('rocher') || d('botte')) conseil('tronc', tactile || doigt ? 'Un obstacle ! Appuie sur Saut' : 'Un obstacle ! Espace pour sauter', 2400); const n = velo.temps / parcours.duree; if (n > .8) conseil('soir', 'Le soleil touche les collines, dépêche !', 2400); if (n > 1) conseil('nuit', 'Nuit noire. Heureusement, il y a le phare', 2800); }
  if (Math.abs(velo.vx) > 5 && velo.air === 0 && Math.random() < .25) jeter(1, velo.x - .6, parcours.sol(velo.x - .6) + .05, sable(), -velo.vx * .1, 1.1, .05);
  figures.avancer(dt); if (conseilNiamh && velo.x > 5.5) { conseilNiamh = 0; if (defi) dire(defi.dit, 5200, 'niamh'); } if (voyage && velo.temps > 7 && V.METEOS[V.ciel(voyage)] !== V.METEOS.soleil) { const m = V.METEOS[V.ciel(voyage)]; conseil('meteo', `${m.nom}. ${m.texte}`, 3400); }
  if (defi && !defi.la && ['salto', 'roue', 'lucioles', 'figures', 'vol'].includes(defi.id) && defi.ok({ saltos: velo.saltos, wheeling: meilleurWheeling, lucioles: nbLucioles, points: figures.total, vol })) { defi.la = true; $('#defi').className = 'oui'; sons.jouer('pret'); }
  trace.noter(velo); chrono(); cibler(); objectifs(); jaugeBoost(); ecart();
  const q = Math.min(1, Math.max(0, (velo.x - parcours.depart) / (parcours.fin - parcours.depart))) * 100, n = Math.min(1, velo.temps / parcours.duree) * 100;
  $('#m-velo').style.left = $('#route .fait').style.width = q + '%'; $('#m-soleil').style.left = n + '%'; $('#route').classList.toggle('nuit', n >= 100); $('#jauge b').style.transform = `scaleX(${velo.souffle / 100})`; $('#jauge').classList.toggle('court', !!velo.vide || velo.souffle < 25);
}
/* Un looping se décale en profondeur : le vélo entre devant et ressort derrière, puis revient au milieu du chemin */
let zv = 0;
function profondeur(dt) {
  if (velo.boucle) return zv = DECALE * (1 - velo.boucle.t / Math.PI);
  const o = parcours.objets.find(o => o.type === 'boucle' && o !== velo.sorti && o.x > velo.x && o.x - velo.x < Math.max(5, velo.vx * .4)); return zv += ((o && !velo.tombe ? DECALE : 0) - zv) * Math.min(1, dt * (o ? 9 : 4));
}
function image1(dt) {
  TEMPS.value += dt; lireManette(); let n; camp.avancer(dt); const chezSoi = clairiere.ouvert; if (etat !== 'pause' && meteo.avancer(dt, cam)) sons.jouer('tonnerre'); decor.eclair = meteo.flash;
  if (etat === 'joue') jeu(dt); else if (etat === 'camp') { velo.avancer(dt, { pedale: false, frein: false }); }
  if (etat === 'menu') { n = .8 + .04 * Math.sin(TEMPS.value * .1); } else if (chezSoi) { const ca = memo.clairiere, but = .04 + .78 * (1 - Math.min(1, ca.heures / G.HEURES[G.saison(Math.min(G.FIN, ca.jour))])); jourN += (but - jourN) * Math.min(1, dt * .9); n = jourN; } else n = Math.min(1, velo.temps / parcours.duree); if (!chezSoi) jourN = .04;
  if (etat === 'camp') { campN = Math.min(voyage || camp.mode ? .88 : 1, Math.max(campN, n) + dt * .16); n = campN; } else campN = 0;
  if (campN > .88 && camp.mode) campN = .88; decor.heure(n); animer(elfe, TEMPS.value, etat === 'menu' ? Math.max(0, Math.min(1, Math.sin(TEMPS.value * .45) * 4 - 2.6)) : Math.abs(velo.x - 11) < 9 ? 1 : 0); perso.g.visible = !velo.canon; perso.poser(velo, cmd, etat === 'pause' ? 0 : dt, profondeur(dt)); if (perso.K && perso.chocs.length) { for (const [x, y, f] of perso.chocs) { jeter(Math.min(12, f * 2.5 | 0), x, y, sable(), 0, 2.4, .1); sons.jouer('reception', f * .8); } perso.chocs.length = 0; } if (fantome.f) { if (etat === 'joue') fantome.poser(velo.temps, dt); else if (etat !== 'pause') fantome.c.g.visible = false; } pousser(dt);
  amis.forEach((a, i) => { if (a.pris) return; const t = TEMPS.value + i; a.t.rotation.y = Math.max(-.9, Math.min(.9, Math.atan2(velo.x - a.x, 4) + .5)) + Math.sin(t * .6) * .1; a.g.rotation.z = Math.sin(t * 1.3) * .012; });
  // Caméra : elle regarde devant, recule avec la vitesse, et s'approche au auCamp
  const larg = 2 * Math.tan(FOV * Math.PI / 360) * loin * ratio, auCamp = etat === 'camp', m = etat === 'menu', vue = m ? vueMenu : camp.vue || clairiere.vue; vitesseVue += ((velo.tombe ? 2 : velo.vx) - vitesseVue) * Math.min(1, dt * 1.6);
  const pres = !auCamp && !m && parcours.objets.find(o => o.type === 'boucle' && Math.abs(o.x - velo.x) < o.R + Math.max(5, o.R > 4.6 ? velo.vx * 1.1 : 5)), colosse = pres && pres.R > 4.6;
  const vz = vue ? vue.d * (ratio < 1 ? 1.25 : 1) : auCamp ? Math.max(.78, 6.2 / larg) : m ? .62 : 1 + Math.min(.28, Math.max(0, vitesseVue - 6) * .03) + (velo.turbo > 0 ? .16 : 0) + (pres ? pres.R * (colosse ? .115 : .05) : 0) + (velo.front && !colosse ? .3 : 0) + (pres ? 0 : Math.max(0, vitesseVue - 17) * .03); zoom += (vz - zoom) * Math.min(1, dt * (colosse ? 2.6 : 1.4));
  const mob = (tactile || doigt) && !vue && !auCamp && !m && etat !== 'matin'; if (mob) zoom += (Math.max(vz, reculDoigt(larg, ratio, vitesseVue, pres)) - vz) * Math.min(1, dt * (colosse ? 2.6 : 1.4));
  const avance = mob ? larg * zoom * DEVANT : auCamp ? 2.3 : etat === 'matin' ? (ratio > 1 ? larg * (innerHeight <= 480 ? .33 : .21) : .6) : m ? (ratio > 1 ? -larg * .25 : .4) : larg * .13 + Math.min(larg * .12, vitesseVue * .28), recul = velo.front && !pres ? Math.max(0, 1 - (velo.x - velo.front.x) / 18) * larg * .22 : 0, X = pres ? pres.x + (velo.x - pres.x) * .6 + avance * .55 : velo.x + avance - recul, Y = colosse ? pres.y + pres.R * .62 + Math.max(0, velo.y - pres.y) * .42 : pres ? pres.y + pres.R * .55 : velo.tombe && velo.genre === 'lave' ? Math.max(velo.y, velo.bas - .5) : velo.y, k = Math.min(1, dt * (auCamp || m ? 2 : 5)); if (!vue) { cx += (X - cx) * k; cy += (Y - cy) * Math.min(1, dt * (colosse ? 5 : pres ? 2.5 : 4 + Math.max(0, Math.abs(velo.vy) - 8) * 1.3)); }
  if (vue) { cx += (vue.x - cx) * Math.min(1, dt * 2.6); cy += (vue.y - cy) * Math.min(1, dt * 2.6); } hv += ((vue ? vue.h : 0) - hv) * Math.min(1, dt * 2); const D = loin * zoom, pt = ratio < 1; cam.position.set(cx, cy + (m ? .9 : mob ? 1 + D * .15 : 1.7 + D * .03) + hv * 1.5, D); cam.lookAt(cx, cy + (vue ? 0 : mob ? (pt ? -D * .015 : -.2) : m ? (pt ? -.1 : .35) : auCamp ? (pt ? -1.1 : -.75) : pt ? .4 : 1.55), -1); { const z = etat === 'joue' || etat === 'pause' ? parcours.effets.find(e => e.genre === 'roulis' && velo.x > e.x0 - 2 && velo.x < e.x1 - 2) : null; penche += ((z ? calme ? z.k * .06 : z.k : 0) - penche) * Math.min(1, dt * 2.6); if (Math.abs(penche) < .002) penche = 0; if (penche) cam.rotateZ(penche); } const B = decor.temps.brume || 0; scene.fog.near = D + 12 - 11 * B; scene.fog.far = D + 105 - 82 * B;
  const nuit = decor.nuit, c = Math.cos(velo.a), s = Math.sin(velo.a); phare.intensity = (m && vueMenu.pres ? Math.max(.6, nuit) : nuit) * 20 * LAMPES[lampe(memo)][2]; phare.position.set(velo.x + .6 * c, velo.y + .35 + .6 * s, .25); phare.target.position.set(velo.x + 7 * c, velo.y - .6 + 7 * s, 0);
  if (decor.delires && parcours.fuites) decor.delires.poursuivre(etat === 'joue' || etat === 'pause' ? velo.front : null, etat === 'pause' ? 0 : dt);
  decor.suivre(cam, velo.x, velo.y, dt, ratio); decor.bouger(velo.temps, velo.x, etat === 'pause' ? 0 : dt, cam, penche);
  sons.ambiance({ ...dehors(), vitesse: velo.tombe ? 0 : Math.abs(velo.vx), pedale: cmd.pedale, touche: velo.air === 0, nuit, pluie: decor.temps.gouttes || 0, rafale: etat === 'joue' ? velo.rafale || 0 : decor.temps.souffle ? .4 : 0, feuProche: Math.max(0, 1 - Math.abs(cx - decor.xfeu) / 16) });
  { const p = mob || (tactile || doigt) && etat === 'pause' ? 1.85 + .3 * nuit : 1.45; rendu.toneMappingExposure += (p - rendu.toneMappingExposure) * Math.min(1, dt * 3); }      // un écran de téléphone est petit, et souvent dehors : on éclaire plus
  rendu.render(scene, cam); placerSuiveur(dt); boutonSalto(); if (mob && etat === 'joue' && !ecole) panneaux.avancer(velo, cam); else panneaux.cacher(); clairiere.avancer(cam);
}
/* Ce qu'on entend d'ici : le lieu, la saison, l'eau qui coule et la mare, selon leur distance */
function dehors() { const c = /^clairiere-(\d)/.exec(parcours.id), pres = (d, n) => Math.max(0, 1 - d / n) ** 1.5; let eau = 0; for (const e of parcours.eaux) if (!e.lave && !e.vide) eau = Math.max(eau, pres(Math.max(e.x0 - cx, cx - e.x1, 0), 22)); return { lieu: c ? 'foret' : parcours.decor, saison: c ? +c[1] : -1, eau, mare: decor.etang ? pres(Math.abs(cx - decor.etang.x + 3), 26) : 0 }; }
const panneaux = new Panneaux(); if (tactile) document.body.classList.add('doigts'); let penche = 0; const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
let jourN = .04, hv = 0, campN = 0, avant = 0, lent = 0, vues = 0, robot = null;
/* Si la machine peine pendant qu'on joue, on coupe les ombres, puis on baisse la finesse, sans jamais descendre sous un point par point d'écran.
   Sur un écran posé (accueil, matin, soir), rien ne bouge vite : l'image y est toujours nette, quitte à ne la refaire qu'une fois sur deux. */
const pleine = Math.min(devicePixelRatio || 1, 2); /* Ce que l'appareil supporte est retenu une semaine : la prochaine partie commence fluide, sans refaire l'essai */
const FORCE = CLE + '_force', force = (() => { try { const x = JSON.parse(localStorage.getItem(FORCE) || 'null'); return x && Date.now() - x.q < 6048e5 ? x : null; } catch (e) { return null; } })(), retenir = () => { try { localStorage.setItem(FORCE, JSON.stringify({ f: jeuFin, o: rendu.shadowMap.enabled, q: Date.now() })); } catch (e) { /* stockage refusé */ } };
if (force && !force.o) rendu.shadowMap.enabled = false;
let jeuFin = force ? Math.min(finesse, force.f) : finesse, pose = false, chauffe = 0, pair = false;
const regler = f => { if (Math.abs(f - finesse) > .01) { finesse = f; taille(); } };
function alleger(ms) {
  if (document.hidden || etat === 'pause') return false; const p = etat === 'menu' && !clairiere.ouvert || etat === 'matin' || etat === 'camp' && !$('#soir').hidden;
  if (p !== pose) { pose = p; chauffe = 90; vues = lent = 0; regler(p ? pleine : jeuFin); } if (p) { pair = !pair; return pair && ms > 24; }
  if (chauffe > 0) { chauffe--; return false; } vues++; lent += ms; if (vues < 60) return false; const m = lent / vues; vues = lent = 0; if (m < 25) return false;
  if (jeuFin > 1.4) regler(jeuFin = 1.4); else if (rendu.shadowMap.enabled) { rendu.shadowMap.enabled = false; decor.ombres(false); } else if (jeuFin > 1) regler(jeuFin = 1); else return false; retenir(); return false;
}
function boucle(t) { requestAnimationFrame(boucle); const ms = t - avant; avant = t; if (ms > 250) return; if (alleger(ms)) return; if (couche(etat !== 'menu' || clairiere.ouvert)) return; if (etat !== 'pause') image1(Math.min(.05, ms / 1000)); }

/* ---------- Menu ---------- */
function dessinerMenu() {
  $('#persos').replaceChildren(...Object.keys(PERSOS).map(n => { const b = document.createElement('button'), i = new Image(); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', n === memo.perso); b.setAttribute('aria-label', NOMS[n]); b.title = NOMS[n]; i.src = image(n); i.alt = ''; b.append(i); b.onclick = () => { memo.perso = n; garder(); perso.choisir(n); entourer(); qui(); sons.reveiller(); sons.jouer('luciole'); document.querySelectorAll('#persos button').forEach(x => x.setAttribute('aria-checked', x === b)); }; return b; }));
  qui(); tenue(); const n = LISTE.filter(p => memo.records[p.id]).length, e = bases(memo.ecole || []), k = parc(memo.ecole || []), v = memo.voyage, q = memo.voyages, ca = memo.clairiere, S = x => x > 1 ? 's' : '';
  $('#b-routes span').textContent = n ? `${n} route${S(n)} finie${S(n)} sur ${LISTE.length}` : `${LISTE.length} routes contre la montre`;
  /* Le dock ne montre qu'une icône et un mot : la pastille dit ce qui attend, le nom lu à voix haute dit tout */
  const onglet = (id, pastille, dit, neuf) => { const b = $(id); b.classList.toggle('neuf', !!neuf); b.querySelector('i').textContent = pastille; b.setAttribute('aria-label', dit); };
  onglet('#b-terrain', '', `Le terrain d’essai et le bike park. ${k ? `${k} défi${S(k)} sur ${DEFIS.length}` : e ? e === LECONS.length ? 'Tu sais tout faire, le bike park t’attend' : `${e} figure${S(e)} sur ${LECONS.length} apprise${S(e)}` : 'Des rampes et un looping pour apprendre les touches'}`, !e && !n);
  { const n = aVoir(memo); onglet('#b-exploits', n ? `${n}` : '', `Exploits et couleurs du vélo${n ? `. ${n} à découvrir` : ''}`); }
  onglet('#b-voyage', v ? `J${v.j + 1}` : '', v ? `Continuer le voyage. Jour ${v.j + 1}, ${v.etape === 'soir' ? 'au camp' : 'au petit matin'}, ${v.bande.length} copain${S(v.bande.length)} sur 9` : `Partir en voyage. ${q && q.bande ? `Ton meilleur voyage : ${q.etoiles ? `${q.etoiles} étoiles, ` : ''}${q.bande} copains, ${temps(q.t * 1000)}` : 'Six étapes, puis le dragon'}`);
  montre($('#b-nouveau'), !!v); montre($('#b-zero'), !!(ca || v || q || Object.keys(memo.records).length));
  $('#b-clairiere b').textContent = ca ? 'Retour à la clairière' : 'La clairière'; $('#b-clairiere span').textContent = ca ? ca.fini ? 'L’hiver est passé, viens voir le bilan' : `${ca.an > 1 ? `An ${ca.an}, ` : ''}${G.SAISONS[G.saison(ca.jour)].replace(/^./, x => ca.an > 1 ? x : x.toUpperCase())}, jour ${ca.jour} · ${ca.bande.length} copain${S(ca.bande.length)}` : 'Construis ton camp, passe l’hiver';
  const jour = semaine(); for (const o of [memo.records, memo.scores || {}]) for (const k of Object.keys(o)) if (/^(jour|semaine)-/.test(k) && !k.startsWith(jour.id)) delete o[k];
  const E = (n, t, k = '') => { const e = document.createElement(n); e.textContent = t; if (k) e.className = k; return e; };
  const etoiles = r => { const g = r ? gagnees(r, r.duree) : 0, e = E('i', '★★★'.slice(0, g) + '☆☆☆'.slice(g), 'etoiles'); e.setAttribute('aria-label', g ? `${g} étoile${S(g)} sur 3` : 'Pas encore d’étoile'); return e; };
  const carte = p => { const b = E('button', '', hebdo(p.id) ? 'jour' : 'route'), r = memo.records[p.id], t = E('span', '', 'texte'), f = E('span', '', 'bilan'); b.type = 'button'; b.dataset.id = p.id; t.append(E('b', p.nom), E('span', p.sous)); f.append(r ? etoiles({ ...r, duree: p.duree }) : E('i', 'À faire', 'afaire'), E('small', r ? r.t < 1e5 ? temps(r.t * 1000) : 'route refaite' : p.niveau)); b.append(t, f); b.title = p.niveau; b.onclick = () => demarrer(p.id); return b; };
  /* Un chapitre à la fois. On arrive sur le premier où il reste une route à finir */
  const reste = CHAPITRES.findIndex((c, i) => chapitreOuvert(i) && finies(i) < c.routes.length), ou = chapitreVu ?? (reste < 0 ? 0 : reste), c = CHAPITRES[ou], ok = chapitreOuvert(ou);
  const onglets = E('div', '', 'chapitres'); onglets.setAttribute('role', 'tablist'); onglets.setAttribute('aria-label', 'Les chapitres'); onglets.append(...CHAPITRES.map((c, i) => { const b = E('button', '', chapitreOuvert(i) ? '' : 'clos'), n = finies(i); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === ou); b.setAttribute('aria-label', `Chapitre ${i + 1}, ${c.nom}. ${chapitreOuvert(i) ? `${n} sur ${c.routes.length}` : 'Fermé'}`); b.append(E('b', `${i + 1}`), E('small', chapitreOuvert(i) ? `${n}/${c.routes.length}` : '')); if (!chapitreOuvert(i)) b.lastChild.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/></svg>'; b.onclick = () => { chapitreVu = i; dessinerMenu(); $('#parcours [aria-selected=true]').focus({ preventScroll: true }); }; return b; }));
  const s = E('section', '', 'chapitre'), T = E('div', '', 'entete'); T.append(E('h3', c.nom), E('p', c.sous)); s.setAttribute('role', 'tabpanel'); s.append(T);
  if (ok) { const d = E('div', '', 'liste'); d.append(...LISTE.filter(p => p.chapitre === ou).map(carte)); s.append(d); }
  else { const m = OUVRE - finies(ou - 1); s.append(E('p', m > 0 && chapitreOuvert(ou - 1) ? `Encore ${m} route${S(m)} du chapitre ${ou} à finir, et celui-ci s’ouvre.` : `Ce chapitre s’ouvre avec ${OUVRE} routes du chapitre ${ou}.`, 'ferme')); }
  $('#parcours').replaceChildren(carte(jour), ...(gagnant ? [dedicace()] : []), onglets, s);
}
/* Ton cycliste : lui en grand, son nom, et trois rangées de pastilles */
function tenue() {
  $('#q-nom').textContent = NOMS[memo.perso]; $('#q-velo').textContent = COULEURS[teinte(memo)][0]; $('#q-lampe').textContent = LAMPES[lampe(memo)][0];
  const choisi = (ou, c) => { for (const b of $(ou).children) b.setAttribute('aria-pressed', b.dataset.c === c); }, V = ['#q-velos', '#q-fous'], prendre = (c, ok) => { if (!ok) { voirExploits(c); return; } memo.couleur = c; garder(); habiller(); V.forEach(o => choisi(o, c)); $('#q-velo').textContent = COULEURS[c][0]; };
  $('#q-velos').replaceChildren(...pastilles(memo, prendre)); $('#q-fous').replaceChildren(...pastilles(memo, prendre, true)); choisi('#q-fous', teinte(memo));
  $('#q-lampes').replaceChildren(...Object.entries(LAMPES).map(([c, [nom, x]]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.title = nom; b.setAttribute('aria-label', nom); b.style.background = x; b.onclick = () => { memo.lampe = c; garder(); habiller(); choisi('#q-lampes', c); $('#q-lampe').textContent = nom; }; return b; })); choisi('#q-velos', teinte(memo)); choisi('#q-lampes', lampe(memo));
}
function qui() { $('#q-nom').textContent = NOMS[memo.perso]; $('#b-qui img').src = image(memo.perso); $('#b-qui b').textContent = NOMS[memo.perso]; $('#b-qui').setAttribute('aria-label', `Changer de cycliste. Aujourd’hui : ${NOMS[memo.perso]}`); }
function son() { $('.b-son').innerHTML = memo.muet ? '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h4l5 4v-13l-5 4zM17 10l4 4M21 10l-4 4"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h4l5 4v-13l-5 4zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg>'; for (const b of document.querySelectorAll('.choix-son button')) b.setAttribute('aria-pressed', b.dataset.son === (memo.muet ? 'rien' : memo.musique ? 'guitare' : 'nature')); sons.musique(memo.musique); sons.muet(memo.muet); }
/* Trois sons au choix, dans la pause et dans le menu. Le petit haut-parleur, lui, coupe et remet */
document.querySelectorAll('.choix-son').forEach(d => d.append(...[['nature', 'Nature'], ['guitare', 'Nature et guitare'], ['rien', 'Silence']].map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.son = k; b.textContent = t; b.onclick = () => { memo.muet = k === 'rien'; if (!memo.muet) memo.musique = k === 'guitare'; garder(); son(); sons.reveiller(); }; return b; })));
document.addEventListener('click', e => { if (!e.target.closest('.b-son')) return; memo.muet = !memo.muet; garder(); son(); sons.reveiller(); });      // menu.js pose ce bouton après nous
$('#b-pause').onclick = () => pause(true); $('#b-reprendre').onclick = () => pause(false); $('#b-recommencer').onclick = $('#b-rejouer').onclick = () => { sons.dormir(false); demarrer(parcours.id, essai, voyage); }; $('#b-quitter').onclick = menu; const versRoutes = () => { menu(); volet('m-routes'); }; $('#b-autre').onclick = versRoutes; $('#b-menu').onclick = () => $('#b-menu').classList.contains('grand') ? versRoutes() : menu();
$('#b-suite').onclick = () => { const s = parcours.id === 'terrain' ? LISTE[0] : prochaine(); s ? demarrer(s.id) : menu(); };

const bf = $('#b-fantome'), texteF = () => { bf.textContent = memo.fantome === false ? 'Montrer mon fantôme' : 'Cacher mon fantôme'; }; texteF(); bf.onclick = () => { memo.fantome = memo.fantome === false; garder(); texteF(); fantome.preparer(memo.fantome ? lireFantome(cleDe(parcours)) : null); if (!memo.fantome) $('#ecart').textContent = ''; };
$('#b-accueil').onclick = () => volet(); $('#b-routes').onclick = () => volet('m-routes'); $('#b-terrain').onclick = () => demarrer('terrain'); $('#b-temps').onclick = () => ouvrirClassement(LISTE[0].id); $('#b-qui').onclick = () => volet('m-qui'); document.querySelectorAll('.revenir').forEach(b => { b.onclick = () => volet(); }); addEventListener('keydown', e => { if (e.key === 'Escape' && etat === 'menu' && $('#classement').hidden && $('#exploits').hidden && $('#m-accueil').hidden) volet(); });
/* Où aller pour tenter un exploit : rien si la route est encore fermée */
const essayer = x => { const r = x.route && LISTE.find(p => p.id === x.route), lance = id => () => demarrer(id); return x.va === 'parc' ? () => { demarrer('terrain'); module(LECONS.length); } : x.va === 'voyage' ? partirEnVoyage : x.va === 'jour' ? lance(semaine().id) : r ? ouverte(r) ? lance(r.id) : null : lance((LISTE.find(p => ouverte(p) && !memo.records[p.id]) || LISTE[0]).id); };
const repeindre = () => { habiller(); tenue(); }, voirExploits = c => { const bilan = !$('#fin').hidden; montre($('#fin'), false); exploits(memo, garder, repeindre, essayer, typeof c === 'string' ? c : null, () => { if (etat === 'menu') dessinerMenu(); else if (bilan) montre($('#fin'), true); }); };
$('#b-exploits').onclick = voirExploits;
$('#b-classement').onclick = () => ouvrirClassement(parcours.id); $('#b-classements').onclick = () => { maFiche(memo); garder(); ouvrirClassement(memo.clairiere ? 'clairiere' : LISTE[0].id); };
$('#b-voyage').onclick = partirEnVoyage; $('#b-clairiere').onclick = allerClairiere; $('#b-pecher').onclick = pecherLibre;
// Recommencer le voyage efface celui en cours : on demande deux fois, par le même bouton
/* Recommencer à zéro : la clairière seule, ou tout. Deux appuis, et rien ne s'efface ici si le serveur n'a pas répondu. */
{ const D = {}, etats = t => { $('#z-etat').textContent = t; }, calmer = () => { for (const k of Object.keys(D)) { clearTimeout(D[k].t); D[k].b.textContent = D[k].avant; delete D[k]; } }, deux = (id, f) => { const e = $(id), b = e.querySelector('b'); e.onclick = () => { if (D[id]) { calmer(); f(); return; } calmer(); D[id] = { b, avant: b.textContent, t: setTimeout(calmer, 5000) }; b.textContent = 'Tu es sûr ? Appuie encore'; }; };
  $('#b-zero').onclick = () => { $('#univers').close(); calmer(); etats(''); montre($('#z-clairiere'), !!memo.clairiere); montre($('#z-ligne'), inscrit(memo) || connecte() && visible(memo)); volet('m-zero'); };
  deux('#z-clairiere', () => { memo.clairiere = null; memo.retours = null; memo.videe = Date.now(); garder(); menu(); });
  deux('#z-tout', async () => { if (!$('#z-ligne').hidden && $('#z-ligne input').checked) { etats('On retire tes temps…'); try { await effacerEnLigne(); } catch (e) { etats('Les classements ne répondent pas, rien n’est effacé. Réessaie, ou décoche la case.'); return; } } effacerFantomes(); memo = { perso: 'tito', records: {}, muet: memo.muet, musique: memo.musique, ...(memo.trophees ? { trophees: memo.trophees } : {}), zero: Date.now(), ...(!$('#z-ligne').hidden && $('#z-ligne input').checked ? { classement: false } : memo.nom ? { nom: memo.nom, classement: memo.classement } : {}) }; garder(); sauvegarde.maintenant(); setTimeout(() => location.reload(), 900); }); }
{ const b = $('#b-nouveau'); let sur; b.onclick = () => { if (!sur) { b.textContent = 'Effacer ce voyage ? Appuie encore'; sur = setTimeout(() => { sur = 0; b.textContent = 'Recommencer le voyage'; }, 4000); return; } clearTimeout(sur); sur = 0; b.textContent = 'Recommencer le voyage'; $('#univers').close(); memo.voyage = null; garder(); partirEnVoyage(); }; }
bulles({ doigt: () => doigt });
surveiller(() => etat !== 'joue' && !(camp && camp.joue));

dessinerMenu(); setTimeout(son);      // les textes de l'accueil n'attendent pas la 3D
Promise.all([charger(), chargerObjets()]).then(() => {
  perso = new Cycliste(memo.perso); scene.add(perso.g); fantome = new Fantome(scene); meteo = new Meteo(scene); elfe = niamh(); elfe.g.scale.setScalar(1.08); scene.add(elfe.g); const nomRoute = id => id.startsWith('etape-') ? etape(id).nom : LISTE.find(p => p.id === id).nom; camp = new Camp({ scene, decor: () => decor, velo: () => velo, perso, memo, garder, sons, nomRoute, eau: () => ['foret', 'cote', 'col'].find(d => d === (parcours.eau || parcours.decor)) || null, menu, matin, nuit, partir: v => demarrer(V.route(v), null, v), rentrer: () => nuit('Retour à la clairière', allerClairiere), peche: () => { gagnes(verifier(memo, { poissons: memo.poissons })); garder(); } }); clairiere = new Clairiere({ scene, decor: () => decor, perso, memo, garder, sons, nomRoute, menu, sortir, loin: () => loin, fiche: () => { maFiche(memo); garder(); if (visible(memo) && connecte()) montrerMaFiche(memo).catch(() => {}); }, preparer: preparerClairiere, voyager: partirEnVoyage, nuit, camp, dire }); taille(); menu(); son();
  if (new URLSearchParams(location.search).has('essai')) window.essai = { image1, demarrer, rendu, scene, get velo() { return velo; }, get parcours() { return parcours; }, get etat() { return etat; }, camp, clairiere, memo, get decor() { return decor; }, meteo, set robot(f) { robot = f; }, aller(x) { velo.poser(x); cx = x; cy = velo.y; } }; else requestAnimationFrame(boucle);
  const q = new URLSearchParams(location.search), ici = parseFloat(q.get('ici')); if (LISTE.some(p => p.id === q.get('route')) && ici >= 0) { demarrer(q.get('route'), Math.min(ici, construire(q.get('route')).fin - 12)); }
  sauvegarde.ouvrir(() => recu ? sauvegarde.fondre(memo, recu) : memo, m => { recu = m; if (etat === 'menu') menu(); }).catch(() => {});
  const calmes = () => etat !== 'joue' && etat !== 'pause' && !(camp && camp.joue), neufs = relever(memo); if (neufs.length) { annoncer(neufs, calmes); try { localStorage.setItem(CLE, JSON.stringify(memo)); } catch (e) { /* stockage refusé */ } }      // ce qui était déjà gagné avant les contours
  decor.depuis = 9; image1(.016); $('#attente').classList.add('parti'); dispatchEvent(new Event('jeu:pret'));
}).catch(e => { $('#attente').classList.add('rate'); $('#attente p').textContent = 'Le jeu n’a pas pu se charger. Recharge la page pour réessayer.'; throw e; });
