// Classement du jeu de vélo contre les émulateurs Firebase (jamais le vrai service) :
//   npx firebase emulators:exec --only auth,firestore --project demo-lif "node tests/jeu.emulator.test.js"
const assert = require('assert');
const AUTH = 'http://127.0.0.1:9099', FS = 'http://127.0.0.1:8080', PID = 'demo-lif';
globalThis.LIF_FIREBASE_EMULATOR = {auth: AUTH, firestore: FS};
require('../../compte/sync_firebase.js');
const S = globalThis.LIFSync; S.CONFIG.projectId = PID;
const json = r => r.json();
async function user(email, verified){
  let s = await S.signUp(email, 'mot-de-passe-de-test');
  if (verified){ await S.sendVerifyEmail(s); const c = (await fetch(`${AUTH}/emulator/v1/projects/${PID}/oobCodes`).then(json)).oobCodes.filter(x => x.email === email).pop(); await fetch(c.oobLink); }
  return S.refresh(s);
}
const denied = e => e.code === 'PERMISSION_DENIED';
(async () => {
  const a = await user('jeu-a@example.test', true), b = await user('jeu-b@example.test', true), n = await user('jeu-n@example.test', false);
  const P = o => Object.assign({t: 80000, c: 4, l: 30, ch: 0, perso: 'tito', pseudo: 'Alice', at: 1}, o);
  await S.setScore(a, 'foret-1', P()); await S.setScore(b, 'foret-1', P({t: 75000, pseudo: 'Bob'}));
  // lecture sans compte, le plus rapide d'abord, chaque route à part
  assert.deepStrictEqual((await S.listScores('foret-1')).map(x => x.pseudo), ['Bob', 'Alice']);
  assert.deepStrictEqual(await S.listScores('col-1'), []);
  // on améliore son temps, on ne l'abîme pas
  await S.setScore(a, 'foret-1', P({t: 70000})); assert.strictEqual((await S.listScores('foret-1'))[0].uid, a.uid);
  await assert.rejects(S.setScore(a, 'foret-1', P({t: 90000})), denied);
  // refus : adresse non vérifiée, chez un autre, temps impossible, route inconnue, champ en trop, pseudo vide ou trop long
  await assert.rejects(S.setScore(n, 'foret-1', P()), denied);
  await assert.rejects(S.setDoc(b, 'jeu/foret-1/scores/' + a.uid, P({t: 60000})), denied);
  for (const o of [{t: 1000}, {t: 60000.5}, {email: 'a@b.c'}, {pseudo: ''}, {pseudo: 'x'.repeat(31)}, {perso: 'x'.repeat(13)}, {c: 10}]) await assert.rejects(S.setScore(a, 'cote-1', P(o)), denied);
  await assert.rejects(S.setScore(a, 'lune-1', P()), denied);
  // la clairière : une fiche par personne, qui ne redescend pas, sur ses propres règles
  const F = o => Object.assign({p: 900, an: 1, hi: 2, c: 6, fi: 4000, pe: 58, perso: 'tito', pseudo: 'Alice', at: 1}, o);
  await S.setScore(a, 'clairiere-1', F()); await S.setScore(b, 'clairiere-1', F({p: 1200, pseudo: 'Bob'}));
  assert.deepStrictEqual((await S.listScores('clairiere-1', 50, 'p')).map(x => x.pseudo), ['Bob', 'Alice']);
  await S.setScore(a, 'clairiere-1', F({an: 2, hi: 3})); await assert.rejects(S.setScore(a, 'clairiere-1', F({an: 1})), denied);
  for (const o of [{c: 10}, {p: 99999}, {pe: 1.5}, {email: 'a@b.c'}, {pseudo: ''}, {t: 80000}]) await assert.rejects(S.setScore(a, 'clairiere-1', F(Object.assign({an: 2, hi: 3}, o))), denied);
  await assert.rejects(S.setScore(n, 'clairiere-1', F()), denied); await assert.rejects(S.setDoc(b, 'jeu/clairiere-1/scores/' + a.uid, F({an: 3, hi: 4})), denied); await assert.rejects(S.setScore(a, 'clairiere-1', P()), denied);
  await S.deleteScores(b, ['clairiere-1']); assert.deepStrictEqual((await S.listScores('clairiere-1', 50, 'p')).map(x => x.pseudo), ['Alice']); assert.strictEqual((await S.listScores('foret-1')).length, 2);
  // tout retirer, sans toucher aux autres
  await S.setScore(a, 'volcan-1', P()); await S.deleteScores(a);
  assert.deepStrictEqual((await S.listScores('foret-1')).map(x => x.pseudo), ['Bob']); assert.deepStrictEqual(await S.listScores('volcan-1'), []); assert.deepStrictEqual(await S.listScores('clairiere-1', 50, 'p'), []);
  console.log('jeu : ok');
})().catch(e => { console.error(e); process.exit(1); });
