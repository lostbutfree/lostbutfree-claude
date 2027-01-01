/* La clairière en 3D : le potager, les cabanes, la bande au travail, et les étiquettes sur lesquelles on clique.
   Les règles sont dans gestion.js. */
import { T, Pate, ARGILE, MAT, TEMPS } from './formes.js';
import { assis } from './elfes.js';
import { NOMS, image } from './persos.js';
import * as G from './gestion.js';
const $ = s => document.querySelector(s), el = (n, t, k) => { const x = document.createElement(n); if (t !== undefined) x.textContent = t; if (k) x.className = k; return x; };
const bou = new T.SphereGeometry(1, 9, 7), cone = new T.ConeGeometry(1, 1, 7), boite = (x, y, z) => new T.BoxGeometry(x, y, z);
const CIEL = { soleil: 'grand soleil', pluie: 'pluie', orage: 'orage', vent: 'vent', brouillard: 'brouillard', neige: 'neige', tempete: 'tempête', froid: 'grand froid' };
export const METEO = { soleil: 'soleil', pluie: 'pluie', orage: 'orage', vent: 'vent', brouillard: 'brouillard', neige: 'soleil', tempete: 'tempete', froid: 'vent' };
const s = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;

/* ---------- Modèles ---------- */
function rondins(p, x, y, z, l, h, c) { const n = Math.round(h / .24); for (let i = 0; i < n; i++) { const Y = y + .12 + i * .24; for (const q of [-1, 1]) p.barre([x - l / 2 - .12, Y, z + q * 1], [x + l / 2 + .12, Y, z + q * 1], .125, i % 2 ? c : '#8f6440', .125, 7); for (const q of [-1, 1]) p.barre([x + q * l / 2, Y, z - 1.1], [x + q * l / 2, Y, z + 1.1], .12, i % 2 ? c : '#8f6440', .12, 7); } }
function toit(p, x, y, z, l, c) { for (const q of [-1, 1]) p.poser(boite(l + .7, .1, 1.75), c, [x, y + .48, z + q * .66], [q * .68, 0, 0]); p.barre([x - l / 2 - .38, y + 1.02, z], [x + l / 2 + .38, y + 1.02, z], .08, '#5b3d2c'); for (const q of [-1, 1]) p.poser(new T.CylinderGeometry(.01, 1.15, .98, 3), '#9a6e45', [x + q * l / 2, y + .46, z], [0, Math.PI / 2, 0], [1, 1, .12]); }
const MODELES = {
  cabane(p) { rondins(p, 0, 0, 0, 2.6, 1.5, '#a5754a'); toit(p, 0, 1.45, 0, 2.6, '#b2452f'); p.poser(boite(.62, 1.1, .08), '#5b3d2c', [-.55, .56, 1.14]).poser(bou, '#f0c04a', [-.35, .55, 1.2], [0, 0, 0], .04).poser(boite(.6, .5, .06), '#ffe39a', [.6, .85, 1.14], [0, 0, 0], 1, .7).poser(boite(.06, .5, .08), '#5b3d2c', [.6, .85, 1.16]).poser(boite(.36, .9, .36), '#8d857c', [.8, 2.35, -.4]); },
  dortoir(p) { rondins(p, 0, 0, 0, 4.4, 1.7, '#9a6b42'); toit(p, 0, 1.68, 0, 4.4, '#3f6f6a'); p.poser(boite(.7, 1.2, .08), '#5b3d2c', [0, .6, 1.14]); for (const x of [-1.5, 1.5]) p.poser(boite(.7, .5, .06), '#ffe39a', [x, .95, 1.14], [0, 0, 0], 1, .7).poser(boite(.06, .5, .08), '#5b3d2c', [x, .95, 1.16]); },
  reserve(p) { for (const [x, z] of [[-.6, -.5], [.6, -.5], [-.6, .5], [.6, .5]]) p.barre([x, -.1, z], [x, .7, z], .07, '#5b3d2c'); p.poser(boite(1.6, 1, 1.3), '#c09055', [0, 1.15, 0]).poser(boite(.5, .7, .05), '#6b4a33', [0, 1.1, .67]).poser(new T.ConeGeometry(1.35, .9, 4), '#e0a030', [0, 2.08, 0], [0, Math.PI / 4, 0]); },
  serre(p) { for (const x of [-1.3, -.43, .43, 1.3]) { const v = [[-.95, 0], [-.95, 1.05], [0, 1.7], [.95, 1.05], [.95, 0]]; for (let i = 0; i < 4; i++) p.barre([x, v[i][1], v[i][0]], [x, v[i + 1][1], v[i + 1][0]], .035, '#f3ead6', .035, 5); } for (const [y, z] of [[1.05, -.95], [1.7, 0], [1.05, .95], [.02, .95]]) p.barre([-1.3, y, z], [1.3, y, z], .035, '#f3ead6', .035, 5); for (let i = 0; i < 6; i++) p.poser(bou, i % 2 ? '#7fb35a' : '#5d9a4a', [-1 + i * .4, .25, -.2 + i % 2 * .4], [0, 0, 0], [.2, .3, .2]); },
  puits(p) { p.poser(new T.CylinderGeometry(.6, .66, .62, 14), '#8d857c', [0, .3, 0]).poser(new T.CylinderGeometry(.5, .5, .03, 14), '#3f9ab4', [0, .61, 0]); for (const x of [-.55, .55]) p.barre([x, .3, 0], [x, 1.5, 0], .05, '#6b4a33'); p.barre([-.6, 1.25, 0], [.6, 1.25, 0], .045, '#6b4a33').poser(new T.ConeGeometry(.95, .55, 4), '#b2452f', [0, 1.72, 0], [0, Math.PI / 4, 0]).barre([.1, 1.25, 0], [.1, .85, 0], .012, '#f3dfb6').poser(new T.CylinderGeometry(.13, .1, .2, 9), '#9a6b42', [.1, .78, 0]); }
};
/* Une parcelle : un carré de terre, et la plante qui grandit dessus */
function parcelle(q) {
  const p = new Pate(), T0 = q && q.eau ? '#5a3d2a' : '#8a623f'; p.poser(boite(1.75, .16, 1.5), T0, [0, .04, 0]); for (const z of [-.48, 0, .48]) p.poser(new T.CapsuleGeometry(.13, 1.3, 3, 7), q && q.eau ? '#4d3322' : '#7a5536', [0, .12, z], [0, 0, Math.PI / 2]);
  for (const [a, b] of [[[-.93, -.8], [.93, -.8]], [[-.93, .8], [.93, .8]], [[-.93, -.8], [-.93, .8]], [[.93, -.8], [.93, .8]]]) p.barre([a[0], .1, a[1]], [b[0], .1, b[1]], .06, '#a9784a', .06, 6);
  if (!q) return p.fin(); const P = G.PLANTS[q.g], k = Math.min(1, (q.age + .35) / P.jours), mur = G.mure(q);
  for (let i = 0; i < 6; i++) { const x = -.58 + (i % 3) * .58, z = i < 3 ? -.34 : .34, h = .1 + .34 * k;
    if (q.g === 'courge' && mur) { p.poser(bou, P.teinte, [x, .28, z], [0, 0, 0], [.22, .17, .22]).barre([x, .42, z], [x + .03, .53, z], .025, '#5d7d3a').poser(bou, '#5d9a4a', [x + .2, .2, z + .12], [0, 0, 0], [.16, .04, .13]); continue; }
    if (q.g === 'chou') { p.poser(bou, '#5f9a72', [x, .17 + .08 * k, z], [0, 0, 0], [.24 * k, .15 * k, .24 * k]).poser(bou, mur ? '#cfe6b8' : P.teinte, [x, .2 + .1 * k, z], [0, 0, 0], .15 * k); continue; }
    for (let j = 0; j < 4; j++) { const a = j * 1.57 + i; p.poser(cone, j % 2 ? '#5d9a4a' : '#7fb84a', [x + Math.cos(a) * .05, .16 + h / 2, z + Math.sin(a) * .05], [Math.sin(a) * .35, 0, -Math.cos(a) * .35], [.045, h, .045]); } if (mur) p.poser(bou, P.teinte, [x, .18, z], [0, 0, 0], [.1, .09, .1]); }
  return p.fin();
}

export class Clairiere {
  /* h : { scene, modeles, decor(), perso, memo, garder, sons, menu(), sortir(route), preparer(), nuit(texte, suite), camp, dire } */
  constructor(h) { this.h = h; this.ouvert = false; this.g = new T.Group(); this.g.visible = false; h.scene.add(this.g); this.etiquettes = []; this.v = new T.Vector3(); $('#g-menu').onclick = () => h.menu(); $('#g-soir').onclick = () => this.coucher(); $('#g-bande').onclick = () => this.fiche('bande'); $('#g-batir').onclick = () => this.fiche('batir'); $('#g-velo').onclick = () => this.fiche('velo'); $('#g-fermer').onclick = () => this.fermerFiche(); }
  get c() { return this.h.memo.clairiere; }
  ouvrir(mot) {
    this.ouvert = true; this.g.visible = true; const d = this.h.decor(); this.X = d.xfeu; this.h.perso.corps.visible = false; d.monter(4); d.tente.visible = !G.a(this.c, 'cabane'); this.parc = []; this.bat = {}; this.gens = []; this.g.clear(); this.fermerFiche();
    this.moi = assis(this.h.modeles, this.h.memo.perso); this.poser(this.moi.g, this.X - 1.3, -.8, .7); this.g.add(this.moi.g); this.places = {}; for (let i = 0; i < G.PARCELLES; i++) { const x = this.X - 12 + (i % 4) * 2.1, z = i < 4 ? -4.1 : -2; this.places[i] = [x, z]; }
    this.LIEUX = { cabane: [this.X + 3.4, -5.4], dortoir: [this.X - 3.6, -7.2], reserve: [this.X - 8.2, -7.4], serre: [this.X - 11.8, -7.6], puits: [this.X - 3.9, -3.2] };
    this.vue = { x: this.X - 1.5, y: d.sol(this.X, 0) + 2.1, h: 2.3, d: Math.max(1.3, 23.5 / (.573 * this.h.loin() * innerWidth / innerHeight)) }; $('#gestion').hidden = false; this.dessiner(); if (this.c.fini) this.bilan(); else if (mot) this.mot(mot); else if (this.c.jour === 1 && this.c.gestes === G.GESTES) this.accueil();
  }
  fermer() { this.ouvert = false; this.vue = null; this.g.visible = false; $('#gestion').hidden = true; $('#etiquettes').replaceChildren(); this.h.perso.corps.visible = true; }
  poser(g, x, z, a = 0) { const d = this.h.decor(); g.position.set(x, d.sol(x, z) + .02, z); g.rotation.y = a; }
  mesh(geo, mat, x, z, a = 0) { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; this.poser(m, x, z, a); this.g.add(m); return m; }

  /* Remet tout à jour : la scène, les compteurs et les étiquettes */
  dessiner() {
    const c = this.c; this.h.garder(); this.parc.forEach(m => { this.g.remove(m); m.geometry.dispose(); }); this.parc = c.parcelles.map((q, i) => this.mesh(parcelle(q), MAT, ...this.places[i]));
    for (const b of c.bat) if (!this.bat[b]) { const p = new Pate(); MODELES[b](p); this.bat[b] = this.mesh(p.fin(), MAT, ...this.LIEUX[b], b === 'cabane' ? -.3 : 0); } this.h.decor().tente.visible = !G.a(c, 'cabane');
    this.gens.forEach(q => this.g.remove(q.g)); const n = {}, X = this.X, ou = { potager: i => [X - 4.9 + (i % 2) * .7, -4.3 + i * .8, -1], bois: i => [X - 11.6 + i * .9, -5.9, .2], peche: i => [X + 7.6, -5.2 + i * 1.1, 1.4], cueillette: i => [X - 8.6 + i * 1.5, .15 + (i % 2) * .5, .3], repos: i => [X + 1.1 + i * .8, -1.7 - i * .3, -.6] };
    this.gens = c.bande.map(b => { const q = assis(this.h.modeles, b.n), i = n[b.m] = (n[b.m] || 0) + 1; const [x, z, a] = ou[b.m](i - 1); this.poser(q.g, x, z, a); this.g.add(q.g); return { ...q, b, k: i }; });
    const F = G.faim(c), B = G.chauffe(c), R = (i, v, manque) => { const e = $('#g-' + i); e.textContent = v; e.parentElement.classList.toggle('manque', !!manque); };
    R('repas', c.repas, c.repas < F); R('bois', c.bois, c.bois < B); R('pierre', c.pierre); R('graines', c.graines); const S = G.saison(c.jour); $('#g-jour').textContent = `${G.SAISONS[S][0].toUpperCase()}${G.SAISONS[S].slice(1)}, jour ${(c.jour - 1) % G.LONGUEUR + 1} sur ${G.LONGUEUR}`; $('#g-ciel').textContent = `Aujourd’hui : ${CIEL[c.temps]} · demain : ${CIEL[c.demain]}`;
    $('#g-gestes').replaceChildren(...Array.from({ length: G.GESTES }, (_, i) => el('i', '', i < c.gestes ? 'oui' : ''))); $('#g-gestes').setAttribute('aria-label', `${s(c.gestes, 'geste')} pour aujourd’hui`); $('#g-cout').textContent = `Ce soir : ${F} repas et ${B} bois`; $('#g-cout').classList.toggle('manque', c.repas < F || c.bois < B);
    $('#g-bande').textContent = `La bande (${c.bande.length}/${G.places(c)})`; $('#g-velo').disabled = !G.peutPartir(c); $('#g-velo').title = G.peutPartir(c) ? '' : 'Une sortie prend la journée : pars avec au moins 3 gestes'; $('#g-soir').classList.toggle('grand', !c.gestes); this.etiqueter();
  }
  etiqueter() {
    const c = this.c, l = [], plus = (x, z, h, t, f, k = '') => { const b = el('button', t, k); b.type = 'button'; b.onclick = f; if (!c.gestes) b.disabled = true; l.push({ b, x, z, h }); };
    const mur = c.parcelles.some(G.mure); c.parcelles.forEach((q, i) => { const [x, z] = this.places[i]; if (!q) plus(x, z, .5, '+', () => this.fiche('planter', i), 'rond'); }); const mx = this.X - 8.9;
    if (mur) plus(mx, -3, 1.5, 'Récolter', () => this.faire(G.recolter(c), 'copain'), 'pret'); else if (G.aSoif(c)) plus(mx, -3, 1.5, 'Arroser', () => this.faire(G.arroser(c), 'plouf'));
    plus(this.X - 12.6, -7, 3.1, 'Couper du bois', () => this.faire(G.couper(c), 'maillet')); plus(this.h.decor().etang.x - 3.4, -4.6, .7, 'Pêcher', () => this.pecher()); $('#etiquettes').replaceChildren(...l.map(e => e.b)); this.etiquettes = l; if (this.cam) this.avancer(this.cam);
  }
  faire(ok, son) { if (!ok) return; this.h.sons.jouer(son, 1); this.fermerFiche(); this.dessiner(); if (!this.c.gestes) this.mot(this.c.repas < G.faim(this.c) || this.c.bois < G.chauffe(this.c) ? 'Il manque quelque chose pour ce soir. Ça va être une longue nuit.' : 'Bonne journée. Viens t’asseoir.'); }
  mot(t) { this.h.dire(t, 4200, 'aidan'); }
  pecher() { const c = this.c; if (c.gestes < 1) return; $('#gestion').hidden = true; $('#etiquettes').replaceChildren(); this.etiquettes = []; this.moi.g.visible = false; const vue = this.vue; this.vue = null;
    this.h.camp.pecher(() => { this.vue = vue; this.moi.g.visible = true; this.h.perso.corps.visible = false; $('#gestion').hidden = false; this.dessiner(); }, { reste: () => c.gestes, lancer: () => { G.lancer(c); this.h.garder(); }, prise: p => { const n = G.parts(p); c.repas += n; return n ? ` · ${n} repas` : ''; } }); }

  /* ---------- Les fiches : planter, bande, bâtir, vélo ---------- */
  fermerFiche() { $('#g-fiche').hidden = true; }
  choix(titre, texte, f, { image: im = null, prix = '' } = {}) { const b = el('button'); b.type = 'button'; if (im) { const i = new Image(); i.src = im; i.alt = ''; b.append(i); } const d = el('div'); d.append(el('b', titre), el('span', texte)); if (prix) d.append(el('small', prix)); b.append(d); b.disabled = !f; if (f) b.onclick = f; return b; }
  fiche(quoi, i) {
    const c = this.c, L = $('#g-liste'), t = { planter: 'Que planter ici ?', bande: 'Qui fait quoi ?', batir: 'Construire', velo: 'Partir à vélo' }[quoi]; $('#g-titre').textContent = t; $('#g-note').textContent = { planter: `${s(c.graines, 'graine')} en réserve`, bande: c.bande.length ? 'Chacun rapporte plus dans son métier de cœur, marqué d’un ★.' : 'Personne pour l’instant. Pars à vélo : on en croise toujours sur la route.', batir: 'Chaque chantier prend un geste.', velo: 'Une sortie prend toute la journée. Plus tu ramasses de lucioles, plus tu rapportes.' }[quoi]; L.className = quoi;
    if (quoi === 'planter') L.replaceChildren(...Object.entries(G.PLANTS).map(([g, P]) => { const ok = G.pousse(c, g); return this.choix(P.nom, ok ? `Prêt en ${P.jours} jours · ${P.rend} repas` : `Pousse en ${P.mois.map(m => G.SAISONS[m]).join(', ')}`, ok && c.graines ? () => this.faire(G.planter(c, i, g), 'luciole') : null); }));
    if (quoi === 'batir') L.replaceChildren(...Object.entries(G.BATIMENTS).map(([b, B]) => { const fait = G.a(c, b), ok = !fait && c.gestes && c.bois >= B.bois && c.pierre >= B.pierre && (!B.apres || G.a(c, B.apres)); return this.choix(B.nom, B.texte, ok ? () => this.faire(G.batir(c, b), 'arrivee') : null, { prix: fait ? '✓ Construit' : `${B.bois} bois, ${B.pierre} pierres${B.apres && !G.a(c, B.apres) ? ', après la cabane' : ''}` }); }));
    if (quoi === 'velo') L.replaceChildren(...Object.entries(G.SORTIES).map(([r, S]) => this.choix(this.h.nomRoute(r), S.texte, () => this.h.sortir(r), { prix: G.absents(c).length ? '' : G.places(c) < 9 ? 'Plus de place pour un copain : construis plus grand' : '' })));
    if (quoi === 'bande') L.replaceChildren(...c.bande.map(b => { const d = el('div', undefined, 'membre'), im = new Image(), t = el('div'), q = el('select'); im.src = image(b.n); im.alt = ''; t.append(el('b', NOMS[b.n]), el('span', `Moral ${'♥'.repeat(b.moral)}${'♡'.repeat(5 - b.moral)}`)); q.setAttribute('aria-label', `Métier : ${NOMS[b.n]}`); for (const [m, M] of Object.entries(G.METIERS)) { const o = el('option', `${M.nom}${G.DONS[b.n] === m ? ' ★' : ''} : ${M.texte.toLowerCase()}`); o.value = m; o.selected = b.m === m; q.append(o); } q.onchange = () => { G.affecter(c, b.n, q.value); this.dessiner(); }; d.append(im, t, q); return d; }));
    $('#g-fiche').hidden = false; const b = L.querySelector('button:not(:disabled), select') || $('#g-fermer'); b.focus({ preventScroll: true });
  }
  accueil() { $('#g-titre').textContent = 'Ta clairière'; $('#g-note').textContent = 'Tu as une année pour installer la bande ici. Chaque jour, cinq gestes : planter, arroser, couper du bois, pêcher, construire. Ou une sortie à vélo, pour ramener des matériaux et des copains.'; $('#g-liste').className = ''; $('#g-liste').replaceChildren(el('p', 'Chaque soir, tout le monde mange et le feu brûle du bois. Un copain qui a trop faim ou trop froid repart sur la route.'), el('p', 'L’hiver arrive au jour 22. Prépare-toi avant.')); $('#g-fiche').hidden = false; $('#g-fermer').focus({ preventScroll: true }); }

  /* ---------- La nuit ---------- */
  coucher() {
    const c = this.c, l = G.soir(c).filter(Boolean).map(t => { const [n, x] = t.split('|'); return x ? `${NOMS[n]} ${x}` : t; }); this.h.garder(); this.h.sons.jouer('nuit'); this.fermerFiche(); this.h.nuit(c.fini ? 'La dernière nuit de l’hiver' : `Jour ${c.jour}`, () => { this.h.preparer(); this.ouvrir(l.length ? l.join(' ') : undefined); });
  }
  bilan() {
    const c = this.c, n = G.note(c), m = this.h.memo, mieux = n > (m.annee || 0); if (mieux) m.annee = n; this.h.garder(); $('#g-titre').textContent = c.bande.length ? 'Vous avez passé l’hiver !' : 'Le printemps revient, et tu es là'; $('#g-note').textContent = `${s(c.bande.length, 'copain')} autour du feu, ${s(c.bat.length, 'construction')}, ${s(c.sorties, 'sortie')} à vélo${c.partis ? `, ${s(c.partis, 'départ')} en chemin` : ''}. ${n} points${mieux ? ', ton record' : ''}.`;
    const b = el('button', 'Recommencer une année', 'grand'); b.type = 'button'; b.onclick = () => { m.clairiere = G.nouvelle(); this.h.garder(); this.h.preparer(); this.ouvrir(); }; $('#g-liste').className = ''; $('#g-liste').replaceChildren(b); $('#g-fiche').hidden = false; for (const e of this.etiquettes) e.b.disabled = true; $('#g-soir').disabled = true; $('#g-velo').disabled = true;
  }
  avancer(cam) {
    this.cam = cam; if (!this.ouvert) return; const t = TEMPS.value; for (const q of [...this.gens, { ...this.moi, k: 0, b: { m: 'repos' } }]) { const u = t * 2 + q.k * 2 + q.g.position.x; q.t.rotation.z = Math.sin(u * .8) * .08; q.t.position.y = .78 + Math.abs(Math.sin(u)) * .02; if (q.b.m === 'bois' || q.b.m === 'potager') q.g.rotation.x = Math.max(0, Math.sin(u * 1.4)) * .22; }
    const d = this.h.decor(); for (const e of this.etiquettes) { this.v.set(e.x, d.sol(e.x, e.z) + e.h, e.z).project(cam); e.b.style.transform = `translate(${((this.v.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - this.v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -50%)`; }
  }
}
