-- =====================================================================
-- Épreuves complètes (sujets types) : tentatives des élèves.
-- Le contenu des sujets est versionné avec le code ; seules les copies
-- des élèves et leurs notes sont en base. Serveur uniquement (RLS sans policy).
-- =====================================================================

create type sujet_attempt_status as enum ('in_progress', 'to_review', 'completed');

create table sujet_attempts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  sujet_slug      text not null,
  track_id        uuid references tracks(id),
  status          sujet_attempt_status not null default 'in_progress',
  started_at      timestamptz not null default now(),
  expires_at      timestamptz,                         -- fin de la durée officielle (fait foi)
  submitted_at    timestamptz,
  completed_at    timestamptz,
  answers         jsonb not null default '{}'::jsonb,  -- réponses saisies
  self_assessment jsonb not null default '{}'::jsonb,  -- critères du barème cochés (questions rédigées)
  results         jsonb,                               -- points par question
  auto_score      numeric(6,2),
  self_score      numeric(6,2),
  max_score       numeric(6,2),
  score_20        numeric(5,2)
);
create index idx_sujet_attempts_user on sujet_attempts(user_id, started_at desc);
create index idx_sujet_attempts_slug on sujet_attempts(user_id, sujet_slug);
alter table sujet_attempts enable row level security;
