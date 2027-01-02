/* Le burger de l'accueil : la même place et le même geste que sur Lost but Free, aux couleurs du jeu.
   Les portes du bas ne mènent encore nulle part, exprès : le jeu reste à part tant que Tito ne l'a pas relié. */
const $ = s => document.querySelector(s), M = $('#univers'), B = $('#b-burger');
const ouvrir = oui => { M.hidden = !oui; B.classList.toggle('ouvert', oui); B.setAttribute('aria-expanded', oui); B.setAttribute('aria-label', oui ? 'Fermer le menu' : 'Ouvrir le menu'); if (oui) { $('#u-grand').hidden = !document.documentElement.requestFullscreen; $('#u-grand').textContent = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran'; $('#u-installer').hidden = !invite; } else B.focus({ preventScroll: true }); };
let invite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; }); addEventListener('appinstalled', () => { invite = null; });
B.onclick = () => ouvrir(M.hidden); M.addEventListener('click', e => {
  if (e.target === M) return ouvrir(false); const b = e.target.closest('button'); if (!b) return; if (b.dataset.vers) { ouvrir(false); $(b.dataset.vers).click(); }
  else if (b.id === 'u-grand') { ouvrir(false); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}); }
  else if (b.id === 'u-installer' && invite) { ouvrir(false); invite.prompt(); invite = null; }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !M.hidden) { e.stopPropagation(); ouvrir(false); } }, true);
