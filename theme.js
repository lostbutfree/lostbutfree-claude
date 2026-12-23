/* Pose le mode jour ou nuit choisi avant l'affichage, sur les pages sans commun.js (Mon espace, Vie privée, Être prévenu). */
try { document.documentElement.setAttribute('data-theme', localStorage.getItem('theme') || 'dark'); } catch (e) { document.documentElement.setAttribute('data-theme', 'dark'); }
