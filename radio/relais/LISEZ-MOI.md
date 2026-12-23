# Le relais des radios

Il fait jouer dans le mini lecteur les radios qui diffusent encore en `http`. Gratuit : 100 000 lancements de radio par jour, sans limite de données.

## Installer (une fois, 3 minutes)
1. Sur <https://dash.cloudflare.com>, même compte que le salon : **Workers & Pages → Create → Worker**.
2. Nom : `lbf-radio`, puis **Deploy**.
3. **Edit code** : remplace tout par le contenu de [`worker.js`](worker.js), puis **Deploy**.

Vérifier : <https://lbf-radio.lostbutfree.workers.dev/> doit répondre « Le relais des radios est en route. »

## Ensuite
Dans `radio/outils/preparer.mjs`, passer `RELAIS` à `true` et relancer le script : les radios en `http` reviennent sur le globe.
`flux.json` liste les seules adresses que le relais accepte. Il est écrit par le même script.
