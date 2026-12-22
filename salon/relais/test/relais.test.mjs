// Essai du relais avec un faux Discord et un faux Firebase : node salon/relais/test/relais.test.mjs
import assert from 'node:assert/strict';
import { webcrypto as C } from 'node:crypto';
const W = (await import('../worker.js')).default;
const kv = new Map(); const SALON = { get: async k => kv.has(k) ? kv.get(k) : null, put: async (k, v) => kv.set(k, v), delete: async k => kv.delete(k) };
const store = new Map(); globalThis.caches = { default: { match: async r => store.get(r.url)?.clone(), put: async (r, v) => store.set(r.url, v), delete: async r => store.delete(r.url) } };
// Firebase
const rsa = await C.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1,0,1]), hash: 'SHA-256' }, true, ['sign','verify']);
const jwk = Object.assign(await C.subtle.exportKey('jwk', rsa.publicKey), { kid: 'k1', alg: 'RS256', use: 'sig' });
const b = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
async function jeton(uid, o = {}) { const n = Math.floor(Date.now()/1000); const h = b({alg:'RS256',kid:'k1'}), p = b(Object.assign({aud:'proj-test', iss:'https://securetoken.google.com/proj-test', sub: uid, iat: n-10, exp: n+3600, email_verified: true}, o));
  const s = Buffer.from(await C.subtle.sign('RSASSA-PKCS1-v1_5', rsa.privateKey, Buffer.from(h+'.'+p))).toString('base64url'); return h+'.'+p+'.'+s; }
// Ed25519 Discord
const ed = await C.subtle.generateKey({ name: 'Ed25519' }, true, ['sign','verify']);
const pub = Buffer.from(await C.subtle.exportKey('raw', ed.publicKey)).toString('hex');
// faux Discord
const msgs = []; let nid = 100; const appels = [];
globalThis.fetch = async (url, o = {}) => {
  url = String(url); appels.push((o.method||'GET') + ' ' + url.replace('https://discord.com/api/v10',''));
  const r = (d, s=200) => new Response(d === null ? null : JSON.stringify(d), { status: s });
  if (url.includes('jwk')) return r({ keys: [jwk] });
  if (url.includes('?journal=1')) return r({ pages: [{ id: 'J1', titre: 'Le vélo est là', t: 1 }].concat(globalThis.J2 ? [{ id: 'J2', titre: 'Deuxième page', t: 2 }] : []) });
  if (url.includes(':runQuery')) return r([{ document: { name: 'projects/p/databases/(default)/documents/prises/P1', fields: { esp: { stringValue: 'Brochet' }, ta: { integerValue: '72' }, pseudo: { stringValue: 'Mousse' }, lac: { stringValue: 'LAC SECRET' }, lat: { doubleValue: 50.1 }, at: { integerValue: '1' } } } }].concat(globalThis.P2 ? [{ document: { name: 'x/prises/P2', fields: { esp: { stringValue: 'Perche' }, lac: { stringValue: 'LAC SECRET' }, at: { integerValue: '2' } } } }] : []));
  if (url.includes('?public=1')) return r(globalThis.PUBLIC || {});
  if (url.startsWith('https://media.discordapp.net/')) return new Response('IMG', { headers: { 'Content-Type': 'image/webp' } });
  if (/\/reactions\//.test(url)) return r(null, 204);
  if (url.includes('?livre=1')) return r({ messages: [{ id: 'm1', qui: 'Ana', ville: 'Namur', texte: 'Bonne route' }] });
  const GET = (o.method||'GET')==='GET'; const p = url.replace('https://discord.com/api/v10', '').split('?')[0]; const corps = o.body ? JSON.parse(o.body) : null;
  if (p === '/applications/@me' && GET) return r({ id: 'APP', verify_key: pub, flags: 0 });
  if (p === '/applications/@me') return r({});
  if (p === '/users/@me/guilds') return r([{ id: 'G' }]);
  if (p === '/guilds/G' && GET) return r({ id: 'G', approximate_presence_count: 4, owner_id: 'TITO', features: [], verification_level: 0 });
  if (p === '/guilds/G') return r({});
  if (p === '/guilds/G/channels' && GET) return r(globalThis.SALONS || []);
  if (p === '/guilds/G/members') return globalThis.MEMBRES ? r(globalThis.MEMBRES) : r({ message: 'Missing Access' }, 403);
  if (p === '/guilds/G/audit-logs') return r(globalThis.AUDIT || { audit_log_entries: [], users: [] });
  if (p === '/channels/CE/messages' && GET) return r(globalThis.MSG_CE || []);
  if (p === '/channels/CMOD/messages' && !GET) { (globalThis.JOURNAL ||= []).push(corps); return r({ id: '1' }); }
  if (p === '/channels/CE/messages' && !GET) { (globalThis.ACCUEIL ||= []).push(corps); return r({ id: '2' }); }
  if (p === '/guilds/G/channels') return r({ id: 'C' + (nid++), name: corps.name, type: corps.type });
  if (/\/channels\/\w+\/webhooks$/.test(p)) return r({ id: 'WH', token: 'TOK' });
  if (/\/invites$/.test(p)) return r({ code: 'abc' });
  if (/\/commands$/.test(p)) return r([]);
  if (p.startsWith('/webhooks/WH/TOK/messages/')) { const id = p.split('/').pop(); const i = msgs.findIndex(m => m.id === id); if (i >= 0) msgs.splice(i, 1); return r(null, 204); }
  if (p === '/webhooks/WH/TOK') { const m = { id: String(nid++), type: 0, webhook_id: 'WH', author: { id: 'WH', username: corps.username }, avatar_url: corps.avatar_url, content: corps.content || '', embeds: corps.embeds || [], timestamp: new Date().toISOString() }; msgs.unshift(m); return r(m); }
  if (/\/channels\/\w+\/messages$/.test(p) && !GET) return r({ id: String(nid++) });
  if (/crosspost$/.test(p)) return r({});
  if (/\/channels\/\w+\/messages$/.test(p)) return r(msgs.slice(0, 50));
  if (p === '/guilds/G/roles') return r([{ id: 'RM', name: 'Membre' }]);
  if (/\/members\/\w+\/roles\/RM$/.test(p)) return r(null, 204);
  throw new Error('inattendu ' + p);
};
const env = { SALON, DISCORD_TOKEN: 'x', INSTALL_SECRET: 'secret phrase', FIREBASE_PROJECT: 'proj-test', FIREBASE_KEY: 'cle-publique', SITE: 'https://lostbutfree.github.io/lostbutfree-claude/', API: 'https://script.google.com/x/exec' };
const ctx = { waitUntil: p => p };
const R = (chemin, o = {}) => W.fetch(new Request('https://lbf-salon-test.x.workers.dev' + chemin, Object.assign({ headers: { Origin: 'https://lostbutfree.github.io' } }, o)), env, ctx);
const J = async r => [r.status, await r.json()];

assert.equal((await R('/installer?cle=faux')).status, 403);
await R("/installer?cle=secret%20phrase");
const cfg = JSON.parse(kv.get('config')); assert.equal(cfg.nom, 'Lost & Found'); assert.equal(cfg.annoncesPubliques, true);
assert.ok(appels.some(a => a.includes('PATCH /applications/@me')));
assert.ok(kv.get('vus').includes('j:J1'));   // l'existant n'est pas annoncé
let [s, d] = await J(await R('/etat')); assert.equal(d.nom, 'Lost & Found'); assert.equal(d.invitation, 'https://discord.gg/abc');
// écrire
const t1 = await jeton('u1'), t2 = await jeton('u2');
const E = (t, corps) => R('/ecrire', { method: 'POST', headers: { Origin: 'https://lostbutfree.github.io', Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
[s, d] = await J(await E('abc.def.ghi', { texte: 'x', pseudo: 'Lilou' })); assert.equal(s, 401);
[s, d] = await J(await E(await jeton('u3', { email_verified: false }), { texte: 'x', pseudo: 'Lilou' })); assert.equal(s, 403);
[s, d] = await J(await E(await jeton('u3', { aud: 'autre' }), { texte: 'x', pseudo: 'Lilou' })); assert.equal(s, 401);
[s, d] = await J(await E(t1, { texte: 'Salut tout le monde', pseudo: 'Tito_officiel' })); assert.equal(s, 400); console.log(d.erreur);
[s, d] = await J(await E(t1, { texte: 'va sur www.spam.com', pseudo: 'Lilou' })); assert.equal(s, 400);
[s, d] = await J(await E(t1, { texte: 'Je découvre le site @everyone', pseudo: 'Lilou' })); assert.equal(s, 200, JSON.stringify(d));
const envoye = msgs[0]; assert.equal(envoye.author.username, 'Lilou · site');
[s, d] = await J(await E(t1, { texte: 'encore', pseudo: 'Lilou' })); assert.equal(s, 429);
[s, d] = await J(await E(t2, { texte: 'moi aussi', pseudo: 'lilou' })); assert.equal(s, 409);
// un seul relais pour le test et le vrai site : deux bases acceptées, une personne = son adresse
env.FIREBASE_PROJECTS = 'proj-test, proj-prod';
const prodA = await jeton('pA', { aud: 'proj-prod', iss: 'https://securetoken.google.com/proj-prod', email: 'Mia@exemple.be' });
const testA = await jeton('tA', { email: 'mia@exemple.be' });
const prodB = await jeton('pB', { aud: 'proj-prod', iss: 'https://securetoken.google.com/proj-prod', email: 'zoe@exemple.be' });
[s, d] = await J(await E(await jeton('x9', { aud: 'proj-prod', iss: 'https://securetoken.google.com/proj-test' }), { texte: 'x', pseudo: 'Mia' })); assert.equal(s, 401);
[s, d] = await J(await E(prodA, { texte: 'depuis le vrai site', pseudo: 'Mia' })); assert.equal(s, 200, JSON.stringify(d));
[s, d] = await J(await E(testA, { texte: 'depuis le site de test', pseudo: 'Mia' })); assert.equal(s, 200, JSON.stringify(d));
[s, d] = await J(await E(prodB, { texte: 'je veux ce pseudo', pseudo: 'mia' })); assert.equal(s, 409);
delete env.FIREBASE_PROJECTS;
[s, d] = await J(await E(prodB, { texte: 'base non listée', pseudo: 'Zoe' })); assert.equal(s, 401);
// un message Discord de Tito
globalThis.X=1; msgs.unshift({ id: '900', type: 0, author: { id: 'TITO', username: 'tito88', global_name: 'Tito' }, content: 'Bienvenue <@555> !', mentions: [{ id: '555', username: 'lilou' }], timestamp: new Date().toISOString(), attachments: [{}] });
store.clear();
[s, d] = await J(await R('/messages')); console.log(d.messages);
assert.equal(d.messages.at(-1).tito, true); assert.equal(d.messages.at(-1).texte, 'Bienvenue @lilou !'); assert.equal(d.messages.at(-1).piece, true);
assert.equal(d.messages.find(m => m.source === 'site').nom, 'Lilou');
// annonces
globalThis.J2 = true; await W.scheduled({}, env, ctx);
store.clear(); [s, d] = await J(await R('/messages')); assert.equal(d.messages.at(-1).annonce.titre, 'Deuxième page'); assert.ok(appels.some(a => /crosspost/.test(a)));
await W.scheduled({}, env, ctx); assert.equal(msgs.filter(m => (m.embeds||[]).length).length, 1);  // pas deux fois
globalThis.P2 = true; await W.scheduled({}, env, ctx);
const ap = msgs.find(m => (m.embeds||[])[0]?.title?.includes('Perche')); assert.ok(ap); assert.equal(ap.embeds[0].title, '🎣 Un membre : Perche'); assert.ok(!JSON.stringify(msgs).includes('LAC SECRET'));
assert.ok(!msgs.some(m => JSON.stringify(m).includes('Brochet')));  // ancienne prise : pas annoncée
// interactions
async function I(corps, signer = true) { const ts = String(Date.now()); const txt = JSON.stringify(corps);
  const sig = Buffer.from(await C.subtle.sign('Ed25519', ed.privateKey, Buffer.from(ts + txt))).toString('hex');
  return W.fetch(new Request('https://x/interactions', { method: 'POST', body: txt, headers: { 'X-Signature-Ed25519': signer ? sig : '00'.repeat(64), 'X-Signature-Timestamp': ts } }), env, ctx); }
assert.equal((await I({ type: 1 }, false)).status, 401);
[s, d] = await J(await I({ type: 1 })); assert.equal(d.type, 1);
[s, d] = await J(await I({ type: 2, data: { name: 'Bloquer sur le site', target_id: envoye.id, resolved: { messages: { [envoye.id]: envoye } } } })); console.log(d.data.content);
const t1b = await jeton('u1'); kv.set('u:u1', JSON.stringify(Object.assign(JSON.parse(kv.get('u:u1')), { dernier: 0 })));
[s, d] = await J(await E(t1b, { texte: 'retour', pseudo: 'Lilou' })); assert.equal(s, 403);
[s, d] = await J(await I({ type: 2, data: { name: 'Débloquer sur le site', target_id: envoye.id, resolved: { messages: { [envoye.id]: envoye } } } }));
[s, d] = await J(await I({ type: 2, data: { name: 'site', options: [{ name: 'pause' }] } })); console.log(d.data.content);
[s, d] = await J(await E(t1b, { texte: 'retour', pseudo: 'Lilou' })); assert.equal(s, 423);
await I({ type: 2, data: { name: 'site', options: [{ name: 'reprise' }] } });
// bouton d'entrée
appels.length = 0;
[s, d] = await J(await I({ type: 3, guild_id: 'G', data: { custom_id: 'entrer' }, member: { user: { id: 'U9' }, roles: [] } })); assert.match(d.data.content, /Bienvenue/);
assert.ok(appels.some(a => a === 'PUT /guilds/G/members/U9/roles/RM'));
[s, d] = await J(await I({ type: 3, guild_id: 'G', data: { custom_id: 'entrer' }, member: { user: { id: 'U9' }, roles: ['RM'] } })); assert.match(d.data.content, /déjà membre/);
[s, d] = await J(await E(t1b, { texte: 'retour', pseudo: 'Lilou' })); assert.equal(s, 200);
// suppression du compte
const avant = msgs.filter(m => m.author.username === 'Lilou · site').length; assert.equal(avant, 2);
[s, d] = await J(await R('/effacer-moi', { method: 'POST', headers: { Authorization: 'Bearer ' + t1b } })); assert.equal(d.effaces, 2);
assert.equal(msgs.filter(m => m.author.username === 'Lilou · site').length, 0); assert.equal(kv.has('p:lilou'), false);
// cors
const o = await R('/etat'); assert.equal(o.headers.get('Access-Control-Allow-Origin'), 'https://lostbutfree.github.io');
// administration
const A = (cle, corps) => R('/admin', { method: 'POST', headers: { 'X-Cle': cle, 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
assert.equal((await A('faux', { inventaire: true })).status, 403);
env.ADMIN_SECRET = 'cle admin';
[s, d] = await J(await A('cle admin', { ops: [{ m: 'PATCH', c: '/guilds/{g}', b: { name: 'X' } }] })); assert.equal(d.resultats[0].ok, true);
[s, d] = await J(await A('cle admin', { ops: [{ m: 'DELETE', c: '/guilds/{g}' }] })); assert.equal(d.resultats[0].erreur, 'refusé');
[s, d] = await J(await A('cle admin', { ops: [{ m: 'PUT', c: '/guilds/{g}/bans/1' }] })); assert.equal(d.resultats[0].erreur, 'refusé');
[s, d] = await J(await A('cle admin', { ops: [{ m: 'GET', c: '/guilds/AUTRE/channels' }] })); assert.equal(d.resultats[0].erreur, 'refusé');
[s, d] = await J(await A('cle admin', { ops: [{ m: 'POST', c: '/channels/INCONNU/messages', b: { content: 'x' } }] })); assert.equal(d.resultats[0].erreur, 'refusé');
// accueil après le bouton
globalThis.SALONS = [{ id: 'CMOD', name: 'moderation', type: 0 }, { id: 'CE', name: 'entraide', type: 0 }];
await I({ type: 3, guild_id: 'G', data: { custom_id: 'entrer' }, member: { user: { id: 'U7' }, roles: [] } });
assert.match(globalThis.ACCUEIL[0].content, /Bienvenue <@U7>/); assert.deepEqual(globalThis.ACCUEIL[0].allowed_mentions, { users: ['U7'] });
// garde : 1er passage = état mémorisé sans rien publier
const id = (jours) => String((BigInt(Date.now() - jours * 864e5 - 1420070400000) << 22n));
const m = (i, txt, ed) => ({ id: i, author: { username: 'ana', global_name: 'Ana' }, content: txt, edited_timestamp: ed || null });
globalThis.MEMBRES = [{ user: { id: id(400), username: 'tito' } }];
globalThis.MSG_CE = [m('300', 'trois'), m('200', 'deux'), m('100', 'un')];
globalThis.AUDIT = { audit_log_entries: [{ id: '10', action_type: 1 }], users: [] };
const G = () => W.scheduled({ cron: '* * * * *', scheduledTime: Date.parse('2026-12-22T10:01:00Z') }, env, ctx);
await G(); assert.equal(globalThis.JOURNAL, undefined);
// 2e passage : une arrivée (compte récent), un départ, un message supprimé, un modifié, une sourdine
const nouveau = id(0.5);
globalThis.MEMBRES = [{ user: { id: nouveau, username: 'bob' } }];
globalThis.MSG_CE = [m('400', 'quatre'), m('300', 'trois corrigé', '2026-12-22T10:00:00Z'), m('100', 'un')];
globalThis.AUDIT = { audit_log_entries: [{ id: '11', action_type: 24, user_id: 'T', target_id: nouveau, changes: [{ key: 'communication_disabled_until', new_value: '2026-12-23' }] }, { id: '10', action_type: 1 }], users: [{ id: 'T', username: 'tito' }, { id: nouveau, username: 'bob' }] };
await G();
const titres = globalThis.JOURNAL.flatMap(x => x.embeds.map(e => e.title + ' | ' + e.description));
console.log(titres.join('\n'));
assert.ok(titres.some(x => x.startsWith('➕ Arrivée') && x.includes('très récent')));
assert.ok(titres.some(x => x.startsWith('➖ Départ') && x.includes('tito')));
assert.ok(titres.some(x => x.startsWith('🗑️') && x.includes('deux')));
assert.ok(titres.some(x => x.startsWith('✏️') && x.includes('Avant : trois') && x.includes('trois corrigé')));
assert.ok(titres.some(x => x.startsWith('🔇') && x.includes('bob')));
// 3e passage sans changement : rien de neuf
const nbJournal = globalThis.JOURNAL.length; await G(); assert.equal(globalThis.JOURNAL.length, nbJournal);
// réactions, photos, avatars, nombre en ligne, étapes
await I({ type: 2, data: { name: 'site', options: [{ name: 'reprise' }] } });
const vrai = Date.now; let decalage = 0; Date.now = () => vrai() + decalage;   // avancer l'horloge = copie de 10 s périmée
const relire = async () => { decalage += 11e3; store.clear(); return (await J(await R('/messages')))[1].messages; };
[s, d] = await J(await R('/etat')); assert.equal(d.enLigne, 4); assert.equal(d.reactions, true);
const tv = await jeton('u7'), tw = await jeton('u8');
[s, d] = await J(await E(tv, { texte: 'avec avatar', pseudo: 'Fanny', avatar: 'renard-foret' })); assert.equal(s, 200);
const mv = msgs[0]; assert.equal(mv.avatar_url, env.SITE + 'images/avatars/renard-foret.png');
[s, d] = await J(await E(tw, { texte: 'avatar bidon', pseudo: 'Paulo', avatar: '../../x' })); assert.equal(s, 200); assert.equal(msgs[0].avatar_url, undefined);
msgs.unshift({ id: '900000001', type: 0, author: { id: 'D', username: 'dan' }, content: '', timestamp: new Date().toISOString(),
  attachments: [{ id: '777770', filename: 'a.jpg', content_type: 'image/jpeg', size: 5e5, width: 3000, height: 1500, url: 'https://cdn.discordapp.com/a.jpg', proxy_url: 'https://media.discordapp.net/a.jpg?ex=1' },
    { id: '777771', filename: 'SPOILER_b.jpg', content_type: 'image/jpeg', size: 5e5, url: 'https://cdn.discordapp.com/b.jpg' }],
  reactions: [{ count: 2, me: true, emoji: { id: null, name: '❤' } }, { count: 1, me: false, emoji: { id: '5', name: 'perso' } }] });
let fil = await relire();
assert.equal(fil.find(x => x.id === mv.id).avatar, 'renard-foret'); assert.equal(fil.find(x => x.nom === 'Paulo').avatar, undefined);
let ph = fil.find(x => x.id === '900000001'); assert.deepEqual(ph.photos.map(x => x.id), ['777770']); assert.equal(ph.piece, true); assert.deepEqual(ph.reactions, [{ e: '❤', n: 1 }]);
let rp = await R('/photo/777770'); assert.equal(rp.status, 200); assert.equal(rp.headers.get('Content-Type'), 'image/webp'); assert.ok(appels.some(a => a.includes('media.discordapp.net/a.jpg?ex=1&width=1000&height=500')));
assert.equal((await R('/photo/777771')).status, 404); assert.equal((await R('/photo/123456')).status, 404); assert.equal((await R('/photo/../x')).status, 404);
const RE = (t, c) => R('/reagir', { method: 'POST', headers: { Authorization: 'Bearer ' + t }, body: JSON.stringify(c) });
assert.equal((await RE('a.b.c', { id: '900000001', emoji: '❤️', oui: true })).status, 401);
assert.equal((await RE(tv, { id: '900000001', emoji: '💩', oui: true })).status, 400);
assert.equal((await RE(tv, { id: '1', emoji: '❤️', oui: true })).status, 404);
appels.length = 0;
for (const t of [tv, tv, tw]) assert.equal((await RE(t, { id: '900000001', emoji: '❤️', oui: true })).status, 200);
assert.equal(appels.filter(a => a.startsWith('PUT') && a.includes('/reactions/')).length, 1);   // le bot ne pose qu'une réaction
ph = (await relire()).find(x => x.id === '900000001'); assert.deepEqual(ph.reactions, [{ e: '❤️', n: 3 }]);   // 1 sur Discord + 2 du site
await RE(tw, { id: '900000001', emoji: '❤️', oui: false });
ph = (await relire()).find(x => x.id === '900000001'); assert.equal(ph.reactions[0].n, 2);
await R('/effacer-moi', { method: 'POST', headers: { Authorization: 'Bearer ' + tv } });
assert.equal(kv.get('reactions'), '{}'); assert.equal(kv.get('avatars'), '{}'); assert.ok(appels.some(a => a.startsWith('DELETE') && a.includes('/reactions/')));
let dernier; for (let k = 0; k < 31; k++) dernier = await RE(tw, { id: '900000001', emoji: '🔥', oui: k % 2 === 0 }); assert.equal(dernier.status, 429);
// étapes : rien avant le départ, puis 12 h après la publication, sans ville
const V = () => W.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.now() }, env, ctx), etapes = () => msgs.filter(x => (x.embeds || [])[0]?.title?.includes('Étape'));
globalThis.PUBLIC = { depart: '2999-04-01T08:00', etapes: [{ jour: 1, fait: true, depart: 'VILLE A', arrivee: 'VILLE B', km: 62.5, denivele: 540, temps: '4h10' }, { jour: 2, fait: false, depart: 'VILLE B', arrivee: 'VILLE C' }] };
await V(); assert.equal(kv.has('etapes:dates'), false);
globalThis.PUBLIC.depart = '2026-01-01T08:00';
await V(); assert.equal(etapes().length, 0); decalage += 11 * 3600e3; await V(); assert.equal(etapes().length, 0);
decalage += 2 * 3600e3; await V(); await V(); assert.equal(etapes().length, 1);
console.log(etapes()[0].embeds[0].title, '|', etapes()[0].embeds[0].description, '|', etapes()[0].embeds[0].url);
assert.ok(!JSON.stringify(msgs).includes('VILLE'));
Date.now = vrai;
console.log('TOUT EST BON');
