// Bilan qualité : passe chaque page du site dans Lighthouse (l'outil d'audit de
// Chrome) sur téléphone et sur PC, et écrit un rapport en français : vitesse,
// accessibilité, bonnes pratiques, référencement, et les pistes les plus utiles.
// N'échoue jamais : c'est un bilan, pas un barrage.
// Usage : BASE=https://lostbutfree.github.io/ node .github/scripts/qualite.cjs
const { execFileSync, spawn } = require('child_process');
const fs = require('fs');

let BASE = process.env.BASE || 'http://localhost:8080/';
const TITRE = process.env.TITRE || 'Bilan qualité du site';
const PAGES = JSON.parse(fs.readFileSync(__dirname + '/pages.json'))
  .filter(p => !process.env.PAGES || process.env.PAGES.split(',').includes(p.nom));
const MODES = [{ nom: 'Téléphone', args: [] }, { nom: 'PC', args: ['--preset=desktop'] }];
const CATS = [['performance', 'Vitesse'], ['accessibility', 'Accessibilité'], ['best-practices', 'Bonnes pratiques'], ['seo', 'Référencement']];

// En local, on passe par un serveur qui compresse les fichiers comme GitHub Pages :
// avec un serveur tout simple, les notes de vitesse seraient bien plus basses qu'en vrai.
let serveur = null;
if (/localhost|127\.0\.0\.1/.test(BASE)) {
  serveur = spawn(process.execPath, [__dirname + '/serveur.cjs', process.cwd(), '8090'], { stdio: 'ignore' });
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);   // le temps qu'il démarre
  BASE = 'http://localhost:8090/';
}
const note = s => s === 'voulu' ? 'cachée exprès' : s == null ? '–' : (s >= 90 ? '🟢 ' : s >= 50 ? '🟠 ' : '🔴 ') + s;
// Tour de chauffe, jamais compté : le premier lancement de Chrome sur une machine froide est
// plus lent, et c'est toujours la première page de la liste (le hub) qui en payait le prix.
try {
  execFileSync('npx', ['--no-install', 'lighthouse', BASE + PAGES[0].chemin, '--quiet', '--output=json', '--output-path=lh-chauffe.json',
    '--only-categories=performance', '--chrome-flags=--headless=new --no-sandbox'], { stdio: 'ignore', timeout: 180000 });
} catch (e) { /* tant pis : les vraies mesures suivent */ }
const res = [];
for (const page of PAGES) {
  for (const mode of MODES) {
    const sortie = 'lh-' + res.length + '.json';
    try {
      execFileSync('npx', ['--no-install', 'lighthouse', BASE + page.chemin, '--quiet', '--locale=fr',
        '--output=json', '--output-path=' + sortie, '--only-categories=' + CATS.map(c => c[0]).join(','),
        '--chrome-flags=--headless=new --no-sandbox', ...mode.args], { stdio: 'inherit', timeout: 180000 });
      const lh = JSON.parse(fs.readFileSync(sortie));
      const scores = {};
      for (const [c] of CATS) scores[c] = lh.categories[c] ? Math.round(lh.categories[c].score * 100) : null;
      // Page cachée de Google exprès (noindex) : sa note de référencement ne veut rien dire
      if (lh.audits['is-crawlable'] && lh.audits['is-crawlable'].score === 0) scores.seo = 'voulu';
      // Pistes : audits « opportunité » qui font gagner du temps, puis audits ratés.
      const pistes = Object.values(lh.audits)
        .filter(a => a.score !== null && a.score < 0.9 && a.details && a.details.type === 'opportunity' && (a.details.overallSavingsMs || 0) > 300)
        .sort((a, b) => b.details.overallSavingsMs - a.details.overallSavingsMs)
        .slice(0, 3)
        .map(a => a.title + ' (≈ ' + (a.details.overallSavingsMs / 1000).toFixed(1).replace('.', ',') + ' s à gagner)');
      const chargement = lh.audits['largest-contentful-paint'] && lh.audits['largest-contentful-paint'].displayValue;
      res.push({ page: page.nom, mode: mode.nom, scores, pistes, chargement });
    } catch (e) {
      res.push({ page: page.nom, mode: mode.nom, erreur: String(e.message).split('\n')[0] });
    }
  }
}

let r = `## 📊 ${TITRE}\n\nNotes sur 100 (🟢 90 et plus · 🟠 50 à 89 · 🔴 moins de 50). « Affichage » = temps avant que l'élément principal de la page soit visible. « Cachée exprès » = page que Google ne doit pas montrer.\n\n`;
for (const mode of MODES) {
  r += `### ${mode.nom}\n\n| Page | ${CATS.map(c => c[1]).join(' | ')} | Affichage |\n|---|${CATS.map(() => '---').join('|')}|---|\n`;
  for (const x of res.filter(x => x.mode === mode.nom)) {
    r += x.erreur ? `| ${x.page} | audit impossible : ${x.erreur} |\n`
      : `| ${x.page} | ${CATS.map(c => note(x.scores[c[0]])).join(' | ')} | ${x.chargement || '–'} |\n`;
  }
  r += '\n';
}
const pistes = res.filter(x => x.mode === 'Téléphone' && x.pistes && x.pistes.length);
if (pistes.length) {
  r += '### Pistes pour aller plus vite sur téléphone\n';
  for (const x of pistes) r += `\n**${x.page}**\n` + x.pistes.map(p => '- ' + p).join('\n') + '\n';
}
if (serveur) serveur.kill();
fs.writeFileSync('rapport-qualite.md', r);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, r);
console.log(r);
