/* Le son du jeu : la nature d'abord, puis le vélo, puis les gestes. La musique n'est là que si on la demande.
   Les voix viennent de nature.js, calculées dans un fil à part : rien à télécharger, rien qui ralentisse l'image. */
let ctx = null, sortie, loin, coupe = false, musical = false, fil = null;
const sons = {}, demandes = new Set(), boucles = {};
/* ---------- Les voix ---------- */
function recevoir(n, l) { const b = ctx.createBuffer(l.length, l[0].length, 32000); l.forEach((d, i) => b.getChannelData(i).set(d)); sons[n] = b; }
function demander(...noms) { const l = noms.filter(n => !demandes.has(n)); if (!l.length) return; l.forEach(n => demandes.add(n)); if (fil) fil.postMessage(l); else sansFil(l); }
/* Sans fil à part (vieux navigateur) : une voix à la fois, avec une pause entre deux */
async function sansFil(l) { const { fabriquer } = await import('./nature.js'); for (const n of l) { await new Promise(r => setTimeout(r, 60)); recevoir(n, fabriquer(n)); } }
const GESTES = ['compte', 'kalimba', 'saut', 'reception', 'chute', 'plouf', 'maillet', 'clou', 'casse', 'salto', 'boost', 'lancer', 'grelot', 'miam', 'sonnette', 'lave', 'guitare'];
export function reveiller() {                 // à appeler depuis un vrai appui : les navigateurs l'exigent
  if (ctx) { if (ctx.state === 'suspended' && !coupe) ctx.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A({ latencyHint: 'interactive' });
  const garde = ctx.createDynamicsCompressor(); garde.threshold.value = -10; garde.ratio.value = 5; garde.attack.value = .004; garde.release.value = .22; garde.connect(ctx.destination);
  sortie = ctx.createGain(); sortie.gain.value = coupe ? 0 : 1.5; sortie.connect(garde);
  /* L'écho du dehors : court, sourd, large. C'est lui qui met les oiseaux dans les arbres et pas dans l'oreille */
  const n = ctx.sampleRate * 1.7 | 0, R = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = R.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const u = i / n, k = .5 - .38 * u; y += ((Math.random() * 2 - 1) * (Math.random() < .35 ? 1 : .2) - y) * k; d[i] = y * Math.exp(-5.5 * u) * Math.min(1, i / 500); } }
  const C = ctx.createConvolver(); C.buffer = R; loin = ctx.createGain(); loin.gain.value = 1.5; loin.connect(C).connect(sortie);
  try { fil = new Worker(new URL('./voix.js', import.meta.url), { type: 'module' }); fil.onmessage = e => recevoir(e.data.n, e.data.l); fil.onerror = () => { fil = null; const l = [...demandes].filter(n => !sons[n]); sansFil(l); }; } catch (e) { fil = null; }
  demander(...GESTES, 'vent', 'feuilles', 'pneus', 'cliquet', 'chaine', 'feu'); if (coupe) ctx.suspend();
}
export function muet(oui) { coupe = oui; if (!ctx) return; sortie.gain.setTargetAtTime(oui ? 0 : 1.5, ctx.currentTime, .05); if (oui) setTimeout(() => { if (coupe) ctx.suspend(); }, 300); else ctx.resume(); }
export function musique(oui) { musical = !!oui; if (oui) portee.suite = 0; }
export function dormir(oui) { if (ctx) oui ? ctx.suspend() : !coupe && ctx.resume(); }

/* Une voix, une fois : sa force, son côté, sa distance (0 tout près, 1 au fond du bois), sa hauteur */
function emettre(nom, { v = .5, cote = 0, fond = 0, k = 1, dans = 0 } = {}) {
  const b = sons[nom]; if (!b) { demander(nom); return 0; } const t = ctx.currentTime + dans, s = ctx.createBufferSource(), g = ctx.createGain(), e = ctx.createGain(); s.buffer = b; s.playbackRate.value = k; let p = s;
  if (fond > .05) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700 + 9500 * (1 - fond) ** 2; p = p.connect(f); }
  if (cote && ctx.createStereoPanner) { const c = ctx.createStereoPanner(); c.pan.value = Math.max(-1, Math.min(1, cote)); p = p.connect(c); }
  g.gain.value = v * (1 - .55 * fond); e.gain.value = v * (.1 + .6 * fond); p.connect(g).connect(sortie); p.connect(e).connect(loin); s.start(t); return b.duration / k;
}
const ton = n => 2 ** (n / 12), perle = (n, v, dans = 0) => emettre('kalimba', { v, k: ton(n), dans, fond: .15 }), corde = (n, v, dans = 0) => emettre('guitare', { v, k: ton(n), dans, fond: .2, cote: n / 40 });
const GAMME = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; let suite = 0, tSuite = 0;
const peu = (x, e = .08) => x * (1 - e + Math.random() * 2 * e);
export function jouer(nom, x = 0) {
  if (!ctx || coupe) return; const t = ctx.currentTime;
  if (nom === 'luciole') { suite = t - tSuite < 1.4 ? Math.min(9, suite + 1) : 0; tSuite = t; perle(GAMME[suite], .26); }
  else if (nom === 'copain') [0, 4, 7, 12].forEach((n, i) => perle(n, .26, i * .09));
  else if (nom === 'pret') [12, 19].forEach((n, i) => perle(n, .24, i * .1));
  else if (nom === 'reception') emettre('reception', { v: Math.min(.75, .1 + .075 * x), k: peu(1.08 - Math.min(.25, x * .015)) });
  else if (nom === 'tonnerre') emettre('tonnerre', { v: peu(.75, .2), k: peu(.95, .15), fond: Math.random() * .6 });
  else if (nom === 'touche') emettre('grelot', { v: .4 });
  else if (nom === 'compte') emettre('compte', { v: x ? .5 : .38, k: x ? 1.5 : 1 });
  else if (nom === 'maillet') emettre(x ? 'clou' : 'maillet', { v: .5, k: peu(1) });
  else if (nom === 'nuit') { emettre('hulotte0', { v: .2, cote: -.5, fond: .75, dans: .4 }); [5, 0, -3, -7].forEach((n, i) => corde(n, .22, i * .34)); }
  else if (nom === 'arrivee') { [-12, -5, 0, 4, 7, 12].forEach((n, i) => corde(n, .3, i * .075)); [12, 16, 19].forEach((n, i) => perle(n, .14, .75 + i * .16)); }
  else emettre(nom, { v: { saut: .34, salto: .5, chute: .7, plouf: .55, boost: .45, lave: .55, sonnette: .32, casse: .5, miam: .55, lancer: .35 }[nom] || .4, k: peu(1, .05) });
}

/* ---------- Les lieux ----------
   jour, nuit : qui chante, et sa part. vent, feuilles : ce que l'air y remue. pause : le silence moyen entre deux chants, en secondes. */
const BOIS = { mesange: 3, merle: 4, pinson: 3, rougegorge: 3, ramier: 2, coucou: 1 }, NUIT = { hulotte: 3, alyte: 4 }, POESIE = { mesange: 1, rougegorge: 2, corneille: 1 };
const LIEUX = {
  foret: { jour: BOIS, nuit: NUIT, feuilles: .8, vent: .35, grillons: .7, pause: 3.5 }, pre: { jour: { ...BOIS, alouette: 4, coucou: 2 }, nuit: NUIT, feuilles: .6, vent: .4, grillons: 1, pause: 3.5 },
  bles: { jour: { alouette: 6, pinson: 2, ramier: 2, corneille: 1 }, nuit: NUIT, feuilles: .9, vent: .5, grillons: 1, sauterelles: .6, pause: 4.5 },
  marais: { jour: { verte: 6, rainette: 4, ramier: 1, rougegorge: 1, corneille: 1 }, nuit: { verte: 5, rainette: 5, alyte: 3, hulotte: 1 }, feuilles: .4, vent: .25, mare: .5, grillons: .5, pause: 2.5 },
  cote: { jour: { mouette: 5, pinson: 1 }, nuit: { alyte: 1 }, mer: 1, feuilles: .2, vent: .8, grillons: .3, pause: 6 },
  col: { jour: { buse: 2, corneille: 3, mesange: 1 }, nuit: { loup: 1, hulotte: 1 }, vent: 1, feuilles: .25, pause: 11 }, lac: { jour: { corneille: 3, buse: 1 }, nuit: { loup: 2 }, vent: 1, pause: 13 },
  orage: { jour: { corneille: 2 }, nuit: {}, vent: 1.2, feuilles: .6, pause: 12 }, ravin: { jour: { corneille: 2, pinson: 2, rougegorge: 3, buse: 1, mesange: 2 }, nuit: NUIT, vent: .6, feuilles: 1, pause: 5 },
  canyon: { jour: { buse: 4, corneille: 2 }, nuit: { hulotte: 2, loup: 1 }, vent: .9, grillons: .8, sauterelles: .35, pause: 10 },
  volcan: { jour: {}, nuit: {}, vent: .5, gronde: .7 }, forge: { jour: {}, nuit: {}, vent: .2, gronde: .9 }, fin: { jour: {}, nuit: {}, vent: .6, gronde: .7 }, horloge: { jour: { goutte: 1 }, nuit: { goutte: 1 }, vent: .3, gronde: .25, pause: 5 },
  mine: { jour: { goutte: 1 }, nuit: { goutte: 1 }, vent: .25, gronde: .3, pause: 1.6, cave: true }, champi: { jour: { goutte: 4, alyte: 5, rainette: 1 }, nuit: { goutte: 3, alyte: 6 }, vent: .2, grillons: .3, pause: 2, cave: true },
  nuages: { jour: { mouette: 2, buse: 1, alouette: 2 }, nuit: {}, vent: 1, pause: 9 }, cyclone: { jour: {}, nuit: {}, vent: 1.5, feuilles: .6, gronde: .2 }, banquise: { jour: { mouette: 1 }, nuit: { loup: 1 }, vent: 1.1, mer: .25, pause: 15 },
  lune: { jour: {}, nuit: {}, silence: .8 }, neant: { jour: {}, nuit: {}, silence: 1, gronde: .3 }, trounoir: { jour: {}, nuit: {}, silence: 1, gronde: .6 }, cirque: { jour: { corneille: 1 }, nuit: { hulotte: 1 }, vent: .5, grillons: .4, pause: 14 },
  envers: { jour: { alyte: 3, merle: 2, coucou: 1 }, nuit: { alyte: 3, hulotte: 1 }, vent: .3, feuilles: .5, grillons: .5, pause: 4 }, gouter: { jour: { mesange: 2, merle: 3, coucou: 2, rougegorge: 1 }, nuit: NUIT, vent: .3, feuilles: .5, grillons: .5, pause: 4 },
};
/* Ce que chaque voix pèse : un coucou est toujours loin, une mésange peut être sur la branche d'à côté */
const PLACE = { mesange: [.09, .1, .7], merle: [.1, .2, .8], pinson: [.085, .1, .7], rougegorge: [.085, .1, .6], alouette: [.06, .4, .8], coucou: [.13, .75, 1], ramier: [.14, .4, .9], buse: [.09, .6, .95], corneille: [.26, .5, .95], mouette: [.12, .3, .9], hulotte: [.14, .6, 1], loup: [.1, .9, 1], verte: [.32, .1, .7], rainette: [.3, .1, .7], alyte: [.1, .1, .8], goutte: [.3, .2, .9] };
const tirer = P => { let s = 0; for (const k in P) s += P[k]; if (!s) return null; let r = Math.random() * s; for (const k in P) if ((r -= P[k]) <= 0) return k; return null; };
/* Trois chanteurs au plus. Chacun a sa place, chante quelques fois, puis s'en va : on finit par reconnaître qui est où */
let chanteurs = [], ici = null;
function chanter(L, P, t, force) {
  if (chanteurs.length !== 3) chanteurs = [0, 1, 2].map(i => ({ t: t + 1 + i * 3 + Math.random() * 4, n: 0 })); const pause = L.pause || 8;
  for (const c of chanteurs) { if (t < c.t) continue;
    if (!c.n) { c.qui = tirer(P); if (!c.qui) { c.t = t + 4; continue; } const [, a, b] = PLACE[c.qui]; c.n = c.qui === 'loup' || c.qui === 'buse' ? 1 : 2 + (Math.random() * 4 | 0); c.cote = (Math.random() * 2 - 1) * .9; c.fond = L.cave ? .6 + Math.random() * .4 : a + Math.random() * (b - a); c.k = .96 + Math.random() * .08; }
    if (!(c.qui in P)) { c.n = 0; c.t = t + Math.random() * 3; continue; }
    const d = emettre(c.qui + (Math.random() * 3 | 0), { v: PLACE[c.qui][0] * force * (.8 + Math.random() * .4), cote: c.cote, fond: c.fond, k: c.k * (.985 + Math.random() * .03) }); if (!d) { c.t = t + 1; continue; }
    c.n--; c.t = t + d + (c.n ? pause * (.35 + Math.random() * .8) : pause * (1 + Math.random() * 2.5)); }
}
/* Une boucle : elle démarre quand on l'entend, et s'arrête vraiment quand on ne l'entend plus */
function regler(nom, v, t, { k = 1, f = 0, lent = .25 } = {}) {
  let b = boucles[nom]; if (!b) { if (v < .002) return; if (!sons[nom]) return demander(nom === 'air' ? 'feuilles' : nom); const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = sons[nom]; s.loop = true; g.gain.value = 0; b = boucles[nom] = { s, g, vu: t }; let p = s; if (f) { b.f = ctx.createBiquadFilter(); b.f.type = 'bandpass'; b.f.Q.value = .5; b.f.frequency.value = f; p = s.connect(b.f); } p.connect(g).connect(sortie); s.start(0, Math.random() * s.buffer.duration); }
  if (v >= .002) b.vu = t; else if (t - b.vu > 4) { b.s.stop(); b.g.disconnect(); delete boucles[nom]; return; }
  b.g.gain.setTargetAtTime(v, t, lent); if (b.k !== k) { b.k = k; b.s.playbackRate.setTargetAtTime(k, t, .12); } if (f) b.f.frequency.setTargetAtTime(f, t, .15);
}

/* ---------- La musique, au choix ---------- une guitare qui joue quatre mesures, puis laisse la place au dehors */
const portee = { t: 0, suite: 0, i: 0 }, ACCORDS = [[-12, -5, 0, 4, 7], [-15, -8, -3, 0, 4], [-7, -3, 0, 5, 9], [-5, 2, 7, 11, 7], [-10, -3, 2, 5, 9]], TOURS = [[0, 1, 2, 3], [0, 2, 1, 3], [1, 2, 0, 3], [4, 2, 0, 0]], DOIGTS = [0, 2, 3, 1, 4, 3, 2, 3]; let tour = TOURS[0];
function gratter(t, nuit, drole) {
  if (t < portee.t) return; if (!portee.suite) { portee.suite = 32; tour = TOURS[Math.random() * TOURS.length | 0]; } const i = 32 - portee.suite--, A = ACCORDS[tour[i >> 3]], n = A[DOIGTS[i % 8]], v = i % 8 ? .13 + Math.random() * .04 : .2;
  if (drole) { if (i % 2 === 0) perle(n + 5, v * .7); } else if (i % 8 === 0 || Math.random() < .86) corde(n, v); const pas = nuit > .7 ? .36 : .29;
  portee.t = t + pas * (.96 + Math.random() * .08) + (portee.suite ? 0 : 9 + Math.random() * 14); if (!portee.suite) { A.forEach((m, j) => corde(m, .14, pas + j * .05)); }
}

/* À chaque image : où on est, l'heure, la saison, le temps qu'il fait, et ce que fait le vélo */
let dernier = 0;
export function ambiance({ lieu = 'foret', saison = -1, vitesse = 0, pedale = false, touche = false, nuit = 0, feuProche = 0, pluie = 0, rafale = 0, eau = 0, mare = 0 }) {
  if (!ctx || coupe || ctx.state !== 'running') return; const t = ctx.currentTime; if (t - dernier < .05) return; dernier = t;
  const L = LIEUX[lieu] || LIEUX.foret, hiver = saison === 3, noir = nuit > .6, frais = saison === 2 ? .5 : hiver ? 0 : 1; if (ici !== L) { ici = L; chanteurs = []; }
  const r = .5 + .5 * Math.sin(t * .29 + 2 * Math.sin(t * .113)), q = r * (.7 + .3 * Math.sin(t * .83)), couvre = 1 / (1 + vitesse * .045), sec = pluie ? 0 : 1;      // la rafale monte, retombe, ne revient jamais pareil
  regler('vent', (L.vent || 0) * (.05 + .13 * q) + rafale * .25 + Math.min(.12, vitesse * .005), t, { k: .85 + .3 * r, lent: .5 });
  regler('feuilles', (L.feuilles || 0) * (hiver ? .35 : 1) * (.008 + .05 * q * q) + rafale * .05, t, { lent: .5 });
  regler('air', Math.min(.3, vitesse * vitesse * .0009), t, { f: 380 + vitesse * 60 });
  regler('pneus', touche ? Math.min(.26, vitesse * .02) : 0, t, { k: Math.min(1.7, .65 + vitesse * .05), lent: .05 }); regler('cliquet', touche && !pedale && vitesse > 1 ? .1 * Math.min(1, vitesse / 5) : 0, t, { k: Math.min(1.7, .6 + vitesse * .07), lent: .04 }); regler('chaine', touche && pedale && vitesse > .5 ? .035 : 0, t, { k: Math.min(1.5, .6 + vitesse * .05), lent: .08 });
  regler('feu', feuProche * .42, t); regler('pluie', Math.min(.3, pluie * .2), t, { lent: .8 }); regler('ruisseau', eau * .2, t); regler('mer', (L.mer || 0) * .34, t, { lent: .8 }); regler('gronde', (L.gronde || 0) * .3, t, { lent: .8 }); regler('silence', (L.silence || 0) * .12, t, { lent: 1 });
  const chaud = sec * frais; regler('grillons', (L.grillons || 0) * chaud * Math.max(0, nuit - .5) * .13 * couvre, t, { lent: 1 }); regler('sauterelles', (L.sauterelles || 0) * chaud * Math.max(0, .6 - nuit) * .06 * couvre, t, { lent: 1 });
  regler('choeur', Math.max(L.mare || 0, mare * (noir ? 1 : .25)) * (hiver ? 0 : saison === 2 ? .4 : 1) * .24 * couvre, t, { lent: 1 });
  const P = hiver ? noir ? { hulotte: 1, loup: L.vent > .8 ? 1 : 0 } : POESIE : noir ? L.nuit : mare > .3 ? { ...L.jour, rainette: 2, verte: 2 } : L.jour; chanter(hiver ? { ...L, pause: (L.pause || 8) * 2.2 } : pluie ? { ...L, pause: (L.pause || 8) * 3 } : L, P, t, couvre * (pluie ? .7 : 1));
  if (musical) gratter(t, nuit, !!(L.silence || L.cave || L.gronde));
}
Object.defineProperty(sons, 'air', { get: () => sons.feuilles, configurable: true });      // l'air dans les oreilles : le même souffle, filtré par la vitesse
export const etat = () => ({ ctx: ctx && ctx.state, sons: Object.keys(sons), boucles: Object.keys(boucles), chanteurs });
