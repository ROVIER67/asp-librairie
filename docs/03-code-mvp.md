# ReussirTonExamenMax : Partie 4, le code du MVP

## 1. Lancer l'application en 2 minutes (mode démo, sans base de données)

```bash
npm install
npm run dev          # http://localhost:3000 → redirige vers /fr
```

Sans configuration, l'application tourne en **mode démo** :
- banque de **382 questions corrigées** en mémoire, sur 10 examens et concours ;
- comptes et paiements **simulés**. Le paiement est confirmé au bout de 5 secondes, et un numéro qui finit par `000` simule un refus.

Les données de démo sont perdues à chaque redémarrage du serveur.

Autres commandes :

| Commande | Rôle |
|---|---|
| `npm test` | tests unitaires (calcul du score, droits d'accès, téléphone) **et contrôle qualité de la banque de questions** |
| `npm run typecheck` | vérification TypeScript |
| `npm run build && npm start` | version de production |
| `npm run seed:sql` | régénère `supabase/seed.sql` depuis les données de test |

## 2. Captures (smartphone 390 px)

| Landing | Entraînement | Résultat | Progression | Paiement |
|---|---|---|---|---|
| ![](captures/01-landing.png) | ![](captures/06-entrainement-correction.png) | ![](captures/07-resultat.png) | ![](captures/09-tableau-de-bord.png) | ![](captures/12-paiement-succes.png) |

## 3. Structure du code

```
src/
├─ proxy.ts                         # redirection /fr|/en + rafraîchissement de session Supabase
├─ app/
│  ├─ [locale]/                     # toutes les pages, en /fr et /en
│  │  ├─ page.tsx                   # LANDING (héro, compte à rebours, mini-quiz, prix, FAQ)
│  │  ├─ examens/page.tsx           # choix examen / concours
│  │  ├─ examens/[track]/page.tsx   # matières, chapitres, mini-tests, épreuves blanches
│  │  ├─ test/[id]/page.tsx         # écran de test (prépare les questions SANS réponses)
│  │  ├─ resultats/[id]/page.tsx    # note /20, mention, par chapitre, corrections
│  │  ├─ tableau-de-bord/page.tsx   # progression, chapitres à renforcer
│  │  ├─ abonnement/page.tsx        # passes + paiement Mobile Money
│  │  └─ connexion/ inscription/
│  └─ api/                          # voir §4
├─ components/
│  ├─ ExamRunner.tsx                # moteur du test côté téléphone (chrono, sauvegarde hors-ligne)
│  ├─ DemoQuiz.tsx                  # mini-quiz de la landing
│  ├─ PaymentFlow.tsx               # choix du pass → numéro → attente → succès/échec
│  ├─ OptionList.tsx, StartButton.tsx, AuthForm.tsx, Header.tsx…
├─ lib/
│  ├─ scoring.ts        ★ calcul du score (fonction pure, testée)
│  ├─ access.ts         ★ règles freemium (fonction pure, testée)
│  ├─ attempts.ts       ★ démarrer / sauvegarder / corriger / noter (serveur)
│  ├─ payments/         ★ provider.ts (interface), mock.ts, fapshi.ts, notchpay.ts, service.ts
│  ├─ data/             ★ repo.ts (interface), memory-repo.ts, supabase-repo.ts, seed-data.ts
│  ├─ auth/session.ts     connexion par téléphone + mot de passe
│  ├─ rich-text.ts        formules LaTeX rendues EN HTML CÔTÉ SERVEUR (KaTeX)
│  └─ phone.ts, format.ts, i18n.ts
└─ messages/fr.ts, en.ts            # textes de l'interface (TypeScript vérifie que les clés sont identiques)
```

### Choix qui comptent pour le Cameroun
- **Formules mathématiques rendues sur le serveur** : le téléphone reçoit du HTML prêt à afficher et ne télécharge jamais la librairie KaTeX (~270 Ko).
- **Un test = une seule requête** : toutes les questions arrivent ensemble, il n'y a pas d'aller-retour réseau entre deux questions.
- **Réponses gardées sur le téléphone** (`localStorage`), puis envoyées par lots toutes les ~1 s. Après une coupure, elles repartent automatiquement au retour du réseau, et un test interrompu reprend où il en était.
- **Chrono côté serveur** (`expiresAt`) : le décalage d'horloge du téléphone est corrigé, avec 30 s de tolérance réseau. Une réponse envoyée après la fin est ignorée.
- **PWA** : `public/sw.js` + `manifest.webmanifest`. L'application s'installe sur l'écran d'accueil, et les pages déjà vues restent consultables hors-ligne.

## 4. Routes de l'API

| Méthode | Route | Rôle | Auth |
|---|---|---|---|
| POST | `/api/auth/signup` · `/login` · `/logout` | compte par téléphone | : |
| POST | `/api/attempts` | démarrer (droits vérifiés : pass, quota, mini-test) → `402` + raison si refusé | ✔ |
| PUT | `/api/attempts/:id/answers` | sauvegarde intermédiaire | ✔ |
| POST | `/api/attempts/:id/check` | correction immédiate (entraînement) | ✔ |
| POST | `/api/attempts/:id/submit` | rendre la copie → **score calculé sur le serveur** | ✔ |
| GET | `/api/me/pass` · `/api/me/progress` | statut d'accès, statistiques | ✔ |
| POST | `/api/payments` | initier un paiement Mobile Money (idempotent) | ✔ |
| GET | `/api/payments/:id` | statut (l'écran d'attente l'interroge toutes les 3 s) | ✔ |
| POST | `/api/webhooks/:provider` | confirmation de l'agrégateur (signature + rejeu ignoré) | signature |
| GET | `/api/cron/reconcile-payments` | rattrapage des webhooks perdus (toutes les 10 min, `vercel.json`) | `CRON_SECRET` |

### Le calcul du score (`src/lib/scoring.ts`)
- Réponse unique : juste si l'option choisie est la bonne.
- Réponses multiples : **tout ou rien**, l'ensemble choisi doit être exactement l'ensemble des bonnes réponses.
- Barème par épreuve : `pointsCorrect`, `pointsWrong` (ex. **−0,25** pour les concours), `pointsBlank`.
- Note ramenée **sur 20**, bornée entre 0 et 20, avec la mention camerounaise (Passable, Assez bien, Bien, Très bien).

## 5. Passer en production avec Supabase

1. Crée un projet sur supabase.com (région **eu-west-3, Paris**).
2. Dans l'éditeur SQL, exécute `supabase/migrations/0001_init.sql`, puis `supabase/seed.sql` (données de test).
3. Copie `.env.example` en `.env.local` et renseigne :
   ```
   DATA_BACKEND=supabase
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...      # JAMAIS côté client
   APP_URL=https://ton-domaine
   CRON_SECRET=une-longue-chaine
   ```
4. Dans Supabase Auth, active « Email » (les comptes sont créés avec un pseudo-e-mail dérivé du numéro, déjà confirmé) et **désactive les inscriptions publiques** : elles passent par `/api/auth/signup`.
5. Déploie sur Vercel (ou Railway) avec ces variables. Le cron de `vercel.json` s'active tout seul.

## 6. Brancher le vrai paiement Mobile Money

Tout passe par l'interface `PaymentProvider` (`src/lib/payments/provider.ts`) :

```ts
initiate(payment, { plan, callbackUrl, returnUrl })  // demande sur le téléphone, ou lien de paiement hébergé (checkoutUrl)
verify(payment)                           // interroge l'agrégateur : SEULE source de vérité
parseWebhook(rawBody, headers)            // lit et authentifie le webhook
```

**Fapshi (agrégateur retenu, déjà utilisé par les autres applications d'African Scientific Publisher)** : `src/lib/payments/fapshi.ts`.
- Parcours : `POST /initiate-pay` (montant, `externalId` = id du paiement, `redirectUrl` = `/{langue}/abonnement?paiement=<id>`) → l'élève est redirigé vers la page Fapshi (MTN MoMo ou Orange Money) → au retour, l'écran « Vérification de ton paiement… » interroge `/api/payments/<id>` toutes les 3 s.
- Le webhook Fapshi (`{ transId, status }`) n'est pas signé : il sert de signal, et le pass n'est activé qu'après `GET /payment-status/<transId>` (statut `SUCCESSFUL`, montant ≥ prix, `externalId` identique).
- Variables Railway : `PAYMENT_PROVIDER=fapshi`, `FAPSHI_APIUSER`, `FAPSHI_APIKEY` (et `FAPSHI_BASE=https://sandbox.fapshi.com` pour tester en bac à sable).
- Tableau de bord Fapshi : URL de webhook `https://ton-domaine/api/webhooks/fapshi`.

**Autres agrégateurs :**
1. Ouvre un compte marchand chez l'agrégateur (NotchPay, CinetPay, Campay ou Monetbil) et récupère les clés du **bac à sable**.
2. NotchPay : un adaptateur est fourni dans `src/lib/payments/notchpay.ts`. ⚠️ **Il n'a pas été testé contre un compte réel** : la documentation NotchPay n'était pas accessible pendant le développement. Vérifie avec leur documentation les chemins d'API, les valeurs de `channel` (`cm.orange` / `cm.mtn`), les statuts et l'en-tête de signature (`x-notch-signature`). Ensuite, renseigne `PAYMENT_PROVIDER=notchpay`, `NOTCHPAY_PUBLIC_KEY` et `NOTCHPAY_HASH_KEY`.
3. Autre agrégateur : copie `notchpay.ts`, adapte les 3 méthodes, puis ajoute-le dans `providers` (`src/lib/payments/service.ts`).
4. Dans le tableau de bord de l'agrégateur, déclare l'URL de webhook `https://ton-domaine/api/webhooks/notchpay`.
5. Teste en bac à sable : paiement réussi, refusé, abandonné (expiration après 30 min), webhook rejoué.

**Garanties déjà en place, quel que soit l'agrégateur :**
- un webhook n'est jamais cru sur parole : on rappelle `verify()` de serveur à serveur ;
- montant vérifié avant activation ;
- `activate_pass_from_payment()` (SQL, verrou de ligne) ne crée jamais deux passes pour un même paiement ;
- un double clic sur « Payer » ne crée pas deux paiements (`idempotencyKey`) ;
- les passes se cumulent (un nouveau pass commence à la fin de l'actuel) ;
- les webhooks perdus sont rattrapés par la tâche planifiée.

## 6 bis. Empêcher le partage de compte

Un élève ne peut pas « prêter » son compte payant à un ami :

| Règle | Effet |
|---|---|
| **Un seul appareil par compte** (`MAX_DEVICES=1`) | Chaque navigateur reçoit un identifiant aléatoire (cookie `rtem_device`, 2 ans). Une connexion depuis un autre appareil est refusée. Effacer ses cookies ne sert à rien : l'appareil est alors vu comme un nouvel appareil. |
| **Changement d'appareil limité** (`DEVICE_REPLACE_COOLDOWN_DAYS=30`) | Un élève qui change de téléphone peut remplacer lui-même son ancien appareil, mais au plus une fois tous les 30 jours. Prêter son compte bloquerait donc son propre téléphone pendant un mois. |
| **Une seule connexion à la fois** | Chaque connexion ferme les sessions précédentes du compte (cookie `rtem_sid`, table `user_sessions`). La personne déconnectée voit un message qui l'explique. |

- Code : `src/lib/auth/devices.ts` (règles, testées dans `devices.test.ts`) et `src/lib/auth/session.ts`.
- Tables : `supabase/migrations/0002_devices.sql`.
- **Support** (téléphone perdu ou volé) : dans Supabase, mettre `revoked_at = now()` sur l'appareil de l'élève dans `user_devices`. Il pourra alors se connecter sur son nouveau téléphone.
- Pour autoriser deux appareils (par exemple un téléphone et un ordinateur), passer `MAX_DEVICES=2`.
- **Limite** : un élève peut toujours montrer son écran ou donner son téléphone. Aucune application web ne peut l'empêcher. Le prix modéré des passes reste le meilleur argument.

## 7. La banque de questions

### Ce qui est fourni
**382 questions** corrigées, avec une explication détaillée pour chacune, dans `src/lib/data/questions/` (un fichier par matière) :

| Matière | Questions | Chapitres |
|---|---|---|
| Mathématiques | 68 | calcul et algèbre, analyse, complexes, suites et probabilités, géométrie et trigonométrie (dont 8 questions spécifiques à la Terminale A4) |
| Physique | 29 | mécanique, électricité, ondes, optique |
| Chimie | 29 | atome et mole, acides et bases, chimie organique, oxydoréduction |
| SVT | 27 | cellule, génétique, physiologie et santé, écologie et géologie |
| Français | 29 | figures de style, grammaire, littérature africaine, méthodologie |
| Culture générale | 31 | histoire et géographie du Cameroun, institutions, Afrique et monde |
| Anglais | 32 | temps, grammaire, vocabulaire, situations de communication (énoncés en anglais, explications en français) |
| Histoire-Géographie et ECM | 40 | histoire (du protectorat allemand au monde depuis 1945), géographie (Cameroun, Afrique, puissances et mondialisation), éducation à la citoyenneté |
| Informatique | 36 | matériel et logiciels, codage binaire, bureautique (traitement de texte, tableur), réseaux, Internet et sécurité (dont l'hameçonnage Mobile Money), algorithmique en pseudo-code, bases de données et SQL (Terminale) |
| Espagnol (LV2) | 22 | conjugaison (ser/estar, subjonctif, conditionnel), grammaire, vocabulaire, civilisation (Guinée équatoriale, Cervantes, García Márquez) |
| Allemand (LV2) | 22 | conjugaison (sein/haben, parfait, subjonctif II, passif), cas (accusatif, datif), place du verbe, civilisation (colonies allemandes, Berlin, Goethe) |
| Philosophie | 17 | notions et grands auteurs, philosophie africaine (Tempels, Hountondji, Towa, Eboussi Boulaga), épistémologie, méthode |

- Chaque matière de chaque examen compte au moins 14 questions, dont au moins 4 gratuites.
- L'anglais, l'histoire-géographie-ECM et l'informatique sont proposés au BEPC, aux Probatoires C et D et aux Bacs A4, C et D. L'espagnol et l'allemand (LV2, l'élève choisit l'une des deux) sont proposés au BEPC et au Bac A4. Coefficients indicatifs : à vérifier.
- Les épreuves blanches sont générées automatiquement par lots de 20 questions, avec des points négatifs dans les concours.

### Alignement sur les programmes camerounais
Chaque question indique la **classe** où la notion est au programme (`classes: ['3e' | '1re' | 'Tle']`) et, au lycée, la **série** (`series: ['A' | 'C' | 'D']`). Par défaut, la série vaut C et D pour les sciences, et toutes les séries pour le français, la culture générale et la philosophie. Chaque examen ne reçoit que les questions de son programme :

| Examen | Programme couvert |
|---|---|
| BEPC | classe de 3e |
| Probatoire C / D | Première C / Première D |
| Bac C / D / A4 | Terminale C / D / A |
| Concours Polytechnique | Terminale C (+ Première C) |
| Concours Médecine | Terminale C et D (+ Première D) |
| Concours ENS (sciences) | Terminale C et D |
| Concours ENAM | culture générale et français de niveau lycée |

Conséquences :
- un candidat au **Probatoire** ne voit ni nombres complexes, ni logarithme, ni intégrales ;
- le **Bac A4** reçoit des mathématiques propres à la série A (statistiques, pourcentages, dénombrement, suites) et de la **philosophie**, au lieu des mathématiques de série C/D et de la culture générale ;
- les Bac C et D ont désormais une épreuve de **philosophie** ;
- les questions de collège ne sont plus proposées au Bac.

Des tests automatiques vérifient ces règles (`npm test`).

⚠️ **Les programmes officiels du MINESEC n'ont pas pu être consultés en ligne pendant la génération.** Le classement par classe et série repose sur la connaissance générale des programmes camerounais (sous-système francophone). Un enseignant doit le valider, en priorité sur ces points :
- la classe exacte de certaines notions : condensateurs, dénombrement, régulation de la glycémie, synapse ;
- le contenu des mathématiques de Terminale A4 ;
- la répartition des chapitres d'histoire, de géographie et d'informatique entre la 3e, la Première et la Terminale (le programme d'informatique peut imposer un langage précis, alors que la banque utilise du pseudo-code) ;
- les coefficients : celui des mathématiques au Bac D (4) est confirmé par des sujets d'annales ; les autres sont indicatifs. Pour la philosophie en A4, les sources consultées donnent 2 ou 4.

Pour corriger un classement, il suffit de modifier `classes` ou `series` dans le fichier de la question, puis de lancer `npm test` et `npm run seed:sql`.

**Matières pas encore couvertes** (à ajouter quand vous aurez des questions) : autres langues vivantes (italien, chinois, arabe), et les séries A1, A2, A3, E, F, TI. Le sous-système anglophone (GCE O/A Level) n'est pas couvert non plus. Les épreuves de rédaction (dissertation, contraction de texte, commentaire) ne se corrigent pas par QCM : la plateforme les prépare par des questions de méthode.
- Les épreuves blanches sont générées automatiquement par lots de 20 questions, avec des points négatifs dans les concours.

⚠️ **À faire relire par un enseignant avant la mise en ligne.** Les questions ont été rédigées et vérifiées avec soin, mais une erreur reste possible. Les tests automatiques contrôlent la forme, pas l'exactitude.

### Ajouter une question
Dans le fichier de la matière, par exemple `src/lib/data/questions/physique.ts` :

```ts
{ subject: 'physique', chapter: 'electricite', classes: ['3e', '1re', 'Tle'], free: true, difficulty: 1,
  stem: 'Quelle est la puissance d’un appareil sous $U = 12$ V parcouru par $I = 2$ A ?',
  options: ['$24$ W', '$6$ W', '$14$ W', '$10$ W'],   // la bonne réponse peut être en premier :
  correct: [0],                                       // les propositions sont mélangées automatiquement
  explanation: '$P = U \times I = 12 \times 2 = 24$ W.' },
```

- `classes` : classe(s) où la notion est au programme (`3e`, `1re`, `Tle`) ; `series` (facultatif) : séries du lycée concernées (`A`, `C`, `D`).
- Plusieurs bonnes réponses : `correct: [0, 2]`, et l'énoncé doit contenir « (plusieurs réponses) ».
- Formules : LaTeX entre `$…$`.

Ensuite, lance `npm test`. Le **contrôle qualité automatique** refuse :
- une question sans bonne réponse ou avec des propositions en double ;
- un chapitre inconnu ;
- une formule LaTeX invalide ;
- un énoncé en double ;
- une matière d'un examen avec moins de 10 questions ou moins de 3 gratuites ;
- une question hors programme : notion de Terminale au Probatoire, de lycée au BEPC, mathématiques de série C/D en A4.

Puis lance `npm run seed:sql` pour régénérer `supabase/seed.sql`.

En production, `npm run seed:supabase` charge directement le catalogue et les questions dans Supabase (variables `NEXT_PUBLIC_SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY`). Le script est idempotent : sur Railway, il tourne avant chaque déploiement (commande « pre-deploy »), donc une question ajoutée dans le code arrive automatiquement en base. Une question retirée du code reste en base : passe son `status` à `archived` dans Supabase pour la masquer.

### Autres données à vérifier
| Donnée | Où | Remarque |
|---|---|---|
| Examens, séries, coefficients, dates de session | `src/lib/data/seed-data.ts` (`TRACKS`) | ⚠️ coefficients et dates **indicatifs** : à vérifier auprès de l'OBC et du MINESEC |
| Prix des passes | `PLANS` dans `seed-data.ts` / table `plans` | |
| Quota gratuit | variable `FREE_DAILY_QUESTIONS` (10 par défaut) | |
| Textes de l'interface | `src/messages/fr.ts` et `en.ts` | |

En production, les questions vivent dans la table `questions` : on peut les importer depuis un tableur (colonnes `matiere, chapitre, enonce, A, B, C, D, bonne_reponse, explication, source`) ou les saisir via un futur back-office.

## 8. Ce qui a été vérifié

- 25 tests automatiques (score, points négatifs, chrono, droits d'accès, téléphone, contrôle qualité des 382 questions et respect des programmes par classe et série).
- Build de production Next.js et TypeScript sans erreur.
- `0001_init.sql` + `seed.sql` chargés dans PostgreSQL 16 ; activation de pass idempotente et cumul testés en SQL.
- Parcours complet dans un vrai navigateur, sur un écran de 390 px, en mode démo : landing et mini-quiz, inscription, entraînement avec correction, mini-test chronométré, résultat, mini-test « déjà utilisé », épreuve verrouillée, tableau de bord, paiement refusé puis réussi, épreuve débloquée, version anglaise. Aucune erreur dans la console, aucun débordement horizontal.
- Sécurité de l'API : `401` sans session, un élève ne peut ni lire ni soumettre la copie d'un autre (`404`), aucune bonne réponse n'est envoyée pendant un test, webhook à signature invalide refusé (`401`), rejeu ignoré, tâche planifiée protégée.

**Pas encore vérifié** : le mode Supabase contre un vrai projet (seul le SQL a été testé, sur un PostgreSQL local), et l'adaptateur NotchPay contre leur API.

## 9. Prochaines étapes conseillées
1. Brancher Supabase et l'agrégateur en bac à sable, puis refaire le parcours.
2. Faire relire les 382 questions par des enseignants, puis enrichir la banque (objectif : 100 à 200 questions par matière et par série).
3. Back-office de saisie pour le rôle `editor`.
4. Vérification du numéro par OTP (WhatsApp ou SMS local).
5. Analytics du tunnel de conversion : landing → mini-quiz → inscription → 1er test → paiement.


## 8. Espace administrateur

- Adresse : `/fr/admin` (bouton **Admin** dans l'en-tête). Visible uniquement par les comptes dont `profiles.role = 'admin'` ; les autres reçoivent une page 404.
- Donner l'accès à un compte : `update profiles set role = 'admin' where phone = '+2376XXXXXXXX';` (éditeur SQL Supabase). En mode démo, la variable `ADMIN_PHONES` (numéros séparés par des virgules) fait le même effet.
- Deuxième verrou : mot de passe d'administration `ADMIN_PASSWORD` (variable Railway, 8 caractères minimum). Demandé à chaque ouverture, valable 30 minutes sur l'appareil (cookie signé), bouton « Verrouiller », blocage 15 minutes après 5 erreurs. Sans cette variable, l'administration reste fermée. Changer la variable ferme tous les accès ouverts.
- Contenu : visiteurs uniques et pages vues, inscriptions (avec taux), paiements et recettes (aujourd'hui, 7 jours, 30 jours, total), ventes par pass, liste des inscrits (nom, téléphone, lien WhatsApp, pass achetés, total payé, fin du pass, dernière visite) avec recherche et filtre « payants seulement », derniers paiements avec statut.
- Visites : `src/components/VisitTracker.tsx` envoie chaque page ouverte à `/api/track` (table `site_visits`). Comptées depuis le navigateur, donc sans les robots ni les aperçus de lien WhatsApp ; les visites des administrateurs sont ignorées.
- Sécurité : les fonctions SQL `admin_overview`, `admin_users`, `admin_payments` (migration `0003_admin.sql`) ne sont exécutables que par la clé service_role.
