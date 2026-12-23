/* Écrit radio/hasard.json : les radios que le bot Discord tire au sort (/radio, voir salon/relais/worker.js).
   À relancer après preparer.mjs :  node radio/outils/hasard.mjs
   On garde une radio par ville et 12 villes par pays au plus, pour que le hasard fasse voyager.
   Écartées : flux http, sans style connu, infos seules (souvent dans une langue inconnue), religion. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAR_PAYS = 12;
const STYLES = { p: 'Pop', r: 'Rock', e: 'Électro', h: 'Hip-hop et soul', j: 'Jazz et blues', c: 'Classique', f: 'Folk et chanson', l: 'Latino et reggae', a: 'Calme', o: 'Souvenirs', u: 'Culture et locales', s: 'Sport' };
const noms = new Intl.DisplayNames(['fr'], { type: 'region' });
const lire = f => JSON.parse(fs.readFileSync(path.join(RACINE, f), 'utf8'));

const pays = {}, radios = [], parPays = {};
for (const [ville, cc, la, lo] of lire('villes.json').villes) {   // les plus grandes villes d'abord
  if ((parPays[cc] || 0) >= PAR_PAYS) continue;
  const cle = la.toFixed(2) + ',' + lo.toFixed(2);
  const s = (lire('pays/' + cc + '.json')[cle] || []).find(x => /^https:/.test(x[1]) && [...(x[4] || '')].some(k => STYLES[k]) && !x[4].includes('t') && x[0].length <= 60);
  if (!s) continue;
  parPays[cc] = (parPays[cc] || 0) + 1;
  pays[cc] = noms.of(cc);
  radios.push([s[0], ville, cc, cle, STYLES[[...s[4]].find(k => STYLES[k])]]);
}
fs.writeFileSync(path.join(RACINE, 'hasard.json'), JSON.stringify({ pays, radios }));
console.log(radios.length + ' radios, ' + Object.keys(pays).length + ' pays');
