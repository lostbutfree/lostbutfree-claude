/* Nouvelle version : la page relit son propre numéro de temps en temps et propose de recharger.
   Jamais pendant une course : le bandeau attend le menu, la pause ou l'arrivée. */
const LIRE = /\((v\d[\d.]*)\)/, ici = () => (LIRE.exec((document.querySelector('.pied-version') || {}).textContent || '') || [])[1];
export function surveiller(libre = () => true) {
  const b = document.querySelector('#maj'); let prete = false, dernier = Date.now(); if (!b || !ici()) return;
  async function regarder() { if (prete || document.hidden || Date.now() - dernier < 60000) return; dernier = Date.now(); try { const r = await fetch(location.pathname, { cache: 'no-store' }); if (!r.ok) return; const v = LIRE.exec(((await r.text()).match(/pied-version[^]*?<\/span>/) || [''])[0]); if (v && v[1] !== ici()) prete = true; } catch (e) { /* hors ligne : on réessaiera */ } }
  setInterval(regarder, 120000); document.addEventListener('visibilitychange', regarder); setInterval(() => { b.hidden = !(prete && libre()); }, 700);
  // Le navigateur garde les fichiers quelques minutes : on les redemande tous avant de recharger
  b.querySelector('button').onclick = async () => { b.querySelector('button').disabled = true; const f = [...new Set(performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(location.origin) && /\.(js|css)(\?|$)/.test(u)))]; await Promise.allSettled(f.map(u => fetch(u, { cache: 'reload' }))); location.reload(); };
}
