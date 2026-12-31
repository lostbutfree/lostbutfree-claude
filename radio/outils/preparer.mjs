/* Prépare les données du globe des radios (dépôt de dev seulement).

   Sources :
   - annuaire libre Radio Browser (https://www.radio-browser.info), filtré :
     flux qui répondent. Une page https n'a pas le droit de jouer un flux http :
     ceux-là passent par le relais (radio/relais/), ou sont écartés sans lui ;
   - villes : paquet npm all-the-cities (données GeoNames, CC BY 4.0).

   - régions et zones : Natural Earth 1:10m, admin_1 et admin_0 (domaine public).

   Usage :
     curl -A 'radio-globe/1.0' -o stations.json \
       'https://de1.api.radio-browser.info/json/stations/search?hidebroken=true&limit=100000'
     curl -O https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson
     curl -O https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson
     npm install --no-save all-the-cities d3-geo
     node radio/outils/preparer.mjs stations.json ne_10m_admin_1_states_provinces.geojson ne_10m_admin_0_countries.geojson

   Puis, pour le bot Discord : node radio/outils/hasard.mjs

   Écrit radio/villes.json (points du globe) et radio/pays/XX.json (stations
   d'un pays, chargées seulement quand on touche une de ses villes). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import ambiances from './ambiances.mjs';

const require = createRequire(process.env.MODULES ? path.join(process.env.MODULES, 'x.js') : import.meta.url);
const villesMonde = require('all-the-cities');
const { geoContains, geoBounds } = await import(require.resolve('d3-geo'));
const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const stations = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));

const RELAIS = true; // true dès que le relais lbf-radio est installé (radio/relais/LISEZ-MOI.md)
const MAX_PAR_VILLE = 150, MAX_PAR_PAYS = 300;
const RAYON_KM = 60;
const CODECS = { 'MP3': 'MP3', 'AAC': 'AAC', 'AAC+': 'AAC+', 'OGG': 'OGG' };
// Porno, et radio de propagande raciste connue
const EXCLUS = /\beuro folk radio|\b(porn|xxx|erotic|sex)\b/i;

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
  if (!(combien.get(k) >= 12)) return false;
  if (!milieux.has(k)) {
    let pres = false;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      for (const v of cases.get((Math.floor(la) + i) + ',' + (Math.floor(lo) + j)) || [])
        if (v.pop >= 50000 && km(la, lo, v.la, v.lo) < 6) pres = true;
    milieux.set(k, !pres);
  }
  return milieux.get(k);
}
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
// Minuscule : toutes les radios du style. Majuscule : celles qui ont un flux léger. Z : total des légères.
const LEGER = 64;
const legere = s => (s[3] && s[3] <= LEGER) || !!s[6];
function compter(liste) {
  const n = {}, plus = k => { n[k] = (n[k] || 0) + 1; };
  for (const s of liste) {
    for (const k of s[4]) { plus(k); if (legere(s)) plus(k.toUpperCase()); }
    if (legere(s)) plus('Z');
  }
  return Object.entries(n).map(([k, v]) => k + v).join('');
}

// « Valencia » ou « Barcelona » existent aussi en Amérique : seulement en Europe ou si la ville est grande
const nomFr = v => FR[v.nom] && (!['US', 'VE', 'CO', 'MX', 'PH', 'EC', 'AR', 'CA'].includes(v.cc) || v.pop > 1200000) ? FR[v.nom] : v.nom;

// Sans position, le nom de la radio donne souvent la ville (« Fréquence Éghezée »).
const uni = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const parNom = {};                    // pays → nom → ville la plus peuplée
for (const l of cases.values()) for (const v of l) {
  if (v.pop < (zoneDe[v.cc] === 'Europe' && v.cc !== 'GB' ? 3000 : 100000)) continue;
  for (const n of new Set([uni(v.nom), uni(nomFr(v))])) {
    if (n.length < 4) continue;
    const t = parNom[v.cc] = parNom[v.cc] || {};
    if (!t[n] || t[n].pop < v.pop) t[n] = v;
  }
}
function* suites(nom) {
  const m = uni(nom).split(' ');
  for (let k = 4; k; k--) for (let i = 0; i + k <= m.length; i++) yield m.slice(i, i + k).join(' ');
}
// Un « nom de ville » présent dans les radios de beaucoup de pays est un mot courant (nova, contact…)
const tousNoms = new Set(Object.values(parNom).flatMap(Object.keys)), ailleurs = {};
for (const s of stations) for (const x of suites(s.name)) if (tousNoms.has(x)) (ailleurs[x] = ailleurs[x] || new Set()).add(s.countrycode);
function villeDuNom(nom, cc) {
  for (const x of suites(nom)) {
    const v = parNom[cc] && parNom[cc][x];
    if (v && (ailleurs[x].size <= 4 || v.pop > 500000)) return v;
  }
  return null;
}

const propre = s => String(s || '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim();
const lisible = u => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };
const https = u => /^https:/i.test(u);
const estListe = u => /\.(m3u8?|pls|asx|xspf|wax)(\?|$)/i.test(u);

const toutes = [];
const parVille = new Map(), partout = {}, vus = new Set();
let gardees = 0;
// Débit : celui de l'annuaire, sinon celui écrit dans l'adresse ou le nom (« classic21-64.aac », « 48k »)
function debitDe(s) {
  if (s.bitrate > 0 && s.bitrate <= 512) return s.bitrate;
  const m = /[-_/ (](16|24|32|40|48|56|64|80|96|128|160|192|256|320)(?:k(?:bps|b)?)?(?:[-_./) ]|$)/i.exec((s.url_resolved || '') + ' ') || /\b(24|32|48|64|96|128|192|256|320) ?k/i.exec(s.name || '');
  return m ? Number(m[1]) : 0;
}
// La même radio existe parfois en plusieurs débits : on retient son flux le plus léger.
// Même nom une fois les mentions de qualité retirées, et même serveur, pour ne pas mélanger deux homonymes.
const domaine = u => { try { return new URL(u).hostname.split('.').slice(-2).join('.'); } catch { return ''; } };
const base = s => s.countrycode + '|' + domaine(s.url_resolved) + '|' + String(s.name).toLowerCase().replace(/\b(aac\+?|mp3|ogg|opus|flac|hifi|hd|hq|lq|mobile|low|high|stream)\b|\d+ ?k(bit|bps|b)?(\/s)?\b|[^\p{L}\p{N}]+/gu, '');
const LOFI = new Set(['fb1071', 'fbalsace', 'fbarmorique', 'fbazur', 'fbbreizizel', 'fbnord', 'fbpicardie', 'fbprovence', 'fbtoulouse', 'fip', 'franceculture', 'franceinfo', 'franceinter', 'francemusique', 'monpetitfranceinter', 'mouv']);
const legers = {};
for (const s of stations) {
  const d = debitDe(s), u = propre(s.url_resolved);
  if (!d || d > LEGER || d < 24 || !/^https:/i.test(u) || estListe(u) || s.hls || !CODECS[s.codec]) continue;
  const k = base(s);
  if (!legers[k] || d < legers[k][1]) legers[k] = [u, d];
}

// Celles qui jouent dans la page d'abord, puis les plus aimées
const direct = s => https(s.url_resolved || '') || https(s.url || '');
stations.sort((a, b) => direct(b) - direct(a) || (b.votes || 0) - (a.votes || 0));
for (const s of stations) {
  // Radio France n'est souvent listée qu'en HLS, que tous les navigateurs ne lisent pas :
  // chaque antenne a le même direct en MP3 simple.
  const rf = /^https:\/\/stream\.radiofrance\.fr\/([a-z0-9]+)\//.exec(s.url_resolved || '');
  if (rf) Object.assign(s, { url: '', url_resolved: `https://icecast.radiofrance.fr/${rf[1]}-midfi.mp3`, codec: 'MP3', bitrate: 128, hls: 0 });
  // Radio France : version à 32 kb/s, pour les antennes qui l'ont (vérifié le 23/12/2026)
  const antenne = /^https:\/\/icecast\.radiofrance\.fr\/([a-z0-9]+)-/.exec(s.url_resolved || '');
  const la = Number(s.geo_lat), lo = Number(s.geo_long), codec = CODECS[s.codec];
  const place = s.geo_lat != null && s.geo_long != null && isFinite(la) && isFinite(lo) && !(la === 0 && lo === 0) && Math.abs(la) <= 85 && Math.abs(lo) <= 180;
  if (!codec || s.hls || !s.lastcheckok || s.ssl_error) continue;
  // Zeno : l'adresse trouvée par l'annuaire porte un jeton qui expire (radio muette ensuite) ; l'adresse stable n'en a pas
  for (const c of ['url_resolved', 'url']) s[c] = String(s[c] || '').replace(/^https?:\/\/stream-\d+\.zeno\.fm\/([a-z0-9]+)\?.*$/i, 'https://stream.zeno.fm/$1');
  const adresses = [...new Set([s.url_resolved, s.url].map(propre))].filter(u => lisible(u) && !estListe(u)).sort((a, b) => https(b) - https(a));
  if (https(adresses[0] || '') && adresses[1] && !https(adresses[1])) adresses.pop();
  const nom = propre(s.name).replace(/^[-_.*#\s]+/, '').slice(0, 70);
  if (!adresses.length || !nom || EXCLUS.test(nom + ' ' + s.tags)) continue;
  const ville = (place && !estMilieu(s, la, lo) && villeDe(la, lo, s.countrycode)) || villeDuNom(nom, s.countrycode);
  const cc = ville ? ville.cc : s.countrycode;
  if (!/^[A-Z]{2}$/.test(cc)) continue;
  const doublon = cc + '|' + nom.toLowerCase();
  if (vus.has(adresses[0]) || vus.has(doublon)) continue;
  vus.add(adresses[0]); vus.add(doublon);
  const debit = debitDe(s);
  const ligne = [nom, adresses[0], codec, debit, stylesDe(nom + ',' + s.tags)];
  const leger = antenne ? (LOFI.has(antenne[1]) ? [`https://icecast.radiofrance.fr/${antenne[1]}-lofi.mp3`, 32] : null) : legers[base(s)];
  if (leger && !(debit && debit <= leger[1])) ligne.push(adresses[1] || '', ...leger);
  else if (adresses[1]) ligne.push(adresses[1]);
  const entree = { cc, nom, ligne, ville: ville ? nomFr(ville) : '', tags: s.tags };
  toutes.push(entree);
  let liste;
  if (ville) {
    const cle = ville.la.toFixed(2) + ',' + ville.lo.toFixed(2);
    if (!parVille.has(cle)) parVille.set(cle, { ville, liste: [] });
    liste = parVille.get(cle).liste;
  } else liste = partout[cc] = partout[cc] || [];
  if (liste.length >= (ville ? MAX_PAR_VILLE : MAX_PAR_PAYS)) continue;
  liste.push(ligne);
  entree.garde = true;
  gardees++;
}

// Flux http : les seules adresses que le relais accepte
const listes = [...[...parVille.values()].map(v => v.liste), ...Object.values(partout)];
const enHttp = listes.flat().filter(l => !https(l[1])).map(l => l[1]);
if (!RELAIS) {
  for (const l of listes) l.splice(0, l.length, ...l.filter(x => https(x[1])));
  for (const [cle, v] of parVille) if (!v.liste.length) parVille.delete(cle);
  for (const cc of Object.keys(partout)) if (!partout[cc].length) delete partout[cc];
  gardees -= enHttp.length;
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

fs.writeFileSync(path.join(RACINE, 'relais', 'flux.json'), JSON.stringify(enHttp));
console.log(`${enHttp.length} en http, ${RELAIS ? 'par le relais' : 'écartées'}`);

// Noms de toutes les radios, pour la recherche : { CC: { "la,lo" ou "*": "nom\nnom…" } }
fs.writeFileSync(path.join(RACINE, 'noms.json'), JSON.stringify(Object.fromEntries(Object.entries(pays).map(([cc, l]) =>
  [cc, Object.fromEntries(Object.entries(l).map(([cle, s]) => [cle, s.map(x => x[0]).join('\n')]))]))));

// Par style, une trentaine de radios « pour commencer » : les plus aimées de l'annuaire, deux tiers
// d'Europe, sans qu'un pays ou un réseau prenne toute la place, et au moins dix légères (mode Éco).
// Même format que les ambiances.
const enLigne = t => [...t.ligne.slice(0, 5), t.ligne[5] || '', t.ligne[6] || '', t.ligne[7] || 0, t.cc, t.ville];
const FRANC = { f: /\bfolk\b|celtic|celtique|\btrad\b|chanson|world music|fado|flamenco|acoustic|americana|bluegrass/i };
const meilleures = {};
for (const k of Object.keys(STYLES)) {
  const parPays = {}, parReseau = {}, noms = new Set(), retenues = [];
  const quota = { ici: 20, ailleurs: 10 };
  let legeres = 0;
  for (const t of toutes) {
    const l = t.ligne, r = domaine(l[1]), nom = uni(t.nom).replace(/ .*/, '');
    // Style reconnu en premier, nom lisible ici, pas de radio de Noël ni de prière rangée ailleurs
    if (!t.garde || l[4][0] !== k || !/^[\p{Script=Latin}\p{N}\p{P}\p{S}\p{Zs}]+$/u.test(t.nom) || /erotica|christmas|xmas|navidad|weihnacht|no[eë]l\b/i.test(t.nom)) continue;
    if (k !== 't' && /quran|coran|surah/i.test(t.nom)) continue;
    if (FRANC[k] && !FRANC[k].test(t.nom + ' ' + t.tags)) continue;
    const ou = zoneDe[t.cc] === 'Europe' ? 'ici' : 'ailleurs', leg = legere(l);
    if (!quota[ou] && !(leg && legeres < 10)) continue;
    if ((parPays[t.cc] || 0) >= 4 || (parReseau[r] || 0) >= 2 || noms.has(nom)) continue;
    parPays[t.cc] = (parPays[t.cc] || 0) + 1; parReseau[r] = (parReseau[r] || 0) + 1; if (nom !== 'radio') noms.add(nom);
    if (quota[ou]) quota[ou]--;
    if (leg) legeres++;
    retenues.push(enLigne(t));
  }
  meilleures[k] = retenues;
}
fs.writeFileSync(path.join(RACINE, 'styles.json'), JSON.stringify(meilleures));

// Nos listes par ambiance : [nom, flux, codec, débit, styles, autre flux, flux léger, son débit, pays, ville]
fs.writeFileSync(path.join(RACINE, 'ambiances.json'), JSON.stringify(ambiances.map(a => ({
  id: a.id, nom: a.nom, phrase: a.phrase,
  radios: a.radios.map(x => {
    const cc = x.slice(0, 2), nom = x.slice(3).toLowerCase();
    const l = toutes.filter(t => t.cc === cc && https(t.ligne[1]) && t.nom.toLowerCase().startsWith(nom));
    const t = l.find(t => t.nom.toLowerCase() === nom) || l[0];
    if (!t) { console.warn('Introuvable, « ' + a.nom + ' » :', x); return null; }
    return enLigne(t);
  }).filter(Boolean)
}))));
