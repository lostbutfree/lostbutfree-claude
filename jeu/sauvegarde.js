/* Avec un compte Lost but Free, la partie suit le joueur d'un appareil à l'autre : un seul paquet, chiffré sur l'appareil (compte/perso.js,
   boîte « jeu »). Sans compte, rien ne part. Deux appareils : la partie la plus récente gagne, et on garde le meilleur des deux pour ce qui se compte. */
const ID = 'partie', ATTENTE = 45000;
const neuve = m => !m.clairiere && !m.voyage && !m.voyages && !m.videe && !Object.keys(m.records || {}).length;
const union = (a = {}, b = {}, mieux) => { const o = { ...b, ...a }; for (const k of Object.keys(b)) if (a[k] !== undefined) o[k] = mieux(a[k], b[k]); return o; };
/* ici, la : deux parties. Rend celle qu'on garde */
export function fondre(ici, la) {
  const o = choisir(ici, la), a = ici.trophees, b = la && la.trophees; if (!a && !b) return o;      // les récompenses, elles, ne redescendent jamais, même après une remise à zéro
  const t = { camp: Math.max(a && a.camp || 0, b && b.camp || 0), velo: Math.max(a && a.velo || 0, b && b.velo || 0) }; return JSON.stringify(o.trophees) === JSON.stringify(t) ? o : { ...o, trophees: t };
}
function choisir(ici, la) {
  if (!la) return ici; if ((ici.zero || 0) > (la.quand || 0)) return ici; if ((la.zero || 0) > (ici.quand || 0)) return la; if (neuve(ici)) return { ...la, muet: ici.muet, musique: ici.musique }; if (neuve(la)) return ici;
  const [n, v] = (ici.quand || 0) >= (la.quand || 0) ? [ici, la] : [la, ici], grand = (a, b) => Math.max(+a || 0, +b || 0), o = { ...v, ...n, muet: ici.muet, musique: ici.musique }; if (n.nom === '???' && v.nom) o.nom = v.nom;
  o.records = union(n.records, v.records, (a, b) => { const A = a.v || 1, B = b.v || 1; return { t: A === B ? Math.min(a.t, b.t) : A > B ? a.t : b.t, e: Math.max(a.e, b.e), ...(a.m === undefined && b.m === undefined ? {} : { m: Math.max(a.m || 0, b.m || 0) }), v: Math.max(A, B) }; }); o.scores = union(n.scores, v.scores, (a, b) => a.t <= b.t ? a : b); o.exploits = union(n.exploits, v.exploits, (a, b) => Math.min(a, b));
  for (const k of ['figures', 'poissons']) if (n[k] || v[k]) o[k] = union(n[k], v[k], grand); for (const k of ['ecole', 'livre']) if (Array.isArray(n[k]) || Array.isArray(v[k])) o[k] = [...new Set([...(n[k] || []), ...(v[k] || [])])]; for (const k of ['annee', 'defis']) if (n[k] || v[k]) o[k] = grand(n[k], v[k]);
  return o;
}
let boite = null, minuteur = 0, lireMemo;
const envoyer = () => { clearTimeout(minuteur); minuteur = 0; if (boite && boite.ok) boite.mettre({ id: ID, partie: lireMemo() }); };
/* À chaque enregistrement dans le navigateur : on attend un peu, pour n'envoyer qu'une fois */
export const noter = () => { if (boite && !minuteur) minuteur = setTimeout(envoyer, ATTENTE); };
/* recevoir(partie) : appelé une fois, si celle qui est en ligne change quelque chose */
export async function ouvrir(memo, recevoir) {
  lireMemo = memo; if (!window.LBFPerso) await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = '../compte/perso.js'; s.onload = ok; s.onerror = ko; document.head.append(s); });
  if (!LBFPerso.connecte()) return; const b = LBFPerso.boite('jeu'); await b.pret; if (!b.ok) return; boite = b; const x = b.items().find(q => q.id === ID), ici = memo(), o = fondre(ici, x && x.partie); if (x && JSON.stringify(o) !== JSON.stringify(ici)) recevoir(o); if (!x || JSON.stringify(o) !== JSON.stringify(x.partie)) noter();
  addEventListener('pagehide', () => { if (minuteur) envoyer(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && minuteur) envoyer(); });
}
export const maintenant = envoyer;
