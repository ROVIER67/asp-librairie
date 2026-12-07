-- =====================================================================
-- Sécurité : les fonctions SECURITY DEFINER ne doivent pas être
-- exécutables par les visiteurs (anon) ni par les comptes connectés
-- (authenticated) via /rest/v1/rpc. Alerte du conseiller de sécurité Supabase.
-- - has_active_pass : utilisée uniquement côté serveur (clé service_role).
-- - handle_new_user : fonction de déclencheur (création du profil à
--   l'inscription) ; le déclencheur continue de fonctionner.
-- - rls_auto_enable : fonction de déclencheur d'événement (RLS automatique
--   sur les nouvelles tables) ; créée dans Supabase, absente des migrations
--   précédentes, d'où le « if exists ».
-- Appliquée en production le 7 décembre 2026.
-- =====================================================================
revoke execute on function public.has_active_pass(uuid, uuid) from public, anon, authenticated;
grant execute on function public.has_active_pass(uuid, uuid) to service_role;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.handle_new_user() to service_role;

do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
    grant execute on function public.rls_auto_enable() to service_role;
  end if;
end $$;
