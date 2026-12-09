-- =====================================================================
-- Pass offerts (test pilote, partenaires) : un pass sans paiement
-- (payment_id NULL), avec l'administrateur qui l'a offert et une note.
-- Ils ne comptent pas dans les ventes (calculées depuis payments).
-- =====================================================================
alter table user_passes
  add column if not exists granted_by uuid references auth.users(id) on delete set null,
  add column if not exists grant_note text,
  add column if not exists cancelled_at timestamptz;

create index if not exists idx_passes_gifted on user_passes(created_at desc) where payment_id is null;
