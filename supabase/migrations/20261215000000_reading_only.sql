-- Reading-only curriculum (learner request, 2026-12-15).
-- Every day is now three lessons (Algorithms + one LeetCode Easy example, AI, SE).
-- There are no questions, submissions, hints, solutions, scores or mock days.
-- Reading a lesson and pressing "Đã học xong" completes the step.
--
-- Run order when UPDATING an existing project:
--   1. seed/01_curriculum.sql   (inserts the new lesson steps, marked "lesson_only": true)
--   2. this file                (new step action + removes every step that is not lesson_only)
-- On a fresh project, migrations run before the seed: this file then only installs
-- the new function and finds nothing to delete.
--
-- Running this file again is harmless: the clean-up only runs while old question
-- steps still exist.
--
-- NOTE: drafts, attempts (with feedback), hints, solution views, review items and
-- mock sessions on removed steps are deleted. Attempts on steps that still exist
-- (dNN-concept / dNN-ai / dNN-se) are kept as history.

-- 1. Step action: 'lesson_done' on a lesson-only step completes it and moves the cursor.
create or replace function public.bootcamp_step_action(p_version text, p_step_id text, p_action text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_state public.step_states;
  v_latest public.attempts;
  v_next text;
  v_progress public.learner_progress;
  v_lesson_only boolean;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  perform public.bootcamp_ensure_progress(p_version);
  select * into v_progress from public.learner_progress where user_id = v_uid for update;
  select coalesce((data->>'lesson_only')::boolean, false) into v_lesson_only
    from public.curriculum_steps where curriculum_version = p_version and step_id = p_step_id;
  insert into public.step_states (user_id, curriculum_version, step_id, status)
    values (v_uid, p_version, p_step_id, coalesce(public.bootcamp_initial_status(p_version, p_step_id), 'awaiting_answer')) on conflict do nothing;
  select * into v_state from public.step_states where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id for update;
  select * into v_latest from public.attempts where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id
   order by created_at desc limit 1;

  if p_action = 'lesson_done' and v_lesson_only then
    -- Reading step: done once read. Falls through to the shared cursor move below.
    if v_state.status <> 'completed' then
      update public.step_states set status = 'completed', updated_at = now()
       where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id;
    end if;
  elsif p_action = 'lesson_done' then
    -- Question step (older curricula): the question becomes available. Cursor unchanged.
    update public.step_states set status = 'awaiting_answer', updated_at = now()
     where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id and status = 'lesson';
    return jsonb_build_object('progress', (select to_jsonb(p) from public.learner_progress p where p.user_id = v_uid));
  elsif p_action = 'continue' then
    if v_state.status not in ('completed','skipped') then
      if v_latest.id is null then raise exception 'attempt_required' using errcode = 'P0001'; end if;
      if v_latest.review_status not in ('feedback_ready','queued_mock','pending_review','recorded') then
        raise exception 'feedback_not_ready' using errcode = 'P0001';
      end if;
      update public.step_states set status = 'completed', updated_at = now()
       where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id;
    end if;
  elsif p_action = 'skip' then
    if v_state.status not in ('completed','skipped') then
      update public.step_states set status = 'skipped', updated_at = now()
       where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id;
    end if;
  elsif p_action = 'retry' then
    update public.step_states set status = case when v_lesson_only then 'lesson' else 'retry' end, updated_at = now()
     where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id;
    update public.learner_progress set current_step_id = p_step_id, revision = revision + 1, updated_at = now()
     where user_id = v_uid;
    return jsonb_build_object('progress', (select to_jsonb(p) from public.learner_progress p where p.user_id = v_uid));
  elsif p_action = 'reopen' then
    -- Explicitly make a skipped/completed step current again ("học lại bài này").
    update public.step_states
       set status = case when status in ('completed','skipped') then (case when v_lesson_only then 'lesson' else 'retry' end) else status end,
           updated_at = now()
     where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id;
    update public.learner_progress set current_step_id = p_step_id, revision = revision + 1, updated_at = now()
     where user_id = v_uid;
    return jsonb_build_object('progress', (select to_jsonb(p) from public.learner_progress p where p.user_id = v_uid));
  else
    raise exception 'bad_action' using errcode = 'P0001';
  end if;

  -- Move the cursor only if it pointed at this step (another device may have moved on).
  if v_progress.current_step_id = p_step_id then
    v_next := public.bootcamp_next_step(p_version, p_step_id);
    update public.learner_progress
       set current_step_id = coalesce(v_next, p_step_id),
           status = case when v_next is null then 'finished' else 'active' end,
           revision = revision + 1, updated_at = now()
     where user_id = v_uid;
    if v_next is not null then
      insert into public.step_states (user_id, curriculum_version, step_id, status)
        values (v_uid, p_version, v_next, coalesce(public.bootcamp_initial_status(p_version, v_next), 'awaiting_answer')) on conflict do nothing;
    end if;
  end if;
  -- "completed" lets the server tell this function apart from the pre-2026-12-15 one.
  return jsonb_build_object(
    'progress', (select to_jsonb(p) from public.learner_progress p where p.user_id = v_uid),
    'completed', (select status = 'completed' from public.step_states
                   where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id));
end $$;

-- 2. Remove every step that is not a reading step, with its learner data.
begin;

-- Safety: on an existing project the seed must run first, otherwise every step
-- (including the ones learners are on) would count as "not a reading step".
do $$
begin
  if exists (select 1 from public.curriculum_steps)
     and not exists (select 1 from public.curriculum_steps where coalesce((data->>'lesson_only')::boolean, false)) then
    raise exception 'Run supabase/seed/01_curriculum.sql before 20261215000000_reading_only.sql';
  end if;
end $$;

create temp table removed_steps on commit drop as
  select curriculum_version, step_id from public.curriculum_steps
   where not coalesce((data->>'lesson_only')::boolean, false);

-- Lessons whose topic changed (old progress on them would mark an unread lesson as read).
create temp table changed_steps (step_id text primary key) on commit drop;
insert into changed_steps (step_id) values
  ('d07-concept'), ('d07-ai'), ('d10-se'), ('d11-concept'), ('d11-se'), ('d12-concept');

-- 2a–2d run only while old question steps still exist, so running this file
-- again later never touches progress made on the reading-only curriculum.
do $cleanup$
begin
  if not exists (select 1 from removed_steps) then
    return;
  end if;

  -- 2a. Learner data that only made sense with questions (feedback cascades from attempts).
  delete from public.review_items;
  delete from public.mock_sessions;
  delete from public.solution_views;
  delete from public.hint_events;
  delete from public.drafts;
  delete from public.attempts    where (curriculum_version, step_id) in (select curriculum_version, step_id from removed_steps);
  delete from public.step_states where (curriculum_version, step_id) in (select curriculum_version, step_id from removed_steps);

  -- 2b. Kept steps: anything not completed goes back to "lesson" (a skipped question
  --     says nothing about having read the lesson); changed lessons start fresh.
  delete from public.step_states where step_id in (select step_id from changed_steps) and status = 'completed';
  update public.step_states set status = 'lesson', updated_at = now()
   where status not in ('completed', 'lesson');

  -- 2c. Cursor (before the steps go: learner_progress references them): earliest
  --     unfinished lesson; if every lesson is done, the last one.
  update public.learner_progress lp
     set current_step_id = coalesce(
           (select s.step_id from public.curriculum_steps s
              left join public.step_states st
                on st.user_id = lp.user_id and st.curriculum_version = s.curriculum_version and st.step_id = s.step_id
             where s.curriculum_version = lp.curriculum_version
               and coalesce((s.data->>'lesson_only')::boolean, false)
               and coalesce(st.status, 'lesson') not in ('completed', 'skipped')
             order by s.day, s.position limit 1),
           (select s.step_id from public.curriculum_steps s
             where s.curriculum_version = lp.curriculum_version
               and coalesce((s.data->>'lesson_only')::boolean, false)
             order by s.day desc, s.position desc limit 1),
           lp.current_step_id),
         status = case when exists (
           select 1 from public.curriculum_steps s
             left join public.step_states st
               on st.user_id = lp.user_id and st.curriculum_version = s.curriculum_version and st.step_id = s.step_id
            where s.curriculum_version = lp.curriculum_version
              and coalesce((s.data->>'lesson_only')::boolean, false)
              and coalesce(st.status, 'lesson') not in ('completed', 'skipped')) then 'active' else 'finished' end,
         revision = lp.revision + 1,
         updated_at = now();

  insert into public.step_states (user_id, curriculum_version, step_id, status)
    select lp.user_id, lp.curriculum_version, lp.current_step_id, 'lesson' from public.learner_progress lp
    on conflict do nothing;

  -- 2d. The steps themselves and every answer spec (no step is graded any more).
  delete from public.answer_specs;
  delete from public.curriculum_steps where (curriculum_version, step_id) in (select curriculum_version, step_id from removed_steps);
end $cleanup$;

commit;
