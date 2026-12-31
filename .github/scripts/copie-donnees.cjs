// Garde dans donnees/ une copie des étapes et du carnet, telle que l'API publique les donne déjà à tout le monde.
// Le site s'en sert quand l'API (Google Apps Script, une trentaine de demandes à la fois) tarde ou ne répond pas.
// Une réponse vide, illisible ou inattendue ne remplace jamais la copie. Usage : node .github/scripts/copie-donnees.cjs
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '../..');
const API = fs.readFileSync(path.join(RACINE, 'commun.js'), 'utf8').match(/API_URL = '([^']+)'/)[1];
const pause = ms => new Promise(ok => setTimeout(ok, ms));

const COPIES = {
  public(d) {
    if (!d || d.erreur || !d.totaux || !Array.isArray(d.etapes)) return false;
    // Même règle que cacherAvantDepart (commun.js) : avant le départ, rien d'une étape à venir ne doit être copié.
    const cible = new Date(d.depart).getTime();
    const enRoute = isNaN(cible) ? d.etapes.some(e => e && e.fait) : cible <= Date.now();
    return enRoute || d.etapes.every(e => e && (e.fait || (e.secrete === true && !Object.entries(e).some(([k, v]) => !['jour', 'fait', 'secrete'].includes(k) && v != null))));
  },
  journal: d => !!d && !d.erreur && Array.isArray(d.pages)
};

async function lire(nom, valide) {
  for (let essai = 1; ; essai++) {
    try {
      const r = await fetch(API + '?' + nom + '=1', { signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const txt = await r.text();
      if (txt.length > 2000000 || !valide(JSON.parse(txt))) throw new Error('réponse inattendue');
      return txt;
    } catch (e) {
      if (essai === 3) throw new Error(nom + ' : ' + e.message);
      await pause(20000);
    }
  }
}

(async () => {
  for (const [nom, valide] of Object.entries(COPIES)) {
    try {
      const txt = await lire(nom, valide), fichier = path.join(RACINE, 'donnees', nom + '.json');
      const avant = fs.existsSync(fichier) ? fs.readFileSync(fichier, 'utf8') : '';
      if (txt !== avant) fs.writeFileSync(fichier, txt);
      console.log(nom + (txt === avant ? ' : inchangé' : ' : mis à jour'));
    } catch (e) { console.error(e.message); process.exitCode = 1; }
  }
})();
