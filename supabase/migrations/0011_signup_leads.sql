-- =====================================================================
-- Numéros tapés sur la page d'inscription sans que l'inscription soit
-- validée (décision de Rovier, 10 déc. 2026). Une mention visible sous
-- la case prévient l'élève. Sert uniquement à le relancer à la main sur
-- WhatsApp depuis la page admin (aucun envoi automatique).
-- =====================================================================
create table if not exists signup_leads (
  phone      text primary key,          -- format +2376XXXXXXXX
  full_name  text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table signup_leads enable row level security;
-- Aucune politique : seul le serveur (service_role) lit et écrit.
