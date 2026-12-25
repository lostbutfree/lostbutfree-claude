/* Lost in Sauce : les recettes sont écrites pour 1. Ici on les passe à 2, quantités et étapes. */
(function () {
  'use strict';
  function pluriel(mots) {
    var stop = false;
    return mots.split(' ').map(function (m) {
      if (m === 'à' || m === 'de') stop = true; // « cuillère à café » : seule la cuillère se met au pluriel
      return stop || !m || /[sx]$/.test(m) ? m : m + (/eau$/.test(m) ? 'x' : 's');
    }).join(' ');
  }
  function quantite(q) {
    var p = q.match(/^(.*?)(\s*\(.*\))?$/), t = p[1], par = (p[2] || '').replace(/\d+/g, function (n) { return n * 2; }), m;
    if (/ cube$/.test(t) && /^un demi/.test(t)) t = '1 cube';
    else if (t === 'un demi') t = '1';
    else if (t === 'un quart') t = 'un demi';
    else if (t === 'un tiers') t = 'deux tiers';
    else if ((m = t.match(/^(\d+) ou (\d+)(.*)$/))) t = m[1] * 2 + ' à ' + m[2] * 2 + m[3];
    else if ((m = t.match(/^(\d+) (g|ml)$/))) t = m[1] * 2 + ' ' + m[2];
    else if ((m = t.match(/^(\d+)(.*)$/))) t = m[1] * 2 + (m[1] === '1' ? pluriel(m[2]) : m[2]);
    else if ((m = t.match(/^une? (?!peu)(.*)$/))) t = '2 ' + pluriel(m[1]);
    return (t + par).replace('1000 g', '1 kg').replace('1000 ml', '1 litre');
  }
  // L'eau qui s'évapore ne double pas avec le plat : pour ce qui mijote, 1,85 fois suffit.
  function eau(ml, feu) { return Math.round(ml * (feu >= 10 ? 1.85 : 2) / 10) * 10; }
  function texte(t, feu) {
    return t.replace(/(\d+) ml d’eau/g, function (x, n) { n = eau(+n, feu); return (n === 1000 ? '1 litre' : n + ' mL') + ' d’eau'; })
      .replace(/(\d+) (ml|cuillères|œufs)/g, function (x, n, u) { return n * 2 + ' ' + u; }).replace(/ mL /g, ' ml ')
      .replace(/\bune cuillère\b/g, '2 cuillères').replace(/\b(bats|verse|casse) l’œuf/gi, '$1 les œufs').replace('l’œuf lavé', 'les œufs lavés').replace('brouille-le.', 'brouille-les.');
  }
  window.popotePourDeux = { quantite: quantite, texte: texte, eau: eau };
})();
