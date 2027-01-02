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
  await assert.rejects(S.setScore(a, 'nulle-1', P()), denied); await S.setScore(a, 'lune-1', P()); await S.setScore(a, 'neant-1', P()); await S.setScore(a, 'trounoir-1', P());
  // la course de la semaine : seulement celle qui court, et seulement un lundi
  const semaine = d => 'semaine-' + new Date(345600000 + (Math.floor((Date.now() - 345600000) / 604800000) + d) * 604800000).toISOString().slice(0, 10).replace(/-/g, '') + '-1', mardi = 'semaine-' + new Date(345600000 + Math.floor((Date.now() - 345600000) / 604800000) * 604800000 + 86400000).toISOString().slice(0, 10).replace(/-/g, '') + '-1';
  await S.setScore(a, semaine(0), P()); assert.ok(S.semaines().includes(semaine(0))); assert.strictEqual((await S.listScores(semaine(0), 3)).length, 1);
  for (const k of [semaine(1), semaine(-2), mardi, 'semaine-20271399-1', 'semaine-20270104-2']) await assert.rejects(S.setScore(a, k, P()), denied);
  // sans compte : une identité anonyme entre aussi au classement, à découvert (inv), et nulle part ailleurs
  const i = await S.signUpAnonyme(), G = o => P(Object.assign({t: 72000, pseudo: 'Passant', inv: true}, o));
  await S.setScore(i, 'pre-1', G()); await S.setScore(i, 'pre-1', G({t: 71000})); assert.deepStrictEqual((await S.listScores('pre-1')).map(x => [x.pseudo, x.inv]), [['Passant', true]]);
  await S.setScore(i, 'pre-1', G({t: 70500, ap: 't'})); assert.strictEqual((await S.listScores('pre-1'))[0].ap, 't');      // l'appareil, pour rester honnête
  for (const o of [{t: 90000}, {t: 70000, ap: 'x'}, {inv: false}, {pseudo: 'x'.repeat(21)}]) await assert.rejects(S.setScore(i, 'pre-1', G(o)), denied);
  await assert.rejects(S.setScore(i, 'pre-1', P({t: 60000})), denied); await assert.rejects(S.setScore(a, 'pre-1', G()), denied); await assert.rejects(S.setDoc(i, 'jeu/lune-1/scores/' + a.uid, G({t: 60000})), denied);
  await assert.rejects(S.setDoc(i, 'users/' + i.uid + '/lbf/jeu', {ver: 1, iv: 'x', ct: 'y'}), denied); await S.setDoc(a, 'users/' + a.uid + '/lbf/jeu', {ver: 1, iv: 'x', ct: 'y'}); await assert.rejects(S.getDoc(b, 'users/' + a.uid + '/lbf/jeu'), denied);
  await S.deleteScores(i, ['pre-1']); assert.deepStrictEqual(await S.listScores('pre-1'), []); await S.deleteAccount(i);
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
