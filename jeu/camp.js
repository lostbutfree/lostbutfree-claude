/* Le camp, une fois arrivé : pêcher, cuisiner, monter la tente, dormir, puis préparer la route du lendemain.
   Les règles sont dans voyage.js et peche.js ; ici, ce qu'on voit et ce qu'on touche. */
import { T, Pate, ARGILE, TEMPS } from './formes.js';
import { assis } from './elfes.js';
import { Peche, Montage, POISSONS, APPATS, COINS } from './peche.js';
import * as V from './voyage.js';
import { temps } from './classement.js';
const $ = s => document.querySelector(s), el = (n, t, k) => { const x = document.createElement(n); if (t !== undefined) x.textContent = t; if (k) x.className = k; return x; };
const AIDAN = { arrivee: ['Le feu est bon. Assieds-toi.', 'Je t’attendais. Enfin, le feu t’attendait.', 'Pose ton vélo. Il a plus travaillé que toi.'], nuit: ['J’ai laissé une lanterne. Le hibou l’a trouvée avant toi.', 'Il fait noir. Ça tombe bien, c’est la nuit.'], mange: ['On mange d’abord, on parle après.', 'Le hibou a goûté. Il approuve.'], tente: ['Elle tient. Je suis presque déçu.', 'Je dors à côté du feu, moi. Ça évite les sardines.'], dragon: 'Demain, c’est le dragon. Je garde les bagages, roule léger.', fin: 'Tu peux rester. Le feu aussi.' }, au = l => l[Math.random() * l.length | 0];
const pluriel = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;

export class Camp {
  /* h : { scene, modeles, decor(), velo(), perso, memo, garder, dire, sons, partir(voyage), menu(), nuit(texte, suite) } */
  constructor(h) {
    this.h = h; this.mode = null; this.g = new T.Group(); this.g.visible = false; h.scene.add(this.g);
    const p = new Pate(); p.barre([0, 0, 0], [1.7, 1.25, 0], .03, '#8a5a34', .012, 6).poser(new T.TorusGeometry(.06, .018, 6, 12), '#3a4046', [.3, .16, .05]); this.canne = new T.Mesh(p.fin(), ARGILE); this.canne.castShadow = true;
    this.bouchon = new T.Mesh(new Pate().poser(new T.SphereGeometry(1, 12, 8), '#d9382c', [0, .05, 0], [0, 0, 0], [.1, .1, .1]).poser(new T.SphereGeometry(1, 12, 8), '#fff6e4', [0, -.02, 0], [0, 0, 0], [.095, .08, .095]).barre([0, .1, 0], [0, .26, 0], .014, '#fff6e4').fin(), ARGILE);
    this.fil = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(36), 3)), new T.LineBasicMaterial({ color: '#fff6e4', transparent: true, opacity: .75 })); this.fil.frustumCulled = false;
    this.ronds = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(.86, 1, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#dff4ff', transparent: true, depthWrite: false })); m.visible = false; return m; }); this.rond = 0;
    this.poisson = new T.Group(); this.g.add(this.canne, this.bouchon, this.fil, ...this.ronds, this.poisson);
    for (const b of ['#j-action', '#j-stop']) $(b).addEventListener('contextmenu', e => e.preventDefault()); $('#j-stop').onclick = () => this.finir(); for (const [b, k] of [['#j-gauche', -1], ['#j-droite', 1]]) { $(b).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.pencher(k); }); for (const f of ['pointerup', 'pointercancel', 'pointerleave']) $(b).addEventListener(f, e => { e.stopPropagation(); this.pencher(0); }); }
  }
  get joue() { return this.mode === 'peche' || this.mode === 'tente' || this.mode === 'epreuve'; }
  /* Ces jeux-là ont besoin de savoir quand on relâche */
  get garde() { return this.mode === 'peche' || this.mode === 'epreuve'; }
  pencher(k) { if (this.mode !== 'peche' || !this.p || this.p.penche === k) return; this.p.penche = k; $('#j-gauche').classList.toggle('appui', k < 0); $('#j-droite').classList.toggle('appui', k > 0); }
  relacher() { if (this.mode === 'peche') { this.p.tenu = false; this.pencher(0); } else if (this.mode === 'epreuve') this.E.appui(false); }
  /* Une seule touche pour les deux petits jeux : espace, clic, doigt ou manette */
  appui(oui) { if (this.mode === 'peche') { if (oui && ['pris', 'rate'].includes(this.p.etat)) { if (this.p.t > .7) this.relancer(); } else this.p.appui(oui); } else if (this.mode === 'tente' && oui) this.taper(); else if (this.mode === 'epreuve') this.gesteEpreuve(oui); }
  asseoir(ou) { $('#brume').style.opacity = 0;      // celui qui pédalait descend du vélo
    const { decor, perso, memo, modeles } = this.h, d = decor(); perso.corps.visible = false; if (this.moi) this.g.remove(this.moi.g); this.moi = assis(modeles, memo.perso); d.mienne = this.moi; this.g.add(this.moi.g); this.g.visible = true;
    const e = d.etang, [x, z, a] = ou === 'eau' ? [e.x - e.rx - .75, e.z + .5, 1.15] : [d.xfeu - 1.25, -.8, .75]; this.moi.g.position.set(x, d.sol(x, z) + .02, z); this.moi.g.rotation.y = a; this.canne.visible = this.fil.visible = this.bouchon.visible = ou === 'eau'; this.poisson.visible = false; this.ronds.forEach(r => { r.visible = false; }); this.ou = this.moi.g.position;
  }
  quitter() { this.mode = null; $('#j-cotes').hidden = true; $('#jeu-camp').classList.remove('alerte'); this.vue = null; this.g.visible = false; this.h.perso.corps.visible = true; for (const i of ['#soir', '#matin', '#jeu-camp']) $(i).hidden = true; }

  /* ---------- Le soir ---------- */
  soir(v, mot) {
    this.v = v; this.mode = 'soir'; this.asseoir('feu'); $('#jeu-camp').hidden = true; const d = this.h.decor(), fin = V.fini(v); this.vue = innerWidth > 900 ? { x: d.xfeu + 3.3, y: d.sol(d.xfeu, 0) + 1.5, h: .1, d: .84 } : { x: d.xfeu + .6, y: d.sol(d.xfeu, 0) - 3.6, h: 0, d: 1 }; d.monter(v.tente ? Math.max(1, v.sardines) : 0);
    $('#s-titre').textContent = fin ? 'Le voyage est fini' : `Soir du jour ${v.j + 1}`; $('#s-aidan').textContent = mot || (fin ? AIDAN.fin : v.j === V.AVANT_DRAGON - 1 ? AIDAN.dragon : au(v.lancers < 3 ? AIDAN.nuit : AIDAN.arrivee));
    $('#s-bilan').textContent = `${pluriel(v.bande.length, 'copain')} sur 9 · ${temps(v.t * 1000)} de route · ${v.points.toLocaleString('fr-FR')} points de figures`;
    const tuile = (titre, texte, f, fait) => { const b = el('button', undefined, fait ? 'fait' : ''); b.type = 'button'; b.append(el('b', titre), el('span', texte)); b.disabled = !f; if (f) b.onclick = f; return b; };
    $('#s-actions').replaceChildren(...(fin ? [] : [
      tuile('Pêcher', v.lancers ? `${pluriel(v.lancers, 'lancer')} ce soir${v.defi ? ', dont un offert par Niamh' : ''} · ${v.panier ? pluriel(v.panier, 'part') + ' dans le panier' : 'panier vide'}` : `C’est fini pour ce soir · ${v.panier ? pluriel(v.panier, 'part') + ' dans le panier' : 'panier vide'}`, v.lancers ? () => this.pecher() : null, !v.lancers),
      tuile('Cuisiner', v.repas ? V.REPAS[v.repas].nom + ', c’était bon' : 'Le repas donne du souffle pour demain', v.repas ? null : () => this.cuisiner(), !!v.repas),
      tuile('Monter la tente', v.tente ? v.sardines === 4 ? 'Quatre sardines : nuit parfaite' : `${pluriel(v.sardines, 'sardine')} sur 4` : 'Bien dormir fait partir plus tôt demain', v.tente ? null : () => this.monter(), !!v.tente)]));
    $('#s-demain').textContent = fin ? this.bilanFinal(v) : v.j + 1 < V.AVANT_DRAGON ? `Demain : ${V.METEOS[v.meteos[v.j + 1]].nom.toLowerCase()}` : 'Tu peux finir ici, ou tenter la route ultra difficile.';
    const b = $('#s-dormir'), f = $('#s-finir'); b.hidden = fin; b.textContent = v.j === V.AVANT_DRAGON - 1 ? 'Dormir, puis affronter le dragon' : v.tente ? 'Dormir' : 'Dormir à la belle étoile'; b.onclick = () => this.dormir();
    f.hidden = v.j < V.AVANT_DRAGON - 1; f.className = fin ? 'grand' : ''; f.textContent = fin ? 'Menu' : 'Finir le voyage ici'; f.onclick = () => this.terminer(); $('#s-menu').hidden = fin; $('#s-menu').onclick = () => this.h.menu();
    $('#soir').hidden = false; $('#soir .boite').focus({ preventScroll: true });
  }
  bilanFinal(v) { const n = v.bande.length; return `${n === 9 ? 'Toute la bande est là.' : `Il manque ${pluriel(9 - n, 'copain')}.`} ${pluriel(v.poissons, 'poisson')}, ${pluriel(v.chutes, 'chute')}, ${v.nuits ? pluriel(v.nuits, 'arrivée') + ' de nuit' : 'jamais rattrapé par la nuit'}.`; }
  terminer() {
    const { memo, garder } = this.h, v = this.v, r = memo.voyages || (memo.voyages = { n: 0 }); r.n++; const mieux = !r.bande || v.bande.length > r.bande || (v.bande.length === r.bande && v.t < r.t); if (mieux) Object.assign(r, { bande: v.bande.length, t: v.t, jours: v.j + 1 });
    memo.voyage = null; garder(); this.h.menu();
  }
  cuisiner() {
    const v = this.v, fois = V.a(v, 'popote') ? 2 : 1, retour = el('button', 'Plus tard'); retour.type = 'button'; retour.className = 'retourner'; retour.onclick = () => this.soir(v);
    $('#s-actions').replaceChildren(...Object.entries(V.REPAS).map(([id, r]) => { const b = el('button'), ok = r.prix <= v.panier; b.type = 'button'; b.disabled = !ok; b.append(el('b', r.nom), el('span', `${r.prix ? pluriel(r.prix, 'part') + ' de poisson' : 'Sans poisson'} · ${r.texte}${fois > 1 ? ', doublé par la popote' : ''}`)); b.onclick = () => { V.mange(v, id); this.h.garder(); this.h.sons.jouer('miam'); this.soir(v, au(AIDAN.mange)); }; return b; }), retour); $('#s-actions button').focus({ preventScroll: true });
  }
  dormir() { const v = this.v; $('#soir').hidden = true; this.mode = 'dort'; this.h.sons.jouer('nuit'); V.dormir(v); this.h.garder(); this.h.nuit(v.sardines === 4 ? 'Tu dors comme une pierre' : v.tente ? 'La nuit passe' : 'Une nuit à compter les étoiles', () => this.h.matin(v)); }

  /* ---------- Le matin : bonus, météo, bagages ---------- */
  matin(v) {
    this.v = v; this.mode = 'matin'; const c = V.conditions(v), m = V.METEOS[v.meteos[v.j]], dragon = v.j >= V.AVANT_DRAGON; $('#m-titre').textContent = `Jour ${v.j + 1}`; $('#m-route').textContent = this.h.nomRoute(V.JOURS[v.j]);
    $('#m-meteo b').textContent = m.nom; $('#m-meteo span').textContent = m.texte;
    const bonus = []; if (v.repas) bonus.push(`Souffle : ${Math.round((1 - c.effort) * 100)} % d’effort en moins`); if (v.sardines) bonus.push(`La nuit tombe ${v.sardines * 4} % plus tard`); if (c.boosts) bonus.push(`${pluriel(c.boosts, 'boost')} dès le départ`); $('#m-bonus').replaceChildren(...bonus.map(t => el('li', t)));
    const lourd = () => { const k = V.poids(v); $('#m-poids').textContent = k ? `${k} kg de bagages : les côtes seront plus ${k > 9 ? 'dures, vraiment' : k > 4 ? 'dures' : 'longues, à peine'}` : 'Tu pars léger'; $('#m-jauge b').style.transform = `scaleX(${k / 15})`; };
    $('#m-sacs').hidden = dragon; $('#m-dragon').hidden = !dragon; $('#m-matos').replaceChildren(...Object.entries(V.MATOS).map(([id, x]) => { const b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', V.a(v, id)); b.append(el('b', x.nom), el('i', `${x.kg} kg`), el('span', x.texte)); b.onclick = () => { v.matos = V.a(v, id) ? v.matos.filter(q => q !== id) : [...v.matos, id]; b.setAttribute('aria-pressed', V.a(v, id)); this.h.garder(); lourd(); this.h.sons.jouer('maillet', 1); }; return b; })); lourd();
    $('#m-partir').onclick = () => { $('#matin').hidden = true; this.mode = null; this.h.partir(v); }; $('#m-menu').onclick = () => this.h.menu(); $('#matin').hidden = false; $('#matin .boite').focus({ preventScroll: true }); $('#matin .boite').scrollTop = 0;
  }

  /* ---------- La pêche ---------- */
  /* Sans voyage, on pêche pour le plaisir, autant qu'on veut */
  /* bourse : dans la clairière, chaque lancer coûte un geste et chaque prise nourrit la bande */
  pecher(libre = null, bourse = null) {
    this.bourse = bourse; this.libre = libre; if (libre) this.v = null; this.mode = 'peche'; $('#soir').hidden = true; $('#jeu-camp').hidden = false; this.asseoir('eau'); const e = this.h.decor().etang; this.vue = { x: e.x - 1.6, y: e.y + 1.1, h: 2.1, d: .84 }; this.relancer();
  }
  relancer() {
    if (this.v && !this.v.lancers || this.bourse && !this.bourse.reste()) return this.finir(); this.p = new Peche({ canne: !this.v || V.a(this.v, 'canne'), ...(this.v ? {} : this.bourse ? this.bourse.ligne() : { appat: ['ver', 'graine', 'vif', 'mouche', 'miel'][Math.random() * 5 | 0], coin: ['roseaux', 'courant', 'large'][Math.random() * 3 | 0] }) }); this.poisson.visible = false; this.affiche(); const e = this.h.decor().etang; const C = { roseaux: [-1.4, 1.3], courant: [1.2, 1.3], large: [2.2, -.6] }[this.p.o.coin]; this.but = C ? [e.x + C[0] + (Math.random() - .5) * .8, e.y, e.z + C[1] + (Math.random() - .5) * .6] : [e.x + (Math.random() - .3) * 2.6, e.y, e.z + .4 + (Math.random() - .5) * 1.6];
  }
  affiche() {
    const p = this.p, t = { pret: ['Lancer', p.complet ? `${APPATS[p.o.appat].nom}, ${COINS[p.o.coin].toLowerCase()} : garde appuyé pour doser` : 'La ligne est prête'], elan: ['Lâcher !', 'Plus c’est loin, plus ils sont gros, et plus c’est long à ramener'], vol: ['…', 'Et hop'], attente: ['Ferrer', 'Attends que le bouchon plonge vraiment'], touche: ['Ferrer !', 'Ça mord !'], combat: ['Mouliner', 'Garde appuyé pour ramener, lâche quand ça tire'], pris: ['Continuer', ''], rate: ['Continuer', p.pourquoi || ''] }[p.etat];
    $('#j-action').textContent = t[0]; if (t[1]) $('#j-dit').textContent = t[1]; $('#j-barres').hidden = p.etat !== 'combat'; $('#j-barres').classList.toggle('simple', !p.complet); $('#j-cotes').hidden = p.etat !== 'combat' || !p.complet; $('#j-sardines').hidden = p.etat !== 'elan'; $('#j-clous').replaceChildren(); this.pastilles = ''; $('#j-temps').hidden = true; $('#j-zone').style.left = 0; $('#j-zone').style.width = '0%'; $('#jeu-camp').className = p.etat; $('#j-reste').textContent = this.bourse ? pluriel(this.bourse.reste(), 'geste') : this.v ? pluriel(this.v.lancers, 'lancer') : pluriel(Object.keys(this.h.memo.poissons || {}).length, 'espèce') + ` sur ${POISSONS.length}`; $('#j-stop').textContent = this.v || this.bourse ? 'Retour au feu' : 'Arrêter'; $('#j-stop').hidden = ['elan', 'vol', 'attente', 'touche', 'combat'].includes(p.etat);
  }
  prise() {
    const { memo, garder, sons } = this.h, p = this.p, c = memo.poissons || (memo.poissons = {}), neuf = !c[p.p.id], record = !neuf && p.cm > c[p.p.id]; c[p.p.id] = Math.max(c[p.p.id] || 0, p.cm); if (this.v) { this.v.panier += p.p.parts; if (p.p.parts) this.v.poissons++; }
    garder(); sons.jouer(p.p.id === 'vieille' ? 'arrivee' : 'copain'); $('#j-dit').textContent = p.p.id === 'botte' ? 'Une vieille botte ! Taille 41' : p.p.id === 'coffre' ? this.bourse ? 'Un coffret rouillé ! Des pierres et des graines dedans' : 'Un coffret rouillé, et rien dedans' : `${p.p.nom}, ${p.cm} cm${neuf ? ' : une nouvelle espèce !' : record ? ' : ton record !' : ''}${this.v && p.p.parts ? ` · ${pluriel(p.p.parts, 'part')}` : ''}`; if (this.bourse) { $('#j-dit').textContent += `${p.belle ? ', une belle pièce' : ''}${this.bourse.prise(p.parts, { id: p.p.id, neuf })}`; garder(); }
    this.montrerPoisson(); if (this.h.peche) this.h.peche();
  }
  montrerPoisson() {
    const p = this.p, g = new Pate(), t = p.p.teinte, L = Math.min(.62, .2 + p.cm / 260); if (p.p.id === 'coffre') g.poser(new T.BoxGeometry(.42, .24, .28), t, [0, 0, 0]).poser(new T.BoxGeometry(.44, .05, .3), '#4c5256', [0, .1, 0]).poser(new T.BoxGeometry(.06, .1, .02), '#b59a4a', [0, .02, .15]); else if (p.p.id === 'botte') g.barre([0, -.1, 0], [0, .25, 0], .1, t, .12, 9).poser(new T.SphereGeometry(1, 10, 8), t, [.1, -.14, 0], [0, 0, 0], [.2, .09, .1]); else { const b = new T.SphereGeometry(1, 14, 10); g.poser(b, t, [0, 0, 0], [0, 0, 0], [L, L * .38, L * .22]).poser(b, '#f8ecd6', [0, -L * .12, 0], [0, 0, 0], [L * .85, L * .27, L * .19]).poser(new T.ConeGeometry(L * .34, L * .5, 4), t, [-L * 1.15, 0, 0], [0, 0, -Math.PI / 2], [1, 1, .25]).poser(new T.ConeGeometry(L * .22, L * .35, 4), t, [0, L * .42, 0], [0, 0, .5], [1, 1, .25]); for (const s of [-1, 1]) g.poser(b, '#1d1512', [L * .68, L * .1, s * L * .14], [0, 0, 0], L * .06); }
    this.poisson.clear(); this.poisson.add(new T.Mesh(g.fin(), ARGILE)); this.poisson.visible = true;
  }
  finir() { if (this.mode === 'peche' && !this.v) { const f = this.libre; this.quitter(); f(); return; } this.soir(this.v); }

  /* ---------- La cuisine et les chantiers : une épreuve (epreuves.js), étape par étape ---------- */
  /* vue : où regarder ; coup(ok) : à chaque geste ; pas(i, n) : étape finie ; fait(note) : de 0 à 3 */
  eprouver(E, { nom, vue, assis = true, son = 'maillet', coup, pas, fait }) {
    this.v = null; this.mode = 'epreuve'; this.E = E; this.suite = { coup, pas, fait, son }; $('#jeu-camp').hidden = false; $('#jeu-camp').className = 'epreuve'; $('#j-barres').hidden = $('#j-cotes').hidden = $('#j-stop').hidden = true; $('#j-sardines').hidden = false; $('#j-reste').textContent = nom; if (assis) this.asseoir('feu'); else this.g.visible = true; this.canne.visible = this.fil.visible = this.bouchon.visible = this.poisson.visible = false; this.vue = vue; this.etape();
  }
  etape() { const e = this.E.etape; $('#j-dit').textContent = e.aide; $('#j-action').textContent = e.bouton; $('#j-temps').hidden = e.reste === undefined; this.marques = -1; this.peindre(); }
  peindre() {
    const E = this.E, e = E.etape, Z = e.zones, P = $('#j-piste'); if (this.marques !== Z.length) { this.marques = Z.length; $('#j-zone').style.display = 'none'; P.querySelectorAll('.marque').forEach(m => m.remove()); P.prepend(...Z.map(() => el('i', '', 'marque'))); }
    P.querySelectorAll('.marque').forEach((m, i) => { const z = Z[i]; m.style.left = (z.x - z.l) * 100 + '%'; m.style.width = z.l * 200 + '%'; const k = 'marque' + (z.e > 0 ? ' oui' : z.e < 0 ? ' non' : ''); if (m.className !== k) m.className = k; }); $('#j-curseur').style.left = e.curseur * 100 + '%'; if (e.reste !== undefined) $('#j-temps i').style.width = Math.max(0, e.reste) * 100 + '%';
    const n = E.etapes.length, l = Array.from({ length: n }, (_, i) => E.notes[i] === undefined ? i === E.i ? 'la' : '' : E.notes[i] > .65 ? 'oui' : E.notes[i] > .3 ? 'bof' : 'non').join(); if (l !== this.pastilles) { this.pastilles = l; $('#j-clous').replaceChildren(...l.split(',').map(k => el('i', '', k))); }
  }
  gesteEpreuve(oui) { const r = this.E.appui(oui); if (r) { this.h.sons.jouer(r > 0 ? this.suite.son : 'casse', r > 0 ? 1 : 0); if (this.suite.coup) this.suite.coup(r > 0); } }
  menerEpreuve(dt) {
    const E = this.E; if (E.finie) return; if (E.avancer(dt)) { const n = E.notes.at(-1); this.h.sons.jouer(n > .65 ? 'luciole' : 'plouf', 1); if (this.suite.pas) this.suite.pas(E.i, E.etapes.length); if (!E.finie) { this.etape(); $('#j-dit').textContent = `${n > .85 ? 'Parfait !' : n > .65 ? 'Bien !' : n > .3 ? 'Ça ira.' : 'Bon…'} ${E.etape.aide}`; } }
    this.peindre(); if (E.finie) { const k = E.note, f = this.suite.fait; this.mode = 'servi'; $('#j-dit').textContent = ['On fera mieux demain', 'C’est fait', 'Du bon travail', 'Magnifique !'][k] + ' ' + '★'.repeat(k) + '☆'.repeat(3 - k); this.h.sons.jouer(k > 1 ? 'copain' : 'pret'); setTimeout(() => { if (this.mode !== 'servi') return; $('#j-piste').querySelectorAll('.marque').forEach(m => m.remove()); $('#j-zone').style.display = ''; $('#j-temps').hidden = true; this.quitter(); this.h.perso.corps.visible = false; f(k); }, 1300); }
  }

  /* ---------- La tente ---------- */
  monter() { this.mode = 'tente'; this.m = new Montage(V.a(this.v, 'tente')); $('#soir').hidden = true; $('#jeu-camp').hidden = false; $('#jeu-camp').className = 'tente'; $('#j-barres').hidden = true; $('#j-sardines').hidden = false; $('#j-stop').hidden = true; $('#j-reste').textContent = ''; $('#j-action').textContent = 'Taper'; $('#j-dit').textContent = 'Tape quand le repère passe dans la zone claire'; $('#j-zone').style.left = (50 - this.m.zone * 100) + '%'; $('#j-zone').style.width = this.m.zone * 200 + '%'; const d = this.h.decor(); this.vue = { x: d.xfeu + 2.2, y: d.sol(d.xfeu + 2, -1) + .5, h: 1.5, d: .62 }; this.clous(); }
  clous() { $('#j-clous').replaceChildren(...[0, 1, 2, 3].map(i => el('i', '', this.m.faites[i] === undefined ? '' : this.m.faites[i] ? 'oui' : 'non'))); }
  taper() {
    const ok = this.m.taper(); if (ok === null) return; this.h.sons.jouer('maillet', ok ? 1 : 0); this.clous(); this.h.decor().monter(this.m.reussies); $('#j-dit').textContent = ok ? 'Bien planté !' : 'À côté… la sardine s’est tordue';
    if (this.m.fini) { const v = this.v; v.tente = true; v.sardines = this.m.reussies; this.h.garder(); this.mode = 'attend'; setTimeout(() => { if (this.mode === 'attend') { if (v.sardines === 4) this.h.sons.jouer('copain'); this.soir(v, v.sardines > 2 ? au(AIDAN.tente) : 'Elle penche. On dira que c’est un style.'); } }, 1100); }
  }

  avancer(dt) {
    if (!this.g.visible) return; const t = TEMPS.value;
    if (this.mode === 'epreuve') return this.menerEpreuve(dt);
    if (this.mode === 'tente' || this.mode === 'attend') { if (this.m) { this.m.avancer(dt); $('#j-curseur').style.left = this.m.curseur * 100 + '%'; } return; }
    if (this.mode !== 'peche') return; const p = this.p, s = this.h.sons;
    for (const e of p.avancer(dt).slice()) { if (e === 'vol') { s.jouer('lancer'); if (this.v) { this.v.lancers--; this.h.garder(); } else if (this.bourse) this.bourse.lancer(); } if (e === 'attente') { s.jouer('plouf'); this.onde(1); } if (e === 'touche') { s.jouer('touche'); this.onde(1.4); } if (e === 'rate') s.jouer('casse'); if (e === 'saut') { s.jouer('plouf'); this.onde(2); this.montrerPoisson(); continue; } this.affiche(); if (e === 'pris') this.prise(); }
    if (p.etat === 'combat') { $('#j-tension').style.transform = `scaleX(${Math.min(1, p.tension / 100)})`; $('#j-tension').className = p.tension > 72 ? 'rouge' : p.tension < 14 ? 'mou' : ''; $('#j-fil').style.transform = `scaleX(${Math.max(0, 1 - p.fil / 100)})`; $('#j-forme').style.transform = `scaleX(${p.forme / 100})`; const m = p.saute > 0 ? 'Il saute : lâche tout !' : p.complet && p.cote && p.penche !== -p.cote ? `Il file à ${p.cote < 0 ? 'gauche' : 'droite'} : penche à ${p.cote < 0 ? 'droite' : 'gauche'} !` : p.tire ? 'Il tire : lâche !' : 'Mouline !'; $('#jeu-camp').classList.toggle('alerte', p.saute > 0); $('#j-gauche').classList.toggle('bon', p.cote > 0); $('#j-droite').classList.toggle('bon', p.cote < 0); if ($('#j-dit').textContent !== m) $('#j-dit').textContent = m; if (Math.random() < dt * 3) this.onde(.8); }
    if (p.etat === 'elan') $('#j-curseur').style.left = p.elan * 100 + '%';
    // Canne, bouchon et fil
    const o = this.ou, tire = p.etat === 'combat' ? .25 + p.tension / 260 : p.etat === 'elan' ? .3 + p.elan * .75 : p.etat === 'vol' ? Math.max(0, .9 - p.t * 2.4) : p.etat === 'pris' ? .45 : 0, B = this.bouchon.position; this.canne.position.set(o.x + .25, o.y + .42, o.z + .1); this.canne.rotation.set(0, .05 - p.penche * .55, tire - .12); this.canne.updateMatrixWorld(); const bout = new T.Vector3(1.7, 1.25, 0).applyMatrix4(this.canne.matrixWorld);
    if (['pret', 'elan', 'pris', 'rate'].includes(p.etat)) B.set(bout.x + .05, bout.y - .75 + Math.sin(t * 2) * .03, bout.z); else if (p.etat === 'vol') { const u = Math.min(1, p.t / .8); B.set(bout.x + (this.but[0] - bout.x) * u, bout.y + (this.but[1] - bout.y) * u + Math.sin(u * Math.PI) * 1.5, bout.z + (this.but[2] - bout.z) * u); } else { const k = p.etat === 'combat' ? 1 - p.fil / (p.fil0 || 60) : 0, ax = this.but[0] + (bout.x - this.but[0]) * Math.max(-.4, k) * .8; B.set(ax + (p.etat === 'combat' ? (p.complet ? (this.derive = (this.derive || 0) + (p.cote * .9 - (this.derive || 0)) * Math.min(1, dt * 2)) : Math.sin(t * 3.1) * .35) : 0), this.but[1] + Math.sin(t * 2.3) * .02 - p.plonge * .2, this.but[2] + (p.etat === 'combat' ? Math.cos(t * 2.3) * .4 : 0)); }
    const F = this.fil.geometry.attributes.position, mou = p.etat === 'combat' ? .1 : .5; for (let i = 0; i < 12; i++) { const u = i / 11; F.setXYZ(i, bout.x + (B.x - bout.x) * u, bout.y + (B.y + .2 - bout.y) * u - Math.sin(u * Math.PI) * mou * (p.etat === 'pret' ? 0 : 1), bout.z + (B.z - bout.z) * u); } F.needsUpdate = true;
    this.bouchon.visible = p.etat !== 'pris'; if (p.etat === 'combat' && this.poisson.visible) { const u = 1 - p.saute / .9; this.poisson.visible = p.saute > 0; this.poisson.position.set(B.x + u * .5, this.but[1] + Math.sin(Math.min(1, u) * Math.PI) * 1.1, B.z); this.poisson.rotation.set(0, 0, 1.1 - u * 2.2); } if (p.etat === 'rate') this.poisson.visible = false; if (p.etat === 'pris') { const u = Math.min(1, p.t * 2.2); this.poisson.position.set(bout.x + .1, bout.y - .8 + Math.sin(u * Math.PI) * .5, bout.z + .1); this.poisson.rotation.set(0, Math.sin(t * 1.5) * .5, Math.sin(t * 5) * .1 * (1 + 2 * (1 - u))); }
    for (const r of this.ronds) if (r.visible) { r.userData.t += dt; const u = r.userData.t / 1.4; r.visible = u < 1; r.scale.setScalar(.15 + u * r.userData.f); r.material.opacity = (1 - u) * .7; }
  }
  onde(f) { const r = this.ronds[this.rond = (this.rond + 1) % 3]; r.visible = true; r.userData = { t: 0, f }; r.position.set(this.bouchon.position.x, this.but[1] + .02, this.bouchon.position.z); }
}
