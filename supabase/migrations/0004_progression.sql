-- =====================================================================
-- Progression des quiz : 4 niveaux de difficulté et historique par élève.
-- 1 Facile · 2 Moyen · 3 Difficile · 4 Niveau examen
-- =====================================================================

alter table questions drop constraint if exists questions_difficulty_check;
alter table questions add constraint questions_difficulty_check check (difficulty between 1 and 4);


-- Dernière réponse corrigée de l'élève à chaque question (entraînement compris,
-- même si le quiz n'a pas été soumis). Sert à calculer son niveau par matière
-- et à éviter de lui reposer les questions déjà réussies.
create or replace function user_question_history(p_user uuid, p_subjects uuid[] default null)
returns table (
  question_id uuid, subject_id uuid, difficulty smallint,
  last_correct boolean, last_answered_at timestamptz, times_answered bigint
)
language sql stable set search_path = public as $$
  select distinct on (aa.question_id)
         aa.question_id, q.subject_id, q.difficulty, aa.is_correct, aa.answered_at,
         count(*) over (partition by aa.question_id)
  from attempt_answers aa
  join attempts  a on a.id = aa.attempt_id and a.user_id = p_user
  join questions q on q.id = aa.question_id
  where aa.is_correct is not null
    and (p_subjects is null or q.subject_id = any(p_subjects))
  order by aa.question_id, aa.answered_at desc
$$;

revoke all on function user_question_history(uuid, uuid[]) from public, anon, authenticated;
grant execute on function user_question_history(uuid, uuid[]) to service_role;
