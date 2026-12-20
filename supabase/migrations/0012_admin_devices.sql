-- =====================================================================
-- Appareils de l'administrateur (demande de Rovier, 20 déc. 2026).
-- Quand l'admin est connecté sur un navigateur, son identifiant de
-- visiteur est retenu ici : les visites de cet appareil ne sont plus
-- comptées, même s'il se déconnecte ou se connecte avec un autre compte.
-- =====================================================================
create table if not exists admin_devices (
  visitor_id text primary key,
  created_at timestamptz not null default now()
);
alter table admin_devices enable row level security;
-- Aucune politique : seul le serveur (service_role) lit et écrit.
