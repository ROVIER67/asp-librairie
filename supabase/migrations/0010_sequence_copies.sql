-- =====================================================================
-- Copies des épreuves de séquence : l'élève envoie la photo de sa copie
-- avant de pouvoir ouvrir le corrigé. Personne ne corrige ces copies :
-- c'est pour qu'il essaie d'abord. Les photos sont dans le seau privé
-- « epreuves-sequence » (copies/<user_id>/<sequence_id>/…), écrites par
-- le serveur avec la clé service_role.
-- =====================================================================
create table if not exists sequence_copies (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  sequence_id  text not null,
  files        text[] not null default '{}',
  total_bytes  int not null default 0,
  self_score20 numeric(4,2) check (self_score20 between 0 and 20), -- note que l'élève se donne après le corrigé
  scored_at    timestamptz,
  created_at   timestamptz not null default now()
);
create index if not exists idx_sequence_copies_user on sequence_copies(user_id, sequence_id);
alter table sequence_copies enable row level security;
-- Aucune politique : seul le serveur (service_role) lit et écrit.

-- Seau privé des copies (créé le 10 déc. 2026) : images acceptées, 2 Mo max par fichier.
insert into storage.buckets (id, name, public) values ('epreuves-sequence', 'epreuves-sequence', false) on conflict (id) do nothing;
update storage.buckets set allowed_mime_types = array['application/pdf','image/jpeg','image/png','image/webp'], file_size_limit = 2000000 where id = 'epreuves-sequence';
