// Cuit des FBX Mixamo (Without Skin) en GLB au format de Niamh : le mouvement est
// reporté sur son squelette par adapterClip (js/character.js), dans Chromium (Playwright),
// three est celui du site (lib/), l'exporteur GLTF vient de <dossier>/npm/node_modules/three@0.160.0. Signale aussi les doublons
// (distance de poses avec les animations existantes : < 2 = même mouvement).
// node outils/cuire-mixamo.cjs <dossier> <racine du repo> <dossier FBX> <dossier sortie>
// puis : node outils/alleger-animations.mjs <dossier sortie> Assets/animations
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [S, REPO, FBXDIR, OUT] = process.argv.slice(2);
const NM = S + '/npm/node_modules/three';
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const page_html = `<!doctype html><html><head>
<script type="importmap">{"imports":{"three":"http://local/assistant-bivouac88/lib/three-0.160.0.module.min.js"}}</script></head><body>
<script type="module" src="http://local/assistant-bivouac88/js/character.js"></script></body></html>`;
const fbx = fs.readdirSync(FBXDIR).filter(f => /\.fbx$/i.test(f)).sort();
const existants = JSON.parse(fs.readFileSync(REPO + '/assistant-bivouac88/Assets/animations/animations.json', 'utf8'));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 300, height: 300 } });
  const logs = [];
  p.on('console', m => { if (m.type() !== 'info') logs.push(m.type() + ': ' + m.text()); });
  p.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
  await p.route('**/*', async (r) => {
    const u = r.request().url().split('?')[0];
    if (u.startsWith(CDN)) {
      let rel = u.slice(CDN.length);
      if (rel.endsWith('/+esm')) rel = rel.slice(0, -5);
      let src = fs.readFileSync(NM + '/' + rel, 'utf8');
      src = src.replace(/from\s+(['"])(\.{1,2}\/[^'"]+)\1/g, (m, q, spec) => `from '${new URL(spec, CDN + rel).href}'`);
      return r.fulfill({ body: src, contentType: 'text/javascript' });
    }
    if (u === 'http://local/test.html') return r.fulfill({ body: page_html, contentType: 'text/html' });
    if (u.startsWith('http://local/fbx/')) return r.fulfill({ path: FBXDIR + '/' + decodeURIComponent(u.slice(17)) });
    if (u.startsWith('http://local/')) {
      const f = REPO + '/' + decodeURIComponent(u.slice(13));
      if (f.endsWith('character.js')) {
        let src = fs.readFileSync(f, 'utf8');
        src = `import { GLTFExporter } from '${CDN}examples/jsm/exporters/GLTFExporter.js/+esm';\nimport { FBXLoader } from '../lib/three-FBXLoader-0.160.0.min.js';\n` + src;
        src += `
const OS_SIG = ['mixamorigHips','mixamorigSpine1','mixamorigHead','mixamorigLeftArm','mixamorigRightArm','mixamorigLeftForeArm','mixamorigRightForeArm','mixamorigLeftUpLeg','mixamorigRightUpLeg','mixamorigLeftLeg','mixamorigRightLeg'];
function signature(clip) {
  const pistes = Object.fromEntries(clip.tracks.filter(t => t.name.endsWith('.quaternion')).map(t => [t.name.split('.')[0], t.createInterpolant()]));
  const v = [];
  for (let i = 0; i < 48; i++) { const t = clip.duration * i / 48;
    for (const o of OS_SIG) { const q = pistes[o] ? pistes[o].evaluate(t) : [0,0,0,1]; const s = q[3] < 0 ? -1 : 1; v.push(...Array.from(q).map(x => x * s)); } }
  return v;
}
window.__sigExistant = async (url) => { const g = await new Promise((ok, ko) => loader.load(url, ok, undefined, ko)); return { sig: signature(g.animations[0]), duree: g.animations[0].duration }; };
window.__cuire = async (url) => {
  const objet = await new FBXLoader().loadAsync(url);
  const clip = adapterClip(objet.animations[0], objet);
  const hanches = personnage.getObjectByName('mixamorigHips');
  const squelette = new THREE.Group(); squelette.name = 'Niamh';
  squelette.add(hanches.clone(true));
  squelette.traverse(o => { const q = reposNiamh.get(o.name); if (q) o.quaternion.copy(q); });
  const glb = await new GLTFExporter().parseAsync(squelette, { binary: true, animations: [clip] });
  let bin = ''; const o = new Uint8Array(glb); for (let i = 0; i < o.length; i += 0x8000) bin += String.fromCharCode(...o.subarray(i, i + 0x8000));
  return { b64: btoa(bin), duree: clip.duration, sig: signature(clip), pistes: clip.tracks.length };
};
`;
        return r.fulfill({ body: src, contentType: 'text/javascript' });
      }
      return r.fulfill({ path: f });
    }
    return r.abort();
  });
  await p.goto('http://local/test.html');
  await p.waitForFunction(() => window.characterAnimations && window.__cuire, null, { timeout: 90000 });
  const base = 'http://local/assistant-bivouac88/Assets/animations/';
  const sigs = [];
  for (const e of existants) sigs.push({ nom: e.nom, ...(await p.evaluate(u => window.__sigExistant(u), base + e.fichier)) });
  const NB = 11, P = NB * 4;
  const dPose = (a, i, b, j) => { let s = 0; for (let k = 0; k < NB; k++) { let d = 0; for (let c = 0; c < 4; c++) d += a[i * P + k * 4 + c] * b[j * P + k * 4 + c]; s += 1 - Math.abs(d); } return s / NB; };
  const cham = (a, b) => { let t = 0; const n = a.length / P, m = b.length / P; for (let i = 0; i < n; i++) { let mi = 9; for (let j = 0; j < m; j++) mi = Math.min(mi, dPose(a, i, b, j)); t += mi; } return t / n; };
  const dist = (a, b) => Math.max(cham(a, b), cham(b, a)) * 1000;
  fs.mkdirSync(OUT, { recursive: true });
  const res = [];
  for (const f of fbx) {
    try {
      const r = await p.evaluate(u => window.__cuire(u), 'http://local/fbx/' + encodeURIComponent(f));
      const nom = f.replace(/\.fbx$/i, '');
      const fichier = nom.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.glb';
      fs.writeFileSync(OUT + '/' + fichier, Buffer.from(r.b64, 'base64'));
      const proches = [...sigs, ...res.map(x => ({ nom: x.nom, sig: x.sig, duree: x.duree }))]
        .map(s => ({ nom: s.nom, d: dist(r.sig, s.sig), dd: Math.abs(s.duree - r.duree) })).sort((a, b) => a.d - b.d).slice(0, 2);
      res.push({ nom, fichier, duree: Math.round(r.duree * 1000) / 1000, sig: r.sig, pistes: r.pistes, proches, taille: fs.statSync(OUT + '/' + fichier).size });
    } catch (e) { res.push({ nom: f, erreur: String(e) }); }
  }
  fs.writeFileSync(OUT + '/rapport.json', JSON.stringify(res.map(({ sig, ...x }) => x), null, 1));
  for (const x of res) console.log(x.erreur ? `ERREUR ${x.nom} ${x.erreur}` : `${x.nom.padEnd(36)} ${x.duree}s ${Math.round(x.taille / 1024)}Ko  proches: ${x.proches.map(q => `${q.nom} (${q.d.toFixed(1)}, Δ${q.dd.toFixed(2)}s)`).join(' ; ')}`);
  console.log(logs.join('\n'));
  await b.close();
})();
