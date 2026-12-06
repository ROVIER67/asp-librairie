-- =====================================================================
-- Espace administrateur : visites du site et tableaux de suivi.
-- Les fonctions admin_* renvoient des numéros de téléphone : elles ne sont
-- exécutables QUE par la clé service_role (côté serveur), jamais par
-- les clés publiques anon / authenticated.
-- =====================================================================

create table site_visits (
  id         bigint generated always as identity primary key,
  visitor_id text not null,                          -- identifiant aléatoire du navigateur
  user_id    uuid references auth.users(id) on delete set null,
  path       text not null,
  referrer   text,                                   -- domaine d'origine (whatsapp, facebook…)
  created_at timestamptz not null default now()
);
create index idx_site_visits_created on site_visits(created_at);
alter table site_visits enable row level security; -- aucune policy : serveur uniquement

-- Chiffres clés par période (jours calculés à l'heure du Cameroun)
create or replace function admin_overview() returns jsonb
language sql stable set search_path = public as $$
  with b as (select (date_trunc('day', now() at time zone 'Africa/Douala') at time zone 'Africa/Douala') as today),
  periods(k, since) as (
    select 'today', today from b
    union all select 'd7',  today - interval '6 days'  from b
    union all select 'd30', today - interval '29 days' from b
    union all select 'total', '-infinity'::timestamptz from b
  )
  select jsonb_build_object(
    'periods', (select jsonb_object_agg(k, jsonb_build_object(
        'visitors',  (select count(distinct visitor_id) from site_visits v where v.created_at >= since),
        'views',     (select count(*) from site_visits v where v.created_at >= since),
        'signups',   (select count(*) from profiles p where p.created_at >= since),
        'paidCount', (select count(*) from payments x where x.status = 'success' and x.confirmed_at >= since),
        'revenue',   (select coalesce(sum(x.amount_xaf), 0) from payments x where x.status = 'success' and x.confirmed_at >= since)
      )) from periods),
    'plans', (select coalesce(jsonb_agg(jsonb_build_object(
        'code', pl.code, 'name', pl.name_fr, 'price', pl.price_xaf,
        'count',   (select count(*) from payments x where x.plan_id = pl.id and x.status = 'success'),
        'revenue', (select coalesce(sum(x.amount_xaf), 0) from payments x where x.plan_id = pl.id and x.status = 'success')
      ) order by pl.position), '[]'::jsonb) from plans pl),
    'pending',      (select count(*) from payments where status = 'pending'),
    'failed',       (select count(*) from payments where status in ('failed', 'expired')),
    'activePasses', (select count(distinct user_id) from user_passes where status = 'active' and now() between starts_at and ends_at)
  )
$$;

-- Liste des inscrits avec ce qu'ils ont payé
create or replace function admin_users(p_search text default null, p_paid_only boolean default false, p_limit int default 500)
returns table (
  id uuid, full_name text, phone text, created_at timestamptz,
  paid_total bigint, payments_count bigint, plans text, last_paid_at timestamptz,
  pass_ends_at timestamptz, last_seen_at timestamptz
)
language sql stable set search_path = public as $$
  select p.id, p.full_name, p.phone, p.created_at,
         coalesce(s.total, 0), coalesce(s.cnt, 0), s.plans, s.last_paid,
         (select max(up.ends_at) from user_passes up where up.user_id = p.id and up.status = 'active' and up.ends_at > now()),
         (select max(d.last_seen_at) from user_devices d where d.user_id = p.id)
  from profiles p
  left join lateral (
    select sum(x.amount_xaf) as total, count(*) as cnt,
           string_agg(pl.name_fr, ', ' order by x.confirmed_at) as plans, max(x.confirmed_at) as last_paid
    from payments x join plans pl on pl.id = x.plan_id
    where x.user_id = p.id and x.status = 'success'
  ) s on true
  where (p_search is null or p_search = '' or p.phone ilike '%' || p_search || '%' or p.full_name ilike '%' || p_search || '%')
    and (not p_paid_only or coalesce(s.cnt, 0) > 0)
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 2000)
$$;

-- Derniers paiements (tous statuts)
create or replace function admin_payments(p_limit int default 200)
returns table (
  id uuid, created_at timestamptz, confirmed_at timestamptz, status text, amount_xaf int,
  operator text, payer_phone text, plan_name text, full_name text, phone text, failure_reason text
)
language sql stable set search_path = public as $$
  select x.id, x.created_at, x.confirmed_at, x.status::text, x.amount_xaf, x.operator::text, x.payer_phone,
         pl.name_fr, p.full_name, p.phone, x.failure_reason
  from payments x
  join plans pl on pl.id = x.plan_id
  left join profiles p on p.id = x.user_id
  order by x.created_at desc
  limit least(greatest(p_limit, 1), 1000)
$$;

revoke all on function admin_overview() from public, anon, authenticated;
revoke all on function admin_users(text, boolean, int) from public, anon, authenticated;
revoke all on function admin_payments(int) from public, anon, authenticated;
grant execute on function admin_overview() to service_role;
grant execute on function admin_users(text, boolean, int) to service_role;
grant execute on function admin_payments(int) to service_role;
