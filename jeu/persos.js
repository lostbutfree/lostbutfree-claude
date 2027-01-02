/* Les cyclistes et les copains : des gens, avec un animal pour surnom */
export const PERSOS = { tito: 'feu', renard: 'sable', hibou: 'foret', ours: 'nuit', cerf: 'brique', grenouille: 'prune', raton: 'nuit', herisson: 'brique', loutre: 'sable', abeille: 'prune' };
export const NOMS = { tito: 'Tito', renard: 'Le renard', hibou: 'Le hibou', ours: 'L’ours', cerf: 'Le cerf', grenouille: 'La grenouille', raton: 'Le raton', herisson: 'Le hérisson', loutre: 'La loutre', abeille: 'L’abeille' };
/* Les portraits ont été photographiés dans le jeu, une fois pour toutes (voir essais/LISEZ-MOI.md) */
export const image = n => `gens/portraits/${PERSOS[n] ? n : 'tito'}.webp`;
/* Qui attend sur la route numéro `rang`, à la place `i` (jamais celui qui pédale) */
export const copainDe = (rang, i, perso) => { const l = Object.keys(PERSOS).filter(n => n !== perso && n !== 'tito'); return l[((rang < 0 ? 5 : rang) * 4 + i) % l.length]; };
