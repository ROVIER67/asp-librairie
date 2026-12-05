-- =====================================================================
-- ReussirTonExamenMax — Schéma initial (PostgreSQL / Supabase)
-- =====================================================================
-- Règle de sécurité : le CLIENT ne lit que le catalogue et SES données.
-- Questions, bonnes réponses, explications, scores et passes sont
-- écrits / lus côté serveur avec la clé service_role (qui contourne RLS).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Types énumérés ----------
create type track_kind      as enum ('exam', 'contest');            -- examen officiel / concours
create type question_type   as enum ('single', 'multiple');         -- QCM à réponse unique / multiple
create type content_status  as enum ('draft', 'review', 'published', 'archived');
create type attempt_mode    as enum ('practice', 'timed');          -- entraînement / examen chronométré
create type attempt_status  as enum ('in_progress', 'submitted', 'expired', 'abandoned');
create type payment_status  as enum ('pending', 'success', 'failed', 'expired', 'refunded');
create type mm_operator     as enum ('orange', 'mtn');
create type pass_status     as enum ('active', 'cancelled');        -- l'expiration se lit via ends_at

-- ---------- Utilitaire updated_at ----------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- =====================================================================
-- 1. CATALOGUE : examens / concours, matières, chapitres
-- =====================================================================

-- Examen ou concours ciblé. Une série = une ligne (Bac C, Bac D, Probatoire A4…)
create table tracks (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique,            -- 'bepc', 'probatoire-c', 'bac-d', 'concours-enam'
  kind              track_kind not null,
  level             text not null,                   -- 'BEPC' | 'PROBATOIRE' | 'BAC' | 'CONCOURS'
  series            text,                            -- 'A4', 'C', 'D', 'TI'… (NULL pour BEPC / concours)
  subsystem         text not null default 'francophone'
                      check (subsystem in ('francophone', 'anglophone')),
  name_fr           text not null,
  name_en           text,
  description_fr    text,
  description_en    text,
  next_session_date date,                            -- compte à rebours affiché sur la landing
  is_active         boolean not null default true,
  position          int not null default 0,
  created_at        timestamptz not null default now()
);

create table subjects (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,                   -- 'mathematiques', 'svt', 'culture-generale'
  name_fr    text not null,
  name_en    text,
  icon       text,                                   -- nom d'icône ou emoji
  uses_math  boolean not null default false,         -- charge KaTeX côté client si true
  created_at timestamptz not null default now()
);

-- Matières d'un examen (avec coefficient officiel)
create table track_subjects (
  track_id    uuid not null references tracks(id) on delete cascade,
  subject_id  uuid not null references subjects(id) on delete cascade,
  coefficient numeric(4,1) not null default 1,
  position    int not null default 0,
  primary key (track_id, subject_id)
);

create table chapters (
  id         uuid primary key default gen_random_uuid(),
  subject_id uuid not null references subjects(id) on delete cascade,
  slug       text not null,
  name_fr    text not null,
  name_en    text,
  position   int not null default 0,
  unique (subject_id, slug)
);

-- =====================================================================
-- 2. CONTENU : questions, options, épreuves
-- =====================================================================

create table questions (
  id              uuid primary key default gen_random_uuid(),
  subject_id      uuid not null references subjects(id) on delete restrict,
  chapter_id      uuid references chapters(id) on delete set null,
  type            question_type not null default 'single',
  stem_fr         text not null,                     -- énoncé (Markdown + LaTeX $…$)
  stem_en         text,
  explanation_fr  text not null,                     -- correction détaillée
  explanation_en  text,
  media_url       text,                              -- image (Supabase Storage), facultative
  difficulty      smallint not null default 2 check (difficulty between 1 and 3),
  source_label    text,                              -- ex. 'Bac D 2022', 'Concours ENAM 2021', 'Inédit'
  source_year     smallint,
  is_free         boolean not null default false,    -- visible dans l'offre gratuite
  status          content_status not null default 'draft',
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger trg_questions_updated before update on questions
  for each row execute function set_updated_at();
create index idx_questions_subject_chapter on questions(subject_id, chapter_id) where status = 'published';
create index idx_questions_free           on questions(subject_id) where status = 'published' and is_free;

-- Une même question peut servir à plusieurs examens (ex. Bac C et Bac D)
create table question_tracks (
  question_id uuid not null references questions(id) on delete cascade,
  track_id    uuid not null references tracks(id) on delete cascade,
  primary key (question_id, track_id)
);
create index idx_question_tracks_track on question_tracks(track_id);

create table question_options (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions(id) on delete cascade,
  position    smallint not null,                     -- 0 = A, 1 = B…
  text_fr     text not null,
  text_en     text,
  is_correct  boolean not null default false,
  unique (question_id, position)
);
create index idx_options_question on question_options(question_id);

-- Épreuve blanche / sujet type (liste fixe de questions, durée, barème)
create table exam_papers (
  id               uuid primary key default gen_random_uuid(),
  track_id         uuid not null references tracks(id) on delete cascade,
  subject_id       uuid references subjects(id),     -- NULL = épreuve multi-matières (concours)
  title_fr         text not null,
  title_en         text,
  duration_minutes int not null check (duration_minutes > 0),
  points_correct   numeric(5,2) not null default 1,
  points_wrong     numeric(5,2) not null default 0,  -- ex. -0.25 pour les concours à points négatifs
  points_blank     numeric(5,2) not null default 0,
  is_free          boolean not null default false,   -- mini-test gratuit
  status           content_status not null default 'draft',
  position         int not null default 0,
  created_at       timestamptz not null default now()
);

create table exam_paper_questions (
  paper_id    uuid not null references exam_papers(id) on delete cascade,
  question_id uuid not null references questions(id) on delete restrict,
  position    int not null,
  primary key (paper_id, question_id),
  unique (paper_id, position)
);

-- =====================================================================
-- 3. UTILISATEURS
-- =====================================================================

create table profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  full_name       text,
  phone           text unique,                       -- format E.164 : +2376XXXXXXXX
  locale          text not null default 'fr' check (locale in ('fr', 'en')),
  target_track_id uuid references tracks(id) on delete set null,
  region          text,                              -- 'Centre', 'Littoral'… (stats, marketing)
  school          text,
  role            text not null default 'student' check (role in ('student', 'editor', 'admin')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger trg_profiles_updated before update on profiles
  for each row execute function set_updated_at();

-- Création automatique du profil à l'inscription
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, phone)
  values (new.id,
          new.raw_user_meta_data->>'full_name',
          new.raw_user_meta_data->>'phone');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Quota gratuit : nombre de questions servies par jour (heure du Cameroun)
create table user_daily_usage (
  user_id          uuid not null references auth.users(id) on delete cascade,
  day              date not null,
  questions_served int  not null default 0,
  primary key (user_id, day)
);

-- =====================================================================
-- 4. SESSIONS D'EXAMEN (tentatives) ET RÉPONSES
-- =====================================================================

create table attempts (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  track_id       uuid not null references tracks(id),
  subject_id     uuid references subjects(id),
  chapter_id     uuid references chapters(id),       -- entraînement ciblé sur un chapitre
  paper_id       uuid references exam_papers(id),    -- NULL = tirage aléatoire
  mode           attempt_mode   not null,
  status         attempt_status not null default 'in_progress',
  question_ids   uuid[] not null,                    -- liste ORDONNÉE figée au démarrage
  points_correct numeric(5,2) not null default 1,    -- barème copié au démarrage
  points_wrong   numeric(5,2) not null default 0,
  points_blank   numeric(5,2) not null default 0,
  used_free_quota boolean not null default false,
  started_at     timestamptz not null default now(),
  expires_at     timestamptz,                        -- mode chrono : started_at + durée (fait foi)
  submitted_at   timestamptz,
  correct_count  int,
  wrong_count    int,
  blank_count    int,
  raw_score      numeric(7,2),
  max_score      numeric(7,2),
  score_20       numeric(4,2),                       -- note sur 20, comme à l'examen
  check (mode = 'practice' or expires_at is not null)
);
create index idx_attempts_user_date on attempts(user_id, started_at desc);
create index idx_attempts_open      on attempts(status, expires_at) where status = 'in_progress';

create table attempt_answers (
  attempt_id          uuid not null references attempts(id) on delete cascade,
  question_id         uuid not null references questions(id),
  selected_option_ids uuid[] not null default '{}',  -- vide = sans réponse
  is_correct          boolean,                       -- rempli à la correction
  time_spent_ms       int,
  answered_at         timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
create index idx_answers_question on attempt_answers(question_id);

-- =====================================================================
-- 5. OFFRES, PAIEMENTS, PASSES
-- =====================================================================

create table plans (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,               -- 'WEEK', 'MONTH', 'SESSION_BAC_2027'
  name_fr        text not null,
  name_en        text,
  description_fr text,
  price_xaf      int  not null check (price_xaf > 0),
  duration_days  int,                                -- durée glissante…
  fixed_end_date date,                               -- …ou date de fin fixe (pass session)
  track_id       uuid references tracks(id),         -- NULL = accès à tous les examens
  is_active      boolean not null default true,
  is_highlighted boolean not null default false,     -- badge « le plus choisi »
  position       int not null default 0,
  check (duration_days is not null or fixed_end_date is not null)
);

create table payments (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  plan_id         uuid not null references plans(id),
  amount_xaf      int  not null,
  currency        text not null default 'XAF',
  provider        text not null,                     -- 'notchpay' | 'cinetpay' | 'mock'
  provider_tx_id  text,                              -- référence chez l'agrégateur
  operator        mm_operator,
  payer_phone     text not null,
  status          payment_status not null default 'pending',
  failure_reason  text,
  idempotency_key text not null unique,              -- évite le double débit sur double clic
  metadata        jsonb not null default '{}',
  created_at      timestamptz not null default now(),
  confirmed_at    timestamptz,
  unique (provider, provider_tx_id)
);
create index idx_payments_user    on payments(user_id, created_at desc);
create index idx_payments_pending on payments(created_at) where status = 'pending';

-- Journal brut des webhooks (audit + idempotence)
create table payment_events (
  id                bigint generated always as identity primary key,
  provider          text not null,
  provider_event_id text not null,
  payment_id        uuid references payments(id),
  signature_valid   boolean not null,
  payload           jsonb not null,
  received_at       timestamptz not null default now(),
  unique (provider, provider_event_id)
);

-- Pass actif = status 'active' et now() entre starts_at et ends_at
create table user_passes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  plan_id    uuid not null references plans(id),
  payment_id uuid unique references payments(id),    -- NULL = pass offert (promo, parrainage)
  track_id   uuid references tracks(id),             -- NULL = tous les examens
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  status     pass_status not null default 'active',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index idx_passes_user_active on user_passes(user_id, ends_at desc) where status = 'active';

-- =====================================================================
-- 6. FONCTIONS MÉTIER
-- =====================================================================

-- Le user a-t-il un pass valide pour cet examen ?
create or replace function has_active_pass(p_user uuid, p_track uuid default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from user_passes
    where user_id = p_user
      and status = 'active'
      and now() between starts_at and ends_at
      and (track_id is null or track_id = p_track)
  );
$$;

-- Active le pass d'un paiement confirmé. IDEMPOTENTE : sans effet au 2e appel.
create or replace function activate_pass_from_payment(p_payment_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_pay   payments%rowtype;
  v_plan  plans%rowtype;
  v_pass  uuid;
  v_start timestamptz;
  v_end   timestamptz;
begin
  select * into v_pay from payments where id = p_payment_id for update;   -- verrou
  if not found then raise exception 'payment % not found', p_payment_id; end if;

  select id into v_pass from user_passes where payment_id = p_payment_id;
  if v_pass is not null then return v_pass; end if;                       -- déjà activé

  select * into v_plan from plans where id = v_pay.plan_id;
  if v_pay.amount_xaf < v_plan.price_xaf then
    raise exception 'amount mismatch for payment %', p_payment_id;
  end if;

  -- Cumul : on démarre à la fin du dernier pass encore valide de même portée
  select greatest(now(), coalesce(max(ends_at), now())) into v_start
  from user_passes
  where user_id = v_pay.user_id and status = 'active'
    and coalesce(track_id::text, '*') = coalesce(v_plan.track_id::text, '*');

  if v_plan.fixed_end_date is not null then
    v_start := now();
    v_end   := (v_plan.fixed_end_date + 1)::timestamp at time zone 'Africa/Douala';
  else
    v_end := v_start + make_interval(days => v_plan.duration_days);
  end if;

  update payments set status = 'success', confirmed_at = now() where id = p_payment_id;

  insert into user_passes (user_id, plan_id, payment_id, track_id, starts_at, ends_at)
  values (v_pay.user_id, v_plan.id, v_pay.id, v_plan.track_id, v_start, v_end)
  returning id into v_pass;

  return v_pass;
end $$;

revoke all on function activate_pass_from_payment(uuid) from public, anon, authenticated;
grant execute on function activate_pass_from_payment(uuid) to service_role;

-- Incrémente le quota gratuit de façon atomique ; renvoie le nouveau total
create or replace function consume_free_quota(p_user uuid, p_count int)
returns int language sql security definer set search_path = public as $$
  insert into user_daily_usage (user_id, day, questions_served)
  values (p_user, (now() at time zone 'Africa/Douala')::date, p_count)
  on conflict (user_id, day)
  do update set questions_served = user_daily_usage.questions_served + excluded.questions_served
  returning questions_served;
$$;
revoke all on function consume_free_quota(uuid, int) from public, anon, authenticated;
grant execute on function consume_free_quota(uuid, int) to service_role;

-- =====================================================================
-- 7. VUES DE PROGRESSION (tableau de bord)
-- =====================================================================

-- Taux de réussite par chapitre : base des « chapitres à renforcer »
create or replace view v_user_chapter_stats with (security_invoker = true) as
select a.user_id,
       q.subject_id,
       q.chapter_id,
       count(*)                                   as answered,
       count(*) filter (where aa.is_correct)      as correct,
       round(100.0 * count(*) filter (where aa.is_correct) / nullif(count(*), 0), 1) as success_rate,
       max(aa.answered_at)                        as last_activity
from attempt_answers aa
join attempts  a on a.id = aa.attempt_id and a.status = 'submitted'
join questions q on q.id = aa.question_id
group by a.user_id, q.subject_id, q.chapter_id;

-- Évolution de la note sur 20 par matière
create or replace view v_user_subject_scores with (security_invoker = true) as
select user_id, track_id, subject_id, mode,
       count(*)                     as attempts,
       round(avg(score_20), 2)      as avg_score_20,
       max(score_20)                as best_score_20,
       max(submitted_at)            as last_submitted_at
from attempts
where status = 'submitted'
group by user_id, track_id, subject_id, mode;

-- =====================================================================
-- 8. ROW LEVEL SECURITY
-- =====================================================================

alter table tracks               enable row level security;
alter table subjects             enable row level security;
alter table track_subjects       enable row level security;
alter table chapters             enable row level security;
alter table exam_papers          enable row level security;
alter table plans                enable row level security;
alter table questions            enable row level security;  -- aucune policy = serveur uniquement
alter table question_tracks      enable row level security;
alter table question_options     enable row level security;
alter table exam_paper_questions enable row level security;
alter table profiles             enable row level security;
alter table user_daily_usage     enable row level security;
alter table attempts             enable row level security;
alter table attempt_answers      enable row level security;
alter table payments             enable row level security;
alter table payment_events       enable row level security;  -- serveur uniquement
alter table user_passes          enable row level security;

-- Catalogue public
create policy "catalogue lisible" on tracks         for select using (is_active);
create policy "catalogue lisible" on subjects       for select using (true);
create policy "catalogue lisible" on track_subjects for select using (true);
create policy "catalogue lisible" on chapters       for select using (true);
create policy "catalogue lisible" on exam_papers    for select using (status = 'published');
create policy "catalogue lisible" on plans          for select using (is_active);

-- Données personnelles : lecture de SES lignes uniquement
create policy "lire mon profil" on profiles      for select using (auth.uid() = id);
create policy "modifier mon profil" on profiles  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "mon quota"    on user_daily_usage for select using (auth.uid() = user_id);
create policy "mes tentatives" on attempts       for select using (auth.uid() = user_id);
create policy "mes réponses" on attempt_answers  for select using (
  exists (select 1 from attempts a where a.id = attempt_id and a.user_id = auth.uid()));
create policy "mes paiements" on payments        for select using (auth.uid() = user_id);
create policy "mes passes"   on user_passes      for select using (auth.uid() = user_id);

-- Le client ne peut modifier que les champs « sûrs » de son profil (pas role)
revoke update on profiles from authenticated;
grant update (full_name, locale, target_track_id, region, school) on profiles to authenticated;
