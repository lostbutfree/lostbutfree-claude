/* L'en-tête du jeu : le même coin (Mon espace, Réglages, Menu) et le même menu que partout sur Lost but Free (theme.js).
   Le menu montre d'abord le jeu, puis les autres espaces. L'inverse n'existe pas : rien sur le site ne mène ici tant que Tito ne l'a pas relié. */
const $ = s => document.querySelector(s), M = $('#univers'), coin = LBFTheme.coin('../'), B = coin.querySelector('.coin-menu'), son = document.createElement('button');
son.type = 'button'; son.className = 'coin-b b-son'; son.title = 'Son'; son.setAttribute('aria-label', 'Couper ou remettre le son'); coin.prepend(son); B.id = 'b-burger'; $('#coin').replaceWith(coin);
const C = LBFTheme.cases(); C.querySelectorAll('.case-installer, .case-partager').forEach(x => x.remove()); M.querySelector('p').after(C);
let invite = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; }); addEventListener('appinstalled', () => { invite = null; });
B.onclick = () => { $('#u-grand').hidden = !document.documentElement.requestFullscreen; $('#u-grand').textContent = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran'; $('#u-installer').hidden = !invite; M.showModal(); M.scrollTop = 0; };
M.addEventListener('click', e => {
  if (e.target === M || e.target.closest('a, .reglages-fermer')) return M.close(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.vers) { M.close(); $(b.dataset.vers).click(); }
  else if (b.id === 'u-grand') { M.close(); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}); }
  else if (b.id === 'u-installer' && invite) { M.close(); invite.prompt(); invite = null; }
});
