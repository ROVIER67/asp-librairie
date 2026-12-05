# ReussirTonExamenMax — Partie 2 : Modèle de données

SQL complet et exécutable : [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql)
(PostgreSQL / Supabase, avec RLS).

## 1. Diagramme entité-relation

```mermaid
erDiagram
  tracks ||--o{ track_subjects : "a pour matières"
  subjects ||--o{ track_subjects : ""
  subjects ||--o{ chapters : "découpée en"
  subjects ||--o{ questions : ""
  chapters ||--o{ questions : ""
  questions ||--|{ question_options : "propose"
  questions ||--o{ question_tracks : "sert à"
  tracks ||--o{ question_tracks : ""
  tracks ||--o{ exam_papers : "épreuves blanches"
  exam_papers ||--|{ exam_paper_questions : ""
  questions ||--o{ exam_paper_questions : ""

  profiles ||--o{ attempts : "passe"
  attempts ||--o{ attempt_answers : "contient"
  questions ||--o{ attempt_answers : ""
  exam_papers |o--o{ attempts : ""

  plans ||--o{ payments : ""
  profiles ||--o{ payments : "paie"
  payments ||--o| user_passes : "active"
  plans ||--o{ user_passes : ""
  profiles ||--o{ user_passes : "possède"
  payments ||--o{ payment_events : "webhooks"
  profiles ||--o{ user_daily_usage : "quota gratuit"
```

## 2. Les tables par domaine

### Catalogue (lecture publique)
| Table | Rôle | Champs clés |
|---|---|---|
| `tracks` | Examen ou concours ciblé (**une ligne par série**) | `slug`, `kind` (exam/contest), `level` (BEPC/PROBATOIRE/BAC/CONCOURS), `series` (A4, C, D, TI…), `subsystem`, `next_session_date` |
| `subjects` | Matière | `slug`, `name_fr/en`, `uses_math` |
| `track_subjects` | Matières d'un examen | `coefficient` officiel |
| `chapters` | Chapitres d'une matière | `position` |
| `exam_papers` | Épreuve blanche (questions fixes) | `duration_minutes`, barème `points_correct/wrong/blank`, `is_free` |
| `plans` | Offres payantes | `price_xaf`, `duration_days` **ou** `fixed_end_date`, `track_id` (NULL = tous) |

### Contenu (serveur uniquement : protège la banque de questions)
| Table | Rôle | Champs clés |
|---|---|---|
| `questions` | Énoncé + correction détaillée | `type` (single/multiple), `stem_fr`, `explanation_fr`, `difficulty`, `source_label` (« Bac D 2022 »), `is_free`, `status` |
| `question_options` | Propositions A/B/C/D | `is_correct` |
| `question_tracks` | Une question peut servir à plusieurs examens | |
| `exam_paper_questions` | Composition d'une épreuve blanche | `position` |

### Utilisateurs et progression
| Table | Rôle | Champs clés |
|---|---|---|
| `profiles` | Prolonge `auth.users` | `phone`, `locale`, `target_track_id`, `region`, `role` |
| `attempts` | **Session d'examen** (entraînement ou chrono) | `mode`, `question_ids[]` figé, barème copié, `expires_at` (fait foi pour le chrono), `score_20` |
| `attempt_answers` | Réponse à une question | `selected_option_ids[]`, `is_correct`, `time_spent_ms` |
| `user_daily_usage` | Compteur du quota gratuit journalier | `questions_served` |
| vue `v_user_chapter_stats` | Taux de réussite par chapitre → « chapitres à renforcer » | |
| vue `v_user_subject_scores` | Moyenne et meilleure note /20 par matière | |

### Monétisation
| Table | Rôle | Champs clés |
|---|---|---|
| `payments` | Une tentative de paiement Mobile Money | `status`, `provider`, `provider_tx_id`, `operator`, `payer_phone`, `idempotency_key` |
| `payment_events` | Journal brut des webhooks | unique (`provider`, `provider_event_id`) → un rejeu est ignoré |
| `user_passes` | Droits d'accès acquis | `starts_at`, `ends_at`, `track_id`, `payment_id` unique |

## 3. Choix de conception à retenir

1. **Une série = un `track`.** « Bac D » et « Bac C » n'ont ni les mêmes matières ni les mêmes coefficients. Les questions communes sont partagées via `question_tracks` : on n'a pas de doublons.
2. **La tentative fige ses questions et son barème** (`question_ids`, `points_*`). Modifier une épreuve plus tard ne fausse pas l'historique.
3. **Le chrono est côté serveur** : `expires_at` est fixé au démarrage. Une soumission tardive est refusée ou tronquée (on tolère environ 30 s de latence réseau). Changer l'heure du téléphone n'a aucun effet.
4. **Note sur 20** stockée (`score_20`) car c'est le repère des élèves camerounais. Les concours à points négatifs sont gérés par `points_wrong` (ex. −0,25).
5. **Bonnes réponses et explications jamais exposées avant la soumission** : `questions` et `question_options` n'ont aucune policy RLS, donc seul le serveur (service_role) peut les lire. Il renvoie les énoncés **sans** `is_correct` au démarrage, et la correction après soumission.
6. **Passes cumulables et idempotents** : `activate_pass_from_payment()` verrouille le paiement, ne crée jamais deux passes pour un même `payment_id`, et démarre le nouveau pass à la fin de l'actuel.
7. **Le statut « actif » est calculé** (`now() between starts_at and ends_at`) au lieu d'être stocké, ce qui évite de dépendre d'une tâche planifiée pour expirer les passes.
8. **Fuseau `Africa/Douala`** pour le quota journalier et les dates de fin de session.
9. **Bilingue par colonnes** `_fr` / `_en` : simple à requêter. L'anglais reste NULL tant qu'il n'est pas traduit, et l'interface revient alors au français.

## 4. Droits d'accès (logique dans `lib/access.ts`)

```
peutCommencer(user, track, matière, mode) :
  si has_active_pass(user, track)        → accès complet
  sinon si épreuve.is_free               → mini-test gratuit (1 par matière)
  sinon si quota_du_jour + N ≤ 10        → N questions is_free, consume_free_quota()
  sinon                                  → 402 « Passe à la version complète » → /abonnement
```

## 5. Où mettre les vraies données
- **Données de test** : `supabase/seed.sql` (fourni avec le code, partie 4). Il contient quelques examens, matières, chapitres et une vingtaine de questions par matière.
- **Vraies données** : import CSV vers `questions` + `question_options` (colonnes `matiere, chapitre, enonce, A, B, C, D, bonne_reponse, explication, source`), puis back-office `editor` en phase 2. Seules les questions `status = 'published'` sont servies.
