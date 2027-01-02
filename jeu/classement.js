/* Le classement : le meilleur temps de chacun sur chaque route. Chaque temps y part tout seul, avec ou sans compte,
   sous un nom qu'on peut changer ; « Me retirer » arrête tout et efface (memo.classement === false). Le module du compte n'est chargé que quand on en a besoin. */
import { image } from './persos.js';
import { CHAPITRES } from './courses.js';
import { hebdo } from './jour.js';
const $ = s => document.querySelector(s), LBFP = /^\/lostbutfree-claude\//.test(location.pathname) ? 'lbf-test:' : 'lbf:';
const lire = k => { try { return localStorage.getItem(LBFP + k); } catch (e) { return null; } };
const session = () => { try { return JSON.parse(lire('lif_session') || 'null'); } catch (e) { return null; } };
export const connecte = () => { const s = session(); return !!(s && s.emailVerified); };
const pseudo = () => (lire('pseudo') || '').trim().slice(0, 30);
/* Sans compte, un nom suffit : memo.nom, et une identité anonyme gardée dans ce navigateur (INVITE) */
export const nomPropre = t => String(t || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
const nomDe = memo => connecte() && pseudo() || memo.nom;
export const inscrit = memo => memo.classement === true && !!nomDe(memo);
/* Comme sur les bornes d'arcade : « ??? » tant qu'on n'a pas écrit son nom */
export const INCONNU = '???', dePassage = memo => nomDe(memo) === INCONNU;
/* Sur un banc d'essai (localhost, ?essai), rien ne part jamais dans le vrai classement */
const BANC = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /[?&]essai/.test(location.search);
export function entrer(memo) { if (memo.classement === false || BANC && !globalThis.LIF_FIREBASE_EMULATOR) return false; memo.classement = true; if (!nomDe(memo)) memo.nom = INCONNU; return true; }
export const temps = ms => { const d = Math.floor(ms / 100); return `${d / 600 | 0}:${String((d / 10 | 0) % 60).padStart(2, '0')},${d % 10}`; };
const deja = {}, script = src => deja[src] || (deja[src] = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = '../compte/' + src; s.onload = ok; s.onerror = () => { delete deja[src]; ko(new Error(src)); }; document.head.append(s); }));
const base = () => script('sync_firebase.js'), compte = async () => { for (const f of ['kv.js', 'crypto.js', 'sync_firebase.js', 'account.js']) await script(f); return LIFAccount.freshSession(); };
const INVITE = LBFP + 'jeu_invite', lireInvite = () => { try { return JSON.parse(localStorage.getItem(INVITE) || 'null'); } catch (e) { return null; } }, poserInvite = s => { try { s ? localStorage.setItem(INVITE, JSON.stringify(s)) : localStorage.removeItem(INVITE); } catch (e) { /* stockage refusé */ } };
async function invite() { await base(); const a = lireInvite(); let s = null; if (a) try { s = await LIFSync.fresh(a); } catch (e) { if (!['USER_NOT_FOUND', 'TOKEN_EXPIRED', 'INVALID_REFRESH_TOKEN', 'USER_DISABLED'].includes(e.code)) throw e; } if (!s) s = await LIFSync.signUpAnonyme(); if (s !== a) poserInvite(s); return s; }
/* Un compte vient d'être ouvert : la ligne sans compte laisse sa place, pour ne pas être deux fois au classement */
async function quitterInvite() { const a = lireInvite(); if (!a) return; await base(); const s = await LIFSync.fresh(a); await LIFSync.deleteScores(s); await LIFSync.deleteAccount(s); poserInvite(null); }
const moiMeme = () => (connecte() ? session() : lireInvite() || {}).uid;

/* Envoie un temps s'il améliore celui qui est en ligne. Rend la place obtenue, ou 0 au-delà des 50 premiers. */
export async function publier(cle, ligne, memo) {
  const la = connecte(), s = la ? await compte() : await invite(), nom = nomDe(memo), plus = la ? {} : { inv: true }; let l = await LIFSync.listScores(cle, 50); const moi = l.find(x => x.uid === s.uid) || ((await LIFSync.getDoc(s, `jeu/${cle}/scores/${s.uid}`)) || {}).data;
  if (!moi || ligne.t < moi.t || nom !== moi.pseudo) { const d = moi && moi.t < ligne.t ? { t: moi.t, c: moi.c, l: moi.l, ch: moi.ch, perso: moi.perso, ...(moi.ap ? { ap: moi.ap } : {}) } : ligne, envoi = { ...d, ...plus, pseudo: nom, at: Date.now() };
    try { await LIFSync.setScore(s, cle, envoi); } catch (e) { if (e.code !== 'PERMISSION_DENIED' || !envoi.ap) throw e; delete envoi.ap; await LIFSync.setScore(s, cle, envoi); }      // règles d'avant l'appareil : le temps passe quand même, sans le logo
    l = await LIFSync.listScores(cle, 50); }
  if (la) quitterInvite().catch(() => {}); return l.findIndex(x => x.uid === s.uid) + 1;
}
/* Tous les meilleurs temps déjà faits partent d'un coup. memo.envoyes : ce qui est déjà en ligne, et sous quel nom. Un temps fait hors ligne part donc à la prochaine occasion. */
let enCours = Promise.resolve();
export const publierTout = (LISTE, memo) => enCours = enCours.catch(() => {}).then(async () => { const s = memo.scores || {}, E = memo.envoyes || (memo.envoyes = {}); let n = 0, echec = null; for (const p of LISTE) { const k = `${p.id}-${p.edition}`, marque = s[k] && `${s[k].t}|${nomDe(memo)}|${(connecte() ? session() : lireInvite() || {}).uid || ''}`; if (s[k] && E[k] !== marque) try { await publier(k, s[k], memo); E[k] = `${s[k].t}|${nomDe(memo)}|${moiMeme() || ''}`; n++; } catch (e) { echec = e; } } if (echec && !n) throw echec; return n; });      // une route refusée ne retient pas les autres
/* Le premier de la semaine finie, s'ils étaient au moins ASSEZ à rouler */
export const ASSEZ = 3;
export async function vainqueur(cle) { await base(); const l = await LIFSync.listScores(cle, ASSEZ); return l.length < ASSEZ ? null : l[0]; }
const REFUS = e => ['ADMIN_ONLY_OPERATION', 'OPERATION_NOT_ALLOWED', 'PERMISSION_DENIED'].includes(e.code) ? 'Ce classement n’accepte pas encore les nouveaux noms. Ton temps est gardé ici, il partira plus tard.' : 'L’envoi n’a pas marché. Ton temps est gardé ici, il partira à la prochaine arrivée.';
/* Fait au doigt ou sur un ordinateur : les deux roulent ensemble, mais on le dit */
const APPAREILS = { t: ['Fait au téléphone', 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM11 18h2'], o: ['Fait sur ordinateur', 'M4 5h16v11H4zM9 20h6M12 16v4'] };
const appareil = k => { const A = APPAREILS[k], e = document.createElement('span'); e.className = 'appareil'; if (A) { e.title = A[0]; e.setAttribute('role', 'img'); e.setAttribute('aria-label', A[0]); e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${A[1]}"/></svg>`; } return e; };
const ligneDe = (x, i, moi) => { const li = document.createElement('li'), im = new Image(), c = (k, t) => { const e = document.createElement('span'); e.className = k; e.textContent = t; return e; }; im.src = image(x.perso); im.alt = ''; if (x.uid && x.uid === moi || x.moi) li.className = 'moi'; li.append(c('place', i), im, c('nom', x.pseudo), c('detail', x.inv ? 'sans compte' : `${x.c} copain${x.c > 1 ? 's' : ''}`), appareil(x.ap), c('temps', temps(x.t))); return li; };
/* Ce que chacun porte sur Lost but Free (parure/parure.js) : arrive après, sans faire attendre le classement */
function parer(lis, l) { script('../parure/parure.js').then(() => LBFParure.publiques()).then(({ parUid }) => lis.forEach((li, i) => { const x = l[i], p = x && !x.inv && parUid[x.uid], im = li.querySelector('img'); if (!p) return; const n = li.querySelector('.nom'); if (p.s) n.innerHTML = LBFParure.nom(n.innerHTML, p.s); if (p.c) { im.outerHTML = LBFParure.rond(im.outerHTML, p.c); } })).catch(() => {}); return lis; }
/* À l'arrivée : les cinq premiers et soi, pour tout le monde. Qui n'y est pas encore voit la place qu'il aurait. */
export async function podium(cle, ligne, memo) {
  await base(); const l = await LIFSync.listScores(cle, 50), moi = moiMeme(), i = l.findIndex(x => x.uid === moi), dedans = inscrit(memo) && i >= 0, place = dedans ? i + 1 : l.filter(x => x.t < ligne.t).length + 1, tous = dedans ? l : [...l.slice(0, place - 1), { ...ligne, pseudo: memo.nom || 'Toi', moi: true }, ...l.slice(place - 1)], top = parer(tous.slice(0, 5).map((x, k) => ligneDe(x, k + 1, moi)), tous); if (place > 5 && tous[place - 1]) top.push(ligneDe(tous[place - 1], place > 50 ? '50+' : place, moi)); return { lignes: top, place, dedans };
}
/* Le petit formulaire « ton nom », à l'arrivée et dans le classement. fini : ce qu'on fait quand c'est envoyé */
export function formulaire(f, LISTE, memo, garder, dire, fini) {
  const nom = f.querySelector('input'), bt = f.querySelector('button'), la = connecte() && !!pseudo(); nom.hidden = la; nom.required = !la; if (!nom.value) nom.value = memo.nom || nomPropre(pseudo()); if (nom.value === INCONNU) nom.value = ''; bt.textContent = la ? `Revenir avec ${pseudo()}` : memo.classement === false ? 'Revenir au classement' : !inscrit(memo) ? 'Garder ce nom' : dePassage(memo) ? 'Mettre mon nom' : 'Changer de nom'; bt.disabled = false; f.querySelector('a').hidden = connecte();
  f.onsubmit = async e => { e.preventDefault(); if (!la) { const n = nomPropre(nom.value); if (n.length < 2) { dire('Écris un nom d’au moins deux lettres.'); nom.focus(); return; } memo.nom = n; nom.value = n; } memo.classement = true; garder(); bt.disabled = true; dire('On s’en occupe…'); try { await publierTout(LISTE, memo); dire(''); await fini(); } catch (x) { dire(REFUS(x)); } bt.disabled = false; };
}

/* Tout recommencer : on retire aussi ses temps et sa fiche du serveur */
export const effacerEnLigne = async () => { if (connecte()) await LIFSync.deleteScores(await compte()); await quitterInvite(); };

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
  function boutons() { const oui = (chez() ? visible : inscrit)(memo) && connecte(); $('#c-titre').textContent = chez() ? 'Les clairières' : 'Classement'; $('#c-regle').textContent = chez() ? 'Une fiche par joueur, pour voir comment vivent les autres. Ta fiche montre ton pseudo, ton cycliste, tes copains, tes années, tes pages, tes points, ta plus grosse prise et tes meilleures figures.' : hebdo(id) ? `Remis à zéro chaque lundi. À partir de ${ASSEZ} participants, le premier a sa dédicace toute la semaine suivante.` : 'Temps de course, plus 10 secondes par copain oublié.'; $('#c-retirer').textContent = chez() ? 'Retirer ma fiche' : 'Me retirer du classement'; const la = chez() ? oui : inscrit(memo); $('#c-entrer').hidden = !chez() || oui; $('#c-form').hidden = chez() || la && connecte() && !!pseudo(); $('#c-retirer').hidden = !la; if (!$('#c-form').hidden) formulaire($('#c-form'), LISTE, memo, garder, dire, () => montrer(LISTE.find(p => p.id === id))); $('#c-entrer').textContent = !connecte() ? 'Se connecter pour y entrer' : !pseudo() ? 'Choisir un pseudo dans Mon espace' : 'Montrer ma clairière'; }
  async function montrer(p) {
    const n = ++tour; id = p.id; boutons(); $('#c-choix').replaceChildren(...[['Cette semaine', LISTE.filter(q => hebdo(q.id))], ...CHAPITRES.map((c, i) => [`${i + 1}. ${c.nom}`, LISTE.filter(q => q.chapitre === i)]), ['Vivre au camp', [CLAIRIERE]]].filter(([, l]) => l.length).map(([t, l]) => { const g = document.createElement('optgroup'); g.label = t; g.append(...l.map(q => { const o = new Option(q.nom, q.id); o.selected = q.id === p.id; return o; })); return g; })); $('#c-choix').onchange = e => montrer(TOUT.find(q => q.id === e.target.value));
    $('#c-liste').replaceChildren(); dire('Un instant…'); let l; try { await base(); l = await (chez() ? LIFSync.listScores(FICHE, 50, 'p') : LIFSync.listScores(cle(p), 50)); } catch (e) { if (n === tour) dire(e.code === 'PERMISSION_DENIED' ? 'Le classement n’est pas encore ouvert.' : 'Le classement ne répond pas pour l’instant.'); return; } if (n !== tour) return;
    const moi = p.id === 'clairiere' ? (session() || {}).uid : moiMeme(); if (p.id === 'clairiere') { dire(l.length ? '' : 'Aucune clairière pour l’instant. La tienne sera la première !'); $('#c-liste').replaceChildren(...fiches(l, moi)); return; } dire(l.length ? '' : 'Personne encore sur cette route. La première place est libre !');
    $('#c-liste').replaceChildren(...parer(l.map((x, i) => ligneDe(x, i + 1, moi)), l));
  }
  $('#c-entrer').onclick = async () => {
    if (!connecte() || !pseudo()) { location.href = '../espace/'; return; }
    if (chez()) { dire('On envoie ta fiche…'); try { memo.montrerClairiere = true; await montrerMaFiche(memo); garder(); await montrer(CLAIRIERE); } catch (e) { memo.montrerClairiere = false; garder(); boutons(); dire(e.code === 'PERMISSION_DENIED' ? 'Les clairières ne sont pas encore ouvertes.' : 'L’envoi n’a pas marché, réessaie dans un moment.'); } return; }
  };
  $('#c-retirer').onclick = async () => { if (chez()) { dire('On retire ta fiche…'); try { await LIFSync.deleteScores(await compte(), [FICHE]); memo.montrerClairiere = false; garder(); await montrer(CLAIRIERE); } catch (e) { dire('Impossible de la retirer pour l’instant, réessaie dans un moment.'); } return; } dire('On efface tes temps…'); try { await base(); if (connecte()) { const s = await compte(); await LIFSync.deleteScores(s, [...LISTE.map(cle), ...LIFSync.semaines()]); } await quitterInvite(); memo.classement = false; memo.envoyes = {}; garder(); boutons(); await montrer(LISTE.find(p => p.id === id)); } catch (e) { dire('Impossible de les effacer pour l’instant, réessaie dans un moment.'); } };
  $('#c-fermer').onclick = fermer; addEventListener('keydown', touche, true); montrer(TOUT.find(p => p.id === id)); $('#c-fermer').focus();
}
