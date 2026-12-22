-- =====================================================================
-- Le compte administrateur ne compte plus dans les statistiques
-- (demande de Rovier, 22 déc. 2026) : ni dans les inscriptions, ni dans
-- la liste des inscrits, ni dans les pass actifs.
-- « create or replace » garde les droits : service_role uniquement.
-- =====================================================================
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
        'signups',   (select count(*) from profiles p where p.created_at >= since and p.role::text <> 'admin'),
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
    'activePasses', (select count(distinct up.user_id) from user_passes up
                     where up.status = 'active' and now() between up.starts_at and up.ends_at
                       and not exists (select 1 from profiles p where p.id = up.user_id and p.role::text = 'admin'))
  )
$$;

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
  where p.role::text <> 'admin'
    and (p_search is null or p_search = '' or p.phone ilike '%' || p_search || '%' or p.full_name ilike '%' || p_search || '%')
    and (not p_paid_only or coalesce(s.cnt, 0) > 0)
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 2000)
$$;
