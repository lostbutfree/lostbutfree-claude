/* Les cyclistes et les copains : les avatars 3D du site */
export const PERSOS = { tito: 'feu', renard: 'sable', hibou: 'foret', ours: 'nuit', cerf: 'brique', grenouille: 'prune', raton: 'nuit', herisson: 'brique', loutre: 'sable', abeille: 'prune' };
export const NOMS = { tito: 'Le dragon de Tito', renard: 'Le renard', hibou: 'Le hibou', ours: 'L’ours', cerf: 'Le cerf', grenouille: 'La grenouille', raton: 'Le raton laveur', herisson: 'Le hérisson', loutre: 'La loutre', abeille: 'L’abeille' };
export const image = n => `../images/avatars/${PERSOS[n] ? n : 'tito'}-${PERSOS[n] || 'feu'}.png`;
/* Qui attend sur la route numéro `rang`, à la place `i` (jamais celui qui pédale) */
export const copainDe = (rang, i, perso) => { const l = Object.keys(PERSOS).filter(n => n !== perso && n !== 'tito'); return l[((rang < 0 ? 5 : rang) * 4 + i) % l.length]; };
