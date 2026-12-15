-- Remove the Python-syntax SE steps (learner request, 2026-12-11).
-- d01-se … d06-se and d10-se no longer exist in the curriculum; their 10 minutes
-- moved to the AI block of the same day. The seed only upserts, so the old rows
-- stay in curriculum_steps and bootcamp_next_step would still send learners there.
--
-- Run order when UPDATING an existing project: seed/01_curriculum.sql,
-- seed/02_answer_specs.sql, then this file. On a fresh project it finds no rows.
--
-- NOTE: drafts, attempts (and their feedback), hints and solution views saved on
-- these seven steps are deleted together with the steps.

begin;

create temp table removed_steps (step_id text primary key) on commit drop;
-- Since 2026-12-15 these ids are reused by reading-only SE lessons ("lesson_only"):
-- never remove those if this file is run again after the new seed.
insert into removed_steps (step_id)
  select t.id from (values ('d01-se'), ('d02-se'), ('d03-se'), ('d04-se'), ('d05-se'), ('d06-se'), ('d10-se')) as t(id)
   where not exists (select 1 from public.curriculum_steps s
                      where s.step_id = t.id and coalesce((s.data->>'lesson_only')::boolean, false));

-- 1. Move every cursor that points at a removed step: earliest unfinished step of
--    the same day, else earliest unfinished step anywhere, else the day's last step.
update public.learner_progress lp
   set current_step_id = coalesce(
         (select s.step_id from public.curriculum_steps s
            left join public.step_states st
              on st.user_id = lp.user_id and st.curriculum_version = s.curriculum_version and st.step_id = s.step_id
           where s.curriculum_version = lp.curriculum_version and s.day = cur.day
             and s.step_id not in (select step_id from removed_steps)
             and coalesce(st.status, 'awaiting_answer') not in ('completed', 'skipped')
           order by s.position limit 1),
         (select s.step_id from public.curriculum_steps s
            left join public.step_states st
              on st.user_id = lp.user_id and st.curriculum_version = s.curriculum_version and st.step_id = s.step_id
           where s.curriculum_version = lp.curriculum_version
             and s.step_id not in (select step_id from removed_steps)
             and coalesce(st.status, 'awaiting_answer') not in ('completed', 'skipped')
           order by s.day, s.position limit 1),
         (select s.step_id from public.curriculum_steps s
           where s.curriculum_version = lp.curriculum_version and s.day = cur.day
             and s.step_id not in (select step_id from removed_steps)
           order by s.position desc limit 1)),
       revision = lp.revision + 1,
       updated_at = now()
  from public.curriculum_steps cur
 where cur.curriculum_version = lp.curriculum_version
   and cur.step_id = lp.current_step_id
   and lp.current_step_id in (select step_id from removed_steps);

-- 2. Learner data on the removed steps (feedback cascades from attempts).
delete from public.review_items  where topic_id in (select step_id from removed_steps);
delete from public.solution_views where step_id in (select step_id from removed_steps);
delete from public.hint_events    where step_id in (select step_id from removed_steps);
delete from public.drafts         where step_id in (select step_id from removed_steps);
delete from public.attempts       where step_id in (select step_id from removed_steps);
delete from public.step_states    where step_id in (select step_id from removed_steps);

-- 3. The steps themselves and their server-only answer specs.
delete from public.answer_specs     where spec_id in (select step_id from removed_steps);
delete from public.curriculum_steps where step_id in (select step_id from removed_steps);

commit;
