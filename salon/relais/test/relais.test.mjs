// Essai du relais avec un faux Discord et un faux Firebase : node salon/relais/test/relais.test.mjs
import assert from 'node:assert/strict';
import { webcrypto as C } from 'node:crypto';
const W = (await import('../worker.js')).default;
const kv = new Map(), meta = new Map(); const SALON = { get: async k => kv.has(k) ? kv.get(k) : null, put: async (k, v, o) => { kv.set(k, v); if (o && o.metadata) meta.set(k, o.metadata); }, delete: async k => kv.delete(k),
  list: async ({ prefix, limit, cursor }) => { const t = [...kv.keys()].filter(k => k.startsWith(prefix) && (!cursor || k > cursor)).sort(), l = t.slice(0, limit); return { keys: l.map(name => ({ name, metadata: meta.get(name) })), list_complete: l.length === t.length, cursor: l.at(-1) }; } };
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
  if (/fcm\.googleapis|push\.apple/.test(url)) { (globalThis.PUSH ||= []).push({ url, h: o.headers, corps: o.body }); return r(null, url.includes('parti') ? 410 : 201); }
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
  if (p === '/channels/CB/messages' && GET) return r(globalThis.MSG_CB);
  if (p === '/channels/CB/messages/MB') { Object.assign(globalThis.MSG_CB[0], corps); return r({}); }
  if (p === '/channels/CB/messages/ML') { globalThis.MSG_CB.splice(globalThis.MSG_CB.findIndex(x => x.id === 'ML'), 1); return r(null, 204); }
  if (p === '/channels/CRADIO/messages') { if (GET) return r(globalThis.MSG_RADIO ||= []); globalThis.MSG_RADIO.push({ id: 'MR', author: { bot: true }, ...corps }); return r({ id: 'MR' }); }
  if (p === '/channels/CRADIO/messages/MR') { Object.assign(globalThis.MSG_RADIO[0], corps); return r({}); }
  if (p === '/channels/CE/messages' && GET) return r(globalThis.MSG_CE || []);
  if (p === '/channels/CMOD/messages' && !GET) { (globalThis.JOURNAL ||= []).push(corps); return r({ id: '1' }); }
  if (p === '/channels/CE/messages' && !GET) { (globalThis.ACCUEIL ||= []).push(corps); return r({ id: '2' }); }
  if (p === '/guilds/G/channels' && corps.name === '📻│radio') { const c = { id: 'CRADIO', ...corps }; globalThis.SALONS.push(c); return r(c); }
  if (p === '/guilds/G/channels' && /^🎒|^🔒/.test(corps.name)) { const c = { id: 'X' + (nid++), ...corps, msgs: [] }; globalThis.SALONS.push(c); return r(c); }
  const esp = /^\/channels\/(X\d+)(.*)$/.exec(p), sal = esp && globalThis.SALONS.find(c => c.id === esp[1]);
  if (sal && esp[2] === '/messages') { if (GET) return r(sal.msgs); const m = { id: 'ME' + (nid++), author: { bot: true }, ...corps }; sal.msgs.push(m); return r(m); }
  if (sal && esp[2].startsWith('/messages/pins/')) { sal.msgs.find(x => x.id === esp[2].split('/')[3]).pinned = true; sal.msgs.unshift({ id: 'SYS' + sal.id, type: 6, author: { bot: true } }); return r(null, 204); }
  if (sal && /\/messages\/SYS/.test(esp[2])) { sal.msgs.shift(); return r(null, 204); }
  if (sal && esp[2].startsWith('/messages/')) { Object.assign(sal.msgs[0], corps); return r({}); }
  if (sal && esp[2].startsWith('/permissions/')) { (sal.ouvertA ||= []).push(esp[2].split('/')[2]); return r(null, 204); }
  if (sal && !esp[2]) { Object.assign(sal, corps); return r(sal); }
  if (p === '/guilds/G/channels') return r({ id: 'C' + (nid++), name: corps.name, type: corps.type });
  if (/\/channels\/\w+\/webhooks$/.test(p)) return r({ id: 'WH', token: 'TOK' });
  if (/\/invites$/.test(p)) return r({ code: 'abc' });
  if (/\/commands$/.test(p)) return r([]);
  if (p.startsWith('/webhooks/WH/TOK/messages/')) { const id = p.split('/').pop(); const i = msgs.findIndex(m => m.id === id); if (i >= 0) msgs.splice(i, 1); return r(null, 204); }
  if (p === '/webhooks/WH/TOK') { const m = { id: String(nid++), type: 0, webhook_id: 'WH', author: { id: 'WH', username: corps.username }, avatar_url: corps.avatar_url, content: corps.content || '', embeds: corps.embeds || [], timestamp: new Date().toISOString() }; msgs.unshift(m); return r(m); }
  if (url.endsWith('radio/hasard.json')) return globalThis.RADIOS ? r(globalThis.RADIOS) : r({}, 404);
  if (url.endsWith('salon/aidan.json')) return globalThis.AIDAN ? r(globalThis.AIDAN) : r({}, 404);
  if (p === '/guilds/G/members/@me') { globalThis.NOM_BOT = corps.nick; return r({}); }
  if (url.endsWith('salon/infos.json')) return globalThis.INFOS ? r(globalThis.INFOS) : r({}, 404);
  if (url.startsWith('https://flux.test/')) return new Response(globalThis.RSS || '', { status: globalThis.RSS ? 200 : 500 });
  if (url.endsWith('salon/questions.json')) return r(['Q un ?', 'Q deux ?']);
  if (/\/channels\/\w+\/messages$/.test(p) && !GET) return r({ id: String(nid++) });
  if (/\/permissions\/APP$/.test(p)) { (globalThis.VOIX ||= []).push(p.split('/')[2]); return r(null, 204); }
  if (/crosspost$/.test(p)) return r({});
  if (/\/channels\/\w+\/messages$/.test(p)) return r(msgs.slice(0, 50));
  if (p === '/guilds/G/roles' && GET) return r([{ id: 'RM', name: 'Membre', permissions: '1024' }].concat(globalThis.ROLES || []));
  if (p === '/guilds/G/roles') { const x = Object.assign({ id: 'R' + (nid++) }, corps); (globalThis.ROLES ||= []).push(x); return r(x); }
  if (p === '/guilds/G/roles/RM') { globalThis.DROITS = corps.permissions; return r({}); }
  if (/\/members\/\w+\/roles\/R\w+$/.test(p)) return r(null, 204);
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
// « Tito » : réservé à son compte (ADRESSE_TITO), refusé à tous les autres
const tT = await jeton('uT', { email: 'tito@exemple.be' });
[s, d] = await J(await E(tT, { texte: 'coucou', pseudo: 'Tito' })); assert.equal(s, 400);
env.ADRESSE_TITO = ' Tito@exemple.be ';
[s, d] = await J(await E(tT, { texte: 'coucou', pseudo: 'Tito' })); assert.equal(s, 200, JSON.stringify(d));
assert.equal(msgs[0].author.username, 'Tito · site');
[s, d] = await J(await R('/messages')); assert.equal(d.messages.find(m => m.nom === 'Tito').tito, true); assert.equal(d.messages.find(m => m.nom === 'Lilou').tito, false);
[s, d] = await J(await E(t2, { texte: 'faux', pseudo: 'Tito' })); assert.equal(s, 400);
// son avatar : /moi le reconnaît, lui seul peut le porter
const M = t => R('/moi', { headers: { Authorization: 'Bearer ' + t } });
[s, d] = await J(await M(tT)); assert.equal(s, 200); assert.equal(d.tito, true);
[s, d] = await J(await M(t2)); assert.equal(s, 200); assert.equal(d.tito, false);
[s, d] = await J(await R('/moi')); assert.equal(s, 401);
kv.delete('u:uT'); [s, d] = await J(await E(tT, { texte: 'mon dragon', pseudo: 'Tito', avatar: 'tito-feu' })); assert.equal(s, 200, JSON.stringify(d)); assert.equal(msgs[0].avatar_url, env.SITE + 'images/avatars/tito-feu.png?v=2');
[s, d] = await J(await R('/messages')); assert.equal(d.messages.find(m => m.nom === 'Tito').avatar, 'tito-feu'); msgs.shift(); kv.delete('avatars');
[s, d] = await J(await E(await jeton('uV', { email: 'tito@exemple.be', email_verified: false }), { texte: 'faux', pseudo: 'Tito' })); assert.equal(s, 403);
[s, d] = await J(await E(tT, { texte: 'coucou', pseudo: 'admin' })); assert.equal(s, 400);
msgs.shift(); delete env.ADRESSE_TITO;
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
const mv = msgs[0]; assert.equal(mv.avatar_url, env.SITE + 'images/avatars/renard-foret.png?v=2');
[s, d] = await J(await E(tw, { texte: 'avatar bidon', pseudo: 'Paulo', avatar: '../../x' })); assert.equal(s, 200); assert.equal(msgs[0].avatar_url, undefined);
const triche = await jeton('uTriche', { email: 'triche@exemple.be' }); [s, d] = await J(await E(triche, { texte: 'je suis le dragon', pseudo: 'Triche', avatar: 'tito-feu' })); assert.equal(s, 200); assert.equal(msgs[0].avatar_url, undefined); msgs.shift();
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
// suivre : flux RSS et notifications, sans titre, chapitre ni ville
const F = async () => (await R('/flux.xml')).text(), P = c => R('/suivre', { method: 'POST', body: JSON.stringify(c) });
const minute = () => W.scheduled({ cron: '* * * * *', scheduledTime: Date.parse('2026-12-22T10:01:00Z') }, env, ctx);
await minute(); await minute(); assert.equal(globalThis.PUSH, undefined);   // aucun abonné : la file se vide
let rss = await F(); assert.ok(rss.includes('Étape 1 terminée') && rss.includes('62,5 km') && rss.includes('journal.html#p=J1'));
assert.ok(!/VILLE|Le vélo est là|Deuxième page/.test(rss));
for (const mauvais of ['https://exemple.be/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.exemple.be/x', 'nimporte', 'https://fcm.googleapis.com/' + 'x'.repeat(900)]) assert.equal((await P({ adresse: mauvais })).status, 400);
for (let k = 0; k < 20; k++) assert.equal((await P({ adresse: 'https://fcm.googleapis.com/fcm/send/' + k })).status, 200);
assert.equal((await P({ adresse: 'https://web.push.apple.com/parti' })).status, 429);
decalage += 61e3; await P({ adresse: 'https://web.push.apple.com/parti' }); await P({ adresse: 'https://fcm.googleapis.com/fcm/send/x' });
await P({ adresse: 'https://fcm.googleapis.com/fcm/send/x', oui: false }); const abonnes = () => [...kv.keys()].filter(k => k.startsWith('n:')).length; assert.equal(abonnes(), 21);
await V(); assert.equal(kv.has('notif:file'), false);   // rien de neuf
const J1 = globalThis.fetch; globalThis.fetch = async (u, o) => String(u).includes('?journal=1') ? new Response(JSON.stringify({ erreur: 'panne' })) : J1(u, o);
await V(); assert.equal(await F(), rss); globalThis.fetch = J1;   // panne de l'API : le flux ne bouge pas
globalThis.PUBLIC.etapes[1] = { jour: 2, fait: true, depart: 'VILLE B', arrivee: 'VILLE C', km: 40, denivele: 100 };
// un seul résumé par semaine, le dimanche à partir de 18 h (heure belge)
const allerA = iso => { decalage = Date.parse(iso) - vrai(); };
allerA('2027-01-04T10:00:00Z'); await V(); allerA('2027-01-06T10:00:00Z'); await V(); assert.ok((await F()).includes('Étape 2 terminée')); assert.equal(kv.has('notif:file'), false);   // flux à jour, personne n'est dérangé
allerA('2027-01-10T16:45:00Z'); await V(); assert.equal(kv.has('notif:file'), false);
allerA('2027-01-10T17:00:00Z'); await V(); assert.equal(kv.has('notif:file'), true);
await minute(); assert.equal(globalThis.PUSH.length, 20); await minute(); assert.equal(globalThis.PUSH.length, 21); await minute(); assert.equal(globalThis.PUSH.length, 21);
assert.equal(abonnes(), 20);   // l'abonnement mort est retiré
[s, d] = await J(await R('/suivre')); assert.equal(d.dernier.texte, '1 page du carnet · 2 étapes · 103 km'); assert.equal(d.dernier.numero, 1); assert.deepEqual(d.dernier.etapes.map(e => e.jour), [1, 2]); console.log(d.dernier.texte); assert.ok(!JSON.stringify(d).includes('VILLE') && !JSON.stringify(d).includes('privee'));
allerA('2027-01-10T18:00:00Z'); globalThis.PUBLIC.etapes.push({ jour: 3, fait: true, km: 10 }); await V(); allerA('2027-01-11T18:00:00Z'); await V(); assert.equal(kv.has('notif:file'), false);
allerA('2027-01-17T17:30:00Z'); await V(); assert.equal(kv.has('notif:file'), true); await minute(); await minute();
allerA('2027-01-24T17:30:00Z'); await V(); assert.equal(kv.has('notif:file'), false);   // semaine vide : rien
// la signature est vérifiable avec la clé publique donnée au navigateur
const [, tk, kk] = /^vapid t=(\S+), k=(\S+)$/.exec(globalThis.PUSH[0].h.Authorization); assert.equal(kk, d.cle); assert.equal(globalThis.PUSH[0].corps, undefined);
const pk = await C.subtle.importKey('raw', Buffer.from(kk, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), [th, tp, ts] = tk.split('.');
assert.ok(await C.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pk, Buffer.from(ts, 'base64url'), Buffer.from(th + '.' + tp)));
assert.ok(globalThis.PUSH.some(x => JSON.parse(Buffer.from(/t=[^.]+\.([^.]+)/.exec(x.h.Authorization)[1], 'base64url')).aud === new URL(x.url).origin));
// accueil : rôles, boutons, radio
globalThis.MSG_CB = [{ id: 'MB', author: { id: 'APP', username: 'bot', bot: true }, content: 'Les règles.', components: [{ type: 1, components: [{ type: 2, style: 3, label: 'J’entre', custom_id: 'entrer' }] }] },
  { id: 'ML', author: { id: 'APP', username: 'bot', bot: true }, content: 'Soutenir : https://www.leetchi.com/fr/c/bivouac88-4670104' }, { id: 'MT', author: { id: 'T', username: 'tito' }, content: 'https://www.leetchi.com/fr/c/bivouac88-4670104' }];
globalThis.SALONS.push({ id: 'CB', name: '👋│bienvenue', type: 0 });
[s, d] = await J(await A('cle admin', { accueil: true })); console.log(d.resultats.join(' '));
assert.deepEqual(globalThis.ROLES.map(x => x.name), ['🚲 Vélo', '⛺ Bivouac', '🎣 Pêche', '🎪 Festival', '🧭 Nomade']); assert.ok(globalThis.ROLES.every(x => x.permissions === '0'));
assert.equal(globalThis.DROITS, String(1024 + 2 ** 31));
assert.deepEqual(globalThis.MSG_CB[0].components[0].components.map(x => x.custom_id || x.label), ['entrer', 'profils', 'Le site', 'Soutenir']); assert.deepEqual(globalThis.MSG_CB.map(x => x.id), ['MB', 'MT']);
assert.deepEqual(globalThis.MSG_RADIO[0].components[0].components.map(x => x.custom_id || x.url), ['radio', env.SITE + 'radio/']);
const interdits = BigInt(globalThis.SALONS.find(c => c.id === 'CRADIO').permission_overwrites.find(x => x.id === 'G').deny); assert.ok([10n, 11n, 35n, 36n, 38n].every(b => interdits & 1n << b));
 assert.match(globalThis.MSG_CB[0].content, /^Les règles\.\n\n\*\*Nouveau sur Discord/);
const texteB = globalThis.MSG_CB[0].content; await A('cle admin', { accueil: true }); assert.equal(globalThis.ROLES.length, 5); assert.equal(globalThis.MSG_RADIO.length, 1); assert.equal(globalThis.MSG_CB[0].content, texteB);   // relancée : rien en double
const B = async (custom_id, roles = ['RM']) => (await J(await I({ type: 3, guild_id: 'G', data: { custom_id }, member: { user: { id: 'U9' }, roles } })))[1];
const RV = globalThis.ROLES[0].id, RP = globalThis.ROLES[2].id, verts = x => x.data.components[0].components.filter(b => b.style === 3).map(b => b.label);
d = await B('entrer', []); assert.equal(d.type, 4); assert.equal(d.data.flags, 64); assert.equal(d.data.components[0].components.length, 5); assert.deepEqual(verts(d), []);
assert.match((await B('profils', [])).data.content, /J’entre/);
appels.length = 0; d = await B('profil:peche', ['RM', RV]); assert.equal(d.type, 7); assert.deepEqual(verts(d), ['Vélo', 'Pêche']); assert.ok(appels.includes('PUT /guilds/G/members/U9/roles/' + RP));   // plusieurs à la fois
appels.length = 0; d = await B('profil:velo', ['RM', RV, RP]); assert.deepEqual(verts(d), ['Pêche']); assert.ok(appels.includes('DELETE /guilds/G/members/U9/roles/' + RV));
assert.match((await J(await I({ type: 2, data: { name: 'radio' } })))[1].data.content, /ne répond pas/);
globalThis.RADIOS = { pays: { BE: 'Belgique' }, radios: [['Radio *X* & Co', 'Namur', 'BE', '50.47,4.87', 'Rock']] };
[s, d] = await J(await I({ type: 2, data: { name: 'radio' } })); assert.equal(d.type, 4); assert.equal(d.data.flags, 64); assert.equal(d.data.content, '📻 **Radio X & Co**\nNamur, Belgique · Rock');
assert.equal(d.data.components[0].components[0].url, env.SITE + 'radio/#r=BE;50.47,4.87;Radio%20*X*%20%26%20Co'); assert.equal((await B('radio:autre')).type, 7);
globalThis.AIDAN = { radio: ['Le feu aime.'], question: ['Asseyez-vous.'] };
assert.equal(globalThis.NOM_BOT, 'Aidan'); assert.match((await B('radio:autre')).data.content, /Rock\n\*Le feu aime\.\*$/);
// espaces par rôle : fermés, un compteur, ouverture à 25, une seule annonce
const esps = () => globalThis.SALONS.filter(c => /^X/.test(c.id) && c.type === 0), velo = esps()[0];
assert.deepEqual(esps().map(c => c.name), ['🔒│vélo', '🔒│bivouac', '🔒│pêche', '🔒│festival', '🔒│nomade']); assert.ok(esps().every(c => c.msgs.length === 1));   // accueil lancé deux fois : rien en double
assert.ok(esps().every(c => c.permission_overwrites.some(x => x.id === 'APP' && x.allow === '3072'))); assert.ok(globalThis.VOIX.includes('CB'));   // le bot peut écrire là où personne n'écrit, sans être administrateur
const clos = BigInt(velo.permission_overwrites.find(x => x.id === 'G').deny); assert.ok([10n, 11n, 35n, 38n].every(b => clos & 1n << b));
const monde = n => { globalThis.MEMBRES = [{ user: { id: '1', bot: true }, roles: [RV] }].concat(Array.from({ length: n }, (_, k) => ({ user: { id: String(5000 + k), username: 'm' + k }, roles: ['RM', RV] }))); };
const ouvertures = () => appels.filter(a => a === 'POST /channels/' + JSON.parse(kv.get('config')).annonces + '/messages').length;
monde(3); await G(); assert.match(velo.msgs[0].content, /🟩⬜{9} \*\*3 \/ 25/);
appels.length = 0; await G(); assert.ok(!appels.some(a => a.startsWith('PATCH')));   // rien ne bouge : rien d'écrit
monde(24); await G(); assert.match(velo.msgs[0].content, /24 \/ 25/); assert.equal(velo.name, '🔒│vélo'); assert.equal(ouvertures(), 0);
monde(25); await G(); assert.equal(velo.name, '🚲│vélo'); assert.deepEqual(velo.ouvertA, [RV]); assert.match(velo.msgs[0].content, /C’est ouvert/); assert.equal(ouvertures(), 1);
await G(); monde(26); await G(); monde(20); await G(); assert.equal(ouvertures(), 1); assert.match(velo.msgs[0].content, /C’est ouvert/); assert.match(esps()[1].msgs[0].content, /0 \/ 25/);
await A('cle admin', { accueil: true }); assert.equal(esps().length, 5); assert.match(velo.msgs[0].content, /C’est ouvert/);
appels.length = 0; assert.match((await B('espace:velo')).data.content, /tu as le rôle Vélo/); assert.ok(appels.includes('PUT /guilds/G/members/U9/roles/' + RV)); assert.match((await B('espace:velo', ['RM', RV])).data.content, /déjà/);
// question de la semaine : le vendredi dès 18 h, une fois, et silence si personne n'a parlé depuis
const posees = () => msgs.filter(x => /question de la semaine/.test(x.content)).map(x => x.content.split(' : ')[1]);
allerA('2027-02-05T16:45:00Z'); await V(); assert.deepEqual(posees(), []);
allerA('2027-02-05T17:00:00Z'); await V(); await V(); assert.deepEqual(posees(), ['Q un ?']); assert.equal(msgs[0].author.username, 'Aidan'); assert.equal(msgs[0].avatar_url, env.SITE + 'images/aidan.jpg'); assert.match(msgs[0].content, /^Asseyez-vous\.\n💬/);
const tous = msgs.splice(0); msgs.push(tous.find(x => /question/.test(x.content)));   // le faux Discord ignore « after »
allerA('2027-02-12T17:00:00Z'); await V(); assert.deepEqual(posees(), ['Q un ?']);   // personne n'a répondu
msgs.unshift({ id: '950', type: 0, author: { id: 'D', username: 'dan' }, content: 'des pâtes froides', timestamp: new Date().toISOString() });
allerA('2027-02-19T17:00:00Z'); await V(); assert.deepEqual(posees(), ['Q deux ?', 'Q un ?']);
// infos des espaces : à leur heure, une seule fois, avec le @ du rôle ; articles en un résumé par semaine
assert.ok(esps().every(c => c.msgs.length === 1 && c.msgs[0].pinned));   // compteur épinglé, ligne « a épinglé » retirée
const H = () => W.scheduled({ cron: '* * * * *', scheduledTime: Math.floor(Date.now() / 36e5) * 36e5 + 7 * 60e3 }, env, ctx), dit = k => esps()[k].msgs.slice(1).map(x => x.content);
const item = (t, u, j, c = '') => '<item><title>' + t + '</title><link>' + u + '</link><pubDate>' + new Date(Date.parse(j)).toUTCString() + '</pubDate><category><![CDATA[' + c + ']]></category><description>voyage</description></item>';
globalThis.INFOS = { dates: [{ quand: '2027-03-01T10:00+01:00', espace: 'bivouac', texte: 'Lune.' }, { quand: '2027-02-01T10:00+01:00', espace: 'peche', texte: 'Trop vieux.' }], flux: { velo: { titre: 'À lire', jour: 'Tue', sources: [{ nom: 'Mag', url: 'https://flux.test/a', garder: 'voyage' }] } } };
globalThis.RSS = '<rss>' + item('Un [voyage] &#8211; suite &amp; fin', 'https://a.fr/1', '2027-02-27') + item('Test de pneus', 'https://a.fr/2', '2027-02-27', 'Matos') + item('Vieux voyage', 'https://a.fr/3', '2026-12-01') + item('Piège voyage', 'javascript:alert(1)', '2027-02-27') + '</rss>';
allerA('2027-03-01T08:07:00Z'); await H(); assert.deepEqual(dit(1), []);
assert.deepEqual(dit(0), ['<@&' + RV + '> À lire\n• [Un voyage – suite & fin](<https://a.fr/1>) · Mag']); assert.deepEqual(velo.msgs[1].allowed_mentions, { roles: [RV] });
allerA('2027-03-01T09:07:00Z'); await H(); await H(); assert.equal(dit(1).length, 1); assert.match(dit(1)[0], /^<@&R\w+> Lune\.$/); assert.deepEqual(dit(2), []);
globalThis.RSS += item('Autre voyage', 'https://a.fr/4', '2027-03-01'); allerA('2027-03-02T17:07:00Z'); await H(); assert.equal(dit(0).length, 1);   // moins de 5 jours
allerA('2027-03-09T16:07:00Z'); await H(); await H(); assert.equal(dit(0).length, 2); assert.match(dit(0)[1], /Autre voyage/); assert.ok(!/suite/.test(dit(0)[1]));
globalThis.RSS = ''; allerA('2027-03-16T17:07:00Z'); await H(); assert.equal(dit(0).length, 2);   // rien de neuf, source muette : silence
// le vrai fichier est lisible et ses dates sont valables
const vraies = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../../infos.json', import.meta.url), 'utf8'));
assert.ok(vraies.dates.every(e => Date.parse(e.quand) && ['velo', 'bivouac', 'peche', 'festival', 'nomade'].includes(e.espace) && e.texte.length < 1900)); assert.equal(new Set(vraies.dates.map(e => e.espace + e.quand)).size, vraies.dates.length);
Date.now = vrai;
// ---------- /chiffres : Tito seulement, chaque source indépendante ----------
env.ADRESSE_TITO = 'tito@exemple.be';
const Ch = t => R('/chiffres', t ? { headers: { Authorization: 'Bearer ' + t } } : {});
assert.equal((await Ch()).status, 401); assert.equal((await Ch(t2)).status, 403);
assert.equal((await Ch(await jeton('uT', { email: 'tito@exemple.be', email_verified: false }))).status, 403);
const avantCh = globalThis.fetch, demandes = [];
const gk = await C.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1,0,1]), hash: 'SHA-256' }, true, ['sign','verify']);
const pem = '-----BEGIN PRIVATE KEY-----\n' + Buffer.from(await C.subtle.exportKey('pkcs8', gk.privateKey)).toString('base64').replace(/(.{64})/g, '$1\n') + '\n-----END PRIVATE KEY-----\n';
let etatCf = 200, rechercheOk = true;
globalThis.fetch = async (u, o) => { u = String(u); const r = (d, st = 200) => new Response(JSON.stringify(d), { status: st });
  if (u.includes('api.cloudflare.com')) { demandes.push(JSON.parse(o.body)); if (etatCf !== 200) return r({ data: null, errors: [{ message: 'not authorized' }] }, etatCf);
    const l = (dimensions, visits, count) => ({ dimensions, count, sum: { visits } });
    return r({ data: { viewer: { accounts: [{ jours: [l({ date: '2026-12-26' }, 12, 40)], direct: [{ count: 3, sum: { visits: 2 } }], pages: [l({ requestPath: '/radio/' }, 5, 9)], sources: [l({ refererHost: 'lostbutfree.github.io' }, 9, 9), l({ refererHost: 'l.instagram.com' }, 4, 4)], pays: [l({ countryName: 'BE' }, 12, 40)], appareils: [l({ deviceType: 'mobile' }, 12, 40)] }] } } }); }
  if (u.includes('oauth2.googleapis.com')) { const [h, p, sg] = new URLSearchParams(o.body).get('assertion').split('.'); assert.ok(await C.subtle.verify('RSASSA-PKCS1-v1_5', gk.publicKey, Buffer.from(sg, 'base64url'), Buffer.from(h + '.' + p))); return r({ access_token: 'G' }); }
  if (u.includes('accounts:query')) { assert.deepEqual(JSON.parse(o.body), { returnUserInfo: false }); assert.equal(o.headers.Authorization, 'Bearer G'); return r({ recordsCount: '7' }); }
  if (u.includes('searchAnalytics')) return rechercheOk ? r({ rows: [{ keys: ['lost but free'], clicks: 3, impressions: 20, position: 2.5 }] }) : r({ error: { message: 'no access' } }, 403);
  return avantCh(u, o); };
const vraieCh = Date.now; let saut = 0; Date.now = () => vraieCh() + saut;
[s, d] = await J(await Ch(tT)); assert.equal(s, 200); assert.equal(d.visites.absent, true); assert.equal(d.comptes.absent, true); assert.equal(d.communaute.livre, 1); assert.equal(d.communaute.enLigne, 4);
Object.assign(env, { CF_JETON: 'cf-secret', CF_COMPTE: 'cpt', GOOGLE_CLE: JSON.stringify({ client_email: 'x@y', private_key: pem }) }); saut = 3000e3;
const tT2 = await jeton('uT', { email: 'tito@exemple.be', exp: Math.floor(vraieCh() / 1000) + 9e4 });
etatCf = 403; rechercheOk = false;
[s, d] = await J(await Ch(tT2)); assert.equal(s, 200); assert.match(d.visites.panne, /not authorized/); assert.equal(d.comptes.total, 7);   // une source en panne n'éteint pas les autres
etatCf = 200; rechercheOk = true; saut = 2 * 3600e3;
const brut = await (await Ch(tT2)).text(); d = JSON.parse(brut);
assert.equal(d.visites.jours[0].visites, 12); assert.equal(d.visites.direct.visites, 2); assert.deepEqual(d.visites.sources.map(x => x.nom), ['l.instagram.com']); assert.equal(d.recherches.mots[0].nom, 'lost but free');
assert.ok(!/cf-secret|PRIVATE/.test(brut));
const nDem = demandes.length; await Ch(tT2); assert.equal(demandes.length, nDem);   // copie d'une minute
kv.delete('releves'); const v7 = new Date(vraieCh()); v7.setUTCMinutes(7); await W.scheduled({ cron: '* * * * *', scheduledTime: v7.getTime() }, env, ctx);
const rel = Object.values(JSON.parse(kv.get('releves'))); assert.equal(rel.length, 1); assert.equal(rel[0].comptes, 7);
Date.now = vraieCh; globalThis.fetch = avantCh;
// ---------- /courriel : mails du compte à notre nom ----------
{ const avant = globalThis.fetch, partis = [], liens = []; let inconnu = false, panne = false;
  const P = (corps, t, ip = '1.1.1.1') => R('/courriel', { method: 'POST', headers: Object.assign({ 'CF-Connecting-IP': ip }, t ? { Authorization: 'Bearer ' + t } : {}), body: JSON.stringify(corps) });
  const tN = await jeton('uN', { email: 'nouveau@exemple.be', email_verified: false });
  assert.equal((await P({ genre: 'verif' }, tN)).status, 503);   // pas branché : le site se rabat sur Firebase
  Object.assign(env, { COURRIEL_CLE: 'cle', COURRIEL_SCRIPT: 'https://script.google.com/macros/s/X/exec' });
  globalThis.fetch = async (u, o) => { u = String(u); const r = (d, st = 200) => new Response(JSON.stringify(d), { status: st });
    if (u.includes('oauth2.googleapis.com')) return r({ access_token: 'G' });
    if (u.includes('accounts:sendOobCode')) { const c = JSON.parse(o.body); liens.push([u, c]); return inconnu ? r({ error: { message: 'EMAIL_NOT_FOUND' } }, 400) : r({ oobLink: 'https://x.firebaseapp.com/__/auth/action?mode=verifyEmail&oobCode=A-b_9&apiKey=k' }); }
    if (u.includes('/macros/s/X/exec')) { if (panne) return r({ erreur: 'quota' }); const c = JSON.parse(o.body); assert.equal(c.cle, 'cle'); partis.push(c); return r({ ok: true }); }
    return avant(u, o); };
  assert.equal((await P({ genre: 'verif' })).status, 401); assert.equal((await P({ genre: 'autre' })).status, 400);
  assert.equal((await P({ genre: 'verif', adresse: 'victime@exemple.be' }, tN)).status, 200);
  assert.deepEqual(partis[0].a, 'nouveau@exemple.be'); assert.equal(liens[0][1].returnOobLink, true); assert.match(liens[0][0], /projects\/proj-test\//);
  assert.match(partis[0].texte, /\/lostbutfree-claude\/espace\/\?mode=verifyEmail&oobCode=A-b_9/); assert.ok(!/firebaseapp|proj-test|lost-in-frames(?!\/")/i.test(partis[0].html + partis[0].texte));   // seul notre lien vers l'appli porte ce nom
  assert.equal((await P({ genre: 'verif' }, tN)).status, 429); assert.equal(partis.length, 1);
  assert.equal((await P({ genre: 'verif' }, await jeton('uV', { email: 'v@exemple.be', email_verified: true }))).status, 200); assert.equal(partis.length, 1);   // déjà vérifié
  assert.equal((await P({ genre: 'phrase', adresse: 'a@b.be', base: 'autre' })).status, 400); assert.equal((await P({ genre: 'phrase', adresse: 'rien', base: 'proj-test' })).status, 400);
  assert.equal((await P({ genre: 'phrase', adresse: 'a@b.be', base: 'proj-test' })).status, 200); assert.match(partis[1].texte, /mode=resetPassword/);
  inconnu = true; assert.equal((await P({ genre: 'phrase', adresse: 'c@b.be', base: 'proj-test' })).status, 200); assert.equal(partis.length, 2); inconnu = false;   // même réponse, aucun mail
  panne = true; assert.equal((await P({ genre: 'phrase', adresse: 'd@b.be', base: 'proj-test' })).status, 502); panne = false;
  assert.equal((await P({ genre: 'phrase', adresse: 'd@b.be', base: 'proj-test' })).status, 200);   // une panne ne bloque pas l'essai suivant
  for (let i = 0; i < 20; i++) await P({ genre: 'phrase', adresse: 'z' + i + '@b.be', base: 'proj-test' }, null, '2.2.2.2'); assert.equal((await P({ genre: 'phrase', adresse: 'zz@b.be', base: 'proj-test' }, null, '2.2.2.2')).status, 429);
  kv.set('mail:t:' + new Date().toISOString().slice(0, 10), '90'); assert.equal((await P({ genre: 'phrase', adresse: 'e@b.be', base: 'proj-test' }, null, '3.3.3.3')).status, 503);
  globalThis.fetch = avant; }
// copie des étapes et du carnet : une seule version, sans rien de ce qui a été retiré ni de l'étape à venir
{ const avant = globalThis.fetch; let pages = [{ id: 'A', titre: 'Garde' }, { id: 'B', titre: 'Retirée' }], panne = false;
  globalThis.fetch = async (u, o) => { u = String(u); const r = d => new Response(panne ? '<html>Trop de demandes</html>' : JSON.stringify(d));
    if (u.includes('?journal=1')) return r({ pages });
    if (u.includes('?public=1')) return r({ depart: '2999-04-01T08:00', totaux: {}, etapes: [{ jour: 1, fait: false, arrivee: 'Ville secrète' }] });
    return avant(u, o); };
  const lire = async n => (await R('/copie/' + n)).text(), passage = () => W.scheduled({ cron: '*/15 * * * *', scheduledTime: Date.now() }, env, ctx);
  assert.equal((await R('/copie/livre')).status, 404);
  await passage(); assert.match(await lire('journal'), /Retirée/); assert.ok(!/Ville/.test(await lire('public')));
  pages = pages.slice(0, 1); await passage(); assert.ok(!/Retirée/.test(await lire('journal'))); assert.ok(![...kv.entries()].some(e => JSON.stringify(e).includes('Retirée') && e[0].startsWith('copie')));
  panne = true; await passage(); assert.match(await lire('journal'), /Garde/);
  globalThis.fetch = avant; }
console.log('TOUT EST BON');
