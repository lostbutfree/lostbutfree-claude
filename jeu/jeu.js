/* « Avant la nuit », le petit jeu de vélo de Lost but Free (prototype).
   physique.js fait rouler, parcours.js dit où, decor.js et cycliste.js dessinent, sons.js chante. Ici : la partie. */
import { T, Pate, ARGILE, TEMPS, copains as charger } from './formes.js';
import { LISTE, construire } from './parcours.js';
import { Velo } from './physique.js';
import { Cycliste } from './cycliste.js';
import { Decor } from './decor.js';
import * as sons from './sons.js';

const $ = s => document.querySelector(s), montre = (e, oui) => { e.hidden = !oui; };
const PERSOS = { tito: 'feu', renard: 'sable', hibou: 'foret', ours: 'nuit', cerf: 'brique', grenouille: 'prune', raton: 'nuit', herisson: 'brique', loutre: 'sable', abeille: 'prune' };
const NOMS = { tito: 'Le dragon de Tito', renard: 'Le renard', hibou: 'Le hibou', ours: 'L’ours', cerf: 'Le cerf', grenouille: 'La grenouille', raton: 'Le raton laveur', herisson: 'Le hérisson', loutre: 'La loutre', abeille: 'L’abeille' };
const MOTS = { renard: 'Il me restait justement une place dans le terrier. Mais je préfère ta sacoche !', hibou: 'Hou ! Je ferai le guet cette nuit.', ours: 'Il reste du miel dans la popote ?', cerf: 'Attention à mes bois dans les branches.', grenouille: 'Croâ ! Je connais un coin à truites.', raton: 'Promis, je ne touche pas aux provisions.', herisson: 'Je me mets derrière, ça pique un peu.', loutre: 'On campe près de l’eau, hein ?', abeille: 'Bzz ! Je vole, mais je suis fatiguée.', tito: 'Lost, but free !' };
const image = n => `../images/avatars/${n}-${PERSOS[n]}.png`;
const CLE = (/^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:') + 'jeu';
let memo = { perso: 'tito', records: {}, muet: false }; try { Object.assign(memo, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch (e) { /* stockage refusé : on joue quand même */ }
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(memo)); } catch (e) { /* idem */ } };
if (!PERSOS[memo.perso]) memo.perso = 'tito';

/* ---------- Image ---------- */
let rendu;
try { rendu = new T.WebGLRenderer({ canvas: $('#scene'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#attente p').textContent = 'Ton navigateur ne sait pas afficher la 3D, désolé.'; throw e; }
const tactile = matchMedia('(pointer: coarse)').matches;
rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap; rendu.autoClear = true;
const scene = new T.Scene(), FOV = 32, cam = new T.PerspectiveCamera(FOV, 1, .5, 700); let ratio = 1, loin = 15, finesse = Math.min(devicePixelRatio || 1, tactile ? 1.75 : 2);
const phare = new T.SpotLight('#ffe2a8', 0, 26, .5, .7, 1); scene.add(phare, phare.target);
function taille() { const l = innerWidth, h = innerHeight; rendu.setPixelRatio(finesse); rendu.setSize(l, h, false); ratio = l / h; cam.aspect = ratio; const t = 2 * Math.tan(FOV * Math.PI / 360); loin = Math.max(13.2, 7.2 / (t * ratio)); cam.updateProjectionMatrix(); if (decor) pixels(); }
const pixels = () => { decor.air.material.uniforms.px.value = innerHeight * finesse / (2 * Math.tan(FOV * Math.PI / 360)); };
addEventListener('resize', taille);

/* ---------- Poussière, neige et éclaboussures ---------- */
const NP = 90, grains = []; let gi = 0; const gGeo = new T.IcosahedronGeometry(1, 0), nuee = new T.InstancedMesh(gGeo, new T.MeshLambertMaterial(), NP), mz = new T.Matrix4(); nuee.frustumCulled = false; scene.add(nuee);
for (let i = 0; i < NP; i++) { grains.push({ v: 0 }); nuee.setColorAt(i, new T.Color('#fff')); }
function jeter(n, x, y, c, vx, vy, t = .09) { const k = new T.Color(c); for (let i = 0; i < n; i++) { const g = grains[gi]; Object.assign(g, { x: x + (Math.random() - .5) * .3, y, z: (Math.random() - .5) * .5, vx: vx + (Math.random() - .5) * 2, vy: vy * (.4 + Math.random()), vz: (Math.random() - .5) * 1.5, v: 1, t: t * (.5 + Math.random()) }); nuee.setColorAt(gi, k); gi = (gi + 1) % NP; } nuee.instanceColor.needsUpdate = true; }
function pousser(dt) { grains.forEach((g, i) => { if (g.v > 0) { g.v -= dt * 1.7; g.vy -= 7 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; } const s = g.v > 0 ? g.t * Math.sin(Math.min(1, g.v) * Math.PI * .9 + .1) : 0; mz.makeScale(s, s, s).setPosition(g.x || 0, g.y || 0, g.z || 0); nuee.setMatrixAt(i, mz); }); nuee.instanceMatrix.needsUpdate = true; }

/* ---------- La partie ---------- */
let modeles, decor, parcours, velo, perso, etat = 'menu', amis = [], sauves = [], nbLucioles = 0, cx = 0, cy = 0, zoom = 1, tourne = 0, vitesseVue = 0;
const SABLE = { foret: '#c9a06f', cote: '#e2c48c', col: '#f4f8fc' };
function preparer(id) {
  if (decor) decor.fermer(); amis.forEach(a => scene.remove(a.g)); parcours = construire(id); decor = new Decor(scene, parcours, modeles); decor.ombres(rendu.shadowMap.enabled); pixels();
  const choix = Object.keys(PERSOS).filter(n => n !== memo.perso && n !== 'tito'), d = LISTE.findIndex(p => p.id === id) * 4; amis = parcours.copains.map((c, i) => { const nom = choix[(d + i) % choix.length], g = new T.Group(), m = new T.Mesh(modeles[nom], ARGILE), r = new T.Mesh(anneau, halo); m.scale.setScalar(.42); m.castShadow = true; g.add(m, r); g.position.set(c.x, c.y, 0); scene.add(g); return { ...c, nom, g, r, pris: false }; });
  velo = new Velo(parcours); perso.choisir(memo.perso); perso.vider(); sauves = []; nbLucioles = 0; decor.assis = null;
  $('#amis').replaceChildren(...amis.map(a => { const i = new Image(); i.src = image(a.nom); i.alt = NOMS[a.nom]; return i; })); $('#lucioles span').textContent = 0; cx = velo.x; cy = velo.y; zoom = 1; dejaVu.clear();
}
const anneau = new T.TorusGeometry(.56, .03, 6, 36), halo = new T.MeshBasicMaterial({ color: '#ffe08a' });
const dejaVu = new Set(); let fb;
function dire(t, d = 2600) { const b = $('#bulle'); b.textContent = t; b.classList.add('la'); clearTimeout(fb); fb = setTimeout(() => b.classList.remove('la'), d); }
const conseil = (cle, t, d) => { if (dejaVu.has(cle)) return; dejaVu.add(cle); dire(t, d); };

function demarrer(id) { sons.reveiller(); preparer(id); etat = 'joue'; montre($('#menu'), false); montre($('#fin'), false); montre($('#pause'), false); montre($('#hud'), true); montre($('#touches'), tactile || doigt); cmd.pedale = cmd.frein = cmd.saut = false; if (document.activeElement) document.activeElement.blur(); decor.heure(0); dire(tactile || doigt ? 'Garde le doigt sur Pédaler' : 'Garde la flèche droite enfoncée pour pédaler', 4200); }
function menu() { etat = 'menu'; clearTimeout(finT); montre($('#hud'), false); montre($('#touches'), false); montre($('#fin'), false); montre($('#pause'), false); $('#bulle').classList.remove('la'); dessinerMenu(); montre($('#menu'), true); velo.poser(parcours.depart); perso.vider(); amis.forEach(a => { a.pris = false; a.g.visible = true; }); sons.dormir(false); }
function pause(oui) { if (oui && etat === 'joue') { etat = 'pause'; $('.rappel').textContent = tactile || doigt ? 'En l’air, relâche puis réappuie sur Pédaler ou Frein pour pencher le vélo.' : 'Flèche droite : pédaler. Flèche gauche : freiner. Espace : sauter. En l’air, les flèches penchent le vélo.'; montre($('#pause'), true); $('#b-reprendre').focus(); sons.dormir(true); } else if (!oui && etat === 'pause') { etat = 'joue'; montre($('#pause'), false); document.activeElement.blur(); sons.dormir(false); } }
let finT;
function arriver() {
  etat = 'camp'; sons.jouer('arrivee'); decor.asseoir(sauves); perso.vider(); cmd.pedale = false; montre($('#touches'), false); finT = setTimeout(() => montre($('#hud'), false), 900);
  const t = velo.temps, e = [t <= parcours.duree, sauves.length === amis.length, velo.chutes === 0], n = e.filter(Boolean).length, r = memo.records[parcours.id], mieux = !r || t < r.t;
  memo.records[parcours.id] = { t: Math.min(t, r ? r.t : 1e9), e: Math.max(n, r ? r.e : 0) }; garder();
  finT = setTimeout(() => {
    montre($('#hud'), false); $('#fin h2').textContent = e[0] ? 'Arrivé avant la nuit !' : 'Arrivé à la lampe frontale';
    const li = [e[0] ? 'Avant la nuit' : 'La nuit t’a rattrapé', `${sauves.length} copain${sauves.length > 1 ? 's' : ''} sur ${amis.length}`, e[2] ? 'Sans une chute' : `${velo.chutes} chute${velo.chutes > 1 ? 's' : ''}`];
    $('#etoiles').replaceChildren(...li.map((x, i) => { const l = document.createElement('li'); l.textContent = x; if (e[i]) l.className = 'oui'; return l; }));
    $('#chiffres').textContent = `${mmss(t)}${mieux && r ? ' (ton record !)' : r ? ` (ton record : ${mmss(r.t)})` : ''} · ${nbLucioles} lucioles sur ${parcours.lucioles.length}${velo.saltos ? ` · ${velo.saltos} salto${velo.saltos > 1 ? 's' : ''}` : ''}`;
    montre($('#fin'), true); $('#b-suite').focus({ preventScroll: true });
  }, 3600);
}
const mmss = t => `${t / 60 | 0} min ${String(Math.floor(t % 60)).padStart(2, '0')}`;

/* ---------- Commandes : clavier, doigts, manette ---------- */
const cmd = { pedale: false, frein: false, saut: false }, clavier = { pedale: false, frein: false }, toucher = { pedale: new Set(), frein: new Set() }, manette = { pedale: false, frein: false, a: false, start: false }; let doigt = false;
const TOUCHES = { ArrowRight: 'pedale', KeyD: 'pedale', ArrowLeft: 'frein', KeyA: 'frein', Space: 'saut', ArrowUp: 'saut', KeyW: 'saut' };   // positions physiques : Q, D et Z sur un clavier belge ou français
addEventListener('keydown', e => { const k = TOUCHES[e.code]; if (e.code === 'Escape' || e.code === 'KeyP') { pause(etat === 'joue'); return; } if (etat !== 'joue') return; if (k) { e.preventDefault(); if (k === 'saut') { if (!e.repeat) cmd.saut = true; } else clavier[k] = true; } else if (e.code === 'KeyB' || e.code === 'KeyS') sons.jouer('sonnette'); else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) demarrer(parcours.id); });
addEventListener('keyup', e => { const k = TOUCHES[e.code]; if (k && k !== 'saut') clavier[k] = false; });
addEventListener('blur', () => { clavier.pedale = clavier.frein = false; toucher.pedale.clear(); toucher.frein.clear(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (etat === 'joue') pause(true); else sons.dormir(true); } else if (etat !== 'pause') sons.dormir(false); });
for (const [id, k] of [['#t-pedale', 'pedale'], ['#t-frein', 'frein'], ['#t-saut', 'saut']]) { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } b.classList.add('appui'); k === 'saut' ? cmd.saut = true : toucher[k].add(e.pointerId); }); for (const f of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(f, e => { b.classList.remove('appui'); if (k !== 'saut') toucher[k].delete(e.pointerId); }); b.addEventListener('contextmenu', e => e.preventDefault()); }
addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !doigt) { doigt = true; if (etat === 'joue') montre($('#touches'), true); } }, true);
function lireManette() { const g = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); if (!g) { manette.pedale = manette.frein = false; return; } const b = i => g.buttons[i] && g.buttons[i].value > .3; manette.pedale = b(7) || g.axes[0] > .5; manette.frein = b(6) || g.axes[0] < -.5; if (b(0) && !manette.a && etat === 'joue') cmd.saut = true; manette.a = b(0); if (b(9) && !manette.start) pause(etat === 'joue'); manette.start = b(9); }

/* ---------- Une image ---------- */
function evenements(evt) {
  for (const [n, x] of evt) {
    const s = parcours.sol(velo.x);
    if (n === 'saut') { sons.jouer('saut'); jeter(4, velo.x - .5, s + .1, SABLE[parcours.decor], -1, 2); }
    else if (n === 'reception') { sons.jouer('reception', x); jeter(Math.min(14, x * 2 | 0), velo.x, s + .1, SABLE[parcours.decor], 0, 2.6); }
    else if (n === 'plouf') { sons.jouer('plouf'); jeter(26, velo.x, s + .4, '#bfe6f2', velo.vx * .4, 5, .1); conseil('eau', 'Plouf ! L’eau ralentit : saute par-dessus'); }
    else if (n === 'chute') { sons.jouer('chute'); jeter(16, velo.x, s + .3, SABLE[parcours.decor], 1, 3.5, .13); dire('Ouille ! On remonte en selle', 1500); }
    else if (n === 'salto') { sons.jouer('salto'); dire('Salto ! Plein de souffle', 1600); tourne = 1; }
    else if (n === 'essouffle') conseil('souffle', 'À bout de souffle : lâche les pédales dans les descentes, il revient', 3800);
    else if (n === 'porte') conseil('porte', 'Trop haut pour rouler dessus : prends de l’élan ou saute', 3000);
    else if (n === 'arrivee') arriver();
  }
}
function jeu(dt) {
  cmd.pedale = clavier.pedale || toucher.pedale.size > 0 || manette.pedale; cmd.frein = clavier.frein || toucher.frein.size > 0 || manette.frein; if (robot) robot(cmd, velo, parcours);
  const e = velo.avancer(dt, cmd).slice(); cmd.saut = false; evenements(e);
  const vx = velo.x + .05, vy = velo.y + .25;
  amis.forEach((a, i) => { if (!a.pris && Math.hypot(a.x - vx, a.y - vy) < 1.2 && !velo.tombe) { a.pris = true; a.g.visible = false; sauves.push(a.nom); perso.charger(a.nom); sons.jouer('copain'); $('#amis').children[i].className = 'la'; jeter(14, a.x, a.y, '#ffe08a', velo.vx * .5, 3, .07); dire(MOTS[a.nom], 2600); } });
  parcours.lucioles.forEach((l, i) => { if (!l.pris && Math.abs(l.x - vx) < 1 && Math.hypot(l.x - vx, l.y - vy) < 1.05 && !velo.tombe) { l.pris = true; decor.pris.array[i] = .01; nbLucioles++; velo.souffle = Math.min(100, velo.souffle + 7); $('#lucioles span').textContent = nbLucioles; sons.jouer('luciole'); } });
  if (!velo.arrive) { const d = k => parcours.objets.find(o => o.type === k && o.x > velo.x && o.x - velo.x < 9); if (d('tronc') || d('rocher')) conseil('tronc', tactile || doigt ? 'Un obstacle ! Appuie sur Saut' : 'Un obstacle ! Espace pour sauter', 2400); const n = velo.temps / parcours.duree; if (n > .8) conseil('soir', 'Le soleil touche les collines, dépêche !', 2400); if (n > 1) conseil('nuit', 'Nuit noire. Heureusement, il y a le phare', 2800); }
  if (Math.abs(velo.vx) > 5 && velo.air === 0 && Math.random() < .25) jeter(1, velo.x - .6, parcours.sol(velo.x - .6) + .05, SABLE[parcours.decor], -velo.vx * .1, 1.1, .05);
  const q = Math.min(1, Math.max(0, (velo.x - parcours.depart) / (parcours.fin - parcours.depart))) * 100, n = Math.min(1, velo.temps / parcours.duree) * 100;
  $('#m-velo').style.left = $('#route .fait').style.width = q + '%'; $('#m-soleil').style.left = n + '%'; $('#route').classList.toggle('nuit', n >= 100); $('#jauge b').style.transform = `scaleX(${velo.souffle / 100})`; $('#jauge').classList.toggle('court', !!velo.vide || velo.souffle < 25);
}
function image1(dt) {
  TEMPS.value += dt; lireManette(); let n;
  if (etat === 'joue') jeu(dt); else if (etat === 'camp') { velo.avancer(dt, { pedale: false, frein: false }); }
  if (etat === 'menu') { n = .42 + .06 * Math.sin(TEMPS.value * .1); } else n = Math.min(1, velo.temps / parcours.duree);
  if (etat === 'camp') { campN = Math.min(1, Math.max(campN, n) + dt * .16); n = campN; } else campN = 0;
  decor.heure(n); perso.poser(velo, cmd, etat === 'pause' ? 0 : dt); pousser(dt);
  amis.forEach((a, i) => { if (a.pris) return; const t = TEMPS.value * 2 + i; a.g.position.y = a.y + Math.sin(t) * .1; a.g.children[0].rotation.y = -.25 + Math.sin(t * .6) * .4; a.r.scale.setScalar(1 + .06 * Math.sin(t * 2)); });
  // Caméra : elle regarde devant, recule avec la vitesse, et s'approche au camp
  const larg = 2 * Math.tan(FOV * Math.PI / 360) * loin * ratio, camp = etat === 'camp', m = etat === 'menu'; vitesseVue += ((velo.tombe ? 2 : velo.vx) - vitesseVue) * Math.min(1, dt * 1.6);
  const vz = camp ? Math.max(.78, 6.2 / larg) : m ? .62 : 1 + Math.min(.28, Math.max(0, vitesseVue - 6) * .03); zoom += (vz - zoom) * Math.min(1, dt * 1.4);
  const avance = camp ? 2.3 : m ? (ratio > 1 ? -larg * .25 : .4) : larg * .13 + Math.min(larg * .12, vitesseVue * .28), X = velo.x + avance, Y = velo.y, k = Math.min(1, dt * (camp || m ? 2 : 5)); cx += (X - cx) * k; cy += (Y - cy) * Math.min(1, dt * 4);
  const D = loin * zoom, pt = ratio < 1; cam.position.set(cx, cy + (m ? .9 : 1.7 + D * .03), D); cam.lookAt(cx, cy + (m ? (pt ? -.1 : .35) : camp ? (pt ? -1.1 : .1) : pt ? .4 : 1.55), -1); scene.fog.near = D + 12; scene.fog.far = D + 105;
  const nuit = decor.nuit, c = Math.cos(velo.a), s = Math.sin(velo.a); phare.intensity = nuit * 20; phare.position.set(velo.x + .6 * c, velo.y + .35 + .6 * s, .25); phare.target.position.set(velo.x + 7 * c, velo.y - .6 + 7 * s, 0);
  decor.suivre(cam, velo.x, velo.y, dt, ratio);
  sons.ambiance({ vitesse: velo.tombe ? 0 : Math.abs(velo.vx), pedale: cmd.pedale, touche: velo.air === 0, nuit, feuProche: Math.max(0, 1 - Math.abs(velo.x - decor.xfeu) / 16), marche: etat !== 'pause' });
  rendu.render(scene, cam);
}
let campN = 0, avant = 0, lent = 0, vues = 0, robot = null;
/* Si le téléphone peine, on baisse la finesse puis on coupe les ombres, sans rien demander */
function alleger(ms) { if (document.hidden || etat === 'pause') return; vues++; lent += ms; if (vues < 50) return; const m = lent / vues; vues = lent = 0; if (m < 24) return; if (finesse > 1.05) { finesse = Math.max(1, finesse * .75); taille(); } else if (rendu.shadowMap.enabled) { rendu.shadowMap.enabled = false; decor.ombres(false); } else if (finesse > .7) { finesse = .7; taille(); } }
function boucle(t) { requestAnimationFrame(boucle); const ms = t - avant; avant = t; if (ms > 250) return; alleger(ms); if (etat !== 'pause') image1(Math.min(.05, ms / 1000)); }

/* ---------- Menu ---------- */
function dessinerMenu() {
  $('#persos').replaceChildren(...Object.keys(PERSOS).map(n => { const b = document.createElement('button'), i = new Image(); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', n === memo.perso); b.setAttribute('aria-label', NOMS[n]); b.title = NOMS[n]; i.src = image(n); i.alt = ''; b.append(i); b.onclick = () => { memo.perso = n; garder(); perso.choisir(n); sons.reveiller(); sons.jouer('luciole'); document.querySelectorAll('#persos button').forEach(x => x.setAttribute('aria-checked', x === b)); }; return b; }));
  $('#parcours').replaceChildren(...LISTE.map(p => { const b = document.createElement('button'), r = memo.records[p.id]; b.type = 'button'; for (const [t, x] of [['b', p.nom], ['span', p.sous], ['small', r ? `${p.niveau} · ${'★'.repeat(r.e)}${'☆'.repeat(3 - r.e)} · ${mmss(r.t)}` : p.niveau]]) { const e = document.createElement(t); e.textContent = x; b.append(e); } b.onclick = () => demarrer(p.id); return b; }));
}
function son() { $('.b-son').innerHTML = memo.muet ? '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h4l5 4v-13l-5 4zM17 10l4 4M21 10l-4 4"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h4l5 4v-13l-5 4zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg>'; $('.b-son-texte').textContent = memo.muet ? 'Remettre le son' : 'Couper le son'; sons.muet(memo.muet); }
document.querySelectorAll('.b-son, .b-son-texte').forEach(b => { b.onclick = () => { memo.muet = !memo.muet; garder(); son(); }; });
$('#b-pause').onclick = () => pause(true); $('#b-reprendre').onclick = () => pause(false); $('#b-recommencer').onclick = $('#b-rejouer').onclick = () => { sons.dormir(false); demarrer(parcours.id); }; $('#b-quitter').onclick = $('#b-menu').onclick = menu;
$('#b-suite').onclick = () => demarrer(LISTE[(LISTE.findIndex(p => p.id === parcours.id) + 1) % LISTE.length].id);

charger().then(m => {
  modeles = m; perso = new Cycliste(m, memo.perso); scene.add(perso.g); preparer('foret'); taille(); son(); dessinerMenu(); montre($('#menu'), true); cx = velo.x;
  if (new URLSearchParams(location.search).has('essai')) window.essai = { image1, demarrer, rendu, scene, get velo() { return velo; }, get parcours() { return parcours; }, get etat() { return etat; }, set robot(f) { robot = f; }, aller(x) { velo.poser(x); cx = x; cy = velo.y; } }; else requestAnimationFrame(boucle);
  image1(.016); $('#attente').classList.add('parti');
}).catch(e => { $('#attente p').textContent = 'Le jeu n’a pas pu se charger. Recharge la page pour réessayer.'; throw e; });
