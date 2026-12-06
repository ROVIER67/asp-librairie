-- =====================================================================
-- Mot de passe oublié : code à 6 chiffres généré par l'administrateur
-- (après vérification de l'élève sur WhatsApp), valable 24 h, 5 essais.
-- Seule l'empreinte HMAC du code est stockée. Serveur uniquement (RLS sans policy).
-- =====================================================================
create table password_resets (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  code_hash   text not null,
  attempts    int not null default 0,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  used_at     timestamptz
);
create index idx_password_resets_user on password_resets(user_id, created_at desc);
alter table password_resets enable row level security;
