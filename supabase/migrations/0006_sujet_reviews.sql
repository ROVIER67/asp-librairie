-- =====================================================================
-- Relectures des épreuves complètes par les enseignants (import Excel).
-- Une ligne par (sujet, question, relecteur) : réimporter le même fichier
-- ne crée pas de doublon ; un avis modifié repasse « à examiner ».
-- Serveur uniquement (RLS sans policy).
-- =====================================================================

create table sujet_reviews (
  id            uuid primary key default gen_random_uuid(),
  sujet_slug    text not null,
  item_id       text not null,
  reviewer      text not null default '',
  reviewer_key  text not null default '',      -- relecteur normalisé (clé d'unicité)
  avis          text not null check (avis in ('ok', 'a_corriger', 'a_discuter')),
  comment       text not null default '',
  correction    text not null default '',
  source_file   text not null default '',
  status        text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'applied')),
  imported_at   timestamptz not null default now(),
  decided_at    timestamptz,
  unique (sujet_slug, item_id, reviewer_key)
);
create index idx_sujet_reviews_status on sujet_reviews(status, imported_at desc);
alter table sujet_reviews enable row level security;
