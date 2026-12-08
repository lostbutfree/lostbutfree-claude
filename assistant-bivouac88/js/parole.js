// parole.js — Niamh parle : le texte s'écrit dans la bulle au rythme
// de sa bouche.
//
// ecrire(element, texte) affiche le texte lettre après lettre et, à chaque
// son, envoie la bonne forme de bouche au personnage
// (window.characterBouche, dans character.js) : « a », « i », « ou », « é »,
// « o », ou bouche fermée sur m/b/p et sur les espaces. Les virgules et les
// points font une vraie pause.
//
// La place du texte complet est réservée dès le départ (la suite est
// transparente) : la bulle ne grandit pas pendant qu'elle écrit, donc elle
// ne saute pas. Un clic sur la bulle affiche tout de suite la fin.
// Si le visiteur a demandé moins d'animations, le texte s'affiche d'un coup.

const PAUSES = { ',': 200, ';': 260, ':': 260, '.': 380, '!': 380, '?': 380, '…': 520, '\n': 300 };
const MS_LETTRE = 30;
const MS_ESPACE = 22;

// Sons du français, du plus long au plus court : « eau » avant « au »…
const SONS = [
  ['qu', undefined], ['eau', 'oh'], ['oui', 'ou'], ['ou', 'ou'], ['où', 'ou'], ['au', 'oh'], ['oi', 'aa'],
  ['ai', 'ee'], ['ei', 'ee'], ['an', 'aa'], ['en', 'aa'], ['on', 'oh'], ['in', 'ee'], ['un', 'ee'],
];
const VOYELLE = {
  a: 'aa', à: 'aa', â: 'aa',
  e: 'ee', é: 'ee', è: 'ee', ê: 'ee', ë: 'ee',
  i: 'ih', î: 'ih', ï: 'ih', y: 'ih',
  o: 'oh', ô: 'oh',
  u: 'ou', ù: 'ou', û: 'ou', ü: 'ou',
};
const LEVRES_FERMEES = new Set(['m', 'b', 'p']);

function moinsDAnimations() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {
    return false;
  }
}

// Découpe le texte en morceaux { texte, bouche, ms } : un morceau = une
// lettre, ou un son de plusieurs lettres (« ou », « eau »…).
export function decouper(texte) {
  const morceaux = [];
  const bas = texte.toLowerCase();
  let i = 0;
  while (i < texte.length) {
    const c = bas[i];
    const son = SONS.find(([s]) => bas.startsWith(s, i));
    if (son) {
      morceaux.push({ texte: texte.slice(i, i + son[0].length), bouche: son[1], ms: MS_LETTRE * (son[0].length * 0.8) });
      i += son[0].length;
      continue;
    }
    let bouche;
    let ms = MS_LETTRE;
    if (VOYELLE[c]) bouche = VOYELLE[c];
    else if (LEVRES_FERMEES.has(c)) bouche = null;
    else if (PAUSES[c] !== undefined) { bouche = null; ms = PAUSES[c]; }
    else if (/\s/.test(c)) { bouche = null; ms = MS_ESPACE; }
    else bouche = undefined; // autre consonne : la bouche garde sa forme
    // « e » muet en fin de mot (« porte »), mais pas dans « je », « le », « que »
    if (c === 'e' && !/[a-zà-ÿ]/i.test(bas[i + 1] || '')) {
      const debut = bas.slice(0, i).search(/[a-zà-ÿ]*$/i);
      if (i - debut > 2) bouche = undefined;
    }
    // les trois points comptent pour une seule pause
    if (c === '.' && bas.startsWith('...', i)) {
      morceaux.push({ texte: '...', bouche: null, ms: PAUSES['…'] });
      i += 3;
      continue;
    }
    morceaux.push({ texte: texte[i], bouche, ms });
    i += 1;
  }
  return morceaux;
}

const enCours = new WeakMap();

// Écrit le texte dans l'élément. Renvoie { finir } ; onFin est appelé quand
// tout est affiché (y compris après un clic qui accélère).
export function ecrire(element, texte, { onFin } = {}) {
  arreter(element);
  texte = String(texte ?? '');
  const bouche = (forme) => {
    if (typeof window.characterBouche === 'function') window.characterBouche(forme);
  };

  if (!texte || moinsDAnimations()) {
    element.textContent = texte;
    if (typeof window.characterParler === 'function') window.characterParler(texte);
    onFin?.();
    return { finir() {} };
  }

  const dit = document.createElement('span');
  const reste = document.createElement('span');
  reste.className = 'b88-parole-reste';
  reste.style.opacity = '0';
  reste.textContent = texte;
  element.replaceChildren(dit, reste);

  const morceaux = decouper(texte);
  let n = 0;
  let affiche = 0;
  let minuteur = 0;
  let fini = false;

  function finir() {
    if (fini) return;
    fini = true;
    clearTimeout(minuteur);
    element.removeEventListener('click', finir);
    enCours.delete(element);
    element.textContent = texte;
    bouche(null);
    onFin?.();
  }

  function suivant() {
    if (n >= morceaux.length) return finir();
    const m = morceaux[n++];
    affiche += m.texte.length;
    dit.textContent = texte.slice(0, affiche);
    reste.textContent = texte.slice(affiche);
    if (m.bouche !== undefined) bouche(m.bouche);
    else bouche('garde');
    minuteur = setTimeout(suivant, m.ms);
  }

  element.addEventListener('click', finir);
  enCours.set(element, { finir, couper() { fini = true; clearTimeout(minuteur); bouche(null); } });
  suivant();
  return { finir };
}

// Coupe l'écriture en cours (bulle fermée) sans rien afficher de plus.
export function arreter(element) {
  const e = enCours.get(element);
  if (!e) return;
  enCours.delete(element);
  e.couper();
}
