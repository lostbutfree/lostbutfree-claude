/* Tous les sons sont fabriqués par le navigateur : rien à télécharger. */
let ctx = null, sortie, echo, vent, chaine, feu, grillon, averse, coupe = false, prochain = 0, pasNote = 0, dernierClic = 0;
const GAMME = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
function bruit() { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
let tampon;
function souffle(type, f, q) { const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = tampon; s.loop = true; p.type = type; p.frequency.value = f; p.Q.value = q; g.gain.value = 0; s.connect(p).connect(g).connect(sortie); s.start(0, Math.random()); return { g: g.gain, f: p.frequency }; }
export function reveiller() {                 // à appeler depuis un vrai appui : les navigateurs l'exigent
  if (ctx) { if (ctx.state === 'suspended' && !coupe) ctx.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ctx = new A(); sortie = ctx.createGain(); sortie.gain.value = coupe ? 0 : .8; sortie.connect(ctx.destination);
  echo = ctx.createDelay(1); echo.delayTime.value = .34; const r = ctx.createGain(); r.gain.value = .38; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; echo.connect(f).connect(r).connect(echo); r.connect(sortie);
  tampon = bruit(); vent = souffle('bandpass', 400, .6); chaine = souffle('bandpass', 2600, 2.5); feu = souffle('lowpass', 500, .4); grillon = souffle('bandpass', 4300, 40); averse = souffle('highpass', 1800, .3);
}
export function muet(oui) { coupe = oui; if (ctx) sortie.gain.setTargetAtTime(oui ? 0 : .8, ctx.currentTime, .05); }
export function dormir(oui) { if (ctx) oui ? ctx.suspend() : !coupe && ctx.resume(); }
function note(f, t, d, v, type = 'sine', dec = true) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(sortie); if (dec) g.connect(echo); o.start(t); o.stop(t + d + .05); return o; }
function choc(f, d, v) { const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = tampon; p.type = 'lowpass'; p.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(p).connect(g).connect(sortie); s.start(t, Math.random()); s.stop(t + d); }
const hz = n => 196 * 2 ** (n / 12);
let suite = 0, tSuite = 0;
export function jouer(nom, x = 0) {
  if (!ctx || coupe) return; const t = ctx.currentTime;
  if (nom === 'luciole') { suite = t - tSuite < 1.4 ? Math.min(9, suite + 1) : 0; tSuite = t; note(hz(12 + GAMME[suite]), t, .5, .11, 'triangle'); }
  else if (nom === 'copain') [0, 4, 7, 12].forEach((n, i) => note(hz(12 + n), t + i * .08, .7, .13, 'triangle'));
  else if (nom === 'saut') { const o = note(260, t, .18, .09, 'sine', false); o.frequency.exponentialRampToValueAtTime(520, t + .14); }
  else if (nom === 'reception') choc(260, .22, Math.min(.7, .12 * x));
  else if (nom === 'plouf') choc(1400, .5, .4);
  else if (nom === 'chute') { choc(500, .35, .7); const o = note(300, t, .5, .1, 'triangle', false); o.frequency.exponentialRampToValueAtTime(90, t + .45); }
  else if (nom === 'salto') [0, 7, 12, 16, 19].forEach((n, i) => note(hz(12 + n), t + i * .055, .6, .11, 'triangle'));
  else if (nom === 'pret') [0, 7, 12].forEach((n, i) => note(hz(24 + n), t + i * .07, .6, .1, 'triangle'));
  else if (nom === 'boost') { choc(2400, .9, .45); const o = note(140, t, .8, .12, 'sawtooth', false); o.frequency.exponentialRampToValueAtTime(560, t + .5); }
  else if (nom === 'lave') { choc(900, .9, .6); const o = note(420, t, .6, .1, 'triangle', false); o.frequency.exponentialRampToValueAtTime(70, t + .55); }
  else if (nom === 'tonnerre') { choc(160, 2.6, .9); choc(420, .9, .35); }
  else if (nom === 'lancer') { const o = note(700, t, .3, .05, 'sine', false); o.frequency.exponentialRampToValueAtTime(240, t + .28); }
  else if (nom === 'touche') [0, .12].forEach(d => note(880, t + d, .2, .14, 'square', false));
  else if (nom === 'compte') note(x ? 988 : 494, t, x ? .6 : .22, .16, 'triangle', !!x);
  else if (nom === 'maillet') { choc(900, .08, .6); note(x ? 620 : 210, t, .25, .12, 'triangle', false); }
  else if (nom === 'casse') { choc(4000, .07, .5); const o = note(500, t, .4, .08, 'triangle', false); o.frequency.exponentialRampToValueAtTime(140, t + .35); }
  else if (nom === 'miam') [0, 3, 7].forEach((n, i) => note(hz(7 + n), t + i * .1, .4, .1, 'triangle'));
  else if (nom === 'nuit') [12, 7, 4, 0].forEach((n, i) => note(hz(n), t + i * .3, 1.8, .11, 'triangle'));
  else if (nom === 'sonnette') [0, .13].forEach(d => { note(2093, t + d, .7, .1, 'sine'); note(3136, t + d, .5, .05, 'sine'); });
  else if (nom === 'arrivee') [0, 4, 7, 9, 12, 16].forEach((n, i) => note(hz(n), t + i * .14, 1.6, .13, 'triangle'));
}
/* À chaque image : vent, chaîne, roue libre, feu, grillons et quelques notes qui se promènent */
export function ambiance({ vitesse = 0, pedale = false, touche = false, nuit = 0, feuProche = 0, marche = true, pluie = 0, rafale = 0 }) {
  if (!ctx || coupe || ctx.state !== 'running') return; const t = ctx.currentTime, doux = (p, v) => p.setTargetAtTime(v, t, .12);
  doux(averse.g, pluie * .07); doux(vent.g, Math.min(.34, .012 + vitesse * vitesse * .0011 + rafale * .11)); doux(vent.f, 300 + vitesse * 55);
  doux(chaine.g, pedale && touche ? .012 : 0); doux(feu.g, feuProche * .35); doux(grillon.g, nuit > .8 && !pluie ? (Math.sin(t * 9) > 0 ? .09 : 0) * (nuit - .8) * 5 : 0);
  if (feuProche > .3 && Math.random() < .06) choc(3000, .03, .12);
  if (!pedale && touche && vitesse > 1.2 && t - dernierClic > .42 / vitesse) { dernierClic = t; note(3200 + Math.random() * 300, t, .014, .035, 'square', false); }       // tic tic tic de la roue libre
  if (marche && t > prochain) { prochain = t + [.48, .48, .96, .72, 1.44][Math.random() * 5 | 0]; pasNote = Math.max(0, Math.min(8, pasNote + (Math.random() * 5 | 0) - 2)); note(hz(GAMME[pasNote] - (nuit > .8 ? 12 : 0)), t, 1.8, .045, 'triangle'); if (Math.random() < .25) note(hz([-12, -8, -5][Math.random() * 3 | 0]), t, 2.6, .06, 'sine'); }
}
