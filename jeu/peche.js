/* Les deux petits jeux du camp, réduits à leurs règles : une seule touche, sans dessin (camp.js s'en charge). */
export const POISSONS = [
  ['gardon', 'Gardon', 14, 32, .7, 30, 1, '#c9d2d6'], ['perche', 'Perche', 18, 42, .9, 26, 1, '#8fae4a'], ['truite', 'Truite', 24, 58, 1.05, 22, 1, '#d9a07a'],
  ['carpe', 'Carpe', 40, 88, 1.15, 10, 2, '#c08a3c'], ['brochet', 'Brochet', 55, 112, 1.3, 8, 2, '#6f8f4a'], ['vieille', 'La Vieille du lac', 130, 168, 1.45, 2, 4, '#e8b530'], ['botte', 'Une vieille botte', 41, 43, .45, 5, 0, '#6b4a33']
].map(([id, nom, min, max, force, chance, parts, teinte]) => ({ id, nom, min, max, force, chance, parts, teinte }));
const tirer = r => { let n = r() * POISSONS.reduce((s, p) => s + p.chance, 0); return POISSONS.find(p => (n -= p.chance) < 0) || POISSONS[0]; };
/* pret → vol → attente (avec de fausses touches) → touche → combat → pris ou rate */
export class Peche {
  constructor({ canne = false, hasard = Math.random } = {}) { this.canne = canne; this.r = hasard; this.etat = 'pret'; this.t = 0; this.tenu = false; this.evt = []; this.plonge = 0; this.tension = this.fil = 0; }
  va(etat) { this.etat = etat; this.t = 0; this.evt.push(etat); }
  appui(oui) {
    this.tenu = oui; if (!oui) return;
    if (this.etat === 'pret') { this.attend = 2 + this.r() * 4; this.faux = this.r() < .6 ? .7 + this.r() * (this.attend - 1.5) : -9; this.va('vol'); }
    else if (this.etat === 'attente' && this.t > .4) this.perdre('Trop tôt ! Il n’avait pas encore mordu');
    else if (this.etat === 'touche') { this.p = tirer(this.r); this.cm = Math.round(this.p.min + (this.p.max - this.p.min) * this.r() ** 1.6); this.fil = 60; this.tension = 30; this.ph = this.r() * 9; this.va('combat'); }
  }
  perdre(t) { this.pourquoi = t; this.va('rate'); }
  get tire() { return this.etat === 'combat' && Math.sin(this.t * 1.9 + this.ph) > .25; }   // il se débat par à-coups
  avancer(dt) {
    this.t += dt; const e = this.etat; this.plonge = 0;
    if (e === 'vol' && this.t > .8) this.va('attente');
    else if (e === 'attente') { if (this.t > this.faux && this.t < this.faux + .35) this.plonge = .35; if (this.t > this.attend) this.va('touche'); }
    else if (e === 'touche') { this.plonge = 1; if (this.t > (this.canne ? 1.15 : .9)) this.perdre('Trop tard, il a gardé l’appât'); }
    else if (e === 'combat') {
      const f = this.p.force, t = this.tire; this.plonge = .5;
      if (this.tenu) { this.fil -= (t ? 9 : 22) * dt; this.tension += (t ? 78 * f : 22) * (this.canne ? .7 : 1) * dt; } else { this.fil = Math.min(100, this.fil + (t ? 9 * f : 1) * dt); this.tension -= 62 * dt; }
      this.mou = this.tension <= 0 ? (this.mou || 0) + dt : 0; this.tension = Math.max(0, this.tension);
      if (this.tension >= 100) this.perdre('Le fil a cassé : lâche quand il tire fort'); else if (this.mou > 2.2) this.perdre('Le fil était trop mou, il s’est décroché'); else if (this.fil <= 0) this.va('pris');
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
/* Un repas en trois gestes : on tape quand le repère passe dans la zone. Elle change de place et rétrécit, et le milieu compte double pour la fierté. */
export const GESTES = ['Couper', 'Remuer', 'Servir'];
export class Cuisine {
  constructor(hasard = Math.random) { this.r = hasard; this.faites = []; this.t = 0; this.pause = 0; this.place(); }
  place() { this.zone = [.13, .11, .09][this.faites.length] || .09; this.milieu = .22 + this.r() * .56; }
  get fini() { return this.faites.length >= 3; }
  get reussies() { return this.faites.filter(Boolean).length; }
  get curseur() { const u = this.t * (.55 + .2 * this.faites.length) % 2; return u < 1 ? u : 2 - u; }
  avancer(dt) { if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0 && !this.fini) { this.t = 0; this.place(); return true; } } else if (!this.fini) this.t += dt; return false; }
  /* 0 : raté, 1 : bien, 2 : en plein milieu */
  taper() { if (this.fini || this.pause > 0) return null; const e = Math.abs(this.curseur - this.milieu), n = e < this.zone * .35 ? 2 : e < this.zone ? 1 : 0; this.faites.push(n); this.pause = .7; return n; }
}
