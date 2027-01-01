/* Les cyclistes et les copains : des gens, avec un animal pour surnom */
export const PERSOS = { tito: 'feu', renard: 'sable', hibou: 'foret', ours: 'nuit', cerf: 'brique', grenouille: 'prune', raton: 'nuit', herisson: 'brique', loutre: 'sable', abeille: 'prune' };
export const NOMS = { tito: 'Tito', renard: 'Le renard', hibou: 'Le hibou', ours: 'L’ours', cerf: 'Le cerf', grenouille: 'La grenouille', raton: 'Le raton', herisson: 'Le hérisson', loutre: 'La loutre', abeille: 'L’abeille' };
/* Les portraits sont photographiés dans le jeu, au chargement : voir portraits() dans jeu.js */
export const PHOTOS = {};
export const image = n => PHOTOS[n] || PHOTOS.tito || `../images/avatars/${PERSOS[n] ? n : 'tito'}-${PERSOS[n] || 'feu'}.png`;
/* Qui attend sur la route numéro `rang`, à la place `i` (jamais celui qui pédale) */
export const copainDe = (rang, i, perso) => { const l = Object.keys(PERSOS).filter(n => n !== perso && n !== 'tito'); return l[((rang < 0 ? 5 : rang) * 4 + i) % l.length]; };
