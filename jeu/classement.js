/* Le classement : le meilleur temps de chacun sur chaque route. Le lire ne demande rien ; y entrer demande un compte
   Lost but Free et un vrai « oui ». Le module du compte n'est chargé que quand on en a besoin. */
import { image } from './persos.js';
const $ = s => document.querySelector(s), LBFP = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
const lire = k => { try { return localStorage.getItem(LBFP + k); } catch (e) { return null; } };
const session = () => { try { return JSON.parse(lire('lif_session') || 'null'); } catch (e) { return null; } };
export const connecte = () => { const s = session(); return !!(s && s.emailVerified); };
const pseudo = () => (lire('pseudo') || '').trim().slice(0, 30);
export const inscrit = memo => memo.classement === true && !!pseudo();
export const temps = ms => { const d = Math.floor(ms / 100); return `${d / 600 | 0}:${String((d / 10 | 0) % 60).padStart(2, '0')},${d % 10}`; };
const deja = {}, script = src => deja[src] || (deja[src] = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = '../compte/' + src; s.onload = ok; s.onerror = () => { delete deja[src]; ko(new Error(src)); }; document.head.append(s); }));
const base = () => script('sync_firebase.js'), compte = async () => { for (const f of ['kv.js', 'crypto.js', 'sync_firebase.js', 'account.js']) await script(f); return LIFAccount.freshSession(); };

/* Envoie un temps s'il améliore celui qui est en ligne. Rend la place obtenue, ou 0 au-delà des 50 premiers. */
export async function publier(cle, ligne) {
  const s = await compte(); let l = await LIFSync.listScores(cle, 50); const moi = l.find(x => x.uid === s.uid) || ((await LIFSync.getDoc(s, `jeu/${cle}/scores/${s.uid}`)) || {}).data;
  if (!moi || ligne.t < moi.t || pseudo() !== moi.pseudo) { const d = moi && moi.t < ligne.t ? { t: moi.t, c: moi.c, l: moi.l, ch: moi.ch, perso: moi.perso } : ligne; await LIFSync.setScore(s, cle, { ...d, pseudo: pseudo(), at: Date.now() }); l = await LIFSync.listScores(cle, 50); }
  return l.findIndex(x => x.uid === s.uid) + 1;
}

/* Tout recommencer : on retire aussi ses temps et sa fiche du serveur */
export const effacerEnLigne = async () => LIFSync.deleteScores(await compte());

/* La clairière : une fiche par personne, sans numéro de place. Un « oui » à part, car on y montre autre chose que des temps. */
const CLAIRIERE = { id: 'clairiere', nom: 'Les clairières' }, FICHE = 'clairiere-1', CHAMPS = ['p', 'an', 'hi', 'c', 'fi', 'pe'], pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
export const visible = memo => memo.montrerClairiere === true && !!pseudo();
/* Le meilleur de ce qu'on a fait ne redescend jamais, même en recommençant une clairière */
export function maFiche(memo) {
  const c = memo.clairiere || {}, f = memo.fiche || (memo.fiche = {}), max = l => Math.max(0, ...l.map(x => Math.round(x) || 0)), v = { p: Math.min(20000, memo.annee || 0), an: c.an || 0, hi: c.h ? c.h.n : 0, c: (c.bande || []).length, fi: max(Object.values(memo.figures || {})), pe: max(Object.values(memo.poissons || {})) };
  f.p = Math.min(20000, f.p || 0); for (const k of CHAMPS) f[k] = Math.max(f[k] || 0, v[k]); return f;
}
export async function montrerMaFiche(memo) { const s = await compte(), f = maFiche(memo), d = ((await LIFSync.getDoc(s, `jeu/${FICHE}/scores/${s.uid}`)) || {}).data, l = {}; for (const k of CHAMPS) l[k] = Math.max(f[k], d ? d[k] || 0 : 0); await LIFSync.setScore(s, FICHE, { ...l, perso: memo.perso, pseudo: pseudo(), at: Date.now() }); }
function fiches(l, moi) {
  const e = (n, t, k = '') => { const x = document.createElement(n); x.textContent = t; if (k) x.className = k; return x; }, tete = (k, min) => l.filter(x => x[k] > min).sort((a, b) => b[k] - a[k])[0], h = document.createElement('li'); h.className = 'honneurs';
  for (const [k, min, t] of [['c', 0, x => `Plus grande bande : ${x.pseudo}, ${pl(x.c, 'copain')}`], ['an', 1, x => `Plus long séjour : ${x.pseudo}, ${x.an} années`], ['hi', 0, x => `Plus loin dans le carnet : ${x.pseudo}, ${pl(x.hi, 'page')}`], ['pe', 0, x => `Plus beau poisson : ${x.pseudo}, ${x.pe} cm`], ['fi', 0, x => `Plus belles figures : ${x.pseudo}, ${x.fi.toLocaleString('fr-FR')} points`]]) { const x = tete(k, min); if (x) h.append(e('span', t(x))); }
  return [...(h.children.length ? [h] : []), ...l.map(x => { const li = e('li', ''), im = new Image(), d = e('span', '', 'nom'); im.src = image(x.perso); im.alt = ''; li.className = 'fiche' + (x.uid === moi ? ' moi' : ''); d.append(e('b', x.pseudo), e('small', `${pl(x.c, 'copain')} · ${pl(x.an, 'année')} · ${pl(x.hi, 'page')} du carnet`)); li.append(im, d, e('span', `${x.p.toLocaleString('fr-FR')} points`, 'temps')); return li; })];
}

let tour = 0;
export function ouvrir(LISTE, id, memo, garder) {
  const boite = $('#classement'), avant = document.activeElement, cle = p => `${p.id}-${p.edition}`, TOUT = [...LISTE, CLAIRIERE], chez = () => id === 'clairiere'; boite.hidden = false;
  const dire = t => { $('#c-etat').textContent = t; }, fermer = () => { boite.hidden = true; removeEventListener('keydown', touche, true); if (avant && avant.focus) avant.focus({ preventScroll: true }); };
  const touche = e => { if (e.key === 'Escape') { e.stopPropagation(); fermer(); } };
  function boutons() { const oui = (chez() ? visible : inscrit)(memo) && connecte(); $('#c-titre').textContent = chez() ? 'Les clairières' : 'Classement'; $('#c-regle').textContent = chez() ? 'Une fiche par joueur, pour voir comment vivent les autres. Ta fiche montre ton pseudo, ton cycliste, tes copains, tes années, tes pages, tes points, ta plus grosse prise et tes meilleures figures.' : 'Temps de course, plus 10 secondes par copain oublié.'; $('#c-retirer').textContent = chez() ? 'Retirer ma fiche' : 'Me retirer du classement'; $('#c-entrer').hidden = oui; $('#c-retirer').hidden = !oui; $('#c-entrer').textContent = !connecte() ? 'Se connecter pour y entrer' : !pseudo() ? 'Choisir un pseudo dans Mon espace' : chez() ? 'Montrer ma clairière' : 'Entrer au classement'; }
  async function montrer(p) {
    const n = ++tour; id = p.id; boutons(); $('#c-routes').replaceChildren(...TOUT.map(q => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', q.id === p.id); b.textContent = q.nom; b.onclick = () => montrer(q); return b; }));
    $('#c-liste').replaceChildren(); dire('Un instant…'); let l; try { await base(); l = await (chez() ? LIFSync.listScores(FICHE, 50, 'p') : LIFSync.listScores(cle(p), 50)); } catch (e) { if (n === tour) dire(e.code === 'PERMISSION_DENIED' ? 'Le classement n’est pas encore ouvert.' : 'Le classement ne répond pas pour l’instant.'); return; } if (n !== tour) return;
    const moi = (session() || {}).uid; if (p.id === 'clairiere') { dire(l.length ? '' : 'Aucune clairière pour l’instant. La tienne sera la première !'); $('#c-liste').replaceChildren(...fiches(l, moi)); return; } dire(l.length ? '' : 'Personne encore sur cette route. La première place est libre !');
    $('#c-liste').replaceChildren(...l.map((x, i) => { const li = document.createElement('li'), im = new Image(), c = (k, t) => { const e = document.createElement('span'); e.className = k; e.textContent = t; return e; }; im.src = image(x.perso); im.alt = ''; if (x.uid === moi) li.className = 'moi'; li.append(c('place', i + 1), im, c('nom', x.pseudo), c('detail', `${x.c} copain${x.c > 1 ? 's' : ''}`), c('temps', temps(x.t))); return li; }));
  }
  $('#c-entrer').onclick = async () => {
    if (!connecte() || !pseudo()) { location.href = '../espace/'; return; }
    if (chez()) { dire('On envoie ta fiche…'); try { memo.montrerClairiere = true; await montrerMaFiche(memo); garder(); await montrer(CLAIRIERE); } catch (e) { memo.montrerClairiere = false; garder(); boutons(); dire(e.code === 'PERMISSION_DENIED' ? 'Les clairières ne sont pas encore ouvertes.' : 'L’envoi n’a pas marché, réessaie dans un moment.'); } return; }
    memo.classement = true; garder(); boutons(); dire('On envoie tes meilleurs temps…'); const s = memo.scores || {}; let n = 0;
    try { for (const p of LISTE) if (s[cle(p)]) { await publier(cle(p), s[cle(p)]); n++; } await montrer(LISTE.find(p => p.id === id)); if (!n) dire('C’est fait : ton prochain temps s’affichera ici.'); } catch (e) { dire('L’envoi n’a pas marché. Tes temps partiront à la prochaine arrivée.'); }
  };
  $('#c-retirer').onclick = async () => { if (chez()) { dire('On retire ta fiche…'); try { await LIFSync.deleteScores(await compte(), [FICHE]); memo.montrerClairiere = false; garder(); await montrer(CLAIRIERE); } catch (e) { dire('Impossible de la retirer pour l’instant, réessaie dans un moment.'); } return; } dire('On efface tes temps…'); try { const s = await compte(); await LIFSync.deleteScores(s, LISTE.map(cle)); memo.classement = false; garder(); boutons(); await montrer(LISTE.find(p => p.id === id)); } catch (e) { dire('Impossible de les effacer pour l’instant, réessaie dans un moment.'); } };
  $('#c-fermer').onclick = fermer; addEventListener('keydown', touche, true); montrer(TOUT.find(p => p.id === id)); $('#c-fermer').focus();
}
