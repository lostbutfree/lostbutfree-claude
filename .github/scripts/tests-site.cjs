// Robot de tests : ouvre chaque page du site sur PC et sur téléphone et signale
// ce qui casse (erreur JavaScript, fichier du site introuvable, page plus large
// que l'écran). Écrit un rapport en français et échoue s'il trouve un problème.
// Usage : BASE=http://localhost:8080/ node .github/scripts/tests-site.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');

(async () => {

const BASE = process.env.BASE || 'http://localhost:8080/';
const PAGES = JSON.parse(fs.readFileSync(__dirname + '/pages.json'));
const ECRANS = [
  { nom: 'PC', ctx: { viewport: { width: 1366, height: 800 } } },
  { nom: 'Téléphone', ctx: { ...devices['iPhone 13'], defaultBrowserType: undefined } },
];
const CAPTURES = process.env.CAPTURES || 'captures';
fs.mkdirSync(CAPTURES, { recursive: true });

const origine = new URL(BASE).origin;
const resultats = [];
const navigateur = await chromium.launch();

for (const ecran of ECRANS) {
  for (const page of PAGES) {
    const ctx = await navigateur.newContext({ ...ecran.ctx, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const problemes = [];
    p.on('pageerror', e => problemes.push('Erreur JavaScript : ' + e.message.split('\n')[0]));
    p.on('response', r => {
      // Seuls les fichiers du site comptent : un service extérieur lent n'est pas un bug du site.
      if (r.status() >= 400 && r.url().startsWith(origine)) problemes.push('Fichier introuvable (' + r.status() + ') : ' + r.url().slice(origine.length));
    });
    try {
      await p.goto(BASE + page.chemin, { waitUntil: 'load', timeout: 45000 });
      await p.waitForTimeout(4000);
      const largeur = await p.evaluate(() => ({ page: document.documentElement.scrollWidth, ecran: window.innerWidth }));
      if (largeur.page > largeur.ecran + 1) problemes.push('La page déborde sur le côté (' + largeur.page + ' px pour un écran de ' + largeur.ecran + ' px)');
      const fichier = (page.nom + '-' + ecran.nom).normalize('NFD').replace(/[^\w-]+/g, '-') + '.png';
      await p.screenshot({ path: CAPTURES + '/' + fichier });
    } catch (e) {
      problemes.push('La page ne se charge pas : ' + e.message.split('\n')[0]);
    }
    resultats.push({ page: page.nom, ecran: ecran.nom, problemes: [...new Set(problemes)] });
    await ctx.close();
  }
}
await navigateur.close();

const enErreur = resultats.filter(r => r.problemes.length);
let rapport = '## 🧭 Tests du site\n\n';
rapport += enErreur.length
  ? `❌ ${enErreur.length} vérification(s) en échec sur ${resultats.length}.\n\n`
  : `✅ Les ${PAGES.length} pages s'ouvrent sans erreur sur PC et sur téléphone.\n\n`;
rapport += '| Page | PC | Téléphone |\n|---|---|---|\n';
for (const page of PAGES) {
  const cel = e => { const r = resultats.find(x => x.page === page.nom && x.ecran === e); return r.problemes.length ? '❌' : '✅'; };
  rapport += `| ${page.nom} | ${cel('PC')} | ${cel('Téléphone')} |\n`;
}
if (enErreur.length) {
  rapport += '\n### Détails\n';
  for (const r of enErreur) rapport += `\n**${r.page} · ${r.ecran}**\n` + r.problemes.map(x => '- ' + x).join('\n') + '\n';
}
rapport += '\nLes captures de chaque page sont dans les fichiers joints à l\'exécution (onglet Actions).\n';
fs.writeFileSync('rapport-tests.md', rapport);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, rapport);
console.log(rapport);
process.exit(enErreur.length ? 1 : 0);
})();
