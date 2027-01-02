/* Le terrain d'essai : six modules, une touche ou une figure à la fois. Rien n'est chronométré, rien n'est classé.
   La piste est dans parcours.js (TERRAIN), la physique est exactement celle des courses. */
export const LECONS = [
  { id: 'rouler', nom: 'Rouler', touche: 'Flèche droite pour pédaler, flèche gauche pour freiner', doigt: 'Garde Pédaler, puis Frein pour ralentir', pour: 'La barre de souffle baisse quand tu pédales et remonte quand tu lâches', bien: 'Voilà. Tito a mis trois semaines à trouver la bonne pédale.', ok: (n, x, v) => v.vx > 6 },
  { id: 'sauter', nom: 'Sauter', touche: 'Espace juste avant le tronc', doigt: 'Appuie sur Saut juste avant le tronc', pour: 'Rouler dessus passe aussi, mais ça casse la vitesse', bien: 'Propre. Moi je passe entre les troncs, mais je suis petite.', ok: n => n === 'saut' },
  { id: 'roue', nom: 'Roue levée', touche: 'Flèche du bas par petits appuis : garde la jauge dans le vert 1,5 s', doigt: 'Petits appuis sur Roue : garde la jauge dans le vert 1,5 s', pour: 'Roue levée, ton souffle revient. À l’orange, lâche, sinon tu bascules', bien: 'Une roue sur deux. Tito appelle ça économiser les pneus.', ok: (n, x, v) => v.cabre >= 1.5 },
  { id: 'tremplin', nom: 'Tremplin', touche: 'Espace tout au bout de la rampe', doigt: 'Saut tout au bout de la rampe', pour: 'Le saut s’ajoute à l’élan de la rampe : c’est là qu’on va le plus haut', bien: 'Et ça retombe sur ses roues. J’ai vu Tito retomber sur le reste.', ok: n => n === 'vol' },
  { id: 'salto', nom: 'Salto', touche: 'Saute au bout de la rampe, lâche tout, puis garde la flèche droite. Lâche quand le tour est fait', doigt: 'Saute au bout de la rampe, lâche Pédaler, puis garde-le. Lâche quand le tour est fait', pour: 'En l’air, droite penche en arrière, gauche en avant. Un salto remplit tout ton souffle', bien: 'Un tour complet ! J’ai fermé les yeux, raconte.', ok: n => n === 'salto' },
  { id: 'boucle', nom: 'Looping', touche: 'Pédale à fond dans la descente, et Maj pour le boost', doigt: 'Pédale à fond dans la descente, et appuie sur Boost', pour: 'Dans une course, le boost se gagne en ramassant des lucioles', bien: 'La tête en bas, et le sourire à l’endroit.', ok: n => n === 'boucle' }
];
export class Ecole {
  constructor(parcours, su = []) { this.z = parcours.zones; this.su = su; this.ici = 0; }
  /* Le module où l'on roule en ce moment */
  ou(x) { let i = 0; this.z.forEach((z, k) => { if (x >= z.x - .5) i = k; }); return i; }
  /* Rend la leçon qui vient d'être réussie pour la première fois, ou rien. fait : réussie pendant ce passage */
  avancer(velo, evt) {
    const i = this.ou(velo.x); this.change = i !== this.ici; this.ici = i; const L = LECONS[i]; if (this.change) this.fait = false; if (velo.boosts < 1 && velo.turbo <= 0) velo.boosts = 1; if (velo.tombe || this.fait || !(evt.length ? evt : [['']]).some(([n, x]) => L.ok(n, x, velo))) return null;
    this.fait = true; if (this.su.includes(L.id)) return null; this.su.push(L.id); return L;
  }
  aller(velo, i) { const x = this.z[i].x + 1; velo.sur = [x]; velo.poser(x); velo.souffle = 100; velo.vide = false; velo.arrive = false; velo.mouille = false; velo.turbo = 0; velo.boosts = 1; this.ici = i; this.fait = false; }
}
