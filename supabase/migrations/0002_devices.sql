-- =====================================================================
-- Anti-partage de compte : appareils enregistrés et session unique.
-- Tables lues et écrites côté serveur uniquement (clé service_role).
-- =====================================================================
create table user_devices (
  user_id      uuid not null references auth.users(id) on delete cascade,
  device_id    uuid not null,                 -- cookie rtem_device, aléatoire, propre à l'appareil
  label        text,                          -- ex. « Android · Chrome »
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  revoked_at   timestamptz,                   -- appareil retiré (remplacé)
  primary key (user_id, device_id)
);

create table user_sessions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  device_id      uuid not null,
  created_at     timestamptz not null default now(),
  revoked_at     timestamptz,
  revoked_reason text                         -- 'replaced' | 'logout' | 'device_removed'
);
create index idx_user_sessions_active on user_sessions(user_id) where revoked_at is null;

alter table user_devices  enable row level security;   -- aucune policy : serveur uniquement
alter table user_sessions enable row level security;
