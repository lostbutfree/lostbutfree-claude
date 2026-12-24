// Fabrique bivouac88/spots-leger.json : la position et la catégorie de tous les
// spots en un seul petit fichier (~270 Ko compressés au lieu de ~1,9 Mo en 95 fichiers).
// Les noms restent dans bivouac88/poi/<carré>.json, chargés quand on en a besoin.
// À relancer quand poi/ a beaucoup changé : node .github/scripts/spots-leger.cjs
// Pas grave si on oublie : la page compare le nombre de lieux de chaque carré avec
// poi/carres.json, et relit elle-même les carrés qui ont changé.
// Ne PAS ranger le résultat dans poi/ : exporterPOI (Apps Script) y efface les fichiers inconnus.
const fs = require('fs'), path = require('path');
const racine = path.join(__dirname, '../../bivouac88');
const lire = (f) => JSON.parse(fs.readFileSync(path.join(racine, f), 'utf8'));
const PAS = 1e4;                      // 0,0001° : une dizaine de mètres
const cats = [], rang = new Map();
let total = 0;
const carres = lire('poi/carres.json').map((q) => {
  const parCat = new Map();
  const lignes = lire('poi/' + q.id + '.json');
  for (const l of lignes) {
    const nom = String(l[2] == null ? '' : l[2]).trim() || '(Sans type)';
    if (!rang.has(nom)) { rang.set(nom, cats.length); cats.push([nom, String(l[1] == null ? '' : l[1])]); }
    const c = rang.get(nom);
    if (!parCat.has(c)) parCat.set(c, []);
    parCat.get(c).push([Math.round((l[3] - q.lat) * PAS), Math.round((l[4] - q.lon) * PAS)]);
  }
  total += lignes.length;
  // Par catégorie : du sud au nord, latitudes en écarts (se compresse bien mieux)
  const listes = [...parCat].map(([c, pts]) => {
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let avant = 0;
    const plat = [];
    for (const [la, lo] of pts) { plat.push(la - avant, lo); avant = la; }
    return [c, plat];
  });
  return [q.id, lignes.length, listes];
});
const sortie = JSON.stringify({ v: 1, pas: PAS, cats, carres });
fs.writeFileSync(path.join(racine, 'spots-leger.json'), sortie);
console.log(total + ' lieux, ' + cats.length + ' catégories, ' + Math.round(sortie.length / 1024) + ' Ko (' +
  Math.round(require('zlib').gzipSync(sortie).length / 1024) + ' Ko compressés)');
