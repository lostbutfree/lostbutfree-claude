/* Les deux petits jeux du camp, réduits à leurs règles : une seule touche, sans dessin (camp.js s'en charge). */
/* Ceux de la clairière qu'on retrouve aussi ailleurs */
const PARTOUT = { ablette: ['foret'], gardon: ['foret'], truite: ['foret', 'col'], perche: ['foret', 'col'], tanche: ['foret'], anguille: ['foret', 'cote'], botte: ['foret', 'cote', 'col'], brochet: ['foret'] };
export const EAUX = { clairiere: 'L’étang de la clairière', foret: 'Étangs de forêt', cote: 'Anses de la côte', col: 'Lacs du col' };
/* aime : les appâts, ou : les coins, quand : ce qui le fait sortir, eaux : où il vit */
export const POISSONS = [
  ['ablette', 'Ablette', 9, 17, .55, 22, 1, '#c3d0d4', 'ver graine', 'courant', ''], ['gardon', 'Gardon', 14, 32, .7, 24, 1, '#c9d2d6', 'graine ver', 'roseaux', ''], ['perche', 'Perche', 18, 42, .9, 20, 1, '#8fae4a', 'vif ver', 'courant', 'soir'], ['truite', 'Truite', 24, 58, 1.05, 16, 1, '#d9a07a', 'mouche', 'courant', 'pluie'],
  ['tanche', 'Tanche', 25, 55, .95, 11, 1, '#7c7a3c', 'miel graine', 'roseaux', 'soir'], ['anguille', 'Anguille', 40, 95, 1.15, 7, 2, '#4f4a38', 'ver', 'roseaux', 'soir pluie'], ['carpe', 'Carpe', 40, 88, 1.15, 10, 2, '#c08a3c', 'graine miel', 'large', ''], ['sandre', 'Sandre', 45, 92, 1.2, 6, 2, '#9aa07a', 'vif', 'large', 'soir pluie'],
  ['brochet', 'Brochet', 55, 112, 1.3, 7, 2, '#6f8f4a', 'vif', 'roseaux', 'hiver'], ['silure', 'Silure', 95, 195, 1.45, 2, 3, '#4b4f4a', 'vif', 'large', 'soir'], ['vieille', 'La Vieille du lac', 130, 168, 1.45, 2, 4, '#e8b530', 'miel', 'large', ''], ['botte', 'Une vieille botte', 41, 43, .45, 4, 0, '#6b4a33', 'ver', 'roseaux', ''], ['coffre', 'Un coffret rouillé', 20, 30, .6, 3, 0, '#7a4a2c', 'ver vif', 'large', ''],
  // Ceux qu'on ne croise qu'en voyage
  ['goujon', 'Goujon', 8, 16, .5, 22, 1, '#a89a72', 'ver', 'courant', '', 'foret'], ['ecrevisse', 'Écrevisse', 7, 14, .6, 14, 1, '#7a3f2c', 'vif ver', 'roseaux', 'soir', 'foret'], ['lotte', 'Lotte de rivière', 30, 70, 1.05, 7, 2, '#7d7048', 'vif', 'large', 'soir hiver', 'foret'],
  ['mulet', 'Mulet', 30, 62, 1, 20, 1, '#8f9aa0', 'ver graine', 'courant', '', 'cote'], ['daurade', 'Daurade', 22, 55, 1, 14, 2, '#b9b29a', 'ver vif', 'large', '', 'cote'], ['bar', 'Bar', 36, 82, 1.2, 10, 2, '#a3acb0', 'vif', 'courant', 'soir', 'cote'], ['tourteau', 'Tourteau', 12, 24, .8, 9, 1, '#a5563a', 'vif', 'roseaux', '', 'cote'], ['maquereau', 'Maquereau', 24, 44, .95, 18, 1, '#4f7480', 'vif mouche', 'large', '', 'cote'],
  ['vairon', 'Vairon', 5, 10, .45, 20, 1, '#8c8f5a', 'ver mouche', 'courant', '', 'col'], ['omble', 'Omble des lacs', 26, 62, 1.1, 14, 2, '#c4703f', 'mouche vif', 'large', 'hiver', 'col'], ['cristivomer', 'Grande truite grise', 50, 105, 1.35, 4, 3, '#7f8a88', 'vif', 'large', 'hiver', 'col']
].map(([id, nom, min, max, force, chance, parts, teinte, aime, ou, quand, eau]) => ({ id, nom, min, max, force, chance, parts, teinte, aime: aime.split(' '), ou, quand: quand.split(' ').filter(Boolean), eaux: eau ? [eau] : ['clairiere', ...PARTOUT[id] || []] }));
export const APPATS = { ver: { nom: 'Ver de terre', prend: {}, texte: 'Gratuit, un peu de tout' }, graine: { nom: 'Graines amorcées', palier: 1, prend: { graines: 1 }, texte: 'Pour les poissons tranquilles' }, vif: { nom: 'Petit poisson', palier: 1, prend: { frais: 1 }, texte: 'Pour les chasseurs' }, mouche: { nom: 'Mouche cousue', prend: { fibres: 1 }, texte: 'Pour la truite, surtout sous la pluie', palier: 2 }, miel: { nom: 'Pâte au miel', prend: { miel: 1 }, texte: 'Pour les vieilles gourmandes', palier: 2 } };
export const COINS = { roseaux: 'Les roseaux', courant: 'Le courant', large: 'Le fond' };
/* Le poids de chacun selon l'appât, l'endroit et le moment ; sans appât (le voyage), seulement la chance */
export const poids = (p, { appat, coin, moment = [] } = {}) => p.chance * (appat ? (p.aime.includes(appat) ? 2.6 : .25) : 1) * (coin ? (p.ou === coin ? 2 : .55) : 1) * (p.quand.some(q => moment.includes(q)) ? 1.8 : 1);
const tirer = (r, o) => { const l = POISSONS.filter(p => !o.eau || p.eaux.includes(o.eau)).map(p => [p, poids(p, o)]); let n = r() * l.reduce((s, x) => s + x[1], 0); return (l.find(x => (n -= x[1]) < 0) || l[0])[0]; };
/* pret → (elan) → vol → attente (avec de fausses touches) → touche → combat → pris ou rate
   Dans la clairière (appat donné) : on arme le lancer, le poisson file d'un côté, il saute, il se fatigue. */
export class Peche {
  constructor({ canne = false, hasard = Math.random, appat = null, coin = null, moment = [], ponton = false, eau = null } = {}) { this.canne = canne; this.r = hasard; this.o = { appat, coin, moment, eau }; this.complet = !!appat; this.ponton = ponton; this.etat = 'pret'; this.t = 0; this.tenu = false; this.evt = []; this.plonge = 0; this.tension = this.fil = 0; this.elan = .5; this.penche = 0; this.cote = 0; this.forme = 100; this.saute = 0; }
  va(etat) { this.etat = etat; this.t = 0; this.evt.push(etat); }
  lance() { this.attend = 2 + this.r() * 4; this.faux = this.r() < .6 ? .7 + this.r() * (this.attend - 1.5) : -9; this.va('vol'); }
  appui(oui) {
    this.tenu = oui; if (!oui) { if (this.etat === 'elan') this.lance(); return; }
    if (this.etat === 'pret') this.complet ? this.va('elan') : this.lance();
    else if (this.etat === 'attente' && this.t > .4) this.perdre('Trop tôt ! Il n’avait pas encore mordu');
    else if (this.etat === 'touche') { this.p = tirer(this.r, this.o); const k = this.complet ? 2 - this.elan - (this.ponton ? .25 : 0) : 1.6; this.cm = Math.round(this.p.min + (this.p.max - this.p.min) * this.r() ** k); this.belle = this.complet && this.p.parts > 0 && this.cm > this.p.min + (this.p.max - this.p.min) * .8; this.fil = this.fil0 = this.complet ? 48 + 30 * this.elan : 60; this.tension = 30; this.ph = this.r() * 9; this.suite = 1; this.saut = 3 + this.r() * 3; this.va('combat'); }
  }
  get parts() { return this.p.parts + +!!this.belle; }
  perdre(t) { this.pourquoi = t; this.va('rate'); }
  get tire() { return this.etat === 'combat' && Math.sin(this.t * 1.9 + this.ph) > .25 + (100 - this.forme) * .006; }   // il se débat par à-coups, de moins en moins
  avancer(dt) {
    this.t += dt; const e = this.etat; this.plonge = 0;
    if (e === 'elan') { const u = this.t * .9 % 2; this.elan = u < 1 ? u : 2 - u; }
    else if (e === 'vol' && this.t > .8) this.va('attente');
    else if (e === 'attente') { if (this.t > this.faux && this.t < this.faux + .35) this.plonge = .35; if (this.t > this.attend) this.va('touche'); }
    else if (e === 'touche') { this.plonge = 1; if (this.t > (this.canne ? 1.15 : .9)) this.perdre('Trop tard, il a gardé l’appât'); }
    else if (e === 'combat') {
      let f = this.p.force, t = this.tire, m = 1; this.plonge = .5;
      if (this.complet) {
        f *= .5 + this.forme * .005; if (this.t > this.suite) { this.cote = [-1, 1, 0][this.r() * 3 | 0]; this.suite = this.t + 1.3 + this.r() * 1.6; }
        const contre = this.cote && this.penche === -this.cote, avec = this.cote && this.penche === this.cote; m = contre ? .55 : avec ? 1.45 : 1; this.forme = Math.max(0, this.forme - (contre ? 15 : t && !this.tenu ? 7 : 3) / this.p.force * dt);
        if (this.saute > 0) { this.saute -= dt; if (this.tenu && this.saute < .55) this.tension += 150 * dt; t = true; } else if (this.t > this.saut && this.p.parts && this.forme > 20) { this.saute = .9; this.saut = this.t + 4 + this.r() * 4; this.evt.push('saut'); }
      }
      if (this.tenu) { this.fil -= (t ? 9 : 22) * dt; this.tension += (t ? 78 * f : 22) * m * (this.canne ? .7 : 1) * dt; } else { this.fil = Math.min(100, this.fil + (t ? 9 * f : 1) * dt); this.tension -= 62 * dt; }
      this.mou = this.tension <= 0 ? (this.mou || 0) + dt : 0; this.tension = Math.max(0, this.tension);
      if (this.tension >= 100) this.perdre(this.saute > 0 ? 'Il a sauté, le fil a cassé : lâche tout quand il saute' : 'Le fil a cassé : lâche quand il tire fort'); else if (this.mou > 2.2) this.perdre('Le fil était trop mou, il s’est décroché'); else if (this.fil <= 0) this.va('pris');
    }
    const l = this.evt; this.evt = []; return l;      // y compris ce qu'un appui a déclenché entre deux images
  }
}
/* Quatre sardines : on tape quand le curseur passe au milieu. Il accélère à chaque fois. */
export class Montage {
  constructor(grande = false) { this.zone = grande ? .17 : .115; this.faites = []; this.t = 0; this.pause = 0; }
  get fini() { return this.faites.length >= 4; }
  get reussies() { return this.faites.filter(Boolean).length; }
  get curseur() { const u = this.t * (.62 + .17 * this.faites.length) % 2; return u < 1 ? u : 2 - u; }
  avancer(dt) { if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) this.t = 0; } else if (!this.fini) this.t += dt; }
  taper() { if (this.fini || this.pause > 0) return null; const ok = Math.abs(this.curseur - .5) < this.zone; this.faites.push(ok); this.pause = .45; return ok; }
}
