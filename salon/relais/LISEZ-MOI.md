# Lost & Found · le relais du salon partagé

Le relais fait le lien entre le hub et un salon de Discord. Il garde le jeton du bot, qui n'apparaît jamais dans le site.
Un seul relais, `lbf-salon-test`, sert le site de test ET le vrai site (un seul serveur Discord, un seul bot : choix du 22/12).
Il accepte les comptes des deux bases Firebase (variable `FIREBASE_PROJECTS = lost-in-frames,lost-in-frames-test`).
Un pseudo appartient à une adresse e-mail vérifiée : le même pseudo marche avec le compte de test et le vrai compte.

Le nom « Tito » est réservé : seul le compte dont l'adresse vérifiée est dans le secret `ADRESSE_TITO` du Worker peut l'utiliser depuis le site. Ne jamais écrire cette adresse dans le dépôt.

**Le jour de la prod**, dans les réglages du Worker : `SITE = https://lostbutfree.github.io/` (liens des annonces),
`FIREBASE_PROJECT = lost-in-frames` et `FIREBASE_KEY` = clé web de la vraie base (prises partagées annoncées).

## Installer le relais de test (une fois, environ 20 minutes)

### 1. Le serveur Discord
1. Dans Discord : **+** (à gauche) → **Créer le mien** → **Pour un club ou une communauté**. Nom : `Lost but Free`.
2. Ne crée aucun salon : le relais s'en charge.

### 2. Le bot
1. Ouvre <https://discord.com/developers/applications> → **New Application** → nom `Lost but Free`.
2. Onglet **Bot** : décoche **Public Bot**, coche **Message Content Intent**, puis **Reset Token** et garde le jeton de côté. Ne le colle nulle part ailleurs qu'à l'étape 3.
3. Onglet **OAuth2** → **URL Generator** : coche `bot` et `applications.commands`, puis ces permissions : voir les salons, gérer les salons, gérer les rôles, gérer les webhooks, voir les logs du serveur, changer de pseudo, envoyer des messages, intégrer des liens, joindre des fichiers, ajouter des réactions, gérer les messages, voir les anciens messages (pas `Administrator`). Donne aussi au bot le rôle Membre, pour qu'il voie les salons de la communauté. Ouvre l'adresse générée et choisis le serveur `Lost but Free`.

### 3. Le relais chez Cloudflare (même compte que la connexion admin)
1. **Storage & Databases → KV → Create** : nom `lbf-salon-test`.
2. **Workers & Pages → Create → Worker** : nom `lbf-salon-test` → **Deploy**, puis **Edit code** : remplace tout par le contenu de `worker.js` → **Deploy**.
3. Dans le Worker, **Settings** :
   - **Bindings → Add → KV namespace** : nom de variable `SALON`, espace `lbf-salon-test`.
   - **Variables and Secrets** :

     | Nom | Type | Valeur |
     |---|---|---|
     | `DISCORD_TOKEN` | Secret | le jeton du bot |
     | `INSTALL_SECRET` | Secret | une phrase au choix, à ne pas partager |
     | `FIREBASE_PROJECT` | Texte | `lost-in-frames-test` |
     | `SITE` | Texte | `https://lostbutfree.github.io/lostbutfree-claude/` |
     | `API` | Texte | l'adresse de l'Apps Script (celle de `commun.js`) |
     | `NOM` | Texte | `Lost & Found` |
     | `FIREBASE_KEY` | Texte | la clé web publique du projet de test (dans `compte/sync_firebase.js`, ce n'est pas un secret) |
   - **Trigger Events → Cron** : `*/15 * * * *` (annonces toutes les 15 minutes).

### 4. Préparer le serveur
Ouvre `https://lbf-salon-test.lostbutfree.workers.dev/installer?cle=TA-PHRASE`.
Le relais crée `#bienvenue`, `#annonces`, `#lost-and-found`, `#entraide` et `#moderation`, passe le serveur en mode Communauté, poste le message de bienvenue, enregistre les commandes de modération et branche tout.
La page affiche ce qu'il a fait. On peut la relancer sans risque.
Le salon partagé peut être renommé dans Discord (il s'appelle maintenant `🔥│au-coin-du-feu`) : le relais le retrouve par son identifiant.

### 5. Facultatif
Depuis ton serveur Geek : ouvre `#annonces` sur le serveur Lost but Free → **Suivre** → choisis le salon du serveur Geek.

## Administration par Claude
Le relais accepte `POST /admin` avec l'en-tête `X-Cle` égal au secret `ADMIN_SECRET` (facultatif : sans ce secret, `/admin` reste fermé).
Il sert à faire l'inventaire du serveur et à le réorganiser via le bot : salons, catégories, rôles, droits, messages.
Il ne peut pas supprimer le serveur, bannir, expulser ni purger des membres. Pour fermer cet accès, il suffit d'effacer `ADMIN_SECRET`.

## Accueil : rôles, radio, question de la semaine
- Mise en place, ou après un changement : `POST /admin` avec `{ "accueil": true }`. Crée les cinq rôles (Vélo, Bivouac, Pêche, Festival, Nomade, sans aucun droit), enregistre `/radio` et ajoute les boutons sous « J’entre » dans `#bienvenue` (Mes rôles, Le site, Soutenir), crée le salon `📻│radio` (lecture seule, avec l'explication du globe). On peut la relancer sans risque.
- Aidan : c'est le personnage du bot, distinct de Niamh (`salon/AIDAN.md`). Ses répliques sont dans `salon/aidan.json`, modifiable sans toucher au relais.
- Rôles : on en prend autant qu'on veut, en touchant les boutons, et on les enlève pareil. Seule la personne voit ces messages.
- Radio : `/radio` ou le bouton « Surprends-moi » du salon radio. Réponse visible par la personne seulement, avec un lien vers le globe. « Une autre » change le même message. Radios tirées de `radio/hasard.json` (`node radio/outils/hasard.mjs`).
- Espaces par rôle : catégorie `🎒 → Espaces ←`, un salon par rôle, visible par les membres. Les infos y arrivent dès maintenant ; la discussion s'ouvre à 25 membres avec ce rôle (`SEUIL`). Le message avec le compteur est épinglé et se met à jour dans la minute. À 25, le salon s'ouvre à ceux qui ont le rôle, perd son cadenas, et `#annonces` le dit une fois. Il ne se referme pas.
- Infos des espaces : `salon/infos.json`, lu sur le vrai site chaque heure (à 7), donc modifiable sans toucher au relais. `dates` : messages prêts, publiés à leur heure avec le @ du rôle (ciel, pêche, cueillette, festivals ; rempli jusqu'à fin 2027). `flux` : nouveaux articles, un résumé par semaine au plus, rien s'il n'y a rien. `/site pause` arrête aussi les infos. Pour lancer un passage tout de suite : `POST /admin` avec `{ "infos": true }`.
- Question de la semaine : le vendredi à 18 h dans le salon partagé, prise dans l'ordre de `salon/questions.json` (modifiable directement, sans toucher au relais). Si personne n'a parlé depuis la précédente, le bot se tait. `/site pause` l'arrête aussi.

## Modérer depuis Discord
- Supprimer un message dans Discord le retire aussi du site (10 secondes plus tard).
- Clic droit sur un message venu du site → **Applications → Bloquer sur le site** (ou **Débloquer sur le site**).
- `/site pause` : le site passe en lecture seule. `/site reprise` : on y écrit de nouveau. `/site etat` : où on en est.
- Ces commandes ne sont visibles que de ceux qui peuvent gérer les messages (toi et tes modérateurs).

## Garde-fous
- Écrire depuis le site : compte Lost but Free avec adresse vérifiée, pseudo choisi dans Mon espace (2 à 30 caractères, unique, les pseudos du type « Tito », « Niamh », « admin » sont refusés), texte seul, 500 caractères, pas de lien, 20 secondes entre deux messages, aucune mention `@everyone`.
- Chaque message venu du site porte « · site » dans Discord et un badge « site » sur le hub.
- Les annonces ne reprennent que le titre d'une page du journal, le pseudo, la ville et le mot d'un livre d'or déjà publié, ou l'espèce, la taille et le pseudo d'une prise partagée (jamais son lac, sa position ni sa photo). Une étape faite est annoncée 12 heures après sa publication, avec son numéro et ses chiffres, sans aucune ville. Rien n'est annoncé avant la date de départ. Jamais un tracé ni une position.
- Réagir depuis le site : cinq réactions possibles, compte vérifié, 30 par heure. Dans Discord, le bot porte une seule réaction pour toutes celles du site ; le site affiche le vrai total.
- Photos : celles postées dans Discord s'affichent sur le site (sauf « spoiler »). On ne peut pas en envoyer depuis le site : elles seraient publiques sans contrôle.
- Avatars : 114 images fixes (`images/avatars/`, 19 dessins x 6 couleurs, dont `tito-…` réservé au compte de Tito), jamais de photo envoyée par un visiteur.
- Supprimer son compte Lost but Free efface aussi ses messages du salon.
- Limites gratuites de Cloudflare : 100 000 requêtes par jour, et 1 000 écritures KV par jour, soit environ 400 messages écrits depuis le site par jour.

## Essai sans Discord
`node salon/relais/test/relais.test.mjs` (faux Discord, faux Firebase).

## Mes chiffres (page « Mes coulisses », chiffres/, facultatif)
La page réunit les visites, les comptes, les recherches Google et la communauté. Elle ne répond qu'au compte dont l'adresse est dans `ADRESSE_TITO`. Sans les réglages ci-dessous, la partie concernée affiche « Pas encore branché ».

1. **Visites.** Cloudflare → Mon profil → Jetons d'API → Créer un jeton personnalisé, avec une seule autorisation : Compte, Account Analytics, Lecture. Dans le Worker, coller le jeton dans le secret `CF_JETON` et l'identifiant du compte dans la variable `CF_COMPTE`.
2. **Comptes et recherches Google.** Console Google Cloud, projet `lost-in-frames` : activer « Google Search Console API », créer un compte de service avec le seul rôle « Lecteur Firebase Authentication », puis une clé JSON. Coller tout le fichier dans le secret `GOOGLE_CLE`, puis effacer le fichier. Dans Search Console → Paramètres → Utilisateurs, ajouter l'adresse du compte de service en accès limité.

Le relais ne demande à Google que le nombre de comptes, jamais les adresses. Un relevé par jour est noté dans le KV (`releves`).

## Mails du compte (confirmation, phrase oubliée)
`POST /courriel` envoie ces mails au nom de Lost but Free. Sans les réglages ci-dessous, ou en cas de panne, le site laisse Firebase envoyer son mail standard.

1. **Le script d'envoi.** Connecté à l'adresse Gmail dédiée, sur <https://script.google.com> : nouveau projet, coller `courrier/Code.gs`, puis `courrier/appsscript.json` (Paramètres → afficher le fichier manifeste). Lancer `installer` et accepter l'envoi de mails : la clé s'affiche dans le journal.
2. **Le déploiement.** Déployer → Application Web, exécutée en tant que « Moi », accès « Tout le monde ». Mettre l'adresse `/exec` dans la variable `COURRIEL_SCRIPT` du relais, et la clé dans le secret `COURRIEL_CLE`.
3. **Le droit Google.** Le compte de service de `GOOGLE_CLE` doit pouvoir créer les liens : un rôle personnalisé avec la seule autorisation `firebaseauth.users.sendEmail`, dans `lost-in-frames` et dans `lost-in-frames-test`.

Limites : un mail par minute et 5 par jour par adresse, 90 par jour en tout. Les textes sont dans `TEXTES` (worker.js).
