-- Theory-first update (learner request, 2026-12-11).
-- * Steps whose curriculum data has "lesson_first": true start in status 'lesson':
--   the learner reads the full lesson, then action 'lesson_done' unlocks the question.
-- * Run order when UPDATING an existing project: seed/01_curriculum.sql,
--   seed/02_answer_specs.sql, then this file (its cursor fix uses the new step order).
--   On a fresh project the order does not matter (the cursor fix finds no rows).

create or replace function public.bootcamp_initial_status(p_version text, p_step_id text)
returns text language sql stable security invoker set search_path = '' as $$
  select case when coalesce((data->>'lesson_first')::boolean, false) then 'lesson' else 'awaiting_answer' end
    from public.curriculum_steps where curriculum_version = p_version and step_id = p_step_id;
$$;

create or replace function public.bootcamp_ensure_progress(p_version text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_row public.learner_progress;
  v_first text;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  select * into v_row from public.learner_progress where user_id = v_uid;
  if not found then
    select document->'initial_state'->>'question_id' into v_first from public.curriculum_versions where id = p_version;
    if v_first is null then raise exception 'unknown_curriculum' using errcode = 'P0001'; end if;
    insert into public.learner_progress (user_id, curriculum_version, current_step_id)
      values (v_uid, p_version, v_first) on conflict (user_id) do nothing;
    insert into public.step_states (user_id, curriculum_version, step_id, status)
      values (v_uid, p_version, v_first, coalesce(public.bootcamp_initial_status(p_version, v_first), 'awaiting_answer')) on conflict do nothing;
    select * into v_row from public.learner_progress where user_id = v_uid;
  end if;
  return to_jsonb(v_row);
end $$;

create or replace function public.bootcamp_step_action(p_version text, p_step_id text, p_action text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_state public.step_states;
  v_latest public.attempts;
  v_next text;
  v_progress public.learner_progress;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  perform public.bootcamp_ensure_progress(p_version);
  select * into v_progress from public.learner_progress where user_id = v_uid for update;
  insert into public.step_states (user_id, curriculum_version, step_id, status)
    values (v_uid, p_version, p_step_id, 'awaiting_answer') on conflict do nothing;
  select * into v_state from public.step_states where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id for update;
  select * into v_latest from public.attempts where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id
   order by created_at desc limit 1;

  if p_action = 'continue' then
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
    update public.step_states set status = 'retry', updated_at = now()
     where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id;
    update public.learner_progress set current_step_id = p_step_id, revision = revision + 1, updated_at = now()
     where user_id = v_uid;
    return jsonb_build_object('progress', (select to_jsonb(p) from public.learner_progress p where p.user_id = v_uid));
  elsif p_action = 'lesson_done' then
    -- The learner finished reading the lesson; the question becomes available. Cursor unchanged.
    update public.step_states set status = 'awaiting_answer', updated_at = now()
     where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id and status = 'lesson';
    return jsonb_build_object('progress', (select to_jsonb(p) from public.learner_progress p where p.user_id = v_uid));
  elsif p_action = 'reopen' then
    -- Explicitly make a skipped/completed step current again (e.g. "học lại bước này").
    update public.step_states set status = case when status in ('completed','skipped') then 'retry' else status end, updated_at = now()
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
  return jsonb_build_object('progress', (select to_jsonb(p) from public.learner_progress p where p.user_id = v_uid));
end $$;


revoke execute on function public.bootcamp_initial_status(text, text) from public, anon;
grant execute on function public.bootcamp_initial_status(text, text) to authenticated, service_role;

-- Cursor fix: steps were re-ordered (lessons now come first). Point every learner
-- at the earliest unfinished step of the day they are on, so nobody lands on a
-- question whose lesson now comes before it. Completed/skipped steps are untouched.
update public.learner_progress lp
   set current_step_id = fix.first_unfinished, revision = lp.revision + 1, updated_at = now()
  from (
    select p.user_id,
           (select s.step_id
              from public.curriculum_steps s
              left join public.step_states st
                on st.user_id = p.user_id and st.curriculum_version = s.curriculum_version and st.step_id = s.step_id
             where s.curriculum_version = p.curriculum_version and s.day = cur.day
               and coalesce(st.status, 'awaiting_answer') not in ('completed', 'skipped')
             order by s.position limit 1) as first_unfinished
      from public.learner_progress p
      join public.curriculum_steps cur on cur.curriculum_version = p.curriculum_version and cur.step_id = p.current_step_id
  ) fix
 where fix.user_id = lp.user_id and fix.first_unfinished is not null and fix.first_unfinished <> lp.current_step_id;
