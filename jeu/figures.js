/* Les figures : chacune rapporte des points, et les enchaîner multiplie la mise. */
export const DELAI = 4;
export class Figures {
  constructor() { this.total = 0; this.suite = 0; this.reste = 0; this.meilleure = 0; }
  noter(nom, pts) { this.suite = this.reste > 0 ? Math.min(5, this.suite + 1) : 1; this.reste = DELAI; const p = Math.round(pts / 10) * 10 * this.suite; this.total += p; this.meilleure = Math.max(this.meilleure, this.suite); return `${nom} +${p}${this.suite > 1 ? ` (×${this.suite})` : ''}`; }
  avancer(dt) { if (this.reste > 0) this.reste -= dt; }
  chute() { this.reste = 0; this.suite = 0; }
}
/* Ce que vaut un événement de physique.js : [nom, points] ou rien */
export function valeur(n, x) {
  if (n === 'salto') { const t = Math.max(1, Math.round(Math.abs(x) / 6.28)); return [`${t > 2 ? 'Triple salto' : t > 1 ? 'Double salto' : 'Salto'} ${x > 0 ? 'arrière' : 'avant'}`, t > 2 ? 2000 : t > 1 ? 1100 : 400]; }
  if (n === 'boucle') return ['Looping', 200];
  if (n === 'vol' && x >= .9) return [`Vol de ${x.toFixed(1).replace('.', ',')} s`, 100 * x];
  if (n === 'wheeling' && x >= 1) return [`Wheeling de ${x.toFixed(1).replace('.', ',')} s`, 60 * x];
  return null;
}
