/* Les petits jeux de la cuisine et des chantiers, réduits à leurs règles : une suite d'étapes, une seule touche.
   Chaque étape donne un curseur et des zones entre 0 et 1, et une note entre 0 et 1 ; camp.js dessine. */
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/* Mijoter : le feu suit un chemin qu'on voit venir. Souffler le fait monter, lâcher le laisse retomber, et chaque chose qu'on ajoute le refroidit.
   profil : [moment de 0 à 1, chaleur] ; avec : ce qu'on met dans la marmite. */
export const mijoter = (profil, avec, demi, duree, r, o) => {
  const ph = r() * 6, arrive = avec.map((k, i) => ({ k, t: (.1 + .62 * (i + .35 + r() * .3) / avec.length) * duree, mis: false })), trace = []; let t = 0, x = .12, v = 0, tenu = false; const bon = [0, 0, 0], tot = [0, 0, 0];
  const centre = T => { const u = borne(T / duree); let i = 1; while (i < profil.length - 1 && profil[i][0] < u) i++; const [a, b] = [profil[i - 1], profil[i]], k = borne((u - a[0]) / (b[0] - a[0])); return borne(a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k) + Math.sin(T * .9 + ph) * .035, demi, 1 - demi); };
  return { ...o, dessin: 'feu', zones: [], centre, demi, duree, arrive, trace, neuf: null, get t() { return t; }, get curseur() { return x; }, get tiers() { return Math.min(2, t / duree * 3 | 0); }, get clous() { const n = this.tiers; return [0, 1, 2].map(i => i > n || i === n && t < duree ? undefined : borne(bon[i] / (tot[i] * .8 || 1))); },
    avancer(dt) { this.neuf = null; t += dt; v = borne(v + ((tenu ? 1.5 : -1.1) - v * 2.1) * dt, -.7, .7); x += v * dt; for (const a of arrive) if (!a.mis && t >= a.t) { a.mis = true; v -= .42; this.neuf = a.k; } if (x <= 0 || x >= 1) { x = borne(x); v = 0; } const i = this.tiers; if (t > 1.2) { tot[i] += dt; if (Math.abs(x - centre(t)) < demi) bon[i] += dt; } if (!trace.length || t - trace.at(-1)[0] > .05) { trace.push([t, x]); if (trace.length > 70) trace.shift(); } return t >= duree; },
    get dedans() { return Math.abs(x - centre(t)) < demi; }, appui(oui) { tenu = oui; return 0; }, get tenu() { return tenu; }, get note() { return bon.reduce((n, b, i) => n + borne(b / (tot[i] * .8 || 1)), 0) / 3; } };
};
/* Empiler : chaque pièce se balance au bout d'une corde, on la lâche quand elle est bien au-dessus du mur. De travers, elle reste de travers. */
export const empiler = (n, r, o) => {
  const l = [], CHUTE = .42; let t = r() * 3, chute = -1, x0 = 0, pause = .5;
  return { ...o, dessin: 'pile', zones: [], total: n, poses: l, get curseur() { return chute >= 0 ? x0 : Math.sin(t * (1.75 + .17 * l.length)) * (1 - .12 * (l.length % 2)); }, get chute() { return chute < 0 ? 0 : borne(chute / CHUTE); }, get prete() { return pause <= 0 && l.length < n; }, get clous() { return Array.from({ length: n }, (_, i) => l[i] && l[i].k); },
    avancer(dt) { if (chute >= 0) { chute += dt; if (chute >= CHUTE) { const e = Math.abs(x0); l.push({ x: x0, k: e < .09 ? 1 : e < .22 ? .75 : e < .42 ? .35 : 0 }); chute = -1; t = r() * 3; pause = l.length < n ? .45 : .7; this.tombe = l.at(-1); } } else if (pause > 0) { pause -= dt; return pause <= 0 && l.length >= n; } else t += dt; return false; },
    appui(oui) { if (!oui || pause > 0 || chute >= 0 || l.length >= n) return 0; x0 = this.curseur; chute = 0; return 0; }, tombe: null, get note() { return l.reduce((a, p) => a + p.k, 0) / n; } };
};

/* Frapper : garder appuyé fait monter la force, lâcher fait tomber le marteau. La bonne force change à chaque coup. Un appui trop bref ne compte pas. */
export const frapper = (n, r, o) => {
  const l = [], demi = .08, CHUTE = .13, tirer = a => { let c; do c = .4 + r() * .48; while (Math.abs(c - a) < .16); return c; }; let t = 0, force = 0, tenu = false, tape = false, chute = -1, pause = .3, c = tirer(0);
  return { ...o, dessin: 'force', total: n, poses: l, demi, get centre() { return c; }, get curseur() { return force; }, get chute() { return chute < 0 ? 0 : borne(chute / CHUTE); }, get zones() { return [[c - demi, c + demi]]; }, get clous() { return Array.from({ length: n }, (_, i) => l[i] && l[i].k); },
    avancer(dt) {
      if (chute >= 0) { chute += dt; if (chute >= CHUTE) { const x = force - c, e = Math.abs(x); l.push({ x, k: e < demi * .5 ? 1 : e < demi ? .75 : e < demi * 2 ? .35 : 0 }); this.tombe = l.at(-1); chute = -1; force = 0; pause = l.length < n ? .5 : .7; if (l.length < n) c = tirer(c); } }
      else if (pause > 0) { pause -= dt; return pause <= 0 && l.length >= n; } else if (tenu) { if (!tape) { tape = true; t = 0; } t += dt; const u = t * (.8 + .07 * l.length) % 2; force = u < 1 ? u : 2 - u; } else if (tape) { tape = false; if (t < .14) force = 0; else chute = 0; } return false;
    },
    appui(oui) { tenu = oui; return 0; }, get tenu() { return tenu; }, tombe: null, get note() { return l.reduce((a, p) => a + p.k, 0) / n; } };
};

/* Une épreuve : ses étapes l'une après l'autre, et une note finale de 0 à 3 */
export class Epreuve {
  constructor(etapes) { this.etapes = etapes; this.i = 0; this.notes = []; }
  get etape() { return this.etapes[Math.min(this.i, this.etapes.length - 1)]; }
  get finie() { return this.i >= this.etapes.length; }
  get note() { return Math.round(this.notes.reduce((a, x) => a + x, 0) / this.etapes.length * 3); }
  avancer(dt) { if (this.finie || !this.etape.avancer(dt)) return false; this.notes.push(this.etape.note); this.i++; return true; }
  appui(oui) { return this.finie ? 0 : this.etape.appui(oui); }
}
/* Saisir à feu vif puis laisser finir, ou chauffer un peu et laisser mijoter. large : le coin cuisine rend tout plus facile. */
const PROFILS = { vif: [[0, .3], [.2, .74], [.62, .8], [.8, .5], [1, .42]], doux: [[0, .3], [.16, .62], [.3, .6], [.46, .32], [.85, .28], [1, .46]] };
export const cuisine = ({ vif = false, large = false, avec = ['frais'] } = {}, r = Math.random) => new Epreuve([mijoter(PROFILS[vif ? 'vif' : 'doux'], avec, large ? .145 : .11, 14, r, { bouton: 'Souffler', aide: vif ? 'Feu vif ! Garde appuyé pour souffler, lâche pour calmer' : 'Feu doux. Garde appuyé pour souffler, lâche pour calmer', tenu: true })]);
/* h : la taille du chantier, en heures */
export const chantier = (h, r = Math.random) => new Epreuve([empiler(3 + Math.min(3, h), r, { bouton: 'Lâcher', aide: 'Lâche la pièce juste au-dessus du mur' })]);
/* Un outil se façonne au marteau : autant de coups que de savoir-faire */
export const outil = (h, r = Math.random) => new Epreuve([frapper(3 + Math.min(3, h), r, { bouton: 'Frapper', aide: 'Garde appuyé, lâche dans la zone claire' })]);
