/* Prépare les données du globe des radios (dépôt de dev seulement).

   Sources :
   - annuaire libre Radio Browser (https://www.radio-browser.info), filtré :
     flux en https, qui répondent, avec une position ;
   - villes : paquet npm all-the-cities (données GeoNames, CC BY 4.0).

   - régions et zones : Natural Earth 1:10m, admin_1 et admin_0 (domaine public).

   Usage :
     curl -A 'radio-globe/1.0' -o stations.json \
       'https://de1.api.radio-browser.info/json/stations/search?has_geo_info=true&is_https=true&hidebroken=true&limit=100000'
     curl -O https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson
     curl -O https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson
     npm install --no-save all-the-cities d3-geo
     node radio/outils/preparer.mjs stations.json ne_10m_admin_1_states_provinces.geojson ne_10m_admin_0_countries.geojson

   Écrit radio/villes.json (points du globe) et radio/pays/XX.json (stations
   d'un pays, chargées seulement quand on touche une de ses villes). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(process.env.MODULES ? path.join(process.env.MODULES, 'x.js') : import.meta.url);
const villesMonde = require('all-the-cities');
const { geoContains, geoBounds } = await import(require.resolve('d3-geo'));
const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const stations = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

const MAX_PAR_VILLE = 100, MAX_PAR_PAYS = 150;
const RAYON_KM = 60;
const CODECS = { 'MP3': 'MP3', 'AAC': 'AAC', 'AAC+': 'AAC+', 'OGG': 'OGG' };
const EXCLUS = /\b(porn|xxx|erotic|sex)\b/i;

const rad = d => d * Math.PI / 180;
function km(la1, lo1, la2, lo2) {
  const a = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

// Villes rangées par case d'un degré, pour ne pas comparer chaque radio au monde entier
const cases = new Map();
for (const v of villesMonde) {
  if (!(v.population >= 1000)) continue;
  const [lo, la] = v.loc.coordinates;
  const k = Math.floor(la) + ',' + Math.floor(lo);
  if (!cases.has(k)) cases.set(k, []);
  cases.get(k).push({ nom: v.name, cc: v.country, la, lo, pop: v.population });
}
function villeDe(la, lo, cc) {
  let mieux = null, note = Infinity;
  const dl = Math.min(4, Math.ceil(1 / Math.max(.2, Math.cos(rad(la)))));
  for (let i = -1; i <= 1; i++) for (let j = -dl; j <= dl; j++) {
    for (const v of cases.get((Math.floor(la) + i) + ',' + (Math.floor(lo) + j)) || []) {
      if (cc && v.cc !== cc) continue;
      const d = km(la, lo, v.la, v.lo);
      if (d > RAYON_KM) continue;
      // La grande ville voisine l'emporte sur le hameau tout proche
      const n = d - 9 * Math.log10(v.pop);
      if (n < note) { note = n; mieux = v; }
    }
  }
  return mieux;
}

/* Beaucoup de fiches n'ont pas de vraie position : elles portent le milieu du
   pays ou de la région (125 radios belges au même point, près de Charleroi).
   Un point partagé par beaucoup de radios, loin de toute ville moyenne, en est un. */
const point = s => s.countrycode + '|' + Number(s.geo_lat).toFixed(2) + ',' + Number(s.geo_long).toFixed(2);
const combien = new Map();
for (const s of stations) combien.set(point(s), (combien.get(point(s)) || 0) + 1);
const milieux = new Map();
function estMilieu(s, la, lo) {
  // « Washington », l'État, est souvent placé par erreur sur la capitale
  if (s.countrycode === 'US' && s.state === 'Washington' && lo > -80) return true;
  const k = point(s);
  if (combien.get(k) < 12) return false;
  if (!milieux.has(k)) {
    let pres = false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      for (const v of cases.get((Math.floor(la) + i) + ',' + (Math.floor(lo) + j)) || [])
        if (v.pop >= 50000 && km(la, lo, v.la, v.lo) < 6) pres = true;
    milieux.set(k, !pres);
  }
  return milieux.get(k);
}
// Pour celles-là, le nom de la radio donne parfois la ville (« Radio Köln »).
const grandes = {};
for (const l of cases.values()) for (const v of l)
  if (v.pop >= 100000 && v.nom.length >= 4 && !['Nice', 'Best', 'Most', 'Mission', 'Orange', 'Victoria'].includes(v.nom)) (grandes[v.cc] = grandes[v.cc] || []).push(v);
for (const l of Object.values(grandes)) l.sort((a, b) => b.nom.length - a.nom.length || b.pop - a.pop);
const villeDuNom = (nom, cc) => (grandes[cc] || []).find(v => (' ' + nom.replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ').includes(' ' + v.nom.replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ')) || null;

// GeoNames donne les noms anglais ou locaux : noms français des villes connues
const FR = { Brussels: 'Bruxelles', Antwerpen: 'Anvers', Gent: 'Gand', Brugge: 'Bruges', Leuven: 'Louvain', Mechelen: 'Malines', London: 'Londres', Edinburgh: 'Édimbourg',
  'Köln': 'Cologne', Munich: 'Munich', Hamburg: 'Hambourg', Frankfurt: 'Francfort', 'Frankfurt am Main': 'Francfort', Dresden: 'Dresde', 'Nürnberg': 'Nuremberg', Aachen: 'Aix-la-Chapelle', Mainz: 'Mayence', Trier: 'Trèves', Freiburg: 'Fribourg-en-Brisgau',
  Vienna: 'Vienne', Salzburg: 'Salzbourg', Basel: 'Bâle', Bern: 'Berne', 'Genève': 'Genève', Geneva: 'Genève', 'Zürich': 'Zurich', Luzern: 'Lucerne', 'The Hague': 'La Haye',
  Barcelona: 'Barcelone', Sevilla: 'Séville', Valencia: 'Valence', Zaragoza: 'Saragosse', Lisbon: 'Lisbonne',
  Milan: 'Milan', Turin: 'Turin', Genoa: 'Gênes', Venice: 'Venise', Florence: 'Florence', Bologna: 'Bologne', Naples: 'Naples', Padova: 'Padoue', Verona: 'Vérone',
  Copenhagen: 'Copenhague', Gothenburg: 'Göteborg', 'Göteborg': 'Göteborg', Warsaw: 'Varsovie', 'Kraków': 'Cracovie', Krakow: 'Cracovie', 'Gdańsk': 'Gdansk', 'Wrocław': 'Wroclaw',
  Bucharest: 'Bucarest', Kyiv: 'Kiev', Moscow: 'Moscou', 'Saint Petersburg': 'Saint-Pétersbourg', Athens: 'Athènes', Thessaloníki: 'Thessalonique', Belgrade: 'Belgrade', Dubrovnik: 'Dubrovnik', Nicosia: 'Nicosie',
  Algiers: 'Alger', Tangier: 'Tanger', Cairo: 'Le Caire', Jerusalem: 'Jérusalem', Beirut: 'Beyrouth', Tehran: 'Téhéran',
  'Mexico City': 'Mexico', 'New York City': 'New York', Philadelphia: 'Philadelphie', 'New Orleans': 'La Nouvelle-Orléans', Havana: 'La Havane', 'São Paulo': 'São Paulo', Beijing: 'Pékin', Singapore: 'Singapour', Seoul: 'Séoul' };
// Région d'une ville : la grande région quand le pays en a (Bretagne plutôt que Finistère)
const lireGeo = f => JSON.parse(fs.readFileSync(f, 'utf8')).features;
const parPays = {};
for (const f of lireGeo(process.argv[3])) {
  const p = f.properties, cc = p.iso_a2;
  if (!f.geometry || !cc) continue;
  let nom = ['FR', 'IT', 'ES', 'BE', 'GB'].includes(cc) ? p.region : p.name_fr;
  nom = ({ Walloon: 'Wallonie', Flemish: 'Flandre', 'Capital Region': 'Bruxelles' })[nom] || nom || p.name;
  if (!nom) continue;
  nom = nom.replace(/^(voïvodie|canton|province|district|comitat|région|oblast|gouvernorat|département|comté|județ) (de la |de l'|de l’|des |du |de |d'|d’)?/i, '');
  (parPays[cc] = parPays[cc] || []).push({ nom: nom[0].toUpperCase() + nom.slice(1), f, b: geoBounds(f) });
}
function regionDe(v) {
  const pt = [v.lo, v.la];
  let pres = null, dm = Infinity;
  for (const r of parPays[v.cc] || []) {
    const [[o, s], [e, n]] = r.b, dans = o <= e ? (v.lo >= o && v.lo <= e) : (v.lo >= o || v.lo <= e);
    if (dans && v.la >= s && v.la <= n && geoContains(r.f, pt)) return r.nom;
    const d = Math.hypot(v.la - (s + n) / 2, (v.lo - (o + e) / 2) * Math.cos(rad(v.la))) - (n - s) / 2;
    if (d < dm) { dm = d; pres = r.nom; }
  }
  return pres; // ville côtière tombée juste à côté du tracé
}
const ZONES = { Europe: 'Europe', Africa: 'Afrique', Asia: 'Asie', Oceania: 'Océanie', 'North America': 'Amérique du Nord', 'South America': 'Amérique du Sud' };
const zoneDe = {};
for (const { properties: p } of lireGeo(process.argv[4])) {
  const cc = p.ISO_A2_EH;
  if (!/^[A-Z]{2}$/.test(cc) || zoneDe[cc]) continue;
  zoneDe[cc] = p.SUBREGION === 'Western Asia' ? 'Moyen-Orient' : /Central America|Caribbean/.test(p.SUBREGION) && cc !== 'MX' ? 'Amérique centrale et Caraïbes' : ZONES[p.CONTINENT] || 'Autres îles';
}
/* Styles : les étiquettes de l'annuaire sont libres et dans toutes les langues,
   on les ramène à quelques familles. Une lettre par style, la même liste que
   STYLES dans radio.js. Aucune couleur politique : l'annuaire n'en dit rien. */
const STYLES = {
  i: /news|noticias|\btalk|\binfos?\b|actualit|nachrichten|notizie|informaci|politi/i,
  p: /\bpop\b|\bhits?\b|top ?40|charts?|contemporary/i,
  r: /rock|metal|punk|indie|grunge/i,
  e: /electr|house|techno|\bdance|\bedm\b|trance|drum/i,
  h: /hip.?hop|\brap\b|r&b|\brnb|soul|funk/i,
  j: /jazz|blues|swing/i,
  c: /classical|classique|klassik|cl[aá]sica\b|classica\b|opera/i,
  f: /folk|country|celtic|world music|tradi|traditional|chanson|schlager|regional mexican|grupera|banda/i,
  l: /latin|salsa|cumbia|bachata|samba|reggae|tropical|merengue/i,
  a: /chill|ambient|lounge|easy listening|relax|sleep|meditat/i,
  o: /oldies|\b(19)?[56789]0'?s|retro|nostalg|\bgold\b|recuerdo/i,
  u: /cultur|public radio|community|campus|college|educat|universi/i,
  s: /sport|football|deporte/i,
  t: /christian|gospel|catholi|relig|islam|quran|worship|bible|cristian/i
};
const stylesDe = texte => Object.keys(STYLES).filter(k => STYLES[k].test(texte)).slice(0, 4).join('');
function compter(liste) {
  const n = {};
  for (const s of liste) for (const k of s[4]) n[k] = (n[k] || 0) + 1;
  return Object.entries(n).map(([k, v]) => k + v).join('');
}

// « Valencia » ou « Barcelona » existent aussi en Amérique : seulement en Europe ou si la ville est grande
const nomFr = v => FR[v.nom] && (!['US', 'VE', 'CO', 'MX', 'PH', 'EC', 'AR', 'CA'].includes(v.cc) || v.pop > 1200000) ? FR[v.nom] : v.nom;

const propre = s => String(s || '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim();
const https = u => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
const estListe = u => /\.(m3u8?|pls|asx|xspf|wax)(\?|$)/i.test(u);

const parVille = new Map(), partout = {}, vus = new Set();
let gardees = 0;
stations.sort((a, b) => (b.votes || 0) - (a.votes || 0));
for (const s of stations) {
  // Radio France n'est souvent listée qu'en HLS, que tous les navigateurs ne lisent pas :
  // chaque antenne a le même direct en MP3 simple.
  const rf = /^https:\/\/stream\.radiofrance\.fr\/([a-z0-9]+)\//.exec(s.url_resolved || '');
  if (rf) Object.assign(s, { url: '', url_resolved: `https://icecast.radiofrance.fr/${rf[1]}-midfi.mp3`, codec: 'MP3', bitrate: 128, hls: 0 });
  const la = Number(s.geo_lat), lo = Number(s.geo_long), codec = CODECS[s.codec];
  if (s.geo_lat == null || s.geo_long == null || !isFinite(la) || !isFinite(lo) || (la === 0 && lo === 0) || Math.abs(la) > 85 || Math.abs(lo) > 180) continue;
  if (!codec || s.hls || !s.lastcheckok || s.ssl_error) continue;
  const adresses = [...new Set([s.url_resolved, s.url].map(propre))].filter(u => https(u) && !estListe(u));
  const nom = propre(s.name).replace(/^[-_.*#\s]+/, '').slice(0, 70);
  if (!adresses.length || !nom || EXCLUS.test(nom + ' ' + s.tags)) continue;
  const vague = estMilieu(s, la, lo);
  const ville = vague ? villeDuNom(nom, s.countrycode) : villeDe(la, lo, s.countrycode);
  const cc = ville ? ville.cc : s.countrycode;
  if (!/^[A-Z]{2}$/.test(cc) || (!ville && !vague)) continue; // position fantaisiste (en mer, autre pays)
  const doublon = cc + '|' + nom.toLowerCase();
  if (vus.has(adresses[0]) || vus.has(doublon)) continue;
  vus.add(adresses[0]); vus.add(doublon);
  let liste;
  if (ville) {
    const cle = ville.la.toFixed(2) + ',' + ville.lo.toFixed(2);
    if (!parVille.has(cle)) parVille.set(cle, { ville, liste: [] });
    liste = parVille.get(cle).liste;
  } else liste = partout[cc] = partout[cc] || [];
  if (liste.length >= (ville ? MAX_PAR_VILLE : MAX_PAR_PAYS)) continue;
  const styles = stylesDe(nom + ',' + s.tags);
  const debit = s.bitrate > 0 && s.bitrate <= 512 ? s.bitrate : 0;
  const ligne = [nom, adresses[0], codec, debit, styles];
  if (adresses[1]) ligne.push(adresses[1]);
  liste.push(ligne);
  gardees++;
}

const regions = [], pays = {}, villes = [];
const numero = r => { if (!r) return -1; const i = regions.indexOf(r); return i >= 0 ? i : regions.push(r) - 1; };
for (const [cle, { ville, liste }] of parVille) {
  villes.push([nomFr(ville), ville.cc, Number(ville.la.toFixed(2)), Number(ville.lo.toFixed(2)), liste.length, numero(regionDe(ville)), compter(liste)]);
  (pays[ville.cc] = pays[ville.cc] || {})[cle] = liste;
}
// « * » : les radios du pays sans ville précise
for (const cc of Object.keys(partout)) (pays[cc] = pays[cc] || {})['*'] = partout[cc];
villes.sort((a, b) => b[4] - a[4] || a[0].localeCompare(b[0]));
const dossier = path.join(RACINE, 'pays');
fs.rmSync(dossier, { recursive: true, force: true });
fs.mkdirSync(dossier);
for (const cc of Object.keys(pays)) fs.writeFileSync(path.join(dossier, cc + '.json'), JSON.stringify(pays[cc]));
fs.writeFileSync(path.join(RACINE, 'villes.json'), JSON.stringify({
  zones: Object.fromEntries(Object.keys(pays).map(cc => [cc, zoneDe[cc] || 'Autres îles'])),
  regions, villes,
  partout: Object.fromEntries(Object.entries(partout).map(([cc, l]) => [cc, [l.length, compter(l)]]))
}));
console.log(`${stations.length} reçues, ${gardees} gardées, ${villes.length} villes, ${Object.keys(pays).length} pays`);
