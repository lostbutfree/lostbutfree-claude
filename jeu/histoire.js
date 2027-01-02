/* Le fil rouge de la clairière : un carnet trouvé sous une souche, dont il manque des pages.
   Chaque chapitre a trois objectifs, reliés à ce qu'on fait déjà ; les remplir rend une page. Après la dernière, le carnet continue, sans fin.
   Ici, seulement l'histoire et ses règles ; clairiere.js l'affiche, essais/clairiere.mjs vérifie que tout est faisable. */
import * as G from './gestion.js';
const LIEU = { foret: 'la forêt du hibou', cote: 'la côte aux genêts', col: 'le col de la lune' };
/* Ce qu'on sait mesurer. Un objectif, c'est [texte, mesure, but]. Une fois atteint, il le reste. */
const MESURES = {
  plants: c => c.parcelles.filter(q => q.p).length, sec: c => c.sec, chaleur: c => Math.floor(G.chaleur(c)), conserves: c => c.conserves, bande: c => c.bande.length, bat: c => c.bat.length, outils: c => c.outils.length, foret: c => c.foret,
  terre: c => c.parcelles.reduce((n, q) => n + q.sol, 0), pois: c => +c.parcelles.some(q => q.avant === 'pois' || q.sol >= 3), aguerri: c => c.bande.filter(b => b.xp >= G.AGUERRI).length, troc: c => c.trocs || 0, moral: c => c.bande.length >= 3 ? c.bande.filter(b => b.moral >= 4).length : 0,
  servis: c => c.servis, prises: c => c.prises, ventes: c => c.ventes, voyages: c => c.voyages,
  amel: c => G.ameliorees(c), cabane: c => +G.a(c, 'cabane'), atelier: c => +G.a(c, 'atelier'), dortoir: c => +G.a(c, 'dortoir'), hiver: c => +(c.fini && c.bande.length >= 3), hiver6: c => +(c.fini && c.bande.length >= 6)
};
const mesure = (c, k) => k.startsWith('route-') ? ((c.routes || {})[k.slice(6)] || 0) - (c.h.base[k.slice(6)] || 0) : MESURES[k](c);
const page = r => [`Retrouver une page : ${LIEU[r]}, avant la nuit`, 'route-' + r, 1];

export const DEBUT = { titre: 'Le carnet', page: ['En poussant une souche pour faire du feu, tu trouves un carnet. La couverture a pris la pluie, la moitié des pages manquent.', '« Si tu lis ceci, c’est que tu as vu la même chose que moi : de l’eau, du bois, un sol plat. Reste donc un peu. »'], dit: ['aidan', 'Je l’ai toujours vu là. Je ne l’ai pas ouvert. Il n’était pas à moi.'] };
export const CHAPITRES = [
  { titre: 'S’installer', but: 'Le carnet commence par des conseils. Autant les suivre.', objectifs: [['Avoir quatre parcelles plantées', 'plants', 4], ['Mettre 12 bois sec de côté', 'sec', 12], ['Ramener un premier copain', 'bande', 1]], don: { graines: 4, pierre: 2 },
    page: ['« Première semaine. J’ai brûlé du bois vert, j’ai eu de la fumée et pas de chaleur. Le lendemain, quelqu’un s’est arrêté. On a partagé la soupe. Il est resté. »'], dit: ['niamh', 'De la fumée et pas de chaleur : Tito fait ça très bien aussi. Évidemment, lui, il appelle ça une ambiance.'] },
  { titre: 'Un toit', but: 'Une page parle d’une cabane, et d’une autre page que le vent a emportée.', objectifs: [['Construire la cabane', 'cabane', 1], ['Rendre une parcelle riche, avec des pois ou du compost', 'pois', 1], page('foret')], don: { conserves: 5, graines: 3 },
    page: ['« La terre s’est fatiguée avant moi. Une vieille dame, de passage, m’a montré les pois. “Rends-lui ce que tu lui prends”, elle a dit. Elle a laissé son nom sur la poutre. »', 'Tu regardes la poutre de ta cabane. Il y a de la place pour des noms.'], dit: ['aidan', 'Des pois. C’est tout simple. C’est pour ça que personne n’y pense.'] },
  { titre: 'La bande', but: 'Plus loin, l’écriture dit « nous ».', objectifs: [['Être quatre copains à la clairière', 'bande', 4], ['Servir cinq bons repas chauds', 'servis', 5], page('cote')], don: { sec: 10, pierre: 3 },
    page: ['« Nous sommes cinq maintenant. Chacun a trouvé ce qu’il sait faire. Moi, je ne sais rien faire de spécial. Ils disent que c’est moi qui allume le feu le soir, et que ça compte. »'], dit: ['niamh', 'Moi non plus je ne sais rien faire de spécial. (Je plaisante. Je sais tout faire, c’est juste que personne ne demande.)'] },
  { titre: 'Le grand froid', but: 'L’encre pâlit. Il parle d’un hiver, et de ceux qu’il fallait garder au chaud.', objectifs: [['Avoir 30 conserves en réserve', 'conserves', 30], ['Avoir de quoi brûler 50 bois sec', 'chaleur', 50], ['Passer l’hiver avec au moins trois copains', 'hiver', 1]], don: { graines: 6, pierre: 6 },
    page: ['« Septième nuit de neige. Il reste peu de bois. Personne n’est parti. J’ai compris que je n’avais pas construit une cabane, mais une raison de rester. »', 'En bas de la page, l’écriture change. C’est quelqu’un d’autre.'], dit: ['aidan', 'Deux écritures. Je m’en doutais un peu.'] },
  { titre: 'Ceux d’avant', but: 'Le carnet a eu plusieurs mains. La dernière page connue serait au col.', objectifs: [page('col'), ['Gagner 50 sous au marché', 'ventes', 50], ['Laisser respirer la forêt : 34 bois debout', 'foret', 34]], don: { conserves: 10, sec: 10 },
    page: ['« Je repars demain. J’ai rangé le bois, nourri la terre, laissé de la forêt pour les suivants. Je remets le carnet sous la souche. Je ne sais pas qui l’avait mis là avant moi. »', 'En dessous, des noms. Beaucoup. Le premier est trop vieux pour être lu.'], dit: ['niamh', 'Donc ils sont tous passés par ici, et aucun n’a fait la vaisselle. Je note. (Il y a une petite elfe dessinée dans la marge. Ce n’est pas moi. Enfin, presque.)'] },
  { titre: 'Ta page', but: 'Il reste une feuille, blanche. Avant d’écrire, il faut avoir quelque chose à raconter.', objectifs: [['Réunir huit copains', 'bande', 8], ['Avoir cinq copains au moral haut', 'moral', 5], ['Passer l’hiver avec au moins six copains', 'hiver6', 1]], don: { graines: 8, pierre: 8, conserves: 8 },
    page: ['Tu écris la tienne. Le bois, la terre, la bande, l’hiver. Puis tu regardes la route, et le vélo contre l’arbre.', '« Si tu lis ceci, reste donc un peu. Et si tu repars, laisse du bois. »'], dit: ['aidan', 'Tu peux remettre le carnet sous la souche. Ou continuer. Il y a toujours eu des pages blanches, à la fin.'] }
];
/* Après l'histoire : trois objectifs tirés selon où on en est, toujours un peu plus loin. Le même numéro donne toujours la même page. */
function suite(c, n) {
  const r = ['foret', 'cote', 'col'], m = (k, plus, max) => Math.min(max, Math.ceil((MESURES[k](c) + plus) / 5) * 5), reserves = [['Avoir {} conserves en réserve', 'conserves', m('conserves', 12, 200)], ['Avoir de quoi brûler {} bois sec', 'chaleur', m('chaleur', 20, 250)]], monde = [['Nourrir la terre : {} points de richesse sur 32', 'terre', Math.min(30, 20 + n)], ['Laisser {} bois debout dans la forêt', 'foret', Math.min(64, 42 + n * 2)], ['Avoir {} copains au moral haut', 'moral', Math.min(9, 5 + (n >> 2))], ['Avoir {} copains aguerris à leur poste', 'aguerri', Math.min(9, 4 + (n >> 1))], ['Avoir {} améliorations au camp', 'amel', Math.min(18, MESURES.amel(c) + 2)]];
  const t = ([a, k, b]) => [a.replace('{}', b), k, b]; return [t(reserves[n % 2]), t(monde[n % 5]), n % 3 === 2 ? [['Faire trois échanges avec Aidan', 'troc', (c.trocs || 0) + 3], ['Gagner encore 120 sous au marché', 'ventes', c.ventes + 120], ['Attraper douze poissons de plus', 'prises', c.prises + 12], ['Revenir d’un grand voyage', 'voyages', c.voyages + 1]][(n / 3 | 0) % 4] : page(r[n % 3])];
}
const MARGES = ['« Il a plu trois jours. Nous avons appris un jeu de cartes, et à tricher. »', '« Le hibou compte les étoiles. Il recommence chaque soir, il dit qu’il en manque une. »', '« J’ai planté un arbre. Je ne le verrai pas grand. C’est bien aussi. »', '« Quelqu’un est passé sans s’arrêter. Il a fait signe. J’ai fait signe. »', '« La soupe était ratée. Nous l’avons finie quand même. »', '« J’ai réparé une chambre à air avec un bout de la précédente. »', '« Ce matin, personne n’a parlé avant le café. Une belle matinée. »'];

const neuf = c => ({ ...(c.routes || {}) });
export function ouvrir(c) { if (!c.h) c.h = { n: 0, faits: [false, false, false], base: neuf(c), buts: null, lire: -1, lues: 0 }; return c.h; }      // lire : page à montrer, -1 = le début, null = rien
export const valide = h => !h || h.n >= 0 && Array.isArray(h.faits) && h.faits.length === 3 && !!h.base && (h.n < CHAPITRES.length || Array.isArray(h.buts) && h.buts.length === 3 && h.buts.every(b => b[1].startsWith('route-') || MESURES[b[1]]));
export const chapitre = c => { const n = ouvrir(c).n; return CHAPITRES[n] || { titre: `Page blanche ${n - CHAPITRES.length + 1}`, but: 'L’histoire est la tienne, maintenant.', objectifs: c.h.buts, don: { graines: 3, pierre: 3, conserves: 3 } }; };
export const objectifs = c => chapitre(c).objectifs.map(([texte, k, but], i) => ({ texte, but, n: c.h.faits[i] ? but : Math.max(0, Math.min(but, mesure(c, k))), fait: c.h.faits[i] }));
export const laPage = n => n < 0 ? DEBUT : CHAPITRES[n] || { titre: `Page blanche ${n - CHAPITRES.length + 1}`, page: [MARGES[(n - CHAPITRES.length) % MARGES.length]], dit: null };
/* À appeler après chaque action. Rend les objectifs qui viennent d'être atteints, et le chapitre s'il est fini. */
export function suivre(c) {
  const h = ouvrir(c), C = chapitre(c), atteints = []; C.objectifs.forEach(([t, k, but], i) => { if (!h.faits[i] && mesure(c, k) >= but) { h.faits[i] = true; atteints.push(t); } });
  if (!h.faits.every(Boolean) || h.lire !== null) return { atteints, fini: false };
  for (const k of Object.keys(C.don)) c[k] += C.don[k]; h.lire = h.n; h.n++; h.faits = [false, false, false]; h.base = neuf(c); h.buts = h.n >= CHAPITRES.length ? suite(c, h.n - CHAPITRES.length) : null; return { atteints, fini: true };
}
export const lue = c => { c.h.lues = Math.max(c.h.lues, c.h.n); c.h.lire = null; };
