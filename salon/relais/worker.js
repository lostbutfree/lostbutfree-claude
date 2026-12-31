/* Lost but Free · relais du salon partagé (Cloudflare Worker).
   Un salon de Discord s'affiche sur le site, et on y écrit des deux côtés.
   Les clés de Discord restent ici, jamais dans la page.

   Ce que le relais fait :
   - GET  /etat              nom du salon, lien d'invitation, pause ou non
   - GET  /messages          les 50 derniers messages du salon (copie de 10 s)
   - GET  /photo/<id>        une photo postée dans le salon (seulement celles des 50 derniers messages)
   - POST /reagir            réagir à un message depuis le site (compte Lost but Free vérifié)
   - POST /ecrire            écrire depuis le site (compte Lost but Free vérifié)
   - GET  /moi               ce compte est-il celui de Tito ? (avatar réservé de Mon espace)
   - GET  /chiffres          visites, comptes, recherches Google et communauté réunis (page chiffres/), pour le compte de Tito seulement
   - POST /courriel          envoie le mail de confirmation du compte ou de phrase oubliée, à notre nom ({ genre: 'verif' } avec le jeton du compte, ou { genre: 'phrase', adresse, base })
   - POST /effacer-moi       effacer ses messages (appelé quand on supprime son compte)
   - GET  /flux.xml          flux RSS : nouvelles pages du carnet et étapes terminées, sans titre ni lieu
   - GET  /copie/public et /copie/journal   dernière version des étapes et du carnet publics, si l'Apps Script ne répond pas (une seule copie, écrasée à chaque changement)
   - GET  /suivre            clé publique des notifications et dernier résumé de la semaine (lus par sw.js)
   - POST /suivre            s'abonner aux notifications, ou se désabonner ({ adresse, oui })
   - POST /interactions      commandes Discord : « Bloquer sur le site », /site pause…, /radio, et les boutons de #bienvenue
   - GET  /installer?cle=…   prépare le serveur Discord, une fois (voir LISEZ-MOI.md)
   - POST /admin             inventaire et réglages du serveur (en-tête X-Cle = ADMIN_SECRET), pour Claude
   - le vendredi à 18 h      pose une question dans le salon partagé (salon/questions.json), sauf si personne n'a parlé depuis la précédente
   - chaque heure, à 7        publie les infos des espaces (salon/infos.json : dates prêtes, et résumé hebdo d'articles)
   - toutes les 15 min       annonce les nouvelles pages du journal, les mots du livre d'or, les prises partagées
                             et les étapes faites (12 h après, sans ville)
                             et met à jour le flux RSS (page suivre/ du site) et la copie des étapes et du carnet
   - chaque minute           envoie les notifications en attente (un résumé par semaine au plus, par petits lots), et tient le journal de #moderation : arrivées, départs, messages supprimés ou modifiés, sanctions

   Réglages (Cloudflare → le Worker → Settings) :
   - secrets  DISCORD_TOKEN (jeton du bot), INSTALL_SECRET (une phrase au choix, pour /installer), ADMIN_SECRET (facultatif, pour /admin),
              ADRESSE_TITO (facultatif : adresse e-mail du compte de Tito, le seul qui peut signer « Tito » depuis le site)
              CF_JETON (facultatif, pour /chiffres : jeton Cloudflare « Account Analytics, lecture » et rien d'autre),
              GOOGLE_CLE (facultatif, pour /chiffres : clé JSON d'un compte de service Google, voir LISEZ-MOI.md)
              COURRIEL_CLE (facultatif, pour /courriel, avec GOOGLE_CLE : clé donnée par courrier/Code.gs ; sans elle, le site laisse Firebase envoyer son mail standard)
   - textes   COURRIEL_SCRIPT (avec COURRIEL_CLE : adresse /exec du script d'envoi), CF_COMPTE (avec CF_JETON : identifiant du compte Cloudflare), FIREBASE_PROJECT (base lue pour les prises partagées : lost-in-frames-test ou lost-in-frames),
              FIREBASE_PROJECTS (facultatif : bases dont les comptes peuvent écrire, séparées par des virgules,
              ex. lost-in-frames,lost-in-frames-test ; sinon FIREBASE_PROJECT seule), SITE (adresse du site, avec / final),
              API (adresse de l'Apps Script), NOM (nom du salon, facultatif),
              FIREBASE_KEY (clé web publique du projet Firebase, celle de compte/sync_firebase.js : pour les prises partagées)
   - KV       SALON (un espace de stockage Workers KV)
   - cron     « * * * * * » (chaque minute : journal de #moderation, et les annonces toutes les 15 minutes) */

const DISCORD = 'https://discord.com/api/v10';
const JWK_GOOGLE = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const NOM_DEFAUT = 'Lost & Found';
const MAX_TEXTE = 500;
const DELAI_ECRIRE = 20;            // secondes entre deux messages d'une même personne
const COPIE_MESSAGES = 10;          // secondes
const SUFFIXE = ' · site';
const EMOJIS = ['👍', '❤️', '😂', '🔥', '🚲'];   // réactions possibles depuis le site (les mêmes dans salon/salon.js)
const RETARD_ETAPE = 12 * 3600e3;   // une étape n'est annoncée que 12 h après sa publication : Tito n'est plus à l'arrivée
// avatars 3D (images/avatars/<dessin>-<couleur>.png, choisis dans Mon espace) ; « tito » est réservé à Tito
const AVATAR = /^(renard|hibou|ours|cerf|truite|grenouille|tente|feu|velo|montagne|lune|champignon|raton|herisson|loutre|abeille|boussole|lanterne|tito)-(feu|foret|nuit|brique|sable|prune)$/;
const AVATAR_V = '?v=2';   // à changer quand les images changent : Discord garde les anciennes sinon
const RESERVES = ['tito', 'lostbutfree', 'bivouac', 'niamh', 'aidan', 'admin', 'modo', 'moderat', 'discord', 'clyde', 'everyone', 'here', 'lostinframes', 'system', 'systeme'];

// ---------- petits outils ----------
const json = (data, statut = 200, entetes = {}) => new Response(JSON.stringify(data), { status: statut, headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, entetes) });
const normal = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const hex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
const b64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const egal = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const nomDe = c => String(c.name || '').split('│').pop().normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // « 🛡️│modération » → « moderation »

function origine(env, req) {
  const o = req.headers.get('Origin') || '';
  const permis = new URL(env.SITE).origin;
  return o === permis || (env.ORIGINES_TEST || '').split(',').includes(o) ? o : permis;
}
function cors(env, req, rep) {
  rep.headers.set('Access-Control-Allow-Origin', origine(env, req));
  rep.headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  rep.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  rep.headers.set('Vary', 'Origin');
  return rep;
}

async function discord(env, chemin, options = {}) {
  const r = await fetch(DISCORD + chemin, {
    method: options.method || 'GET',
    headers: Object.assign({ Authorization: 'Bot ' + env.DISCORD_TOKEN, 'Content-Type': 'application/json', 'User-Agent': 'DiscordBot (https://lostbutfree.github.io, 1)' }, options.headers || {}),
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  if (r.status === 204) return null;
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error('Discord ' + r.status + ' ' + chemin + ' ' + JSON.stringify(j).slice(0, 300)); e.statut = r.status; throw e; }
  return j;
}

const config = async env => JSON.parse(await env.SALON.get('config') || 'null');
const memes = (a, b) => a.replace(/\uFE0F/g, '') === b.replace(/\uFE0F/g, '');   // « ❤️ » et « ❤ » : la même réaction

// ---------- compte Lost but Free : jeton Firebase vérifié ici ----------
let clesGoogle = null, clesGoogleJusqua = 0;
async function cleGoogle(env, kid) {
  if (!clesGoogle || Date.now() > clesGoogleJusqua) {
    const r = await fetch(env.JWK_URL || JWK_GOOGLE);
    clesGoogle = (await r.json()).keys || [];
    clesGoogleJusqua = Date.now() + 3600e3;
  }
  const k = clesGoogle.find(x => x.kid === kid);
  return k && crypto.subtle.importKey('jwk', k, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
}
// tolerance : secondes d'expiration acceptées en plus (suppression de compte : jeton pris juste avant)
async function compte(env, req, tolerance = 0) {
  const m = /^Bearer (.+)$/.exec(req.headers.get('Authorization') || '');
  if (!m) return null;
  const [h, p, s] = m[1].split('.');
  if (!s) return null;
  let entete, corps;
  try { entete = JSON.parse(new TextDecoder().decode(b64url(h))); corps = JSON.parse(new TextDecoder().decode(b64url(p))); } catch (e) { return null; }
  if (entete.alg !== 'RS256') return null;
  const cle = await cleGoogle(env, entete.kid);
  if (!cle) return null;
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cle, b64url(s), new TextEncoder().encode(h + '.' + p));
  const maintenant = Date.now() / 1000;
  // un seul relais pour le site de test et le vrai site : FIREBASE_PROJECTS liste les bases acceptées
  const projets = String(env.FIREBASE_PROJECTS || env.FIREBASE_PROJECT || '').split(',').map(x => x.trim()).filter(Boolean);
  if (!ok || !projets.includes(corps.aud) || corps.iss !== 'https://securetoken.google.com/' + corps.aud) return null;
  if (!(corps.exp + tolerance > maintenant) || !(corps.iat <= maintenant + 60) || !corps.sub) return null;
  // personne : l'adresse vérifiée (la même sur la base de test et la vraie), sinon le compte
  const personne = corps.email_verified === true && corps.email ? 'e:' + String(corps.email).toLowerCase() : corps.sub;
  return { uid: corps.sub, verifie: corps.email_verified === true, personne, email: String(corps.email || ''), projet: corps.aud };
}

// ---------- lecture du salon ----------
function couleur(nom) { let h = 0; for (const c of String(nom)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'hsl(' + (h % 360) + ' 45% 60%)'; }
function texteLisible(m) {
  let t = String(m.content || '');
  (m.mentions || []).forEach(u => { t = t.split('<@' + u.id + '>').join('@' + (u.global_name || u.username)).split('<@!' + u.id + '>').join('@' + (u.global_name || u.username)); });
  t = t.replace(/<@!?\d+>/g, '@quelqu’un').replace(/<@&\d+>/g, '@rôle').replace(/<#\d+>/g, '#salon')
       .replace(/<a?:(\w+):\d+>/g, ':$1:').replace(/<t:(\d+)(:\w)?>/g, (x, s) => new Date(s * 1000).toLocaleDateString('fr-BE'));
  return t;
}
// Photos affichables sur le site. Celles marquées « spoiler » et les autres fichiers restent dans Discord.
const estPhoto = a => /^image\/(png|jpe?g|webp|gif)/.test(a.content_type || '') && a.size <= 10e6 && !/^SPOILER_/.test(a.filename || '');
// reactions : { emoji: [comptes du site] } de ce message. La réaction du bot (me) ne fait que relayer celles du site.
function reactionsDe(m, duSite = {}) {
  const l = (m.reactions || []).filter(r => !r.emoji.id).map(r => ({ e: r.emoji.name, n: r.count - (r.me ? 1 : 0) }));
  for (const e of EMOJIS) {
    const n = (duSite[e] || []).length; if (!n) continue;
    const deja = l.find(x => memes(x.e, e));
    if (deja) { deja.e = e; deja.n += n; } else l.push({ e, n });
  }
  return l.filter(x => x.n > 0).slice(0, 8);
}
function versSite(m, cfg, duSite = {}, avatars = {}) {
  const site = cfg.webhook && m.webhook_id === cfg.webhook.id;
  const e = (m.embeds || [])[0];
  if (site && m.author.username === cfg.nomAnnonces && e) {
    return { id: m.id, t: m.timestamp, annonce: { genre: e.author && e.author.name || '', titre: e.title || '', texte: e.description || '', lien: e.url || '' } };
  }
  const nom = site ? m.author.username.replace(/ · site$/, '') : (m.author.global_name || m.author.username);
  const sortie = { id: m.id, t: m.timestamp, nom, source: site ? 'site' : 'discord', tito: site ? normal(nom) === 'tito' : m.author.id === cfg.proprio, couleur: couleur(nom), texte: texteLisible(m) };
  const sien = sortie.tito ? avatars.tito : site ? avatars[normal(nom)] : '';   // Tito garde son avatar quand il écrit depuis Discord
  if (AVATAR.test(sien || '')) sortie.avatar = sien;
  const photos = (m.attachments || []).filter(estPhoto).slice(0, 4);
  if (photos.length) sortie.photos = photos.map(a => ({ id: a.id, l: a.width || 0, h: a.height || 0, alt: String(a.description || '').slice(0, 200) }));
  if ((m.attachments || []).length > photos.length || m.sticker_items && m.sticker_items.length) sortie.piece = true;
  const reactions = reactionsDe(m, duSite);
  if (reactions.length) sortie.reactions = reactions;
  if (m.referenced_message) { const r = m.referenced_message; sortie.reponseA = r.webhook_id === (cfg.webhook && cfg.webhook.id) ? r.author.username.replace(/ · site$/, '') : (r.author.global_name || r.author.username); }
  return sortie;
}
// Copie de 10 s : en mémoire (l'API Cache ne marche pas sur *.workers.dev) et dans le cache de Cloudflare si possible.
let copieMem = null, photosMem = new Map();
const table = async (env, cle) => JSON.parse(await env.SALON.get(cle) || '{}');
async function lireSalon(env, cfg) {
  const liste = await discord(env, '/channels/' + cfg.salon + '/messages?limit=50');
  const [duSite, avatars] = await Promise.all([table(env, 'reactions'), table(env, 'avatars')]);
  photosMem = new Map(liste.flatMap(m => (m.attachments || []).filter(estPhoto).map(a => [a.id, a])));
  const sortie = liste.filter(m => m.type === 0 || m.type === 19).reverse().map(m => versSite(m, cfg, duSite[m.id], avatars)).filter(m => m.annonce || m.texte || m.piece || m.photos);
  copieMem = { t: Date.now(), corps: { messages: sortie, pret: true } };
  return copieMem.corps;
}
async function messages(env, req, ctx) {
  if (copieMem && Date.now() - copieMem.t < COPIE_MESSAGES * 1000) return json(copieMem.corps, 200, { 'Cache-Control': 'public, max-age=' + COPIE_MESSAGES });
  const cache = caches.default, cle = new Request(new URL('/__salon-messages', req.url));
  const copie = await cache.match(cle).catch(() => null);
  if (copie) return copie;
  const cfg = await config(env);
  if (!cfg) return json({ messages: [], pret: false });
  let corps;
  try { corps = await lireSalon(env, cfg); }
  catch (e) { if (copieMem) return json(copieMem.corps); throw e; }   // Discord occupé : la dernière copie
  const rep = json(corps, 200, { 'Cache-Control': 'public, max-age=' + COPIE_MESSAGES });
  ctx.waitUntil(cache.put(cle, rep.clone()).catch(() => {}));
  return rep;
}
async function oublierCopie(req) { copieMem = null; try { await caches.default.delete(new Request(new URL('/__salon-messages', req.url))); } catch (e) {} }

// Les photos passent par le relais : le navigateur du visiteur ne parle jamais à Discord.
// Seules celles des 50 derniers messages du salon partagé sont servies (un message supprimé emporte sa photo).
async function photo(env, id) {
  if (!photosMem.has(id) && !(copieMem && Date.now() - copieMem.t < COPIE_MESSAGES * 1000)) {
    const cfg = await config(env);
    if (cfg) await lireSalon(env, cfg);
  }
  const a = photosMem.get(id);
  if (!a) return json({ erreur: 'Photo introuvable.' }, 404);
  const petite = new URL(a.proxy_url || a.url);
  const echelle = Math.min(1, 1000 / Math.max(a.width || 1000, a.height || 1000));
  if (a.width && a.height && !/gif/.test(a.content_type)) { petite.searchParams.set('width', Math.round(a.width * echelle)); petite.searchParams.set('height', Math.round(a.height * echelle)); }
  let r = await fetch(petite);
  if (!r.ok) r = await fetch(a.url);
  const type = r.headers.get('Content-Type') || '';
  if (!r.ok || !/^image\/(png|jpe?g|webp|gif)/.test(type)) return json({ erreur: 'Photo illisible.' }, 502);
  return new Response(r.body, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' } });
}

// En ligne sur le serveur Discord, relu au plus une fois par minute.
let presenceMem = null;
async function presence(env, cfg) {
  if (presenceMem && Date.now() - presenceMem.t < 60e3) return presenceMem.n;
  let n = presenceMem ? presenceMem.n : null;
  try { n = (await discord(env, '/guilds/' + cfg.serveur + '?with_counts=true')).approximate_presence_count ?? null; } catch (e) {}
  presenceMem = { t: Date.now(), n };
  return n;
}

// ---------- réagir depuis le site ----------
const gestes = new Map();   // réactions récentes par compte : 30 par heure, pour ménager les écritures KV
async function reagir(env, req, ctx) {
  const qui = await compte(env, req);
  if (!qui) return json({ erreur: 'Reconnecte-toi pour réagir.' }, 401);
  if (!qui.verifie) return json({ erreur: 'Confirme d’abord ton adresse e-mail (lien reçu par e-mail).' }, 403);
  const cfg = await config(env);
  if (!cfg) return json({ erreur: 'Le salon n’est pas encore prêt.' }, 503);
  if (cfg.pause) return json({ erreur: 'Le salon est en pause côté site.' }, 423);
  if (await env.SALON.get('bloque:' + qui.uid)) return json({ erreur: 'Tu ne peux plus réagir depuis le site.' }, 403);
  const corps = await req.json().catch(() => ({}));
  const id = String(corps.id || ''), emoji = EMOJIS.find(e => e === corps.emoji), oui = corps.oui === true;
  if (!emoji) return json({ erreur: 'Réaction inconnue.' }, 400);
  const present = f => f.messages.some(m => m.id === id && !m.annonce);
  let fil = copieMem && copieMem.corps;
  if (!fil || !present(fil)) fil = await lireSalon(env, cfg);
  if (!present(fil)) return json({ erreur: 'Ce message n’est plus dans le salon.' }, 404);
  const recents = (gestes.get(qui.uid) || []).filter(t => Date.now() - t < 3600e3);
  if (recents.length >= 30) return json({ erreur: 'Doucement sur les réactions : reviens un peu plus tard.' }, 429);
  gestes.set(qui.uid, recents.concat(Date.now()));

  const toutes = await table(env, 'reactions');
  const garde = {};   // on ne garde que les messages encore affichés
  for (const m of fil.messages) if (toutes[m.id]) garde[m.id] = toutes[m.id];
  const duMessage = garde[id] = garde[id] || {}, avant = duMessage[emoji] || [];
  if (avant.includes(qui.uid) === oui) return json({ ok: true });
  const apres = oui ? avant.concat(qui.uid) : avant.filter(x => x !== qui.uid);
  if (apres.length) duMessage[emoji] = apres; else delete duMessage[emoji];
  if (!Object.keys(duMessage).length) delete garde[id];
  await env.SALON.put('reactions', JSON.stringify(garde));
  // dans Discord, le bot porte une seule réaction pour toutes celles du site
  if (!avant.length || !apres.length) ctx.waitUntil(relayerReaction(env, cfg, id, emoji, oui));
  await oublierCopie(req);
  return json({ ok: true });
}
const relayerReaction = (env, cfg, id, emoji, oui) => discord(env, '/channels/' + cfg.salon + '/messages/' + id + '/reactions/' + encodeURIComponent(emoji) + '/@me', { method: oui ? 'PUT' : 'DELETE' }).catch(e => console.error(e));

// ---------- écrire depuis le site ----------
const estTito = (env, qui) => !!env.ADRESSE_TITO && qui.personne === 'e:' + String(env.ADRESSE_TITO).trim().toLowerCase();
function pseudoValide(p, tito = false) {
  p = String(p || '').replace(/\s+/g, ' ').trim();
  if (p.length < 2 || p.length > 30) return { erreur: 'Choisis un pseudo de 2 à 30 caractères dans Mon espace.' };
  const n = normal(p);
  if (tito && n === 'tito') return { pseudo: p };   // son nom, réservé pour lui
  if (!n || RESERVES.some(r => n.includes(r))) return { erreur: 'Ce pseudo est réservé : choisis-en un autre dans Mon espace.' };
  return { pseudo: p };
}
// Mon espace demande si ce compte est celui de Tito, pour montrer son avatar réservé
async function moi(env, req) {
  const qui = await compte(env, req);
  if (!qui) return json({ erreur: 'Jeton refusé.' }, 401);
  return json({ tito: qui.verifie && estTito(env, qui) }, 200, { 'Cache-Control': 'no-store' });
}

// ---------- les chiffres de Tito (page chiffres/) ----------
// Chaque source est indépendante : pas de réglage → { absent }, panne → { panne }, et le reste s'affiche quand même.
const memoire = new Map();
async function garder(cle, duree, lire) {
  const m = memoire.get(cle);
  if (m && Date.now() - m.t < duree) return m.v;
  const v = await lire(); memoire.set(cle, { t: Date.now(), v });
  return v;
}
const jourDe = t => new Date(t).toISOString().slice(0, 10);
async function visites(env) {
  if (!env.CF_JETON || !env.CF_COMPTE) return { absent: true };
  const hote = new URL(env.SITE).hostname, t = Date.now();
  // le site de test partage la même adresse : ses visites (celles de Tito et de Claude) ne comptent pas
  const bloc = (nom, filtre, limite, ordre, dim) => nom + ': rumPageloadEventsAdaptiveGroups(limit: ' + limite + ', filter: { requestHost: $hote, requestPath_notlike: "/lostbutfree-claude/%", ' + filtre + ' }' + (ordre ? ', orderBy: [' + ordre + ']' : '') + ') { count sum { visits } ' + (dim ? 'dimensions { ' + dim + ' } ' : '') + '}';
  const mois = 'date_geq: $debut, date_leq: $fin';
  const query = 'query($compte: string!, $hote: string!, $debut: Date!, $fin: Date!, $recent: Time!) { viewer { accounts(filter: { accountTag: $compte }) { ' + [
    bloc('jours', mois, 40, 'date_ASC', 'date'), bloc('direct', 'datetime_geq: $recent', 1), bloc('pages', mois, 200, 'count_DESC', 'requestPath'),
    bloc('sources', mois, 12, 'sum_visits_DESC', 'refererHost'), bloc('pays', mois, 8, 'sum_visits_DESC', 'countryName'), bloc('appareils', mois, 5, 'sum_visits_DESC', 'deviceType')].join(' ') + ' } } }';
  const r = await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: { Authorization: 'Bearer ' + env.CF_JETON, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables: { compte: env.CF_COMPTE, hote, debut: jourDe(t - 29 * 864e5), fin: jourDe(t), recent: new Date(t - 18e5).toISOString() } }) });
  const d = await r.json();
  const c = d.data && d.data.viewer.accounts[0];
  if (!c) throw new Error('Cloudflare : ' + JSON.stringify(d.errors || r.status).slice(0, 300));
  const liste = (x, dim) => (x || []).map(l => ({ nom: String(l.dimensions[dim] || ''), visites: l.sum.visits, pages: l.count }));
  const d0 = (c.direct || [])[0];
  return { jours: liste(c.jours, 'date'), direct: d0 ? { visites: d0.sum.visits, pages: d0.count } : { visites: 0, pages: 0 },
    pages: liste(c.pages, 'requestPath'), sources: liste(c.sources, 'refererHost').filter(x => x.nom !== hote), pays: liste(c.pays, 'countryName'), appareils: liste(c.appareils, 'deviceType') };
}
// Jeton Google d'une heure, signé avec la clé du compte de service
async function jetonGoogle(env) {
  return garder('google', 50 * 60e3, async () => {
    const k = JSON.parse(env.GOOGLE_CLE), t = Math.floor(Date.now() / 1000), aud = 'https://oauth2.googleapis.com/token';
    const der = Uint8Array.from(atob(k.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
    const cle = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
    const corps = enB64url('{"alg":"RS256","typ":"JWT"}') + '.' + enB64url(JSON.stringify({ iss: k.client_email, aud, iat: t, exp: t + 3600, scope: 'https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/webmasters.readonly' }));
    const sceau = enB64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', cle, new TextEncoder().encode(corps)));
    const r = await fetch(aud, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + corps + '.' + sceau });
    const d = await r.json();
    if (!d.access_token) throw new Error('Google : ' + (d.error_description || d.error || r.status));
    return d.access_token;
  });
}
async function google(env, url, corps) {
  const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + await jetonGoogle(env), 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
  const d = await r.json();
  if (!r.ok) throw new Error('Google ' + r.status + ' : ' + String(d.error && d.error.message || '').slice(0, 200));
  return d;
}
// Seulement le nombre de comptes : aucune adresse n'est demandée
async function nombreComptes(env) {
  if (!env.GOOGLE_CLE) return { absent: true };
  const d = await google(env, 'https://identitytoolkit.googleapis.com/v1/projects/' + env.FIREBASE_PROJECT + '/accounts:query', { returnUserInfo: false });
  return { total: Number(d.recordsCount || 0) };
}
async function recherches(env) {
  if (!env.GOOGLE_CLE) return { absent: true };
  const url = 'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(env.SITE) + '/searchAnalytics/query', t = Date.now();
  const quand = { startDate: jourDe(t - 28 * 864e5), endDate: jourDe(t), dataState: 'all' };
  const [total, mots] = await Promise.all([google(env, url, quand), google(env, url, Object.assign({ dimensions: ['query'], rowLimit: 10 }, quand))]);
  const x = (total.rows || [])[0] || {};
  return { clics: x.clicks || 0, vues: x.impressions || 0, position: x.position || null, mots: (mots.rows || []).map(l => ({ nom: l.keys[0], clics: l.clicks, vues: l.impressions })) };
}
async function nombreAbonnes(env) {
  let n = 0, cursor;
  do { const l = await env.SALON.list(Object.assign({ prefix: 'n:' }, cursor ? { cursor } : {})); n += l.keys.length; cursor = l.list_complete ? null : l.cursor; } while (cursor);
  return n;
}
async function communaute(env) {
  const cfg = await config(env), lire = q => fetch(env.API + q).then(r => r.json()).catch(() => null);
  const [g, l, j, abonnes] = await Promise.all([cfg ? discord(env, '/guilds/' + cfg.serveur + '?with_counts=true').catch(() => null) : null, env.API ? lire('?livre=1') : null, env.API ? lire('?journal=1') : null, nombreAbonnes(env)]);
  return { membres: g ? g.approximate_member_count ?? null : null, enLigne: g ? g.approximate_presence_count ?? null : null, abonnes, livre: l && l.messages ? l.messages.length : null, carnet: j && j.pages ? j.pages.length : null };
}
const source = (cle, duree, lire) => garder(cle, duree, lire).catch(e => { console.error(e); return { panne: String(e.message || e).slice(0, 300) }; });
async function chiffres(env, req) {
  const qui = await compte(env, req);
  if (!qui) return json({ erreur: 'Jeton refusé.' }, 401);
  if (!qui.verifie || !estTito(env, qui)) return json({ erreur: 'Cette page est réservée à Tito.' }, 403);
  const [v, c, r, m, releves] = await Promise.all([source('visites', 55e3, () => visites(env)), source('comptes', 5 * 60e3, () => nombreComptes(env)), source('recherches', 3600e3, () => recherches(env)), source('communaute', 5 * 60e3, () => communaute(env)), table(env, 'releves')]);
  return json({ t: Date.now(), visites: v, comptes: c, recherches: r, communaute: m, releves }, 200, { 'Cache-Control': 'no-store' });
}
// Une fois par jour : le nombre de comptes, de membres et d'abonnés est noté, pour voir ce qui monte
async function releve(env) {
  const jour = jourDe(Date.now()), tous = await table(env, 'releves');
  if (tous[jour]) return;
  const [c, m] = await Promise.all([nombreComptes(env).catch(() => ({})), communaute(env)]);
  tous[jour] = { comptes: c.total ?? null, membres: m.membres, abonnes: m.abonnes };
  await env.SALON.put('releves', JSON.stringify(Object.fromEntries(Object.entries(tous).sort().slice(-400))));
}

async function ecrire(env, req) {
  const qui = await compte(env, req);
  if (!qui) return json({ erreur: 'Reconnecte-toi pour écrire.' }, 401);
  if (!qui.verifie) return json({ erreur: 'Confirme d’abord ton adresse e-mail (lien reçu par e-mail).' }, 403);
  const cfg = await config(env);
  if (!cfg) return json({ erreur: 'Le salon n’est pas encore prêt.' }, 503);
  if (cfg.pause) return json({ erreur: 'Le salon est en pause côté site. Tu peux toujours écrire dans Discord.' }, 423);
  if (await env.SALON.get('bloque:' + qui.uid)) return json({ erreur: 'Tu ne peux plus écrire dans le salon depuis le site.' }, 403);
  let corps; try { corps = await req.json(); } catch (e) { return json({ erreur: 'Message illisible.' }, 400); }
  const texte = String(corps.texte || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if (texte.length < 1) return json({ erreur: 'Ton message est vide.' }, 400);
  if (texte.length > MAX_TEXTE) return json({ erreur: 'Ton message est trop long (' + MAX_TEXTE + ' caractères au plus).' }, 400);
  if (/(https?:\/\/|www\.|discord\.gg|\b[a-z0-9-]+\.(com|net|org|io|xyz|ru|info|biz|top|gg|be|fr)\b)/i.test(texte)) return json({ erreur: 'Les liens ne passent pas depuis le site. Partage-les dans Discord.' }, 400);
  const pv = pseudoValide(corps.pseudo, estTito(env, qui));
  if (pv.erreur) return json({ erreur: pv.erreur }, 400);

  const fiche = JSON.parse(await env.SALON.get('u:' + qui.uid) || '{}');
  const maintenant = Date.now();
  if (fiche.dernier && maintenant - fiche.dernier < DELAI_ECRIRE * 1000) return json({ erreur: 'Doucement : attends quelques secondes avant le message suivant.' }, 429);
  // un pseudo = une personne
  const clePseudo = 'p:' + normal(pv.pseudo);
  const proprio = await env.SALON.get(clePseudo);
  if (proprio && proprio !== qui.personne) return json({ erreur: 'Ce pseudo est déjà pris par quelqu’un d’autre : choisis-en un autre dans Mon espace.' }, 409);
  if (!proprio) {
    if (fiche.pseudo && normal(fiche.pseudo) !== normal(pv.pseudo)) await env.SALON.delete('p:' + normal(fiche.pseudo));
    await env.SALON.put(clePseudo, qui.personne);
  }
  const avatar = AVATAR.test(corps.avatar || '') && (!/^tito-/.test(corps.avatar) || estTito(env, qui)) ? corps.avatar : '';
  const avatars = await table(env, 'avatars'), cleAvatar = normal(pv.pseudo);
  if ((avatars[cleAvatar] || '') !== avatar) {
    if (avatar) avatars[cleAvatar] = avatar; else delete avatars[cleAvatar];
    await env.SALON.put('avatars', JSON.stringify(avatars));
  }
  const m = await fetch(DISCORD + '/webhooks/' + cfg.webhook.id + '/' + cfg.webhook.token + '?wait=true', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: pv.pseudo + SUFFIXE, avatar_url: avatar ? env.SITE + 'images/avatars/' + avatar + '.png' + AVATAR_V : undefined, content: texte, allowed_mentions: { parse: [] } })
  }).then(r => r.ok ? r.json() : r.text().then(t => { throw new Error('webhook ' + r.status + ' ' + t.slice(0, 200)); }));
  fiche.pseudo = pv.pseudo; fiche.dernier = maintenant; fiche.msgs = (fiche.msgs || []).concat(m.id).slice(-300);
  await env.SALON.put('u:' + qui.uid, JSON.stringify(fiche));
  await env.SALON.put('msg:' + m.id, qui.uid, { expirationTtl: 400 * 86400 });
  await oublierCopie(req);
  return json({ ok: true, id: m.id });
}

// compte supprimé : ses messages du salon partent aussi
async function effacerMoi(env, req) {
  const qui = await compte(env, req, 600);
  if (!qui) return json({ erreur: 'Jeton refusé.' }, 401);
  const cfg = await config(env);
  const fiche = JSON.parse(await env.SALON.get('u:' + qui.uid) || '{}');
  let n = 0;
  for (const id of fiche.msgs || []) {
    try { await fetch(DISCORD + '/webhooks/' + cfg.webhook.id + '/' + cfg.webhook.token + '/messages/' + id, { method: 'DELETE' }); n++; } catch (e) {}
    await env.SALON.delete('msg:' + id);
  }
  if (fiche.pseudo) {
    await env.SALON.delete('p:' + normal(fiche.pseudo));
    const avatars = await table(env, 'avatars');
    if (avatars[normal(fiche.pseudo)]) { delete avatars[normal(fiche.pseudo)]; await env.SALON.put('avatars', JSON.stringify(avatars)); }
  }
  // ses réactions aussi
  const toutes = await table(env, 'reactions');
  let touche = false;
  for (const id of Object.keys(toutes)) for (const e of Object.keys(toutes[id])) {
    if (!toutes[id][e].includes(qui.uid)) continue;
    touche = true;
    toutes[id][e] = toutes[id][e].filter(x => x !== qui.uid);
    if (!toutes[id][e].length) { delete toutes[id][e]; if (cfg) await relayerReaction(env, cfg, id, e, false); }
    if (!Object.keys(toutes[id]).length) { delete toutes[id]; break; }
  }
  if (touche) await env.SALON.put('reactions', JSON.stringify(toutes));
  await env.SALON.delete('u:' + qui.uid);
  await oublierCopie(req);
  return json({ ok: true, effaces: n });
}

// ---------- commandes Discord (modération) ----------
async function signatureDiscord(env, req, corps) {
  const cfg = await config(env);
  const sig = req.headers.get('X-Signature-Ed25519'), ts = req.headers.get('X-Signature-Timestamp');
  if (!cfg || !sig || !ts) return false;
  try {
    const cle = await crypto.subtle.importKey('raw', hex(cfg.clePublique), { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'Ed25519' }, cle, hex(sig), new TextEncoder().encode(ts + corps));
  } catch (e) { return false; }
}
const reponse = texte => json({ type: 4, data: { content: texte, flags: 64 } });
async function interactions(env, req) {
  const corps = await req.text();
  if (!await signatureDiscord(env, req, corps)) return new Response('signature', { status: 401 });
  const i = JSON.parse(corps);
  if (i.type === 1) return json({ type: 1 });
  // bouton « J'ai lu les règles, j'entre » de #bienvenue : donne le rôle Membre (anti-bot)
  if (i.type === 3 && i.data && i.data.custom_id === 'entrer' && i.member) {
    const role = (await discord(env, '/guilds/' + i.guild_id + '/roles')).find(r => r.name === 'Membre');
    if (!role) return reponse('L’entrée n’est pas encore prête, reviens un peu plus tard.');
    if ((i.member.roles || []).includes(role.id)) return choixProfils(await config(env), i.member.roles, 4, 'Tu es déjà membre. ');
    await discord(env, '/guilds/' + i.guild_id + '/members/' + i.member.user.id + '/roles/' + role.id, { method: 'PUT', headers: { 'X-Audit-Log-Reason': 'Règles acceptées' } });
    const entraide = (await discord(env, '/guilds/' + i.guild_id + '/channels')).find(c => nomDe(c) === 'entraide');
    if (entraide) await discord(env, '/channels/' + entraide.id + '/messages', { method: 'POST', body: { content: '🌲 Bienvenue <@' + i.member.user.id + '> ! Moi, c’est Aidan, je garde le feu. Installe-toi. Ici on parle vélo, bivouac et matériel, et dans <#' + ((await config(env)) || {}).salon + '> la conversation est partagée avec le site. C’est quoi ton truc : la route, la pêche, les festivals ?', allowed_mentions: { users: [i.member.user.id] } } }).catch(() => {});
    return choixProfils(await config(env), i.member.roles, 4, 'Bienvenue ! Tu as maintenant accès à la Communauté. ');
  }
  if (i.type === 3 && i.data && i.member) {
    const bouton = i.data.custom_id;
    if (bouton === 'radio' || bouton === 'radio:autre') return radioAuHasard(env, bouton === 'radio' ? 4 : 7);
    if (/^espace:/.test(bouton)) return rejoindre(env, i, bouton.slice(7));
    if (bouton === 'profils' || /^profil:/.test(bouton)) return profils(env, i, bouton.split(':')[1]);
  }
  if (i.type !== 2) return reponse('Commande inconnue.');
  if (i.data.name === 'radio') return radioAuHasard(env, 4);
  const cfg = await config(env), d = i.data;
  if (d.name === 'Bloquer sur le site' || d.name === 'Débloquer sur le site') {
    const uid = await env.SALON.get('msg:' + d.target_id);
    if (!uid) return reponse('Ce message ne vient pas du site : utilise les outils de Discord.');
    const nom = (d.resolved.messages[d.target_id].author.username || '').replace(/ · site$/, '');
    if (d.name === 'Bloquer sur le site') { await env.SALON.put('bloque:' + uid, String(Date.now())); return reponse(nom + ' ne peut plus écrire depuis le site. Tu peux aussi supprimer son message.'); }
    await env.SALON.delete('bloque:' + uid); return reponse(nom + ' peut de nouveau écrire depuis le site.');
  }
  if (d.name === 'site') {
    const sous = (d.options || [])[0] && d.options[0].name;
    if (sous === 'pause' || sous === 'reprise') {
      cfg.pause = sous === 'pause'; await env.SALON.put('config', JSON.stringify(cfg));
      return reponse(cfg.pause ? 'Salon en pause côté site : on y lit toujours, mais on n’y écrit plus.' : 'Le site peut de nouveau écrire dans le salon.');
    }
    return reponse('Salon côté site : ' + (cfg.pause ? 'en pause' : 'ouvert') + '.');
  }
  return reponse('Commande inconnue.');
}

// ---------- annonces : nouvelles pages du journal, mots du livre d'or ----------
async function annoncer(env, cfg, a) {
  copieMem = null;
  const embed = { author: { name: a.genre }, title: a.titre.slice(0, 250), url: a.lien, description: (a.texte || '').slice(0, 300), color: 0xe58e26 };
  await fetch(DISCORD + '/webhooks/' + cfg.webhook.id + '/' + cfg.webhook.token, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: cfg.nomAnnonces, embeds: [embed], allowed_mentions: { parse: [] } }) });
  if (cfg.annonces) {
    const m = await discord(env, '/channels/' + cfg.annonces + '/messages', { method: 'POST', body: { embeds: [embed], allowed_mentions: { parse: [] } } });
    if (cfg.annoncesPubliques) await discord(env, '/channels/' + cfg.annonces + '/messages/' + m.id + '/crosspost', { method: 'POST' }).catch(() => {});
  }
}
// Une seule copie des étapes et du carnet publics, écrasée quand ils changent : aucune ancienne version n'est gardée.
// Ce que Tito retire du carnet disparaît donc d'ici au passage suivant (15 min).
async function garderCopie(env, nom, d) {
  const bon = d && !d.erreur && (nom === 'journal' ? Array.isArray(d.pages) : d.totaux && Array.isArray(d.etapes));
  if (!bon) return;   // Apps Script muet : on garde la dernière version connue
  // avant le départ, une étape à venir ne laisse sortir que son numéro (comme cacherAvantDepart, commun.js)
  if (nom === 'public' && !(Date.parse(d.depart) <= Date.now())) d = { ...d, etapes: d.etapes.map(e => !e || e.fait ? e : { jour: e.jour, fait: false, secrete: true }) };
  const texte = JSON.stringify(d);
  if (texte !== await env.SALON.get('copie:' + nom)) await env.SALON.put('copie:' + nom, texte);
}
async function copieVoyage(env, nom) {
  const texte = await env.SALON.get('copie:' + nom, { cacheTtl: 60 });
  return texte ? new Response(texte, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' } }) : json({ erreur: 'Pas encore de copie.' }, 404);
}
async function veille(env) {
  const cfg = await config(env);
  if (!cfg || !env.API) return;
  const vus = JSON.parse(await env.SALON.get('vus') || 'null');
  const nouveaux = [], tous = [];
  const j = await fetch(env.API + '?journal=1').then(r => r.json()).catch(() => null);
  (j && j.pages || []).forEach(p => { const id = 'j:' + p.id; tous.push(id);
    nouveaux.push({ id, genre: 'Nouvelle page du journal', titre: p.titre || p.tampon || 'Une page de plus', texte: p.chapitre || '', lien: env.SITE + 'bivouac88/journal.html' }); });
  const l = await fetch(env.API + '?livre=1').then(r => r.json()).catch(() => null);
  (l && l.messages || []).forEach(m => { const id = 'l:' + m.id; tous.push(id);
    nouveaux.push({ id, genre: 'Nouveau mot au livre d’or', titre: (m.qui || 'Quelqu’un') + (m.ville ? ' · ' + m.ville : ''), texte: String(m.texte || '').slice(0, 200), lien: env.SITE + 'livre-dor/carte-vivante.html?ping=' + encodeURIComponent(m.id) }); });
  // prises partagées (Météo-pêche) : espèce, taille, pseudo. Jamais le lac, la position ni la photo.
  let pr = null;
  if (env.FIREBASE_KEY) {
    pr = await fetch('https://firestore.googleapis.com/v1/projects/' + env.FIREBASE_PROJECT + '/databases/(default)/documents:runQuery?key=' + encodeURIComponent(env.FIREBASE_KEY), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'prises' }], orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }], limit: 20 } })
    }).then(r => r.ok ? r.json() : null).catch(() => null);
    const val = f => f ? (f.stringValue ?? f.integerValue ?? f.doubleValue ?? null) : null;
    (pr || []).forEach(x => { const d = x.document; if (!d) return; const f = d.fields || {}, id = 'p:' + d.name.split('/').pop(); tous.push(id);
      const esp = String(val(f.esp) || 'Une prise'), ta = val(f.ta), qui = String(val(f.pseudo) || 'Un membre');
      nouveaux.push({ id, genre: 'Nouvelle prise partagée', titre: '🎣 ' + qui + ' : ' + esp + (ta ? ', ' + Math.round(Number(ta)) + ' cm' : ''), texte: '', lien: env.SITE + 'bivouac88/peche/meteo.html' }); });
  }
  // étapes faites : numéro et chiffres, jamais de ville, 12 h après leur publication, et rien avant le départ
  const pub = await fetch(env.API + '?public=1').then(r => r.json()).catch(() => null);
  const faites = pub && Date.parse(pub.depart) <= Date.now() ? (pub.etapes || []).filter(e => e && e.fait === true) : [];
  const dejaVus = new Set(vus || []), dates = faites.length ? await table(env, 'etapes:dates') : {};
  let dateAjoutee = false;
  for (const e of faites) {
    const id = 'e:' + e.jour; tous.push(id);
    if (dejaVus.has(id)) continue;   // sa date est déjà notée
    if (!dates[e.jour]) { dates[e.jour] = Date.now(); dateAjoutee = true; }
    if (Date.now() - dates[e.jour] < RETARD_ETAPE) continue;
    const chiffres = [e.km ? Number(e.km).toLocaleString('fr-BE') + ' km' : '', e.denivele ? '+' + Number(e.denivele).toLocaleString('fr-BE') + ' m' : '', e.temps || ''].filter(Boolean).join(' · ');
    nouveaux.unshift({ id, genre: 'Étape terminée', titre: '🚲 Étape ' + e.jour + ' dans les jambes', texte: chiffres, lien: env.SITE + 'bivouac88/etape.html?n=' + encodeURIComponent(e.jour) });
  }
  await Promise.all([garderCopie(env, 'journal', j), garderCopie(env, 'public', pub)]).catch(e => console.error(e));
  if (dateAjoutee) await env.SALON.put('etapes:dates', JSON.stringify(dates));
  await majFlux(env, j, pub, faites, dates).catch(e => console.error(e));   // avant Discord : une panne là-bas ne bloque pas le flux
  if (!j && !l && !pr && !pub) return;
  if (!vus) { await env.SALON.put('vus', JSON.stringify(tous)); return; }   // première fois : rien d'ancien n'est annoncé
  const deja = new Set(vus), aFaire = nouveaux.filter(a => !deja.has(a.id)).slice(0, 5);
  for (const a of aFaire) { await annoncer(env, cfg, a); deja.add(a.id); }
  if (aFaire.length) await env.SALON.put('vus', JSON.stringify([...deja].slice(-2000)));
}

// ---------- installation du serveur Discord (une fois) ----------
async function installer(env, req) {
  const u = new URL(req.url);
  if (!env.INSTALL_SECRET || !egal(u.searchParams.get('cle') || '', env.INSTALL_SECRET)) return new Response('Clé manquante ou fausse.', { status: 403 });
  const journal = [];
  const appli = await discord(env, '/applications/@me');
  const serveurs = await discord(env, '/users/@me/guilds');
  if (serveurs.length !== 1) return new Response('Le bot doit être dans un seul serveur (il est dans ' + serveurs.length + ').', { status: 400 });
  const gid = serveurs[0].id, serveur = await discord(env, '/guilds/' + gid);
  const nom = env.NOM || NOM_DEFAUT;
  const slug = normal(nom.replace(/&/g, ' and ')) ? nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : 'salon';
  let salons = await discord(env, '/guilds/' + gid + '/channels');
  const trouver = (n, t) => salons.find(c => nomDe(c) === n && (t === undefined || c.type === t));
  async function salon(n, corps) {
    let c = trouver(n);
    if (!c) { c = await discord(env, '/guilds/' + gid + '/channels', { method: 'POST', body: Object.assign({ name: n, type: 0 }, corps) }); salons.push(c); journal.push('Salon #' + n + ' créé.'); }
    return c;
  }
  const lecture = [{ id: gid, type: 0, deny: String(1 << 11) }, voix(appli.id)];   // @everyone : lire oui, écrire non
  const bienvenue = await salon('bienvenue', { topic: 'Qui je suis, les règles du serveur.', permission_overwrites: lecture, position: 0 });
  const moderation = await salon('moderation', { topic: 'Entre modérateurs.', permission_overwrites: [{ id: gid, type: 0, deny: String(1 << 10) }, { id: appli.id, type: 1, allow: String((1 << 10) | (1 << 11)) }] });
  // serveur « Communauté » : nécessaire pour un salon d'annonces que d'autres serveurs peuvent suivre
  let communaute = (serveur.features || []).includes('COMMUNITY');
  if (!communaute) {
    try {
      await discord(env, '/guilds/' + gid, { method: 'PATCH', body: { features: (serveur.features || []).concat('COMMUNITY'), verification_level: Math.max(1, serveur.verification_level), explicit_content_filter: 2, rules_channel_id: bienvenue.id, public_updates_channel_id: moderation.id, preferred_locale: 'fr' } });
      communaute = true; journal.push('Serveur passé en mode Communauté.');
    } catch (e) { journal.push('Mode Communauté pas activé (' + e.statut + ') : #annonces sera un salon normal.'); }
  }
  let annonces = trouver('annonces');
  if (!annonces) {
    annonces = await discord(env, '/guilds/' + gid + '/channels', { method: 'POST', body: { name: 'annonces', type: communaute ? 5 : 0, topic: 'Nouvelles pages du journal et du livre d’or. Suivable depuis un autre serveur.', permission_overwrites: lecture, position: 1 } });
    journal.push('Salon #annonces créé.');
  }
  const deja = await config(env) || {};
  const partage = salons.find(x => x.id === deja.salon) || await salon(slug, { topic: 'Ce salon s’affiche aussi sur le site Lost but Free : tout ce qui s’écrit ici y est visible publiquement.', position: 2, rate_limit_per_user: 5 });
  await salon('entraide', { topic: 'Vélo, bivouac, matériel : on s’entraide.', position: 3 });

  const ancien = await config(env) || {};
  let webhook = ancien.webhook;
  if (!webhook || ancien.salon !== partage.id) {
    const w = await discord(env, '/channels/' + partage.id + '/webhooks', { method: 'POST', body: { name: 'Lost but Free · site' } });
    webhook = { id: w.id, token: w.token }; journal.push('Passerelle du site créée.');
  }
  let invitation = ancien.invitation;
  if (!invitation) { const inv = await discord(env, '/channels/' + bienvenue.id + '/invites', { method: 'POST', body: { max_age: 0, max_uses: 0, unique: false } }); invitation = 'https://discord.gg/' + inv.code; }
  if (!ancien.bienvenuePostee) {
    await discord(env, '/channels/' + bienvenue.id + '/messages', { method: 'POST', body: { content:
      '**Bienvenue sur le Discord de Lost but Free.**\n\nC’est ici que se retrouvent ceux qui suivent la route à vélo de Tito, le journal, les spots et le reste.\n\n' +
      '• <#' + annonces.id + '> : les nouvelles pages du journal et du livre d’or.\n• <#' + partage.id + '> : **ce salon s’affiche aussi sur le site, publiquement.** Les visiteurs du site y écrivent avec leur compte Lost but Free.\n• <#' + bienvenue.id + '> et les autres salons restent ici seulement.\n\n' +
      '**Les règles** : on reste bienveillant, pas de pub, pas de spam, et jamais d’infos sur l’endroit où se trouve Tito en ce moment.', allowed_mentions: { parse: [] } } });
    journal.push('Message de bienvenue posté.');
  }
  const cfg = Object.assign(ancien, { serveur: gid, proprio: serveur.owner_id, salon: partage.id, annonces: annonces.id, annoncesPubliques: annonces.type === 5,
    webhook, invitation, nom, nomAnnonces: 'Lost but Free', clePublique: appli.verify_key, pause: !!ancien.pause, bienvenuePostee: true });
  await env.SALON.put('config', JSON.stringify(cfg));

  // commandes : la modération (réservée à ceux qui peuvent gérer les messages) et /radio, pour tous
  await discord(env, '/applications/' + appli.id + '/guilds/' + gid + '/commands', { method: 'PUT', body: COMMANDES });
  journal.push('Commandes « Bloquer sur le site », « Débloquer sur le site », /site et /radio enregistrées.');
  // lire le texte des messages + recevoir les commandes à cette adresse
  await discord(env, '/applications/@me', { method: 'PATCH', body: { flags: (appli.flags || 0) | (1 << 19), interactions_endpoint_url: u.origin + '/interactions' } });
  journal.push('Lecture des messages et commandes branchées sur ' + u.origin + '/interactions.');
  await veille(env).catch(e => journal.push('Annonces : ' + e.message));
  journal.push('Fini. Salon partagé : #' + slug + '. Invitation : ' + invitation);
  return new Response(journal.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

// ---------- suivre sans Discord ni Instagram : flux RSS et notifications (page suivre/) ----------
// Ni titre, ni chapitre, ni ville : seulement « nouvelle page » (J-12, Jour 34) ou « étape 5 » et ses chiffres.
// KV : flux = { items, vus, dernier résumé, attente, envoi } · vapid = clés des notifications (créées ici) · n:<empreinte> = une
// adresse de notification (dans les métadonnées, pour tout lire en une fois) · notif:file = envoi en cours.
const LOT_NOTIFS = 20;              // par minute : le palier gratuit limite les requêtes d'un passage
const SERVICES_PUSH = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const enB64url = o => btoa(typeof o === 'string' ? o : String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function majFlux(env, j, pub, faites, dates) {
  if (!await env.SALON.get('vapid')) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    await env.SALON.put('vapid', JSON.stringify({ publique: enB64url(await crypto.subtle.exportKey('raw', k.publicKey)), privee: await crypto.subtle.exportKey('jwk', k.privateKey) }));
  }
  const brut = await env.SALON.get('flux'), avant = JSON.parse(brut || 'null');
  // une source qui ne répond pas garde ce qu'on savait d'elle
  const garder = lettre => (avant ? avant.items : []).filter(i => i.id.startsWith(lettre));
  const pages = j && Array.isArray(j.pages) ? j.pages.map(p => ({ id: 'j:' + p.id, titre: 'Nouvelle page du carnet' + (p.tampon ? ' · ' + p.tampon : ''), texte: 'Une nouvelle page est à lire dans le carnet de route.', chemin: 'bivouac88/journal.html#p=' + encodeURIComponent(p.id), t: Number(p.t) || 0 })) : garder('j:');
  const etapes = pub && Array.isArray(pub.etapes) ? faites.filter(e => dates[e.jour] && Date.now() - dates[e.jour] >= RETARD_ETAPE).map(e => ({ id: 'e:' + e.jour, titre: 'Étape ' + e.jour + ' terminée',
    texte: [e.km ? Number(e.km).toLocaleString('fr-BE') + ' km' : '', e.denivele ? '+' + Number(e.denivele).toLocaleString('fr-BE') + ' m' : ''].filter(Boolean).join(' · ') || 'À voir sur le site.',
    chemin: 'bivouac88/etape.html?n=' + encodeURIComponent(e.jour), t: dates[e.jour] + RETARD_ETAPE, etape: { jour: e.jour, km: Number(e.km) || 0, denivele: Number(e.denivele) || 0 } })) : garder('e:');
  const items = pages.concat(etapes).sort((a, b) => b.t - a.t).slice(0, 50);
  const vus = new Set(avant ? avant.vus : []), neufs = items.filter(i => !vus.has(i.id));
  // premier passage : l'existant entre dans le flux sans notification (sauf si le carnet n'a pas répondu)
  if (!avant && !(j && Array.isArray(j.pages))) return;
  neufs.forEach(i => vus.add(i.id));
  // Jamais une notification par nouveauté (choix de Tito) : un seul résumé, le dimanche à 18 h, et rien si la semaine est vide.
  let dernier = avant ? avant.dernier : null, attente = avant ? avant.attente.concat(neufs.map(i => i.id)) : [], envoi = avant ? avant.envoi : 0;
  const ici = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(Date.now()));
  const part = n => ici.find(p => p.type === n).value;
  const aEnvoyer = attente.filter(id => items.some(i => i.id === id));   // une page retirée entre-temps ne compte plus
  const partir = part('weekday') === 'Sun' && Number(part('hour')) >= 18 && Date.now() - envoi > 5 * 864e5 && aEnvoyer.length > 0;
  if (partir) {
    // La lettre (suivre/semaine.html) : numéro, date, pages du carnet et chiffres des étapes, sans lieu
    const choisis = aEnvoyer.map(id => items.find(i => i.id === id)).sort((a, b) => a.t - b.t);
    const lp = choisis.filter(i => i.id.startsWith('j:')).map(i => i.id.slice(2)), le = choisis.filter(i => i.etape).map(i => i.etape);
    const km = Math.round(le.reduce((n, e) => n + e.km, 0)), numero = (dernier ? dernier.numero : 0) + 1;
    const compte = (n, un, des) => n ? n + ' ' + (n === 1 ? un : des) : '';
    dernier = { numero, t: Date.now(), pages: lp, etapes: le, titre: 'La lettre de la semaine', texte: [compte(lp.length, 'page du carnet', 'pages du carnet'), compte(le.length, 'étape', 'étapes'), km ? km.toLocaleString('fr-BE') + ' km' : ''].filter(Boolean).join(' · '), chemin: 'suivre/semaine.html' };
    attente = []; envoi = Date.now();
  }
  const apres = JSON.stringify({ items, vus: [...vus].slice(-2000), dernier, attente, envoi });
  if (apres !== brut) await env.SALON.put('flux', apres);
  if (partir) await env.SALON.put('notif:file', '{}');
}
async function fluxRss(env) {
  const f = JSON.parse(await env.SALON.get('flux') || '{"items":[]}');
  const x = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Lost but Free</title><link>' + x(env.SITE) + '</link><description>Les nouvelles pages du carnet et les étapes terminées du voyage à vélo de Tito.</description><language>fr</language><ttl>60</ttl>\n' +
    f.items.map(i => '<item><title>' + x(i.titre) + '</title><link>' + x(env.SITE + i.chemin) + '</link><guid isPermaLink="false">lostbutfree-' + x(i.id) + '</guid><pubDate>' + new Date(i.t).toUTCString() + '</pubDate><description>' + x(i.texte) + '</description></item>\n').join('') + '</channel></rss>';
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=600' } });
}
let inscriptions = [];              // freine les abonnements en rafale, pour ménager les écritures KV
async function suivre(env, req) {
  if (req.method === 'GET') {
    const v = JSON.parse(await env.SALON.get('vapid') || 'null'), f = JSON.parse(await env.SALON.get('flux') || 'null');
    return json({ cle: v ? v.publique : '', dernier: f ? f.dernier : null }, 200, { 'Cache-Control': 'no-store' });
  }
  const c = await req.json().catch(() => null) || {};
  let u; try { u = new URL(String(c.adresse || '')); } catch (e) { return json({ erreur: 'Adresse de notification invalide.' }, 400); }
  if (u.protocol !== 'https:' || u.port || u.username || !SERVICES_PUSH.test(u.hostname) || u.href.length > 900) return json({ erreur: 'Ce navigateur n’est pas pris en charge.' }, 400);
  const cle = 'n:' + enB64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(u.href)));
  const existe = await env.SALON.get(cle);
  if (c.oui === false) { if (existe) await env.SALON.delete(cle); return json({ ok: true }); }
  if (!existe) {
    const t = Date.now(); inscriptions = inscriptions.filter(x => t - x < 60e3);
    if (inscriptions.length >= 20) return json({ erreur: 'Beaucoup de monde en même temps : réessaie dans une minute.' }, 429);
    inscriptions.push(t);
    await env.SALON.put(cle, '1', { metadata: { u: u.href } });
  }
  return json({ ok: true });
}
// Notification vide : le téléphone est réveillé, puis sw.js lit la nouvelle sur /suivre. Rien ne passe par Google ou Apple.
async function pousser(env) {
  const brut = await env.SALON.get('notif:file');
  if (!brut) return;
  const v = JSON.parse(await env.SALON.get('vapid')), file = JSON.parse(brut);
  const lot = await env.SALON.list(Object.assign({ prefix: 'n:', limit: LOT_NOTIFS }, file.suite ? { cursor: file.suite } : {}));
  // la suite est notée avant l'envoi : un passage interrompu ne notifie jamais deux fois
  if (lot.list_complete) await env.SALON.delete('notif:file'); else await env.SALON.put('notif:file', JSON.stringify({ suite: lot.cursor }));
  const cle = await crypto.subtle.importKey('jwk', v.privee, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const jetons = {};
  const jeton = async aud => {
    const t = enB64url('{"typ":"JWT","alg":"ES256"}') + '.' + enB64url(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.SITE }));
    return t + '.' + enB64url(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cle, new TextEncoder().encode(t)));
  };
  for (const k of lot.keys) {
    const u = k.metadata && k.metadata.u; if (!u) continue;
    try {
      const aud = new URL(u).origin;
      jetons[aud] = jetons[aud] || await jeton(aud);
      const r = await fetch(u, { method: 'POST', headers: { Authorization: 'vapid t=' + jetons[aud] + ', k=' + v.publique, TTL: '259200', Topic: 'lostbutfree', Urgency: 'normal' } });
      if (r.status === 404 || r.status === 410) await env.SALON.delete(k.name);   // abonnement retiré par la personne
      else if (!r.ok) console.error('notification ' + r.status + ' ' + aud);
    } catch (e) { console.error(e); }
  }
}

// ---------- garde : journal de #moderation (toutes les minutes) ----------
// Sans connexion permanente à Discord, le relais compare l'état du serveur d'une minute à l'autre :
// arrivées (âge du compte), départs, messages supprimés ou modifiés, sanctions du journal d'audit.
// L'état n'est écrit dans KV que s'il change (limite gratuite : 1 000 écritures par jour).
const COULEURS = { arrivee: 0x4caf7d, depart: 0x9e9e9e, suppr: 0xe05555, modif: 0xe5b626, sanction: 0x8e5ee5 };
const quand = id => Number(BigInt(id) >> 22n) + 1420070400000;   // date de création cachée dans un identifiant Discord
function age(ms) { const j = Math.floor((Date.now() - ms) / 864e5); return j < 1 ? 'moins d’un jour' : j < 60 ? j + ' jour' + (j > 1 ? 's' : '') : Math.round(j / 30) + ' mois'; }
const coupe = (t, n = 900) => { t = String(t || ''); return t.length > n ? t.slice(0, n) + '…' : t || '(vide)'; };
async function garde(env) {
  const serveurs = await discord(env, '/users/@me/guilds');
  if (serveurs.length !== 1) return;
  const gid = serveurs[0].id;
  const salons = await discord(env, '/guilds/' + gid + '/channels');
  const modo = salons.find(c => nomDe(c) === 'moderation');
  if (!modo) return;
  const journal = [];
  const lire = async cle => JSON.parse(await env.SALON.get(cle) || 'null');
  const ecrire = async (cle, avant, apres) => { if (JSON.stringify(avant) !== JSON.stringify(apres)) await env.SALON.put(cle, JSON.stringify(apres)); };

  // arrivées et départs (il faut « Server Members Intent » dans le portail Discord)
  try {
    const membres = await discord(env, '/guilds/' + gid + '/members?limit=1000');
    const avant = await lire('garde:membres'), maintenant = {};
    membres.forEach(m => { maintenant[m.user.id] = m.user.global_name || m.user.username; });
    if (avant) {
      for (const m of membres) if (!avant[m.user.id] && !m.user.bot) {
        const a = quand(m.user.id), recent = Date.now() - a < 7 * 864e5;
        journal.push({ color: COULEURS.arrivee, title: '➕ Arrivée', description: '<@' + m.user.id + '> (' + m.user.username + ')\nCompte Discord créé il y a ' + age(a) + (recent ? '\n⚠️ Compte très récent : à surveiller.' : '') });
      }
      for (const id of Object.keys(avant)) if (!maintenant[id]) journal.push({ color: COULEURS.depart, title: '➖ Départ', description: avant[id] + ' (<@' + id + '>)' });
    }
    await ecrire('garde:membres', avant, maintenant);
    await compteurs(env, salons, membres).catch(e => console.error(e));
  } catch (e) { if (e.statut !== 403) throw e; }

  // messages supprimés ou modifiés, dans les salons où l'on écrit
  for (const c of salons.filter(c => c.type === 0 && c.id !== modo.id && !ferme(c))) {
    let msgs;
    try { msgs = await discord(env, '/channels/' + c.id + '/messages?limit=50'); } catch (e) { continue; }
    const avant = await lire('garde:msg:' + c.id), maintenant = {};
    msgs.filter(m => !m.author.bot || m.webhook_id).forEach(m => { maintenant[m.id] = [m.author.global_name || m.author.username, String(m.content || '').slice(0, 900), m.edited_timestamp || '']; });
    if (avant) {
      const plusVieux = msgs.length ? msgs[msgs.length - 1].id : null;
      for (const [id, [qui, texte, modifie]] of Object.entries(avant)) {
        if (maintenant[id]) {
          if (maintenant[id][2] && maintenant[id][2] !== modifie) journal.push({ color: COULEURS.modif, title: '✏️ Message modifié dans #' + c.name, description: '**' + qui + '**\nAvant : ' + coupe(texte, 700) + '\nAprès : ' + coupe(maintenant[id][1], 700) });
        } else if (msgs.length < 50 || (plusVieux && BigInt(id) > BigInt(plusVieux))) {
          journal.push({ color: COULEURS.suppr, title: '🗑️ Message supprimé dans #' + c.name, description: '**' + qui + '** · écrit le ' + new Date(quand(id)).toLocaleString('fr-BE', { timeZone: 'Europe/Brussels' }) + '\n' + coupe(texte) });
        }
      }
    }
    await ecrire('garde:msg:' + c.id, avant, maintenant);
  }

  // sanctions : expulsion, bannissement, débannissement, mise en sourdine
  try {
    const audit = await discord(env, '/guilds/' + gid + '/audit-logs?limit=25');
    const dernier = await env.SALON.get('garde:audit');
    const noms = {}; (audit.users || []).forEach(u => { noms[u.id] = u.global_name || u.username; });
    const neufs = (audit.audit_log_entries || []).filter(x => !dernier || BigInt(x.id) > BigInt(dernier)).reverse();
    if (dernier) for (const x of neufs) {
      const qui = noms[x.user_id] || 'quelqu’un', cible = noms[x.target_id] || '<@' + x.target_id + '>', raison = x.reason ? '\nRaison : ' + x.reason : '';
      let titre = null;
      if (x.action_type === 20) titre = '👢 Expulsion';
      else if (x.action_type === 22) titre = '🔨 Bannissement';
      else if (x.action_type === 23) titre = '🕊️ Débannissement';
      else if (x.action_type === 24) { const ch = (x.changes || []).find(k => k.key === 'communication_disabled_until'); if (ch) titre = ch.new_value ? '🔇 Mise en sourdine' : '🔈 Fin de sourdine'; }
      if (titre) journal.push({ color: COULEURS.sanction, title: titre, description: cible + ', par ' + qui + raison });
    }
    if (audit.audit_log_entries && audit.audit_log_entries.length && audit.audit_log_entries[0].id !== dernier) await env.SALON.put('garde:audit', audit.audit_log_entries[0].id);
  } catch (e) { if (e.statut !== 403) throw e; }

  for (let i = 0; i < journal.length; i += 10) {
    await discord(env, '/channels/' + modo.id + '/messages', { method: 'POST', body: { embeds: journal.slice(i, i + 10).map(e => Object.assign(e, { description: coupe(e.description, 3900) })), allowed_mentions: { parse: [] } } });
  }
}

// ---------- administration du serveur par Claude (avec Tito) ----------
// POST /admin, en-tête X-Cle = ADMIN_SECRET. Corps : { inventaire: true }, { accueil: true }, { infos: true } ou { ops: [{ m, c, b }] }.
// Seulement des chemins du serveur du bot ({g} = son id) ou de ses salons. Jamais : supprimer le serveur, bannir, expulser, purger.
async function admin(env, req) {
  if (!env.ADMIN_SECRET || !egal(req.headers.get('X-Cle') || '', env.ADMIN_SECRET)) return json({ erreur: 'Clé manquante ou fausse.' }, 403);
  const corps = await req.json().catch(() => ({}));
  const serveurs = await discord(env, '/users/@me/guilds');
  if (serveurs.length !== 1) return json({ erreur: 'Le bot doit être dans un seul serveur.' }, 400);
  const gid = serveurs[0].id;
  let salons = await discord(env, '/guilds/' + gid + '/channels');
  if (corps.inventaire) {
    const s = await discord(env, '/guilds/' + gid + '?with_counts=true');
    const roles = await discord(env, '/guilds/' + gid + '/roles');
    const derniers = {};
    for (const c of salons.filter(c => [0, 5, 15].includes(c.type))) {
      try { derniers[c.id] = (await discord(env, '/channels/' + c.id + '/messages?limit=5')).map(m => ({ de: m.author.global_name || m.author.username, bot: !!m.author.bot, t: m.timestamp.slice(0, 16), texte: String(m.content || '').slice(0, 160), embeds: (m.embeds || []).length })); } catch (e) { derniers[c.id] = 'illisible ' + e.statut; }
    }
    return json({ serveur: { id: gid, nom: s.name, proprio: s.owner_id, membres: s.approximate_member_count, features: s.features, verification: s.verification_level, filtre: s.explicit_content_filter, notifications: s.default_message_notifications, regles: s.rules_channel_id, majs: s.public_updates_channel_id, systeme: s.system_channel_id, description: s.description, langue: s.preferred_locale },
      roles: roles.map(r => ({ id: r.id, nom: r.name, permissions: r.permissions, couleur: r.color, position: r.position, gere: r.managed, separe: r.hoist, mentionnable: r.mentionable })),
      salons: salons.map(c => ({ id: c.id, nom: c.name, type: c.type, parent: c.parent_id, position: c.position, sujet: c.topic, lent: c.rate_limit_per_user, droits: c.permission_overwrites })), derniers });
  }
  if (corps.infos) return json({ resultats: await infos(env, true) });
  if (corps.accueil) return json({ resultats: await accueil(env, gid, salons) });
  const permis = new Set(salons.map(c => c.id));
  const resultats = [];
  for (const op of corps.ops || []) {
    const m = String(op.m || 'GET').toUpperCase(), c = String(op.c || '').split('{g}').join(gid);
    const salon = /^\/channels\/(\d+)/.exec(c);
    const okChemin = (c.startsWith('/guilds/' + gid + '/') || c === '/guilds/' + gid) || (salon && permis.has(salon[1]));
    const interdit = (m === 'DELETE' && c === '/guilds/' + gid) || /\/(bans|prune)(\/|$|\?)/.test(c) || (m === 'DELETE' && /\/members\/\d+$/.test(c));
    if (!okChemin || interdit || !['GET', 'POST', 'PATCH', 'PUT', 'DELETE'].includes(m)) { resultats.push({ op: m + ' ' + c, erreur: 'refusé' }); break; }
    try {
      const r = await discord(env, c, { method: m, body: op.b });
      if (r && r.id && r.type !== undefined && c.endsWith('/channels') && m === 'POST') permis.add(r.id);
      resultats.push({ op: m + ' ' + c, ok: true, id: r && r.id, nom: r && r.name });
    } catch (e) { resultats.push({ op: m + ' ' + c, erreur: e.message }); break; }
  }
  return json({ resultats });
}

// ---------- accueil : profils, radio au hasard, question de la semaine ----------
const COMMANDES = [
  { name: 'Bloquer sur le site', type: 3, default_member_permissions: String(1 << 13) },
  { name: 'Débloquer sur le site', type: 3, default_member_permissions: String(1 << 13) },
  { name: 'site', type: 1, description: 'Le salon partagé, côté site', default_member_permissions: String(1 << 13), options: [
    { type: 1, name: 'pause', description: 'Plus personne n’écrit depuis le site (on lit toujours)' },
    { type: 1, name: 'reprise', description: 'Le site peut de nouveau écrire' },
    { type: 1, name: 'etat', description: 'Le salon est-il ouvert côté site ?' }] },
  { name: 'radio', type: 1, description: 'Une radio au hasard, quelque part dans le monde' }];
// Rôles sans aucun droit : ils disent seulement qui on est. On peut en prendre plusieurs.
const SOUTIEN = 'https://www.leetchi.com/fr/c/bivouac88-4670104';
const PROFILS = [['velo', '🚲', 'Vélo', 0x3fa66b], ['bivouac', '⛺', 'Bivouac', 0xe58e26], ['peche', '🎣', 'Pêche', 0x3f8fc4], ['festival', '🎪', 'Festival', 0xc45fb0], ['nomade', '🧭', 'Nomade', 0xd9b44a]];
const bouton = (custom_id, label, emoji, style = 2) => ({ type: 2, style, label, emoji: { name: emoji }, custom_id });
const lien = (label, emoji, url) => ({ type: 2, style: 5, label, emoji: { name: emoji }, url });
// type 4 : nouveau message, visible seulement par la personne ; type 7 : le même message, mis à jour
const discret = (type, content, boutons) => json({ type, data: { content, flags: 64, components: [{ type: 1, components: boutons }], allowed_mentions: { parse: [] } } });

function choixProfils(cfg, roles, type, debut = '') {
  const ids = cfg && cfg.profils;
  if (!ids) return reponse(debut || 'Les rôles arrivent bientôt.');
  return discret(type, debut + 'C’est quoi ton truc ? Prends un ou plusieurs rôles (en vert, ceux que tu as).',
    PROFILS.map(([cle, emoji, nom]) => bouton('profil:' + cle, nom, emoji, (roles || []).includes(ids[cle]) ? 3 : 2)));
}
async function profils(env, i, cle) {
  const cfg = await config(env), roles = i.member.roles || [];
  if (!cle) return cfg && cfg.membre && !roles.includes(cfg.membre) ? reponse('Clique d’abord sur « J’entre », puis choisis tes rôles.') : choixProfils(cfg, roles, 4);
  const id = cfg && cfg.profils && cfg.profils[cle];
  if (!id) return reponse('Ce rôle n’existe plus.');
  const a = roles.includes(id);
  await discord(env, '/guilds/' + i.guild_id + '/members/' + i.member.user.id + '/roles/' + id, { method: a ? 'DELETE' : 'PUT' });
  return choixProfils(cfg, a ? roles.filter(r => r !== id) : roles.concat(id), 7);
}

// Aidan, le personnage du bot : ses répliques sont dans salon/aidan.json
let aidanMem = null;
async function replique(env, quoi) {
  if (!aidanMem) aidanMem = await fetch(env.SITE + 'salon/aidan.json').then(r => r.ok ? r.json() : null).catch(() => null);
  const l = aidanMem && aidanMem[quoi] || [];
  return l.length ? l[Math.floor(Math.random() * l.length)] : '';
}
let radiosMem = null;
async function radioAuHasard(env, type) {
  if (!radiosMem) radiosMem = await fetch(env.SITE + 'radio/hasard.json').then(r => r.ok ? r.json() : null).catch(() => null);
  if (!radiosMem) return reponse('La radio ne répond pas, réessaie dans un moment.');
  const l = radiosMem.radios, [nom, ville, cc, cle, style] = l[Math.floor(Math.random() * l.length)];
  const mot = await replique(env, 'radio'), url = env.SITE + 'radio/#r=' + cc + ';' + cle + ';' + encodeURIComponent(nom);
  return discret(type, '📻 **' + nom.replace(/[*_`~|<>\\]/g, '') + '**\n' + ville + ', ' + radiosMem.pays[cc] + ' · ' + style + (mot && '\n*' + mot + '*'),
    [{ type: 2, style: 5, label: 'Écouter', url }, bouton('radio:autre', 'Une autre', '🎲')]);
}

// Une question par semaine, le vendredi dès 18 h (heure belge). Si personne n'a parlé depuis la précédente, le bot se tait.
async function question(env) {
  const ici = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(Date.now()));
  const part = n => ici.find(p => p.type === n).value;
  if (part('weekday') !== 'Fri' || Number(part('hour')) < 18) return;
  const cfg = await config(env), avant = JSON.parse(await env.SALON.get('question') || 'null');
  if (!cfg || cfg.pause || avant && Date.now() - avant.t < 5 * 864e5) return;
  if (avant) {
    const suite = await discord(env, '/channels/' + cfg.salon + '/messages?limit=100&after=' + avant.id);
    if (!suite.some(m => m.webhook_id ? m.author.username.endsWith(SUFFIXE) : !m.author.bot)) return;
  }
  const liste = await fetch(env.SITE + 'salon/questions.json').then(r => r.ok ? r.json() : null).catch(() => null);
  if (!liste || !liste.length) return;
  const n = avant ? avant.n + 1 : 0, mot = await replique(env, 'question');
  const r = await fetch(DISCORD + '/webhooks/' + cfg.webhook.id + '/' + cfg.webhook.token + '?wait=true', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'Aidan', avatar_url: env.SITE + 'images/aidan.jpg', content: (mot && mot + '\n') + '💬 La question de la semaine : ' + liste[n % liste.length], allowed_mentions: { parse: [] } }) });
  if (!r.ok) throw new Error('question ' + r.status);
  await env.SALON.put('question', JSON.stringify({ n, id: (await r.json()).id, t: Date.now() }));
  copieMem = null;
}

// Le salon de la radio : visible par les membres, personne n'y écrit, un seul message avec les boutons.
async function salonRadio(env, gid, salons, cfg) {
  const partage = salons.find(c => c.id === cfg.salon) || {}, droits = (partage.permission_overwrites || []).filter(d => d.id !== gid);
  let c = salons.find(x => nomDe(x) === 'radio');
  if (!c) c = await discord(env, '/guilds/' + gid + '/channels', { method: 'POST', body: { name: '📻│radio', type: 0, parent_id: partage.parent_id, topic: 'Un globe, des radios du monde entier.',
    permission_overwrites: droits.concat({ id: gid, type: 0, allow: '0', deny: String(1024 + 2048 + 2 ** 35 + 2 ** 36 + 2 ** 38) }, voix(cfg.bot)) } });   // voir, écrire, fils
  const corps = { content: '📻 **La radio du monde**\n\nUn globe avec plus de 30 000 radios. Tu le fais tourner, tu choisis une ville, tu écoutes ce qui passe là-bas en ce moment.\n\n🎲 **Surprends-moi** : Aidan t’en trouve une au hasard. Toi seul vois sa réponse.\n🌍 **Ouvrir le globe** : tu cherches toi-même.',
    components: [{ type: 1, components: [bouton('radio', 'Surprends-moi', '🎲', 1), lien('Ouvrir le globe', '🌍', env.SITE + 'radio/')] }], allowed_mentions: { parse: [] } };
  const m = (await discord(env, '/channels/' + c.id + '/messages?limit=50')).find(x => JSON.stringify(x.components || []).includes('"radio"'));
  await discord(env, '/channels/' + c.id + '/messages' + (m ? '/' + m.id : ''), { method: m ? 'PATCH' : 'POST', body: corps });
  return 'Salon radio en place.';
}

// Les espaces par rôle : fermés (🔒, on lit sans écrire) jusqu'à SEUIL membres du rôle, puis ouverts tout seuls.
// Le nom du salon dit s'il est fermé. KV espaces = { velo: { id, msg, n } } : salon, message du compteur, dernier compte affiché.
const SEUIL = 25;
// Le bot n'est pas administrateur : là où personne n'écrit, il lui faut son propre droit (voir, écrire).
const voix = id => ({ id, type: 1, allow: '3072', deny: '0' });
const ESPACES = {
  velo: ['Mécanique, chargement, longues routes, et ce bruit bizarre dans le pédalier.', 'les articles et récits de voyage à vélo', 'Niamh dit que sa monture va plus vite. Elle n’a pas de monture.'],
  bivouac: ['Tentes, réchauds, coins de nuit réussis et nuits ratées.', 'les pleines lunes, les étoiles filantes, les éclipses', 'Le bois est rentré. Il manque du monde autour.'],
  peche: ['Coups du soir, montages, et le poisson qui était grand comme ça.', 'les ouvertures et fermetures, et les poissons du mois', 'Le hibou a pêché plus que moi. On n’en parle pas.'],
  festival: ['Concerts, campings de festival, et qui y va cet été.', 'les festivals annoncés, les dates et les têtes d’affiche', 'Niamh a déjà choisi sa tenue. Pour les six prochains.'],
  nomade: ['La vie sans point de chute : bons plans, papiers, petits boulots.', 'la cueillette du mois, région par région', 'Pas d’adresse, mais un feu. C’est déjà bien.'] };
const ferme = c => String(c.name || '').startsWith('🔒│');
function texteEspace([cle, emoji, nom], n, ouvert) {
  const [quoi, flux, mot] = ESPACES[cle], plein = Math.min(10, n && Math.max(1, Math.floor(n * 10 / SEUIL)));
  return emoji + ' **L’espace ' + nom + '**\n' + quoi + '\n\n📬 **Ici arrivent déjà** : ' + flux + '.\n\n' + (ouvert ? '🔓 **C’est ouvert !** Installez-vous.' :
    '🔒 **La discussion s’ouvre à ' + SEUIL + ' membres** avec le rôle ' + nom + '.\n' + '🟩'.repeat(plein) + '⬜'.repeat(10 - plein) + ' **' + n + ' / ' + SEUIL + '**') + '\n\n*' + mot + '*';
}
const corpsEspace = (p, n, ouvert) => ({ content: texteEspace(p, n, ouvert), components: [{ type: 1, components: [bouton('espace:' + p[0], 'Je prends le rôle ' + p[2], p[1], 3)] }], allowed_mentions: { parse: [] } });
async function espaces(env, gid, salons, cfg) {
  const partage = salons.find(c => c.id === cfg.salon) || {}, droits = (partage.permission_overwrites || []).filter(d => d.id !== gid);
  const prive = droits.concat({ id: gid, type: 0, allow: '0', deny: String(1024 + 2048 + 2 ** 35 + 2 ** 38) }, voix(cfg.bot));   // voir, écrire, fils
  const parler = async c => { if (!(c.permission_overwrites || []).some(d => d.id === cfg.bot)) await discord(env, '/channels/' + c.id + '/permissions/' + cfg.bot, { method: 'PUT', body: voix(cfg.bot) }); };
  for (const c of salons) if (['bienvenue', 'annonces', 'radio'].includes(nomDe(c))) await parler(c);
  const creer = async b => { const c = await discord(env, '/guilds/' + gid + '/channels', { method: 'POST', body: Object.assign({ permission_overwrites: prive }, b) }); salons.push(c); return c; };
  const cat = salons.find(c => c.type === 4 && /Espaces/.test(c.name)) || await creer({ name: '🎒 → Espaces ←', type: 4 });
  const etat = JSON.parse(await env.SALON.get('espaces') || '{}');
  for (const p of PROFILS) {
    const c = salons.find(x => x.type === 0 && x.parent_id === cat.id && nomDe(x) === normal(p[2])) || await creer({ name: '🔒│' + p[2].toLowerCase(), type: 0, parent_id: cat.id, topic: 'S’ouvre à ' + SEUIL + ' membres avec le rôle ' + p[2] + '.' });
    await parler(c);
    const m = (await discord(env, '/channels/' + c.id + '/messages?limit=50')).find(x => JSON.stringify(x.components || []).includes('"espace:'));
    const n = (etat[p[0]] || {}).n || 0;
    const r = await discord(env, '/channels/' + c.id + '/messages' + (m ? '/' + m.id : ''), { method: m ? 'PATCH' : 'POST', body: corpsEspace(p, n, !ferme(c)) });
    const msg = m ? m.id : r.id;
    etat[p[0]] = { id: c.id, msg, n };
    if (!m || !m.pinned) {   // épinglé, pour rester trouvable sous les infos ; on retire la ligne « a épinglé un message »
      await discord(env, '/channels/' + c.id + '/messages/pins/' + msg, { method: 'PUT' });
      for (const x of await discord(env, '/channels/' + c.id + '/messages?limit=5')) if (x.type === 6) await discord(env, '/channels/' + c.id + '/messages/' + x.id, { method: 'DELETE' });
    }
  }
  await env.SALON.put('espaces', JSON.stringify(etat));
  return 'Espaces en place.';
}
// Chaque minute, depuis la garde : le compteur ne bouge que si le nombre change ; à SEUIL, le salon s'ouvre et #annonces le dit une fois.
async function compteurs(env, salons, membres) {
  const etat = JSON.parse(await env.SALON.get('espaces') || 'null'), cfg = await config(env);
  if (!etat || !cfg || !cfg.profils) return;
  let change = false;
  for (const p of PROFILS) {
    const e = etat[p[0]], role = cfg.profils[p[0]], c = e && salons.find(x => x.id === e.id);
    if (!c) continue;
    const n = membres.filter(m => !m.user.bot && (m.roles || []).includes(role)).length, ouvrir = ferme(c) && n >= SEUIL;
    if (n === e.n && !ouvrir) continue;
    if (ouvrir || ferme(c)) await discord(env, '/channels/' + c.id + '/messages/' + e.msg, { method: 'PATCH', body: corpsEspace(p, n, ouvrir) });
    if (ouvrir) {
      await discord(env, '/channels/' + c.id + '/permissions/' + role, { method: 'PUT', body: { type: 0, allow: String(1024 + 2048 + 2 ** 38), deny: '0' } });
      await discord(env, '/channels/' + c.id, { method: 'PATCH', body: { name: p[1] + '│' + p[2].toLowerCase(), topic: ESPACES[p[0]][0] } });   // dès ici, il n'est plus « fermé » : pas de deuxième annonce
      await discord(env, '/channels/' + cfg.annonces + '/messages', { method: 'POST', body: { content: '🔓 **L’espace ' + p[2] + ' est ouvert !** Vous êtes ' + n + ' : rendez-vous dans <#' + c.id + '>.', allowed_mentions: { parse: [] } } });
    }
    e.n = n; change = true;
  }
  if (change) await env.SALON.put('espaces', JSON.stringify(etat));
}
// Les infos des espaces, une fois par heure (salon/infos.json, sur le site) :
// « dates » : un message prêt, publié à son heure ; « flux » : les nouveaux articles de sites choisis, un résumé par semaine au plus.
// Chaque message mentionne le rôle de l'espace. KV infos = { faits: [...], flux: { velo: { t, attente: [{ titre, url, t }] } } }.
const JOURS_ARTICLE = 21 * 864e5;
const net = t => String(t).replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&#(x?)([0-9a-f]+);/gi, (m, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&(amp|quot|apos|lt|gt|nbsp|rsquo|lsquo|ndash|mdash|hellip);/g, (m, n) => ({ amp: '&', quot: '"', apos: '’', lt: '<', gt: '>', nbsp: ' ', rsquo: '’', lsquo: '‘', ndash: '–', mdash: '—', hellip: '…' }[n])).replace(/[\[\]*_`~|<>\\]/g, '').replace(/\s+/g, ' ').trim();
function articles(xml, garder) {
  const balise = (b, n) => (new RegExp('<' + n + '[^>]*>([\\s\\S]*?)</' + n + '>').exec(b) || [])[1] || '';
  return xml.split(/<item[ >]/).slice(1).map(x => x.slice(0, 4000).split('<description')[0]).map(b => ({ titre: net(balise(b, 'title')).slice(0, 140), url: net(balise(b, 'link')), t: Date.parse(balise(b, 'pubDate')) || 0, tout: b }))
    .filter(a => a.titre && /^https:\/\/[^\s()]+$/.test(a.url) && (!garder || new RegExp(garder, 'i').test(a.tout))).map(({ titre, url, t }) => ({ titre, url, t }));
}
async function infos(env, tout) {
  const cfg = await config(env), lieux = JSON.parse(await env.SALON.get('espaces') || 'null');
  if (!cfg || !cfg.profils || !lieux || cfg.pause) return ['Rien à faire.'];
  const d = await fetch(env.SITE + 'salon/infos.json').then(r => r.ok ? r.json() : null).catch(() => null);
  if (!d) return ['salon/infos.json introuvable.'];
  const brut = await env.SALON.get('infos'), m = JSON.parse(brut || '{"faits":[],"flux":{}}'), maintenant = Date.now(), journal = [];
  const poster = async (cle, texte) => {
    const role = cfg.profils[cle];
    await discord(env, '/channels/' + lieux[cle].id + '/messages', { method: 'POST', body: { content: '<@&' + role + '> ' + texte, allowed_mentions: { roles: [role] } } });
    journal.push(cle + ' : ' + texte.split('\n')[0]);
  };
  try {
    for (const e of d.dates || []) {
      const t = Date.parse(e.quand), id = e.espace + '|' + e.quand;
      if (!lieux[e.espace] || !(t <= maintenant && maintenant - t < 36 * 3600e3) || m.faits.includes(id)) continue;
      await poster(e.espace, e.texte);
      m.faits = m.faits.concat(id).slice(-60);
    }
    const ici = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', weekday: 'short', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(maintenant));
    const part = n => ici.find(p => p.type === n).value;
    const sources = Object.entries(d.flux || {}).flatMap(([cle, f]) => f.sources.map(s => [cle, s]));
    for (let k = 0; k < sources.length; k++) {
      if (!tout && Math.floor(maintenant / 36e5) % sources.length !== k) continue;   // une source par heure : le palier gratuit limite le calcul
      const [cle, s] = sources[k], f = m.flux[cle] = m.flux[cle] || { t: 0, attente: [], vus: [] };
      const xml = await fetch(s.url, { headers: { 'User-Agent': 'lecteur-rss/1.0' } }).then(r => r.ok ? r.text() : '').catch(() => '');
      const neufs = articles(xml, s.garder).filter(a => maintenant - a.t < JOURS_ARTICLE && !f.vus.includes(a.url));
      if (!xml) journal.push('Pas de réponse : ' + s.url);
      f.attente = f.attente.concat(neufs.map(a => Object.assign(a, { nom: s.nom }))); f.vus = f.vus.concat(neufs.map(a => a.url)).slice(-80);
    }
    for (const [cle, f] of Object.entries(d.flux || {})) {
      const x = m.flux[cle];
      if (!lieux[cle] || !x || !x.attente.length || x.t && !(part('weekday') === f.jour && Number(part('hour')) >= 17 && maintenant - x.t > 5 * 864e5)) continue;
      const choix = x.attente.sort((a, b) => b.t - a.t).slice(0, 6);
      await poster(cle, f.titre + '\n' + choix.map(a => '• [' + a.titre + '](<' + a.url + '>) · ' + a.nom).join('\n'));
      x.t = maintenant; x.attente = [];
    }
  } finally {
    const apres = JSON.stringify(m);
    if (apres !== brut) await env.SALON.put('infos', apres);
  }
  return journal.length ? journal : ['Rien de neuf.'];
}
async function rejoindre(env, i, cle) {
  const cfg = await config(env), p = PROFILS.find(x => x[0] === cle), id = cfg && cfg.profils && cfg.profils[cle];
  if (!p || !id) return reponse('Ce rôle n’existe plus.');
  if ((i.member.roles || []).includes(id)) return reponse('Tu as déjà le rôle ' + p[2] + '. Ramène du monde !');
  await discord(env, '/guilds/' + i.guild_id + '/members/' + i.member.user.id + '/roles/' + id, { method: 'PUT' });
  return reponse(p[1] + ' C’est noté, tu as le rôle ' + p[2] + '. Le compteur se met à jour dans la minute.');
}

// Met en place les rôles, /radio, le salon radio, les espaces et les boutons de #bienvenue. On peut la relancer sans risque.
async function accueil(env, gid, salons) {
  const cfg = await config(env), journal = [];
  if (!cfg) return ['Lancer /installer d’abord.'];
  const roles = await discord(env, '/guilds/' + gid + '/roles'), appli = await discord(env, '/applications/@me');
  const ids = cfg.profils || {};
  for (const [cle, emoji, nom, color] of PROFILS) {
    if (roles.some(r => r.id === ids[cle])) continue;
    ids[cle] = (await discord(env, '/guilds/' + gid + '/roles', { method: 'POST', body: { name: emoji + ' ' + nom, color, permissions: '0', hoist: false, mentionable: false } })).id;
    journal.push('Rôle ' + nom + ' créé.');
  }
  const membre = roles.find(r => r.name === 'Membre'), droit = 1n << 31n;   // utiliser les commandes, pour /radio
  if (membre && !(BigInt(membre.permissions) & droit)) {
    try { await discord(env, '/guilds/' + gid + '/roles/' + membre.id, { method: 'PATCH', body: { permissions: String(BigInt(membre.permissions) | droit) } }); journal.push('Les membres peuvent utiliser /radio.'); }
    catch (e) { journal.push('Droit « Utiliser les commandes » à donner à la main au rôle Membre (' + e.statut + ').'); }
  }
  await discord(env, '/guilds/' + gid + '/members/@me', { method: 'PATCH', body: { nick: 'Aidan' } }).then(() => journal.push('Le bot s’appelle Aidan.'), e => journal.push('Nom du bot pas changé (' + e.statut + ').'));
  await env.SALON.put('config', JSON.stringify(Object.assign(cfg, { profils: ids, membre: membre && membre.id, bot: appli.id })));
  await discord(env, '/applications/' + appli.id + '/guilds/' + gid + '/commands', { method: 'PUT', body: COMMANDES });
  journal.push('Commandes enregistrées.');
  journal.push(await salonRadio(env, gid, salons, cfg));
  journal.push(await espaces(env, gid, salons, cfg));
  // le message qui porte « J'entre » : on garde son texte et son bouton, on ajoute le reste
  const bienvenue = salons.find(c => nomDe(c) === 'bienvenue');
  const msgs = bienvenue ? await discord(env, '/channels/' + bienvenue.id + '/messages?limit=50') : [];
  const m = msgs.find(x => JSON.stringify(x.components || []).includes('"entrer"'));
  if (!m) return journal.concat('Message « J’entre » introuvable dans #bienvenue.');
  const entrer = m.components.flatMap(l => l.components || []).find(b => b.custom_id === 'entrer');
  const corps = { components: [{ type: 1, components: [entrer, bouton('profils', 'Mes rôles', '🎒'), lien('Le site', '🌐', env.SITE), lien('Soutenir', '☕', SOUTIEN)] }] };
  if (!/Nouveau sur Discord/.test(m.content)) corps.content = (m.content ? m.content + '\n\n' : '') + '**Nouveau sur Discord ?** Clique sur « J’entre », puis écris dans <#' + cfg.salon + '>. C’est tout.';
  await discord(env, '/channels/' + bienvenue.id + '/messages/' + m.id, { method: 'PATCH', body: corps });
  // l'ancien message Leetchi du bot : le bouton « Soutenir » le remplace
  for (const x of msgs) if (x.id !== m.id && x.author.bot && String(x.content).includes(SOUTIEN)) {
    await discord(env, '/channels/' + bienvenue.id + '/messages/' + x.id, { method: 'DELETE' });
    journal.push('Message de soutien retiré : ' + x.content);
  }
  return journal.concat('Boutons de #bienvenue en place.');
}

// ---------- mails du compte : confirmation de l'adresse, phrase oubliée ----------
// Le lien vient de Firebase, le mail part à notre nom. Tout refus autre que 429 fait envoyer le mail standard de Firebase par le site.
const MAX_COURRIELS_JOUR = 90;      // Gmail s'arrête à 100 par jour pour un script
const MAX_PAR_PERSONNE = 5;         // par jour et par adresse
const MAX_PAR_IP = 15;              // par jour, demandes « phrase oubliée » (sans compte)
const siteDe = (env, projet) => new URL(env.SITE).origin + (/-test$/.test(projet) ? '/lostbutfree-claude/' : '/');
const TEXTES = {
  verif: {
    sujet: 'Bienvenue ! Confirme ton adresse',
    apercu: 'Un clic, et ton compte Lost but Free est prêt.',
    surtitre: 'Dernière étape',
    titre: 'Bienvenue dans l’aventure',
    avant: ['Ton compte Lost but Free est presque prêt. Il ne reste qu’à confirmer que cette adresse est bien la tienne.'],
    bouton: 'Confirmer mon adresse',
    note: 'Ouvre ce lien sur l’appareil où tu as créé ton compte. Si tu l’ouvres ailleurs, reviens ensuite sur le premier pour terminer.',
    espaces: true,
    fin: 'Tu n’as pas créé de compte ? Ignore ce mail, il ne se passera rien.'
  },
  phrase: {
    sujet: 'Choisis une nouvelle phrase secrète',
    apercu: 'Prépare ta clé de secours avant d’ouvrir le lien.',
    surtitre: 'Mon espace',
    titre: 'Phrase secrète oubliée ?',
    avant: ['Ça arrive. Tu peux en choisir une nouvelle et retrouver ton compte.', 'Prends d’abord ta clé de secours, celle que tu as notée en créant ton compte : elle te sera demandée.'],
    bouton: 'Choisir une nouvelle phrase',
    note: 'Ce lien ne sert qu’une fois. S’il ne marche plus, redemande un mail depuis Mon espace.',
    fin: 'Tu n’as rien demandé ? Ignore ce mail, ta phrase secrète ne change pas.'
  }
};
// [image, nom, texte, page] : les images sont dans images/mail/ du site. Les mails déjà reçus les affichent encore : ne pas les supprimer ni les renommer.
const ESPACES_MAIL = [
  ['bivouac88', 'Bivouac88', 'Le voyage à vélo, le carnet et tes spots.', 'bivouac88/resume.html'],
  ['waves', 'Lost in Waves', 'Les radios du monde, et tes préférées.', 'radio/'],
  ['frames', 'Lost in Frames', 'Tes films, tes séries et l’épisode suivant.', 'lost-in-frames/'],
  ['sauce', 'Lost in Sauce', 'Quoi cuisiner avec un réchaud et une casserole.', 'popote/'],
  ['found', 'Lost & Found', 'Le coin du feu, pour discuter ensemble.', '#salon']
];
// Mise en page en tableaux et styles dans les balises : Gmail et Outlook ignorent le reste. Sans les images, tout reste lisible.
export function ecrireCourriel(genre, lien, site) {
  const t = TEXTES[genre], h = x => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/ ([?!:;])/g, '&nbsp;$1');
  const serif = "font-family:Georgia,'Times New Roman',serif;", mono = "font-family:'Courier New',Courier,monospace;";
  const table = (style, dedans, plus) => '<table role="presentation" cellpadding="0" cellspacing="0" border="0" ' + (plus || 'width="100%"') + ' style="' + style + '">' + dedans + '</table>';
  const p = x => '<p style="margin:0 0 14px;' + serif + 'font-size:17px;line-height:1.6;color:#ded2bd">' + h(x) + '</p>';
  const surtitre = x => '<p style="margin:0 0 10px;' + mono + 'font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#e58e26">' + h(x) + '</p>';
  const espaces = !t.espaces ? '' : '<tr><td style="padding:30px 28px 14px;border-top:1px solid #342a22">' + '<div style="text-align:center">' + surtitre('Un seul compte') +
    '<h2 style="margin:0 0 20px;' + serif + 'font-size:22px;line-height:1.3;font-weight:bold;color:#f2ebd9">Il te suit partout</h2></div>' +
    ESPACES_MAIL.map(([image, nom, texte, page]) => table('margin:0 0 16px', '<tr><td width="56" valign="middle"><a href="' + h(site + page) + '"><img src="' + h(site) + 'images/mail/' + image + '.png" width="56" height="56" alt="" style="display:block;border:0;border-radius:12px"></a></td>' +
      '<td valign="middle" style="padding-left:16px;' + serif + 'font-size:15px;line-height:1.45;color:#b8ab95"><a href="' + h(site + page) + '" style="font-size:18px;font-weight:bold;color:#f2ebd9;text-decoration:none">' + h(nom) + '</a><br>' + h(texte) + '</td></tr>')).join('') + '</td></tr>';
  const html = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>' + h(t.sujet) + '</title></head>' +
    '<body style="margin:0;padding:0;background:#12100e"><div style="display:none;max-height:0;overflow:hidden;color:#12100e">' + h(t.apercu) + '</div>' +
    table('background:#12100e', '<tr><td align="center" style="padding:24px 10px">' +
      table('max-width:600px;background:#1b1612;border:1px solid #5c4a3b;border-radius:14px;overflow:hidden',
        '<tr><td align="center" style="' + serif + 'font-size:26px;font-weight:bold;color:#f2ebd9"><a href="' + h(site) + '" style="color:#f2ebd9;text-decoration:none"><img src="' + h(site) + 'images/mail/banniere.jpg" width="600" alt="LOST BUT FREE" style="display:block;width:100%;height:auto;border:0;border-radius:13px 13px 0 0"></a></td></tr>' +
        '<tr><td align="center" style="padding:26px 28px 30px">' + surtitre(t.surtitre) +
          '<h1 style="margin:0 0 16px;' + serif + 'font-size:30px;line-height:1.25;font-weight:bold;color:#ffffff">' + h(t.titre) + '</h1>' + t.avant.map(p).join('') +
          table('margin:14px auto 22px', '<tr><td align="center" bgcolor="#e58e26" style="border-radius:10px;border-bottom:3px solid #a8620f"><a href="' + h(lien) + '" style="display:inline-block;padding:16px 30px;' + serif + 'font-size:18px;font-weight:bold;color:#1b1206;text-decoration:none">' + h(t.bouton) + '</a></td></tr>', 'align="center"') +
          '<p style="margin:0;' + serif + 'font-size:14px;line-height:1.55;color:#b8ab95">' + h(t.note) + '</p></td></tr>' + espaces +
        '<tr><td align="center" style="padding:24px 28px;border-top:1px solid #342a22;' + serif + 'font-size:17px;line-height:1.5;font-style:italic;color:#f2ebd9">À bientôt sur la route,<br><span style="font-size:22px;color:#e58e26">Tito</span></td></tr>', 'width="100%" bgcolor="#1b1612"') +
      table('max-width:600px', '<tr><td align="center" style="padding:20px 18px 6px;' + serif + 'font-size:13px;line-height:1.6;color:#a89b86">' + h(t.fin) +
        '<br>Le bouton ne marche pas&nbsp;? Copie cette adresse dans ton navigateur&nbsp;:<br><a href="' + h(lien) + '" style="color:#e58e26;word-break:break-all">' + h(lien) + '</a></td></tr>') +
    '</td></tr>', 'width="100%" bgcolor="#12100e"') + '</body></html>';
  const texte = [t.titre, ...t.avant, t.bouton + ' :\n' + lien, t.note, ...(t.espaces ? ['Un seul compte, il te suit partout :\n' + ESPACES_MAIL.map(e => '- ' + e[1] + ' : ' + e[2]).join('\n')] : []), 'À bientôt sur la route,\nTito', t.fin].join('\n\n');
  return { sujet: t.sujet, html, texte };
}
async function empreinte(x) { return enB64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x))).slice(0, 22); }
// Le script de l'adresse Gmail dédiée (courrier/Code.gs) envoie le mail
async function envoyer(env, a, m) {
  const r = await fetch(env.COURRIEL_SCRIPT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cle: env.COURRIEL_CLE, a, sujet: m.sujet, html: m.html, texte: m.texte }) });
  const d = await r.json().catch(() => ({}));
  if (!d.ok) throw new Error('Envoi du mail : ' + r.status + ' ' + String(d.erreur || '').slice(0, 200));
}
async function courriel(env, req) {
  if (!env.COURRIEL_CLE || !env.COURRIEL_SCRIPT || !env.GOOGLE_CLE) return json({ erreur: 'Pas encore branché.' }, 503);
  const c = await req.json().catch(() => ({})), genre = c.genre;
  let adresse, projet;
  if (genre === 'verif') {
    const qui = await compte(env, req);   // l'adresse vient du jeton, jamais de la demande
    if (!qui || !qui.email) return json({ erreur: 'Connexion expirée.' }, 401);
    if (qui.verifie) return json({ ok: true });
    adresse = qui.email; projet = qui.projet;
  } else if (genre === 'phrase') {
    adresse = String(c.adresse || '').trim(); projet = String(c.base || '');
    if (adresse.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) return json({ erreur: 'Adresse à vérifier.' }, 400);
    if (!String(env.FIREBASE_PROJECTS || env.FIREBASE_PROJECT || '').split(',').map(x => x.trim()).includes(projet)) return json({ erreur: 'Base inconnue.' }, 400);
  } else return json({ erreur: 'Demande inconnue.' }, 400);

  // freins : un mail par minute et 5 par jour par adresse, un plafond par connexion internet, un plafond général
  const jour = jourDe(Date.now()), compteur = async cle => Number(await env.SALON.get(cle) || 0);
  const plusUn = (cle, n) => env.SALON.put(cle, String(n + 1), { expirationTtl: 2 * 86400 });
  const e = await empreinte(projet + ':' + adresse.toLowerCase()), kA = 'mail:a:' + jour + ':' + e, kPause = 'mail:p:' + e, kT = 'mail:t:' + jour;
  const [nA, pause, nT] = await Promise.all([compteur(kA), env.SALON.get(kPause), compteur(kT)]);
  if (pause) return json({ erreur: 'Un mail vient de partir. Attends une minute avant d’en redemander un.' }, 429);
  if (nA >= MAX_PAR_PERSONNE) return json({ erreur: 'Déjà plusieurs mails envoyés aujourd’hui à cette adresse. Regarde dans les indésirables, ou réessaie demain.' }, 429);
  if (genre === 'phrase') {
    const kI = 'mail:i:' + jour + ':' + await empreinte(req.headers.get('CF-Connecting-IP') || '?'), nI = await compteur(kI);
    if (nI >= MAX_PAR_IP) return json({ erreur: 'Trop de demandes aujourd’hui. Réessaie demain.' }, 429);
    await plusUn(kI, nI);
  }
  if (nT >= MAX_COURRIELS_JOUR) return json({ erreur: 'Plafond du jour atteint.' }, 503);
  await env.SALON.put(kPause, '1', { expirationTtl: 60 });
  try {
    let d;
    try { d = await google(env, 'https://identitytoolkit.googleapis.com/v1/projects/' + projet + '/accounts:sendOobCode', { requestType: genre === 'verif' ? 'VERIFY_EMAIL' : 'PASSWORD_RESET', email: adresse, returnOobLink: true }); }
    catch (x) { if (genre === 'phrase' && /EMAIL_NOT_FOUND/.test(x.message)) return json({ ok: true }); throw x; }   // ne dit pas si l'adresse a un compte
    const code = d.oobCode || (d.oobLink && new URL(d.oobLink).searchParams.get('oobCode'));
    if (!code) { if (genre === 'phrase') return json({ ok: true }); throw new Error('Google n’a pas donné de lien.'); }
    const site = siteDe(env, projet);
    await envoyer(env, adresse, ecrireCourriel(genre, site + 'espace/?mode=' + (genre === 'verif' ? 'verifyEmail' : 'resetPassword') + '&oobCode=' + encodeURIComponent(code), site));
  } catch (x) { await env.SALON.delete(kPause); throw x; }
  await Promise.all([plusUn(kA, nA), plusUn(kT, nT)]);
  return json({ ok: true });
}

// ---------- aiguillage ----------
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    if (req.method === 'OPTIONS') return cors(env, req, new Response(null, { status: 204 }));
    try {
      if (u.pathname === '/interactions' && req.method === 'POST') return await interactions(env, req);
      if (u.pathname === '/installer') return await installer(env, req);
      if (u.pathname === '/admin' && req.method === 'POST') return await admin(env, req);
      let rep;
      if (u.pathname === '/etat') {
        const cfg = await config(env);
        rep = json(cfg ? { nom: cfg.nom, invitation: cfg.invitation, pause: !!cfg.pause, pret: true, enLigne: await presence(env, cfg), reactions: true } : { nom: env.NOM || NOM_DEFAUT, pret: false }, 200, { 'Cache-Control': 'public, max-age=30' });
      } else if (u.pathname === '/messages') rep = await messages(env, req, ctx);
      else if (/^\/photo\/\d{5,25}$/.test(u.pathname)) rep = await photo(env, u.pathname.slice(7));
      else if (/^\/copie\/(public|journal)$/.test(u.pathname) && req.method === 'GET') rep = await copieVoyage(env, u.pathname.slice(7));
      else if (u.pathname === '/flux.xml') rep = await fluxRss(env);
      else if (u.pathname === '/suivre' && (req.method === 'GET' || req.method === 'POST')) rep = await suivre(env, req);
      else if (u.pathname === '/reagir' && req.method === 'POST') rep = await reagir(env, req, ctx);
      else if (u.pathname === '/moi' && req.method === 'GET') rep = await moi(env, req);
      else if (u.pathname === '/chiffres' && req.method === 'GET') rep = await chiffres(env, req);
      else if (u.pathname === '/ecrire' && req.method === 'POST') rep = await ecrire(env, req);
      else if (u.pathname === '/courriel' && req.method === 'POST') rep = await courriel(env, req);
      else if (u.pathname === '/effacer-moi' && req.method === 'POST') rep = await effacerMoi(env, req);
      else rep = json({ erreur: 'Rien ici.' }, 404);
      return cors(env, req, rep);
    } catch (e) {
      console.error(e && e.stack || e);
      return cors(env, req, json({ erreur: 'Le salon ne répond pas pour l’instant.' }, 502));
    }
  },
  // cron « * * * * * » : le journal de #moderation chaque minute, les notifications en attente chaque minute, les annonces toutes les 15 minutes
  async scheduled(evt, env, ctx) {
    const minute = new Date(evt.scheduledTime || Date.now()).getUTCMinutes();
    if (evt.cron !== '* * * * *' || minute % 15 === 0) { await veille(env).catch(e => console.error(e)); await question(env).catch(e => console.error(e)); }
    else await pousser(env).catch(e => console.error(e));   // jamais dans le même passage que les annonces
    await garde(env).catch(e => console.error(e));
    if (minute === 7) { await infos(env).catch(e => console.error(e)); await releve(env).catch(e => console.error(e)); }
  }
};
