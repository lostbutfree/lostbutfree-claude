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

let tour = 0;
export function ouvrir(LISTE, id, memo, garder) {
  const boite = $('#classement'), avant = document.activeElement, cle = p => `${p.id}-${p.edition}`; boite.hidden = false;
  const dire = t => { $('#c-etat').textContent = t; }, fermer = () => { boite.hidden = true; removeEventListener('keydown', touche, true); if (avant && avant.focus) avant.focus({ preventScroll: true }); };
  const touche = e => { if (e.key === 'Escape') { e.stopPropagation(); fermer(); } };
  function boutons() { const oui = inscrit(memo) && connecte(); $('#c-entrer').hidden = oui; $('#c-retirer').hidden = !oui; $('#c-entrer').textContent = !connecte() ? 'Se connecter pour y entrer' : !pseudo() ? 'Choisir un pseudo dans Mon espace' : 'Entrer au classement'; }
  async function montrer(p) {
    const n = ++tour; id = p.id; $('#c-routes').replaceChildren(...LISTE.map(q => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', q.id === p.id); b.textContent = q.nom; b.onclick = () => montrer(q); return b; }));
    $('#c-liste').replaceChildren(); dire('Un instant…'); let l; try { await base(); l = await LIFSync.listScores(cle(p), 50); } catch (e) { if (n === tour) dire(e.code === 'PERMISSION_DENIED' ? 'Le classement n’est pas encore ouvert.' : 'Le classement ne répond pas pour l’instant.'); return; } if (n !== tour) return;
    const moi = (session() || {}).uid; dire(l.length ? '' : 'Personne encore sur cette route. La première place est libre !');
    $('#c-liste').replaceChildren(...l.map((x, i) => { const li = document.createElement('li'), im = new Image(), c = (k, t) => { const e = document.createElement('span'); e.className = k; e.textContent = t; return e; }; im.src = image(x.perso); im.alt = ''; if (x.uid === moi) li.className = 'moi'; li.append(c('place', i + 1), im, c('nom', x.pseudo), c('detail', `${x.c} copain${x.c > 1 ? 's' : ''}`), c('temps', temps(x.t))); return li; }));
  }
  $('#c-entrer').onclick = async () => {
    if (!connecte() || !pseudo()) { location.href = '../espace/'; return; }
    memo.classement = true; garder(); boutons(); dire('On envoie tes meilleurs temps…'); const s = memo.scores || {}; let n = 0;
    try { for (const p of LISTE) if (s[cle(p)]) { await publier(cle(p), s[cle(p)]); n++; } await montrer(LISTE.find(p => p.id === id)); if (!n) dire('C’est fait : ton prochain temps s’affichera ici.'); } catch (e) { dire('L’envoi n’a pas marché. Tes temps partiront à la prochaine arrivée.'); }
  };
  $('#c-retirer').onclick = async () => { dire('On efface tes temps…'); try { const s = await compte(); await LIFSync.deleteScores(s); memo.classement = false; garder(); boutons(); await montrer(LISTE.find(p => p.id === id)); } catch (e) { dire('Impossible de les effacer pour l’instant, réessaie dans un moment.'); } };
  $('#c-fermer').onclick = fermer; addEventListener('keydown', touche, true); boutons(); montrer(LISTE.find(p => p.id === id)); $('#c-fermer').focus();
}
