// Petit serveur local pour les bilans de PR : il compresse les fichiers comme
// GitHub Pages. Sans ça, les notes de vitesse sont bien plus basses qu'en vrai.
// Usage : require('./serveur.cjs')(dossier, port) → serveur http
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', xml: 'application/xml', txt: 'text/plain; charset=utf-8',
  svg: 'image/svg+xml', webmanifest: 'application/manifest+json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', ico: 'image/x-icon', woff2: 'font/woff2', wasm: 'application/wasm' };
const COMPRESSE = /^(html|css|js|json|xml|txt|svg|webmanifest)$/;

module.exports = function (dossier, port) {
  const racine = path.resolve(dossier) + path.sep, memoire = new Map();
  return http.createServer((req, res) => {
    try {
      let f = path.join(racine, decodeURIComponent(req.url.split('?')[0]));
      if (!f.startsWith(racine)) throw new Error('hors du site');
      if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      const ext = path.extname(f).slice(1), gz = COMPRESSE.test(ext);
      if (!memoire.has(f)) memoire.set(f, gz ? zlib.gzipSync(fs.readFileSync(f)) : fs.readFileSync(f));
      res.writeHead(200, Object.assign({ 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }, gz ? { 'Content-Encoding': 'gzip' } : {}));
      res.end(memoire.get(f));
    } catch (e) { res.writeHead(404); res.end(); }
  }).listen(port);
};
// Lancé directement : node serveur.cjs <dossier> <port>
if (require.main === module) module.exports(process.argv[2] || '.', Number(process.argv[3]) || 8090);
