// La liste du disque retrouvée depuis les coches doit porter les mêmes identifiants que le vrai scan.
const assert = require('assert');
const S = require('../src/scan_logic.js');
const f = p => ({path: p, type: 'file', size: 1});
const vrai = S.assembleCatalog({
  films: [f('Action/Mon film (2010).mkv'), f('Saga/3 - Le retour (2015).mkv'), f('Drame/300 (2006).mkv')],
  series: [f('Lupin/S01/Lupin S01E01.mkv'), f('Lupin/S01/Lupin S01E02.mkv'), f('Kaamelott/Livre II/E12.mkv')],
  animes: [f('Super Anime/Super Anime Saison 2/S02E03.mkv')]
});
const state = {};
for (const it of vrai.films.concat(vrai.animeMovies)) state[it.id] = {vu: true};
const eps = vrai.shows.flatMap(s => s.groups.flatMap(g => g.episodes.map(e => e.id)));
for (const id of eps) state[id] = {vu: true};
state['v-42-1-1'] = {vu: true}; state['v-43-1-1'] = {vu: true};
state['i-film-action-mon-film-2010'] = {vu: true};   // ancien identifiant du même film
const c = S.reconstruire(state, {}, [43]);
assert.deepStrictEqual(c.films.map(x => x.id).sort(), vrai.films.map(x => x.id).sort(), 'mêmes films, sans doublon');
assert.deepStrictEqual(c.films.map(x => x.year).sort(), ['2006', '2010', '2015']);
assert.deepStrictEqual(c.shows.flatMap(s => s.groups.flatMap(g => g.episodes.map(e => e.id))).sort(), eps.slice().sort(), 'mêmes épisodes');
assert.deepStrictEqual(c.shows.filter(s => !s.tmdbId).map(s => s.id).sort(), vrai.shows.map(s => s.id).sort(), 'mêmes séries');
assert.deepStrictEqual(c.shows.filter(s => s.tmdbId).map(s => s.tmdbId), [42], 'série connue par son numéro TMDB, sauf celles déjà ajoutées');
assert.strictEqual(c.shows.find(s => s.name === 'Super anime').groups[0].seasonNum, 2);
assert.strictEqual(S.reconstruire({'v-42-1-1': {vu: true}}, {}, []).shows.length, 0, 'jamais de disque : rien à retrouver');
console.log('reconstruire : tous les tests passent');
