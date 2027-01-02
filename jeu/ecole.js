/* Le terrain d'essai : six modules, une touche ou une figure à la fois, puis le bike park. Rien n'est chronométré, rien n'est classé.
   La piste est dans parcours.js (TERRAIN), la physique est exactement celle des courses. */
export const LECONS = [
  { id: 'rouler', nom: 'Rouler', touche: 'Flèche droite pour pédaler, flèche gauche pour freiner', doigt: 'Garde Pédaler, puis Frein pour ralentir', pour: 'La barre de souffle baisse quand tu pédales et remonte quand tu lâches', bien: 'Voilà. Tito a mis trois semaines à trouver la bonne pédale.', ok: (n, x, v) => v.vx > 6 },
  { id: 'sauter', nom: 'Sauter', touche: 'Espace juste avant le tronc', doigt: 'Appuie sur Saut juste avant le tronc', pour: 'Rouler dessus passe aussi, mais ça casse la vitesse', bien: 'Propre. Moi je passe entre les troncs, mais je suis petite.', ok: n => n === 'saut' },
  { id: 'roue', nom: 'Roue levée', touche: 'Flèche du bas par petits appuis : garde la jauge dans le vert 1,5 s', doigt: 'Petits appuis sur Roue : garde la jauge dans le vert 1,5 s', pour: 'Roue levée, ton souffle revient. À l’orange, lâche, sinon tu bascules', bien: 'Une roue sur deux. Tito appelle ça économiser les pneus.', ok: (n, x, v) => v.cabre >= 1.5 },
  { id: 'tremplin', nom: 'Tremplin', touche: 'Espace tout au bout de la rampe', doigt: 'Saut tout au bout de la rampe', pour: 'Le saut s’ajoute à l’élan de la rampe : c’est là qu’on va le plus haut', bien: 'Et ça retombe sur ses roues. J’ai vu Tito retomber sur le reste.', ok: n => n === 'vol' },
  { id: 'salto', nom: 'Salto', touche: 'Saute au bout de la rampe, lâche tout, puis garde la flèche droite. Lâche quand le tour est fait', doigt: 'Saute au bout de la rampe, puis appuie sur Salto', pour: 'Un salto remplit tout ton souffle. Plus tu voles longtemps, plus tu peux en enchaîner', bien: 'Un tour complet ! J’ai fermé les yeux, raconte.', ok: n => n === 'salto' },
  { id: 'boucle', nom: 'Looping', touche: 'Pédale à fond dans la descente, et Maj pour le boost', doigt: 'Pédale à fond dans la descente, et appuie sur Boost', pour: 'Dans une course, le boost se gagne en ramassant des lucioles', bien: 'La tête en bas, et le sourire à l’endroit.', ok: n => n === 'boucle' }
];
/* Le bike park : on sait déjà tout faire, alors on fait n'importe quoi. Les six réussis donnent un vélo (exploits.js) */
export const DEFIS = [
  { id: 'double', nom: 'Double salto', touche: 'La rampe te lance : garde la flèche droite, lâche après deux tours', doigt: 'La rampe te lance : garde Salto, lâche après deux tours', pour: 'Plus tu lâches près du sol, plus c’est beau. Ou pas', bien: 'Deux tours ! Tito compte encore sur ses doigts.', ok: (n, x) => n === 'tour' && x >= 2 },
  { id: 'chapeaux', nom: 'Trampoline', touche: 'Espace juste en touchant un chapeau', doigt: 'Saut juste en touchant un chapeau', pour: 'Au bon moment, le champignon t’envoie deux fois plus haut', bien: 'Parfait. Le champignon n’a rien senti. Enfin, il ne se plaint pas.', ok: (n, x) => n === 'rebond' && !!x },
  { id: 'canon', nom: 'Salto de canon', touche: 'Entre dans le tube, et fais un salto en sortant', doigt: 'Entre dans le tube, et fais un salto en sortant', pour: 'Le canon fait tout le travail. Toi, tu tournes', bien: 'Un salto, sorti d’un canon. J’ai enfin quelque chose à raconter.', ok: n => n === 'salto' },
  { id: 'triple', nom: 'Triple salto', touche: 'Garde la flèche droite, et compte jusqu’à trois', doigt: 'Garde Salto, et compte jusqu’à trois', pour: 'Tu voles plus de deux secondes : il y a le temps, même pour saluer', bien: 'Trois. Tito vient de poser son sandwich.', ok: (n, x) => n === 'tour' && x >= 3 },
  { id: 'anneaux', nom: 'Trois anneaux', touche: 'Pédale, et passe les trois loopings', doigt: 'Pédale, et passe les trois loopings', pour: 'Le dernier monte à 22 mètres. Ne regarde pas en bas, c’est en haut', bien: 'Trois fois la tête en bas. Tes idées doivent être bien mélangées.', ok: (n, x, v) => n === 'boucle' && (v.anneaux = (v.anneaux || 0) + 1) >= 3 },
  { id: 'folie', nom: 'La grande folie', touche: 'Descends tout droit, puis quatre tours avant de toucher le sol', doigt: 'Descends tout droit, puis quatre tours avant de toucher le sol', pour: 'Quarante-quatre mètres de descente, et la plus grosse rampe du jeu', bien: 'Quatre tours… Je retire ce que j’ai dit sur toi. Une partie.', ok: (n, x) => n === 'tour' && x >= 4 }
];
export const MODULES = [...LECONS, ...DEFIS], bases = su => LECONS.filter(l => su.includes(l.id)).length, parc = su => DEFIS.filter(l => su.includes(l.id)).length;
export class Ecole {
  constructor(parcours, su = []) { this.z = parcours.zones; this.su = su; this.ici = 0; }
  /* Le module où l'on roule en ce moment */
  ou(x) { let i = 0; this.z.forEach((z, k) => { if (x >= z.x - .5) i = k; }); return i; }
  /* Rend la leçon qui vient d'être réussie pour la première fois, ou rien. fait : réussie pendant ce passage */
  avancer(velo, evt) {
    const i = this.ou(velo.x); this.change = i !== this.ici; this.ici = i; const L = MODULES[i]; if (this.change) { this.fait = false; velo.anneaux = 0; } if (velo.boosts < 1 && velo.turbo <= 0) velo.boosts = 1; if (velo.tombe || this.fait || !(evt.length ? evt : [['']]).some(([n, x]) => L.ok(n, x, velo))) return null;
    this.fait = true; if (this.su.includes(L.id)) return null; this.su.push(L.id); return L;
  }
  aller(velo, i) { const x = this.z[i].x + 1; velo.sur = [x]; velo.poser(x); velo.souffle = 100; velo.vide = false; velo.arrive = false; velo.mouille = false; velo.turbo = 0; velo.boosts = 1; this.ici = i; this.fait = false; }
}
