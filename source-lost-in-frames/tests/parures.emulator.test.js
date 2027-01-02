// Récompenses portées (parure/parure.js) contre les émulateurs Firebase (jamais le vrai service) :
//   npx firebase emulators:exec --only auth,firestore --project demo-lif "node tests/parures.emulator.test.js"
const assert = require('assert');
const AUTH = 'http://127.0.0.1:9099', FS = 'http://127.0.0.1:8080', PID = 'demo-lif';
globalThis.LIF_FIREBASE_EMULATOR = {auth: AUTH, firestore: FS};
require('../../compte/sync_firebase.js');
const S = globalThis.LIFSync; S.CONFIG.projectId = PID;
const json = r => r.json(), denied = e => e.code === 'PERMISSION_DENIED';
async function user(email, verified){
  let s = await S.signUp(email, 'mot-de-passe-de-test');
  if (verified){ await S.sendVerifyEmail(s); const c = (await fetch(`${AUTH}/emulator/v1/projects/${PID}/oobCodes`).then(json)).oobCodes.filter(x => x.email === email).pop(); await fetch(c.oobLink); }
  return S.refresh(s);
}
(async () => {
  const a = await user('parure-a@example.test', true), b = await user('parure-b@example.test', true), n = await user('parure-n@example.test', false);
  const P = o => Object.assign({p: 'Alice', c: 'deux-legende', s: 'aurore', t: 'camp-legende', v: 'compte,livre,peche'}, o);
  await S.setParure(a, P()); await S.setParure(b, P({p: 'Bob', c: 'gardien', s: '', t: '', v: ''}));
  // lecture sans compte
  const l = await S.listParures(); assert.deepStrictEqual(l.map(x => x.p).sort(), ['Alice', 'Bob']); assert.strictEqual(l.find(x => x.p === 'Alice').uid, a.uid);
  await S.setParure(a, P({c: '', v: 'replique'}));
  // refus : adresse non vérifiée, chez un autre, valeurs inconnues, champ en trop, plus de trois insignes, pseudo vide ou trop long
  await assert.rejects(S.setParure(n, P()), denied);
  await assert.rejects(S.setDoc(b, 'parures/' + a.uid, Object.assign(P(), {at: 1})), denied);
  for (const o of [{c: 'camp-diamant'}, {s: 'red;x'}, {t: '<b>'}, {v: 'compte,livre,peche,recette'}, {v: '<img>'}, {p: ''}, {p: 'x'.repeat(31)}, {mail: 'a@b.c'}]) await assert.rejects(S.setParure(a, P(o)), denied, JSON.stringify(o));
  // tout enlever
  await S.setParure(a, null); assert.deepStrictEqual((await S.listParures()).map(x => x.p), ['Bob']);
  // « as-tu déjà partagé ? », pour les insignes
  assert.strictEqual(await S.aPartage(a, 'livre_membres'), false); await S.setMembreLivre(a, 'a'.repeat(64)); assert.strictEqual(await S.aPartage(a, 'livre_membres'), true); assert.strictEqual(await S.aPartage(b, 'livre_membres'), false);
  assert.deepStrictEqual(await S.listMembresLivre(true), [['a'.repeat(64), a.uid]]);
  assert.strictEqual(await S.aPartage(a, 'prises'), false); assert.strictEqual(await S.aPartage(a, 'recettes'), false);
  console.log('parures : ok');
})().catch(e => { console.error(e); process.exit(1); });
