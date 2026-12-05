# ReussirTonExamenMax — Partie 1 : Architecture & Stack technique

> MVP SaaS grand public, Cameroun. Préparation au BEPC, Probatoire, Baccalauréat
> et aux concours (ENAM, Polytechnique, Médecine, ENS) : QCM, examens
> chronométrés, corrections détaillées, suivi de progression.
> Paiement par Mobile Money (Orange Money / MTN MoMo).

---

## 1. Principes directeurs

| Contrainte terrain | Décision d'architecture |
|---|---|
| Smartphones Android d'entrée de gamme, 3G/4G instable, data chère | **PWA** (pas d'app store au départ), budget JS initial **< 150 Ko gzip**, rendu serveur, pas de librairie UI lourde, images WebP, polices système |
| Coupures réseau en plein test | Réponses sauvegardées **localement d'abord** (IndexedDB), puis envoyées en arrière-plan ; le chrono est **calculé côté serveur** (`expires_at`) et ne dépend pas du téléphone |
| Petite équipe, budget serré | **Un seul dépôt, un seul langage (TypeScript)**, services managés : pas de serveur à administrer |
| Le contenu (banque de questions) est l'actif principal | Les questions, les bonnes réponses et les explications ne sont **jamais lisibles directement par le client** : tout passe par l'API serveur |
| Paiement Mobile Money asynchrone (l'utilisateur valide sur son téléphone) | Paiement en **3 temps** : initiation → webhook → **re-vérification serveur à serveur** → activation idempotente du pass |
| Français d'abord, anglais ensuite | i18n dès le premier jour (`/fr`, `/en`), colonnes `_fr` / `_en` en base |

---

## 2. Stack recommandée

| Couche | Choix | Pourquoi |
|---|---|---|
| **Frontend + API** | **Next.js 15 (App Router) + TypeScript** | SSR/Server Components = peu de JS envoyé ; les Route Handlers servent d'API (pas de backend séparé à déployer) |
| **UI** | **Tailwind CSS** + composants maison (éventuellement shadcn/ui pour quelques primitives) | CSS généré minimal, aucun runtime JS |
| **PWA / hors-ligne** | `@serwist/next` (service worker) + **IndexedDB** (`idb-keyval`) | Installation sur l'écran d'accueil, cache de l'app, file d'attente des réponses |
| **Maths / formules** | **KaTeX**, chargé à la demande uniquement sur les matières scientifiques | Rendu rapide, sans le poids de MathJax |
| **i18n** | `next-intl` | Routage `/fr` `/en`, messages typés |
| **Base de données** | **Supabase (PostgreSQL)** | SQL relationnel (idéal pour les stats), Row Level Security, sauvegardes, Realtime, Storage pour les images de questions, offre gratuite pour démarrer |
| **Authentification** | **Supabase Auth** | Voir §4 |
| **Validation** | `zod` | Mêmes schémas côté client et serveur |
| **Paiement** | **Agrégateur Mobile Money camerounais** derrière une interface `PaymentProvider` | Voir §5 |
| **Hébergement** | **Vercel** (offre Pro, l'offre gratuite interdit l'usage commercial) **ou Railway** | Déploiement à chaque `git push`, HTTPS, CDN |
| **Région DB** | Supabase **eu-west-3 (Paris)** | Meilleure latence disponible depuis Douala et Yaoundé |
| **Observabilité** | Sentry (offre gratuite) + Plausible ou Umami (analytics léger, sans cookies) | Suivi des erreurs et du tunnel de conversion |
| **Tâches planifiées** | Vercel Cron ou `pg_cron` (Supabase) | Rapprochement des paiements en attente, expiration des passes |

### Alternatives écartées (pour le MVP)
- **App native (React Native/Flutter)** : coût x2, publication sur les stores, mises à jour lentes. On y passera plus tard si besoin (l'API restera la même).
- **Firebase** : NoSQL peu adapté aux statistiques de progression (agrégats par chapitre).
- **Backend séparé (NestJS, Django)** : inutile tant que l'équipe est petite. Les Route Handlers Next.js suffisent et pourront être extraits plus tard.

---

## 3. Vue d'ensemble

```
 Smartphone (PWA Next.js)
   │  ├─ Service Worker : cache de l'app + pages déjà vues
   │  └─ IndexedDB : réponses en attente d'envoi, dernier test en cours
   │
   ▼ HTTPS
 Next.js (Vercel / Railway)
   ├─ Pages SSR : landing, catalogue, test, résultats, tableau de bord, abonnement
   ├─ /api/attempts/*      → démarrer, répondre, soumettre (score calculé ICI)
   ├─ /api/me/*            → progression, statut du pass
   ├─ /api/payments/*      → initier un paiement, consulter son statut
   └─ /api/webhooks/{provider} → confirmation Mobile Money
   │
   ├──────────────► Supabase
   │                 ├─ Postgres (+ RLS) : contenu, tentatives, passes, paiements
   │                 ├─ Auth : comptes
   │                 └─ Storage : images des questions
   │
   └──────────────► Agrégateur Mobile Money ──► Orange Money / MTN MoMo
                         │
                         └── webhook ──► /api/webhooks/{provider}
```

**Règle d'or de sécurité** : le client n'a qu'une clé publique Supabase et ne peut lire
que le catalogue (examens, matières, chapitres, offres) et **ses propres** données
(profil, tentatives, passes, paiements). Lire une question, l'évaluer, calculer un score
ou activer un pass se fait **uniquement côté serveur** (clé `service_role`, jamais exposée).

---

## 4. Authentification (adaptée au Cameroun)

Beaucoup d'élèves n'ont pas d'adresse e-mail active, mais tous ont un numéro de téléphone.

**MVP recommandé :**
1. **Numéro de téléphone + mot de passe** comme identifiant principal.
   L'envoi de SMS (OTP) coûte cher et passe mal par les fournisseurs internationaux.
   Pour le MVP, le numéro (`+2376XXXXXXXX`) est utilisé comme identifiant sans OTP,
   et le serveur le transforme en pseudo-e-mail interne
   (`2376XXXXXXXX@phone.reussirtonexamenmax.app`). Le vrai numéro est stocké dans `profiles.phone`.
2. **Connexion Google** en option (un clic, gratuit).
3. **Phase 2** : vérification par OTP via **WhatsApp** ou un fournisseur SMS local,
   branché sur le *Send SMS Hook* de Supabase Auth.

Le numéro de téléphone sert aussi à **pré-remplir le numéro Mobile Money** au paiement.

---

## 5. Paiement Mobile Money

### 5.1 Choix de l'agrégateur
Ces agrégateurs prennent en charge Orange Money et MTN MoMo Cameroun avec une API
et des webhooks. Vérifie les frais, les délais de reversement et les conditions KYC
au moment de signer :

| Agrégateur | Remarque |
|---|---|
| **NotchPay** | Société camerounaise, API simple, bonne option pour démarrer |
| **CinetPay** | Très répandu en Afrique francophone, couvre plusieurs pays (utile pour s'étendre) |
| **Campay** | Camerounais, centré sur MoMo et Orange Money |
| **Monetbil** | Camerounais, ancien sur le marché |

Recommandation : **commencer avec NotchPay ou CinetPay**, derrière une interface
`PaymentProvider` (`initiate()`, `verify()`, `parseWebhook()`) pour pouvoir changer
de fournisseur ou en ajouter un deuxième (secours) sans toucher au reste du code.

### 5.2 Flux de paiement
```
1. L'utilisateur choisit un pass (ex. « Pass Mois — 1 500 FCFA ») et saisit son numéro MoMo/OM
2. POST /api/payments  → crée payments(status = 'pending', idempotency_key)
                       → provider.initiate()  → l'utilisateur reçoit une demande de validation sur son téléphone
3. L'écran affiche « Valide le paiement sur ton téléphone (code PIN) » et
   interroge GET /api/payments/:id toutes les 3 s (ou s'abonne via Supabase Realtime)
4. L'agrégateur appelle POST /api/webhooks/{provider}
     a. on enregistre l'événement brut (payment_events, unique → rejeu ignoré)
     b. on vérifie la signature HMAC
     c. on NE FAIT PAS confiance au contenu : on rappelle provider.verify(tx_id) en direct
     d. si le paiement est confirmé et que le montant correspond → fonction SQL activate_pass_from_payment()
        (transaction + verrou de ligne : un même paiement n'active jamais deux passes)
5. Une tâche planifiée (toutes les 10 min) re-vérifie les paiements 'pending' de plus de 5 min
   (webhook perdu) et passe en 'expired' ceux de plus de 30 min.
```

### 5.3 Règles métier des passes
- **Cumul** : un nouveau pass commence à la fin du pass actif (on ne perd pas de jours).
- **Pass session** : date de fin fixe (ex. fin des épreuves du Bac 2027), et non une durée.
- **Portée** : un pass est soit global (`track_id = NULL`), soit limité à un examen.
- Le statut actif est **toujours recalculé côté serveur** (`ends_at > now()`), jamais déduit côté client.

### 5.4 Grille tarifaire de départ (à tester)
| Pass | Prix indicatif | Durée |
|---|---|---|
| Gratuit | 0 | 10 questions par jour + 1 mini-test par matière |
| Semaine | 500 FCFA | 7 jours |
| Mois | 1 500 FCFA | 30 jours |
| Session d'examen | 5 000 FCFA | jusqu'à la fin de la session officielle |

Les petits montants (≤ 500 FCFA) convertissent bien en Mobile Money : ils servent de porte d'entrée.

---

## 6. Performance « connexion lente »

- Pages **SSR / statiques** pour la landing et le catalogue (mises en cache au CDN, revalidées toutes les heures).
- **Chargement par lots** : un test de 20 questions est chargé en **une seule requête** au démarrage (≈ 10 à 20 Ko JSON), puis tout se joue en local ; il n'y a pas d'aller-retour serveur entre deux questions.
- Réponses envoyées en **arrière-plan** et regroupées ; en cas de coupure, elles restent dans IndexedDB et repartent au retour du réseau.
- **Mode « économie de données »** : images des questions chargées seulement si l'utilisateur appuie dessus.
- Cibles Lighthouse mobile (profil « Slow 4G ») : LCP < 2,5 s, TBT < 200 ms.

---

## 7. Organisation du code (monodépôt Next.js)

```
reussirtonexamenmax/
├─ src/
│  ├─ app/
│  │  ├─ [locale]/
│  │  │  ├─ page.tsx                     # Landing
│  │  │  ├─ examens/page.tsx             # Choix examen / concours
│  │  │  ├─ examens/[track]/page.tsx     # Matières de l'examen
│  │  │  ├─ entrainement/[attemptId]/page.tsx   # Écran de test (entraînement / chrono)
│  │  │  ├─ resultats/[attemptId]/page.tsx      # Score + corrections
│  │  │  ├─ tableau-de-bord/page.tsx     # Progression
│  │  │  ├─ abonnement/page.tsx          # Offres + paiement
│  │  │  └─ (auth)/connexion, inscription
│  │  └─ api/
│  │     ├─ attempts/route.ts                    # POST : démarrer
│  │     ├─ attempts/[id]/answers/route.ts       # PUT  : enregistrer des réponses
│  │     ├─ attempts/[id]/submit/route.ts        # POST : soumettre → score
│  │     ├─ me/progress/route.ts                 # GET
│  │     ├─ me/pass/route.ts                     # GET  : statut du pass
│  │     ├─ payments/route.ts                    # POST : initier
│  │     ├─ payments/[id]/route.ts               # GET  : statut
│  │     ├─ webhooks/[provider]/route.ts         # POST : confirmation
│  │     └─ cron/reconcile-payments/route.ts
│  ├─ lib/
│  │  ├─ supabase/{server,client,admin}.ts
│  │  ├─ scoring.ts              # calcul du score (fonction pure, testée)
│  │  ├─ access.ts               # droits : quota gratuit / pass actif
│  │  ├─ payments/{provider.ts, notchpay.ts, cinetpay.ts, mock.ts}
│  │  └─ offline/queue.ts        # file IndexedDB
│  ├─ components/
│  └─ messages/{fr,en}.json
├─ supabase/
│  ├─ migrations/0001_init.sql
│  └─ seed.sql                   # données de test (à remplacer par la vraie banque)
└─ docs/
```

---

## 8. Coûts de démarrage estimés (mensuel)

| Poste | Démarrage | Après traction |
|---|---|---|
| Supabase | 0 $ (Free) | 25 $ (Pro, sauvegardes quotidiennes) |
| Vercel Pro ou Railway | ~5 à 20 $ | 20 $ et plus |
| Nom de domaine | ~1 $/mois | |
| Sentry, Umami | 0 $ | |
| Agrégateur Mobile Money | pas d'abonnement, **commission par transaction** (quelques %, à négocier) | |
| **Total fixe** | **≈ 10 à 25 $/mois** | ≈ 50 à 70 $/mois |

---

## 9. Feuille de route technique

1. **Semaine 1** : schéma de base, authentification, catalogue, données de test
2. **Semaine 2** : moteur de test (entraînement + chrono), score, corrections
3. **Semaine 3** : tableau de bord, quota gratuit, passes
4. **Semaine 4** : intégration Mobile Money (bac à sable de l'agrégateur), PWA, landing, mise en ligne bêta
5. **Ensuite** : back-office de saisie des questions (rôle `editor`), OTP WhatsApp, version anglaise (sous-système anglophone : GCE O/A Level)
