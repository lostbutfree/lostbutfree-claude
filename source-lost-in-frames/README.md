# Lost in Frames · le code

L'app vit dans le site Lost but Free, à la même adresse que le reste (`/lost-in-frames/`), dans le même onglet, avec le même compte et les mêmes thèmes.
Avant le 26/12/2026 elle avait ses propres dépôts et sa propre adresse (`lostinframes.github.io`).
Aucune donnée personnelle ici.

## Fichiers
- `src/app_template.html` : toute l'interface et la logique (HTML + CSS + JavaScript, sans framework).
- `src/scan_logic.js` : analyse des noms de fichiers et assemblage du catalogue (identifiants des films, séries, épisodes).
- `src/sync_engine.js` : synchro entre appareils. `src/seed_empty.json` : catalogue de départ vide.
- `../compte/*.js` : le compte, le chiffrement et l'accès à la base, communs à tout le site. Pas de copie ici.
- `web/` : fichiers de l'app installable (manifeste, service worker `sw.js`, icônes).
- `build.py` : `python3 source-lost-in-frames/build.py` écrit `../lost-in-frames/` (servi tel quel). **À relancer après tout changement ici, dans `compte/`, ou du numéro de version (`commun.js`).** Ne jamais modifier `lost-in-frames/` à la main.

## À savoir avant de toucher au code
- `__SCAN_LOGIC__` et `__SEED__` dans le gabarit sont remplacés par `build.py`.
- Les identifiants viennent du nom de fichier et de l'année (`i-film-<titre>-<année>`, `e-<type>-<série>-<saison>-<épisode>`)
  ou de TMDB (`v-<idTMDB>-<s>-<e>`, `tm-<id>`). **Ne jamais changer leur fabrication** : les coches de l'utilisateur y sont accrochées.
- `KNOWN_YEARS` (dans `scan_logic.js`) est vide dans le dépôt. Les années connues de l'utilisateur sont des données personnelles,
  livrées à part (`known_years_PRIVE.json`), à importer dans le compte de l'utilisateur et à exposer via `globalThis.LIF_KNOWN_YEARS`
  **avant** tout scan. Sans elles, une centaine de ses films changent d'identifiant et perdent leurs coches.
- Stockage : les clés `mediatheque_*` passent par `KV` (même usage que localStorage), gardé dans IndexedDB `lostinframes`/`kv`.
  Au premier lancement, les clés présentes dans localStorage sont copiées (jamais effacées). IndexedDB `mediatheque` (handles, posters, cache) est inchangé.
  La page à partager générée pour les amis garde son propre localStorage.
- Compte et chiffrement (étape 4) : `../compte/crypto.js` (phrase secrète, clé de secours, paquets chiffrés, Web Crypto),
  `../compte/account.js` (compte, sans interface), `../compte/sync_firebase.js` (seul fichier qui parle au service en ligne, par REST).
  Tout est chiffré sur l'appareil : le service ne reçoit jamais la phrase, la clé de secours ni des données lisibles.
  Règles de sécurité du service : `firestore.rules` (copie de celles publiées dans la console).
- Synchro (étape 5) : `src/sync_engine.js` (fusion entrée par entrée, le plus récent gagne, pierres tombales 90 jours,
  envoi groupé qui échoue si un autre appareil a écrit entre-temps). Paquets en ligne : `state-00..15`, `custom`, `overrides`,
  `added`, `knownyears`, `prefs`, `catalog-*`, plus un manifeste de numéros de version. Jamais synchronisés : caches TMDB,
  affiches, chemin du disque, dossier de données, clé de l'appareil.
- Tests : `node tests/crypto.test.js`, `node tests/sync_engine.test.js`, puis contre les émulateurs Firebase (jamais le vrai service) :
  `npx firebase-tools@14 emulators:exec --only auth,firestore --project demo-lif "node tests/account.emulator.test.js"`.
- Une seule connexion : la session et la clé sont rangées par `compte/kv.js`, au même endroit que pour le reste du site. On se connecte et on se déconnecte dans Mon espace.
  Limites et droits dans `firestore.rules` (à publier dans la console Firebase).
- Clé TMDB commune : tapée dans le secret GitHub `TMDB_KEY` du dépôt, écrite dans `lost-in-frames/cle-tmdb.js` par le robot « Clé TMDB ». Une clé personnelle tapée dans l'app reste prioritaire.
- Police Fraunces (`web/polices/`, licence SIL Open Font License), reprise du site Lost but Free.
- Ne jamais committer : données, sauvegardes, `known_years_PRIVE.json`, captures avec de vrais titres.

## Test et prod
Les mêmes que pour le site : `lostbutfree-claude` (test), puis `lostbutfree.github.io` (prod), avec le même `lost-in-frames/` dans les deux.
L'adresse de la page choisit : sous `/lostbutfree-claude/`, base Firebase de test et noms en « -test » dans le navigateur ; ailleurs, la vraie base.
