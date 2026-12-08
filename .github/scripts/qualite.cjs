// Bilan qualité : passe chaque page du site dans Lighthouse (l'outil d'audit de
// Chrome) sur téléphone et sur PC, et écrit un rapport en français : vitesse,
// accessibilité, bonnes pratiques, référencement, et les pistes les plus utiles.
// N'échoue jamais : c'est un bilan, pas un barrage.
// Usage : BASE=https://lostbutfree.github.io/ node .github/scripts/qualite.cjs
const { execFileSync } = require('child_process');
const fs = require('fs');

const BASE = process.env.BASE || 'http://localhost:8080/';
const TITRE = process.env.TITRE || 'Bilan qualité du site';
const PAGES = JSON.parse(fs.readFileSync(__dirname + '/pages.json'))
  .filter(p => !process.env.PAGES || process.env.PAGES.split(',').includes(p.nom));
const MODES = [{ nom: 'Téléphone', args: [] }, { nom: 'PC', args: ['--preset=desktop'] }];
const CATS = [['performance', 'Vitesse'], ['accessibility', 'Accessibilité'], ['best-practices', 'Bonnes pratiques'], ['seo', 'Référencement']];

// Le petit serveur local des PR ne compresse pas les fichiers (GitHub Pages, lui, le fait) :
// cette piste-là serait fausse en local, on l'ignore.
const LOCAL = /localhost|127\.0\.0\.1/.test(BASE);
const note = s => s == null ? '–' : (s >= 90 ? '🟢 ' : s >= 50 ? '🟠 ' : '🔴 ') + s;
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
      // Pistes : audits « opportunité » qui font gagner du temps, puis audits ratés.
      const pistes = Object.values(lh.audits)
        .filter(a => !(LOCAL && a.id === 'uses-text-compression'))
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

let r = `## 📊 ${TITRE}\n\nNotes sur 100 (🟢 90 et plus · 🟠 50 à 89 · 🔴 moins de 50). « Affichage » = temps avant que l'élément principal de la page soit visible.\n\n`;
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
fs.writeFileSync('rapport-qualite.md', r);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, r);
console.log(r);
