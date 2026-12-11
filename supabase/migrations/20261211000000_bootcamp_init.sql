-- AI & SE Interview Bootcamp — initial schema.
-- Target: Supabase Postgres (auth.users, auth.uid(), roles anon/authenticated/service_role).
-- Public curriculum and private answer specifications live in separate tables
-- with different grants. Every learner table has RLS keyed on auth.uid().

-- ---------------------------------------------------------------------------
-- Content tables
create table if not exists public.curriculum_versions (
  id text primary key,
  rubric_version text not null,
  content_hash text not null,
  document jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.curriculum_days (
  curriculum_version text not null references public.curriculum_versions(id) on delete cascade,
  day int not null check (day between 1 and 14),
  title text not null,
  data jsonb not null,
  primary key (curriculum_version, day)
);

create table if not exists public.curriculum_steps (
  curriculum_version text not null references public.curriculum_versions(id) on delete cascade,
  step_id text not null,
  day int not null check (day between 1 and 14),
  position int not null check (position > 0),
  phase text not null check (phase in ('algorithms','ai','se','english','mock','repair')),
  kind text not null check (kind in ('text','code','reflection')),
  minutes int not null check (minutes > 0 and minutes <= 60),
  data jsonb not null,
  primary key (curriculum_version, step_id),
  unique (curriculum_version, day, position)
);

-- Server-only: canonical answers, hints, solutions, grading keys.
create table if not exists public.answer_specs (
  curriculum_version text not null references public.curriculum_versions(id) on delete cascade,
  spec_id text not null,
  rubric_version text not null,
  spec jsonb not null,
  primary key (curriculum_version, spec_id)
);

-- ---------------------------------------------------------------------------
-- Learner tables
create table if not exists public.learner_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  curriculum_version text not null references public.curriculum_versions(id),
  current_step_id text not null,
  status text not null default 'active' check (status in ('active','finished')),
  revision int not null default 1,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (curriculum_version, current_step_id) references public.curriculum_steps(curriculum_version, step_id)
);

create table if not exists public.step_states (
  user_id uuid not null references auth.users(id) on delete cascade,
  curriculum_version text not null,
  step_id text not null,
  status text not null default 'awaiting_answer' check (status in
    ('lesson','awaiting_answer','draft_saved','submitted','evaluating','feedback_ready','retry','completed','skipped')),
  variant_id text,
  updated_at timestamptz not null default now(),
  primary key (user_id, curriculum_version, step_id),
  foreign key (curriculum_version, step_id) references public.curriculum_steps(curriculum_version, step_id)
);

create table if not exists public.drafts (
  user_id uuid not null references auth.users(id) on delete cascade,
  curriculum_version text not null,
  step_id text not null,
  variant_id text,
  answer_text text not null default '' check (length(answer_text) <= 20000),
  code text not null default '' check (length(code) <= 20000),
  revision int not null default 1,
  client_id text,
  updated_at timestamptz not null default now(),
  primary key (user_id, curriculum_version, step_id),
  foreign key (curriculum_version, step_id) references public.curriculum_steps(curriculum_version, step_id)
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  curriculum_version text not null,
  step_id text not null,
  variant_id text,
  submission_id uuid not null,
  attempt_number int not null check (attempt_number > 0),
  answer_text text not null default '' check (length(answer_text) <= 20000),
  code text not null default '' check (length(code) <= 20000),
  mode text not null check (mode in ('practice','mock_strict','assisted','no_ai')),
  hints_used int not null default 0 check (hints_used between 0 and 3),
  solution_viewed boolean not null default false,
  execution jsonb,  -- reserved for real execution evidence; null = not executed
  review_status text not null check (review_status in
    ('submitted','queued_mock','evaluating','feedback_ready','grading_failed','pending_review','recorded')),
  self_assessment text check (self_assessment in ('not_started','attempted','assisted','independent')),
  self_note text check (length(self_note) <= 4000),
  error_message text,
  imported boolean not null default false,
  evaluating_started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, submission_id),
  unique (user_id, curriculum_version, step_id, attempt_number),
  foreign key (curriculum_version, step_id) references public.curriculum_steps(curriculum_version, step_id)
);
create index if not exists attempts_user_step_idx on public.attempts (user_id, curriculum_version, step_id, created_at desc);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null unique references public.attempts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rubric_version text not null,
  verdict text not null check (verdict in ('correct','partially_correct','incorrect','not_assessed')),
  outcome text not null check (outcome in ('attempted','assisted','independent','not_assessed')),
  scores jsonb not null,
  body jsonb not null,
  provider text not null,
  model text not null,
  imported boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.hint_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  curriculum_version text not null,
  step_id text not null,
  variant_id text not null,
  level int not null check (level between 1 and 3),
  in_mock boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, curriculum_version, step_id, variant_id, level)
);

create table if not exists public.solution_views (
  user_id uuid not null references auth.users(id) on delete cascade,
  curriculum_version text not null,
  step_id text not null,
  variant_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, curriculum_version, step_id, variant_id)
);

create table if not exists public.review_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  curriculum_version text not null,
  topic_id text not null,             -- step or variant id the evidence came from
  source_attempt_id uuid references public.attempts(id) on delete set null,
  reason text not null check (reason in ('error','hint_used','solution_viewed','self_reported','skipped')),
  evidence text not null check (length(evidence) <= 2000),
  origin_day int not null check (origin_day between 1 and 14),
  due_day int not null check (due_day between 1 and 28),
  interval_days int not null check (interval_days in (1,3,7)),
  status text not null default 'due' check (status in ('due','done','failed','superseded')),
  latest_outcome text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, curriculum_version, topic_id, interval_days, source_attempt_id)
);

create table if not exists public.study_sessions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  day int not null check (day between 1 and 14),
  active_ms bigint not null default 0 check (active_ms >= 0),
  phase_ms jsonb not null default '{}'::jsonb,
  paused boolean not null default true,
  owner_tab text,
  last_heartbeat_at timestamptz,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  summary jsonb
);
create index if not exists study_sessions_user_idx on public.study_sessions (user_id, started_at desc);

create table if not exists public.mock_sessions (
  user_id uuid not null references auth.users(id) on delete cascade,
  curriculum_version text not null,
  day int not null check (day in (13, 14)),
  mode text not null default 'strict' check (mode in ('strict','assisted')),
  status text not null default 'active' check (status in ('active','ended')),
  started_at timestamptz not null default now(),
  switched_at timestamptz,
  ended_at timestamptz,
  primary key (user_id, curriculum_version, day)
);

create table if not exists public.ai_calls (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists ai_calls_user_time_idx on public.ai_calls (user_id, created_at desc);

-- Attempts are immutable except for review bookkeeping.
create or replace function public.attempts_immutable_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.answer_text is distinct from old.answer_text or new.code is distinct from old.code
     or new.step_id is distinct from old.step_id or new.submission_id is distinct from old.submission_id
     or new.user_id is distinct from old.user_id or new.attempt_number is distinct from old.attempt_number
     or new.mode is distinct from old.mode or new.hints_used is distinct from old.hints_used
     or new.created_at is distinct from old.created_at then
    raise exception 'attempt_immutable' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists attempts_immutable on public.attempts;
create trigger attempts_immutable before update on public.attempts
  for each row execute function public.attempts_immutable_guard();

-- ---------------------------------------------------------------------------
-- Row level security
alter table public.curriculum_versions enable row level security;
alter table public.curriculum_days enable row level security;
alter table public.curriculum_steps enable row level security;
alter table public.answer_specs enable row level security;
alter table public.learner_progress enable row level security;
alter table public.step_states enable row level security;
alter table public.drafts enable row level security;
alter table public.attempts enable row level security;
alter table public.feedback enable row level security;
alter table public.hint_events enable row level security;
alter table public.solution_views enable row level security;
alter table public.review_items enable row level security;
alter table public.study_sessions enable row level security;
alter table public.mock_sessions enable row level security;
alter table public.ai_calls enable row level security;

-- Revoke the platform's default grants, then grant back only what is needed.
revoke all on all tables in schema public from anon, authenticated;

grant select on public.curriculum_versions, public.curriculum_days, public.curriculum_steps to authenticated;
drop policy if exists content_read on public.curriculum_versions;
create policy content_read on public.curriculum_versions for select to authenticated using (true);
drop policy if exists content_read on public.curriculum_days;
create policy content_read on public.curriculum_days for select to authenticated using (true);
drop policy if exists content_read on public.curriculum_steps;
create policy content_read on public.curriculum_steps for select to authenticated using (true);

-- answer_specs: no grant and no policy for anon/authenticated. Only service_role.
grant select on public.answer_specs to service_role;

grant select, insert, update on public.learner_progress to authenticated;
grant select, insert, update on public.step_states to authenticated;
grant select, insert, update on public.drafts to authenticated;
grant select, insert on public.attempts to authenticated;
grant update (review_status, evaluating_started_at, error_message, self_assessment, self_note, updated_at) on public.attempts to authenticated;
grant select on public.feedback, public.hint_events, public.solution_views, public.review_items, public.ai_calls to authenticated;
grant select, insert, update on public.study_sessions to authenticated;
grant select, insert, update on public.mock_sessions to authenticated;

do $$
declare t text;
begin
  foreach t in array array['learner_progress','step_states','drafts','attempts','feedback','hint_events',
                            'solution_views','review_items','study_sessions','mock_sessions','ai_calls'] loop
    execute format('drop policy if exists own_select on public.%I', t);
    execute format('create policy own_select on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
  foreach t in array array['learner_progress','step_states','drafts','attempts','study_sessions','mock_sessions'] loop
    execute format('drop policy if exists own_insert on public.%I', t);
    execute format('create policy own_insert on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
  end loop;
  foreach t in array array['learner_progress','step_states','drafts','attempts','study_sessions','mock_sessions'] loop
    execute format('drop policy if exists own_update on public.%I', t);
    execute format('create policy own_update on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Helper: ordered next unfinished step for the calling user (invoker, RLS applies).
create or replace function public.bootcamp_next_step(p_version text, p_after text)
returns text language plpgsql stable security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_day int; v_pos int; v_next text;
begin
  select day, position into v_day, v_pos from public.curriculum_steps
   where curriculum_version = p_version and step_id = p_after;
  select s.step_id into v_next from public.curriculum_steps s
   left join public.step_states st on st.user_id = v_uid and st.curriculum_version = s.curriculum_version and st.step_id = s.step_id
   where s.curriculum_version = p_version and (s.day, s.position) > (v_day, v_pos)
     and coalesce(st.status, 'awaiting_answer') not in ('completed','skipped')
   order by s.day, s.position limit 1;
  if v_next is null then
    select s.step_id into v_next from public.curriculum_steps s
     left join public.step_states st on st.user_id = v_uid and st.curriculum_version = s.curriculum_version and st.step_id = s.step_id
     where s.curriculum_version = p_version
       and coalesce(st.status, 'awaiting_answer') not in ('completed','skipped')
     order by s.day, s.position limit 1;
  end if;
  return v_next;
end $$;

-- Ensure a progress row exists; returns it. First step = initial_state of the curriculum.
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
      values (v_uid, p_version, v_first, 'awaiting_answer') on conflict do nothing;
    select * into v_row from public.learner_progress where user_id = v_uid;
  end if;
  return to_jsonb(v_row);
end $$;

-- Whole-course overview for the calling user (small: no answers or code).
create or replace function public.bootcamp_overview(p_version text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_progress jsonb;
begin
  v_progress := public.bootcamp_ensure_progress(p_version);
  return jsonb_build_object(
    'user_id', v_uid,
    'progress', v_progress,
    'step_states', coalesce((select jsonb_agg(jsonb_build_object('step_id', step_id, 'status', status, 'variant_id', variant_id, 'updated_at', updated_at))
                             from public.step_states where user_id = v_uid and curriculum_version = p_version), '[]'::jsonb),
    'attempt_summary', coalesce((select jsonb_agg(x) from (
        select a.step_id, count(*) as attempts, max(a.hints_used) as max_hints, bool_or(a.solution_viewed) as solution_viewed,
               (array_agg(a.review_status order by a.created_at desc))[1] as latest_review_status,
               (array_agg(f.outcome order by a.created_at desc))[1] as latest_outcome,
               (array_agg(f.verdict order by a.created_at desc))[1] as latest_verdict,
               (array_agg(a.mode order by a.created_at desc))[1] as latest_mode,
               (array_agg(f.scores order by a.created_at desc))[1] as latest_scores
          from public.attempts a left join public.feedback f on f.attempt_id = a.id
         where a.user_id = v_uid and a.curriculum_version = p_version
         group by a.step_id) x), '[]'::jsonb),
    'review_items', coalesce((select jsonb_agg(to_jsonb(r) order by r.due_day, r.created_at) from public.review_items r
                              where r.user_id = v_uid and r.curriculum_version = p_version and r.status in ('due','failed')), '[]'::jsonb),
    'mock_sessions', coalesce((select jsonb_agg(to_jsonb(m)) from public.mock_sessions m where m.user_id = v_uid and m.curriculum_version = p_version), '[]'::jsonb),
    'sessions', coalesce((select jsonb_agg(to_jsonb(s) order by s.started_at desc) from (
        select * from public.study_sessions where user_id = v_uid order by started_at desc limit 30) s), '[]'::jsonb)
  );
end $$;

-- Detailed state of one step: draft, attempts with feedback, hints used.
create or replace function public.bootcamp_step(p_version text, p_step_id text)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'state', (select to_jsonb(s) from public.step_states s where s.user_id = v_uid and s.curriculum_version = p_version and s.step_id = p_step_id),
    'draft', (select to_jsonb(d) from public.drafts d where d.user_id = v_uid and d.curriculum_version = p_version and d.step_id = p_step_id),
    'attempts', coalesce((select jsonb_agg(to_jsonb(a) || jsonb_build_object('feedback', (select to_jsonb(f) from public.feedback f where f.attempt_id = a.id)) order by a.created_at desc)
                          from public.attempts a where a.user_id = v_uid and a.curriculum_version = p_version and a.step_id = p_step_id), '[]'::jsonb),
    'hints', coalesce((select jsonb_agg(jsonb_build_object('variant_id', h.variant_id, 'level', h.level, 'created_at', h.created_at) order by h.level)
                       from public.hint_events h where h.user_id = v_uid and h.curriculum_version = p_version and h.step_id = p_step_id), '[]'::jsonb),
    'solution_views', coalesce((select jsonb_agg(jsonb_build_object('variant_id', v.variant_id, 'created_at', v.created_at))
                       from public.solution_views v where v.user_id = v_uid and v.curriculum_version = p_version and v.step_id = p_step_id), '[]'::jsonb)
  );
end $$;

-- Autosave with optimistic concurrency. Returns saved revision or the newer server copy.
create or replace function public.bootcamp_save_draft(
  p_version text, p_step_id text, p_variant_id text, p_answer_text text, p_code text,
  p_base_revision int, p_client_id text, p_force boolean default false)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_row public.drafts;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  if length(coalesce(p_answer_text,'')) > 20000 or length(coalesce(p_code,'')) > 20000 then
    raise exception 'too_large' using errcode = 'P0001';
  end if;
  perform public.bootcamp_ensure_progress(p_version);
  select * into v_row from public.drafts where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id for update;
  if not found then
    insert into public.drafts (user_id, curriculum_version, step_id, variant_id, answer_text, code, revision, client_id)
      values (v_uid, p_version, p_step_id, p_variant_id, coalesce(p_answer_text,''), coalesce(p_code,''), 1, p_client_id)
      returning * into v_row;
  elsif v_row.revision <> coalesce(p_base_revision, 0) and not p_force then
    return jsonb_build_object('status', 'conflict', 'server', to_jsonb(v_row));
  else
    update public.drafts set answer_text = coalesce(p_answer_text,''), code = coalesce(p_code,''), variant_id = p_variant_id,
           revision = v_row.revision + 1, client_id = p_client_id, updated_at = now()
     where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id
     returning * into v_row;
  end if;
  insert into public.step_states (user_id, curriculum_version, step_id, status, variant_id)
    values (v_uid, p_version, p_step_id, 'draft_saved', p_variant_id)
  on conflict (user_id, curriculum_version, step_id) do update
    set status = case when public.step_states.status in ('lesson','awaiting_answer','retry','draft_saved') then 'draft_saved' else public.step_states.status end,
        variant_id = coalesce(excluded.variant_id, public.step_states.variant_id), updated_at = now();
  return jsonb_build_object('status', 'saved', 'draft', to_jsonb(v_row));
end $$;

-- Idempotent submission. The same submission_id always returns the same attempt.
create or replace function public.bootcamp_submit(
  p_version text, p_submission_id uuid, p_step_id text, p_variant_id text,
  p_answer_text text, p_code text, p_mode text, p_kind text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_existing public.attempts;
  v_row public.attempts;
  v_n int; v_hints int; v_sol boolean; v_status text; v_variant text;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  select * into v_existing from public.attempts where user_id = v_uid and submission_id = p_submission_id;
  if found then
    return jsonb_build_object('duplicate', true, 'attempt', to_jsonb(v_existing));
  end if;
  if length(coalesce(p_answer_text,'')) > 20000 or length(coalesce(p_code,'')) > 20000 then
    raise exception 'too_large' using errcode = 'P0001';
  end if;
  if coalesce(trim(p_answer_text),'') = '' and coalesce(trim(p_code),'') = '' then
    raise exception 'empty_answer' using errcode = 'P0001';
  end if;
  if p_mode not in ('practice','mock_strict','assisted','no_ai') then raise exception 'bad_mode' using errcode = 'P0001'; end if;
  perform public.bootcamp_ensure_progress(p_version);
  v_variant := coalesce(p_variant_id, p_step_id);
  -- Serialize attempts on the same step.
  insert into public.step_states (user_id, curriculum_version, step_id, status, variant_id)
    values (v_uid, p_version, p_step_id, 'awaiting_answer', v_variant)
    on conflict do nothing;
  perform 1 from public.step_states where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id for update;
  -- Re-check after acquiring the lock (concurrent duplicate).
  select * into v_existing from public.attempts where user_id = v_uid and submission_id = p_submission_id;
  if found then return jsonb_build_object('duplicate', true, 'attempt', to_jsonb(v_existing)); end if;

  select coalesce(max(attempt_number), 0) + 1 into v_n from public.attempts
   where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id;
  select coalesce(max(level), 0) into v_hints from public.hint_events
   where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id and variant_id = v_variant;
  select exists(select 1 from public.solution_views where user_id = v_uid and curriculum_version = p_version
                 and step_id = p_step_id and variant_id = v_variant) into v_sol;
  v_status := case
    when p_kind = 'reflection' then 'recorded'
    when p_mode = 'no_ai' then 'pending_review'
    when p_mode = 'mock_strict' then 'queued_mock'
    else 'submitted' end;
  insert into public.attempts (user_id, curriculum_version, step_id, variant_id, submission_id, attempt_number,
                               answer_text, code, mode, hints_used, solution_viewed, review_status)
    values (v_uid, p_version, p_step_id, v_variant, p_submission_id, v_n,
            coalesce(p_answer_text,''), coalesce(p_code,''), p_mode, v_hints, v_sol, v_status)
    returning * into v_row;
  update public.step_states set status = 'submitted', variant_id = v_variant, updated_at = now()
   where user_id = v_uid and curriculum_version = p_version and step_id = p_step_id;
  return jsonb_build_object('duplicate', false, 'attempt', to_jsonb(v_row));
end $$;

-- Claim an attempt for grading (prevents double grading; stale claims can be retaken).
create or replace function public.bootcamp_claim_evaluation(p_attempt_id uuid, p_stale_seconds int default 120)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_row public.attempts;
  v_mock public.mock_sessions;
begin
  select * into v_row from public.attempts where id = p_attempt_id and user_id = v_uid for update;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  if v_row.review_status = 'feedback_ready' then
    return jsonb_build_object('claimed', false, 'reason', 'already_graded', 'attempt', to_jsonb(v_row));
  end if;
  if v_row.review_status = 'queued_mock' then
    select m.* into v_mock from public.mock_sessions m
      join public.curriculum_steps s on s.curriculum_version = m.curriculum_version and s.day = m.day
     where m.user_id = v_uid and s.step_id = v_row.step_id and s.curriculum_version = v_row.curriculum_version;
    if v_mock.status is distinct from 'ended' then
      return jsonb_build_object('claimed', false, 'reason', 'mock_in_progress', 'attempt', to_jsonb(v_row));
    end if;
  elsif v_row.review_status = 'evaluating' and v_row.evaluating_started_at > now() - make_interval(secs => p_stale_seconds) then
    return jsonb_build_object('claimed', false, 'reason', 'in_progress', 'attempt', to_jsonb(v_row));
  elsif v_row.review_status not in ('submitted','grading_failed','evaluating','pending_review') then
    return jsonb_build_object('claimed', false, 'reason', 'not_gradable', 'attempt', to_jsonb(v_row));
  end if;
  update public.attempts set review_status = 'evaluating', evaluating_started_at = now(), error_message = null
   where id = p_attempt_id returning * into v_row;
  update public.step_states set status = 'evaluating', updated_at = now()
   where user_id = v_uid and curriculum_version = v_row.curriculum_version and step_id = v_row.step_id
     and status in ('submitted','retry','draft_saved','evaluating','feedback_ready');
  return jsonb_build_object('claimed', true, 'attempt', to_jsonb(v_row));
end $$;

create or replace function public.bootcamp_evaluation_failed(p_attempt_id uuid, p_error text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_row public.attempts;
begin
  update public.attempts set review_status = 'grading_failed', error_message = left(p_error, 500)
   where id = p_attempt_id and user_id = v_uid and review_status = 'evaluating' returning * into v_row;
  if found then
    update public.step_states set status = 'submitted', updated_at = now()
     where user_id = v_uid and curriculum_version = v_row.curriculum_version and step_id = v_row.step_id and status = 'evaluating';
  end if;
  return to_jsonb(v_row);
end $$;

-- Learner self-assessment (no-AI study mode). Never produces scores.
create or replace function public.bootcamp_self_assess(p_attempt_id uuid, p_assessment text, p_note text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_row public.attempts;
begin
  if p_assessment not in ('attempted','assisted','independent') then raise exception 'bad_assessment' using errcode = 'P0001'; end if;
  update public.attempts set self_assessment = p_assessment, self_note = left(coalesce(p_note,''), 4000)
   where id = p_attempt_id and user_id = v_uid returning * into v_row;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  return to_jsonb(v_row);
end $$;

-- Continue / skip / retry. Idempotent per step: completing step X twice never advances twice.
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
        values (v_uid, p_version, v_next, 'awaiting_answer') on conflict do nothing;
    end if;
  end if;
  return jsonb_build_object('progress', (select to_jsonb(p) from public.learner_progress p where p.user_id = v_uid));
end $$;

-- Active-time heartbeat. One tab owns a session at a time; deltas are clamped to
-- real elapsed time so two tabs cannot double-count.
create or replace function public.bootcamp_heartbeat(
  p_session_id uuid, p_day int, p_tab_id text, p_delta_ms int, p_phase text, p_paused boolean, p_takeover boolean default false)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_row public.study_sessions;
  v_allowed bigint;
  v_delta bigint;
  v_lease_expired boolean;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  if p_phase is not null and p_phase not in ('algorithms','ai','se','english','mock','repair') then
    raise exception 'bad_phase' using errcode = 'P0001';
  end if;
  select * into v_row from public.study_sessions where id = p_session_id for update;
  if not found then
    insert into public.study_sessions (id, user_id, day, owner_tab, last_heartbeat_at, paused)
      values (p_session_id, v_uid, p_day, p_tab_id, now(), p_paused)
      on conflict (id) do nothing returning * into v_row;
    if v_row.id is null then raise exception 'not_found' using errcode = 'P0001'; end if;  -- id owned by someone else
    return jsonb_build_object('accepted', true, 'owner', true, 'session', to_jsonb(v_row));
  end if;
  if v_row.user_id <> v_uid then raise exception 'not_found' using errcode = 'P0001'; end if;
  if v_row.ended_at is not null then
    return jsonb_build_object('accepted', false, 'owner', false, 'reason', 'ended', 'session', to_jsonb(v_row));
  end if;
  v_lease_expired := v_row.last_heartbeat_at is null or v_row.last_heartbeat_at < now() - interval '45 seconds';
  if v_row.owner_tab is distinct from p_tab_id and not v_lease_expired and not p_takeover then
    return jsonb_build_object('accepted', false, 'owner', false, 'reason', 'other_tab', 'session', to_jsonb(v_row));
  end if;
  v_allowed := greatest(0, (extract(epoch from (now() - coalesce(v_row.last_heartbeat_at, now()))) * 1000)::bigint + 2000);
  v_delta := least(greatest(coalesce(p_delta_ms, 0), 0), v_allowed, 600000);
  if v_row.owner_tab is distinct from p_tab_id then v_delta := 0; end if; -- a new owner never back-fills
  update public.study_sessions
     set active_ms = active_ms + v_delta,
         phase_ms = case when p_phase is null or v_delta = 0 then phase_ms
                         else jsonb_set(phase_ms, array[p_phase], to_jsonb(coalesce((phase_ms->>p_phase)::bigint, 0) + v_delta)) end,
         owner_tab = p_tab_id, last_heartbeat_at = now(), paused = p_paused
   where id = p_session_id returning * into v_row;
  return jsonb_build_object('accepted', true, 'owner', true, 'credited_ms', v_delta, 'session', to_jsonb(v_row));
end $$;

create or replace function public.bootcamp_end_session(p_session_id uuid, p_summary jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_row public.study_sessions;
begin
  update public.study_sessions set ended_at = coalesce(ended_at, now()), paused = true, summary = p_summary
   where id = p_session_id and user_id = v_uid returning * into v_row;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  return to_jsonb(v_row);
end $$;

-- Mock interview lifecycle.
create or replace function public.bootcamp_mock(p_version text, p_day int, p_action text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_row public.mock_sessions;
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  if p_day not in (13, 14) then raise exception 'bad_day' using errcode = 'P0001'; end if;
  if p_action = 'start' then
    insert into public.mock_sessions (user_id, curriculum_version, day) values (v_uid, p_version, p_day)
      on conflict (user_id, curriculum_version, day) do nothing;
  elsif p_action = 'switch_assisted' then
    update public.mock_sessions set mode = 'assisted', switched_at = coalesce(switched_at, now())
     where user_id = v_uid and curriculum_version = p_version and day = p_day;
  elsif p_action = 'end' then
    update public.mock_sessions set status = 'ended', ended_at = coalesce(ended_at, now())
     where user_id = v_uid and curriculum_version = p_version and day = p_day;
  else
    raise exception 'bad_action' using errcode = 'P0001';
  end if;
  select * into v_row from public.mock_sessions where user_id = v_uid and curriculum_version = p_version and day = p_day;
  if not found then raise exception 'mock_not_started' using errcode = 'P0001'; end if;
  return to_jsonb(v_row);
end $$;

-- Export everything the calling user owns.
create or replace function public.bootcamp_export(p_version text)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_authenticated' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'progress', (select to_jsonb(p) from public.learner_progress p where p.user_id = v_uid),
    'step_states', coalesce((select jsonb_agg(to_jsonb(x)) from public.step_states x where x.user_id = v_uid and x.curriculum_version = p_version), '[]'),
    'drafts', coalesce((select jsonb_agg(to_jsonb(x)) from public.drafts x where x.user_id = v_uid and x.curriculum_version = p_version), '[]'),
    'attempts', coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at) from public.attempts x where x.user_id = v_uid and x.curriculum_version = p_version), '[]'),
    'feedback', coalesce((select jsonb_agg(to_jsonb(x)) from public.feedback x where x.user_id = v_uid), '[]'),
    'hint_events', coalesce((select jsonb_agg(to_jsonb(x)) from public.hint_events x where x.user_id = v_uid and x.curriculum_version = p_version), '[]'),
    'solution_views', coalesce((select jsonb_agg(to_jsonb(x)) from public.solution_views x where x.user_id = v_uid and x.curriculum_version = p_version), '[]'),
    'review_items', coalesce((select jsonb_agg(to_jsonb(x)) from public.review_items x where x.user_id = v_uid and x.curriculum_version = p_version), '[]'),
    'study_sessions', coalesce((select jsonb_agg(to_jsonb(x)) from public.study_sessions x where x.user_id = v_uid), '[]'),
    'mock_sessions', coalesce((select jsonb_agg(to_jsonb(x)) from public.mock_sessions x where x.user_id = v_uid and x.curriculum_version = p_version), '[]')
  );
end $$;

-- ---------------------------------------------------------------------------
-- Service-role-only functions. The server calls these with the service key
-- AFTER verifying the user's session; p_user_id always comes from that check.
create or replace function public.service_get_answer_spec(p_version text, p_spec_id text)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select spec from public.answer_specs where curriculum_version = p_version and spec_id = p_spec_id;
$$;

create or replace function public.service_record_hint(p_user_id uuid, p_version text, p_step_id text, p_variant_id text, p_level int, p_in_mock boolean)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_max int;
begin
  select coalesce(max(level), 0) into v_max from public.hint_events
   where user_id = p_user_id and curriculum_version = p_version and step_id = p_step_id and variant_id = p_variant_id;
  if p_level <= v_max then
    return jsonb_build_object('level', p_level, 'new', false);
  end if;
  if p_level <> v_max + 1 then raise exception 'hint_out_of_order' using errcode = 'P0001'; end if;
  insert into public.hint_events (user_id, curriculum_version, step_id, variant_id, level, in_mock)
    values (p_user_id, p_version, p_step_id, p_variant_id, p_level, p_in_mock) on conflict do nothing;
  return jsonb_build_object('level', p_level, 'new', true);
end $$;

create or replace function public.service_record_solution_view(p_user_id uuid, p_version text, p_step_id text, p_variant_id text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.attempts where user_id = p_user_id and curriculum_version = p_version
                 and step_id = p_step_id and coalesce(variant_id, step_id) = p_variant_id) then
    raise exception 'attempt_required' using errcode = 'P0001';
  end if;
  insert into public.solution_views (user_id, curriculum_version, step_id, variant_id)
    values (p_user_id, p_version, p_step_id, p_variant_id) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

-- Rate limit for model calls: returns whether a call is allowed and records it.
create or replace function public.service_ai_quota(p_user_id uuid, p_kind text, p_limit_per_hour int)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_count int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 7));
  select count(*) into v_count from public.ai_calls where user_id = p_user_id and created_at > now() - interval '1 hour';
  if v_count >= p_limit_per_hour then
    return jsonb_build_object('allowed', false, 'used', v_count);
  end if;
  insert into public.ai_calls (user_id, kind) values (p_user_id, p_kind);
  return jsonb_build_object('allowed', true, 'used', v_count + 1);
end $$;

-- Store validated feedback; schedule review items from observed errors/assistance.
create or replace function public.service_record_feedback(p_user_id uuid, p_attempt_id uuid, p_feedback jsonb, p_review jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_attempt public.attempts;
  v_row public.feedback;
  v_item jsonb;
begin
  select * into v_attempt from public.attempts where id = p_attempt_id and user_id = p_user_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  insert into public.feedback (attempt_id, user_id, rubric_version, verdict, outcome, scores, body, provider, model)
    values (p_attempt_id, p_user_id, p_feedback->>'rubric_version', p_feedback->>'verdict', p_feedback->>'outcome',
            p_feedback->'scores', p_feedback->'body', p_feedback->>'provider', p_feedback->>'model')
  on conflict (attempt_id) do nothing
  returning * into v_row;
  if v_row.id is null then
    select * into v_row from public.feedback where attempt_id = p_attempt_id;
    return jsonb_build_object('feedback', to_jsonb(v_row), 'duplicate', true);
  end if;
  update public.attempts set review_status = 'feedback_ready', error_message = null where id = p_attempt_id;
  update public.step_states set status = 'feedback_ready', updated_at = now()
   where user_id = p_user_id and curriculum_version = v_attempt.curriculum_version and step_id = v_attempt.step_id
     and status in ('submitted','evaluating','draft_saved','retry');
  for v_item in select * from jsonb_array_elements(coalesce(p_review, '[]'::jsonb)) loop
    insert into public.review_items (user_id, curriculum_version, topic_id, source_attempt_id, reason, evidence, origin_day, due_day, interval_days)
      values (p_user_id, v_attempt.curriculum_version, v_item->>'topic_id', p_attempt_id, v_item->>'reason',
              left(v_item->>'evidence', 2000), (v_item->>'origin_day')::int, (v_item->>'due_day')::int, (v_item->>'interval_days')::int)
      on conflict do nothing;
  end loop;
  return jsonb_build_object('feedback', to_jsonb(v_row), 'duplicate', false);
end $$;

-- Schedule review items without model feedback (self-assessment, hints, skips).
create or replace function public.service_schedule_review(p_user_id uuid, p_version text, p_attempt_id uuid, p_review jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_item jsonb; v_n int := 0;
begin
  for v_item in select * from jsonb_array_elements(coalesce(p_review, '[]'::jsonb)) loop
    insert into public.review_items (user_id, curriculum_version, topic_id, source_attempt_id, reason, evidence, origin_day, due_day, interval_days)
      values (p_user_id, p_version, v_item->>'topic_id', p_attempt_id, v_item->>'reason', left(v_item->>'evidence', 2000),
              (v_item->>'origin_day')::int, (v_item->>'due_day')::int, (v_item->>'interval_days')::int)
      on conflict do nothing;
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('scheduled', v_n);
end $$;

-- Mark review items for a topic as done/failed after a retrieval check.
create or replace function public.service_review_outcome(p_user_id uuid, p_version text, p_item_ids uuid[], p_outcome text, p_next_day int)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  if p_outcome = 'done' then
    update public.review_items set status = 'done', latest_outcome = 'done', updated_at = now()
     where user_id = p_user_id and curriculum_version = p_version and id = any(p_item_ids);
  else
    update public.review_items set status = 'failed', latest_outcome = 'failed', due_day = p_next_day, updated_at = now()
     where user_id = p_user_id and curriculum_version = p_version and id = any(p_item_ids);
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- Import a validated backup (validation happens in the server first). Imported
-- attempts and feedback are flagged so they are never mistaken for fresh grading.
create or replace function public.service_import(p_user_id uuid, p_version text, p_payload jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare r jsonb; v_att int := 0; v_drafts int := 0; v_fb int := 0; v_new_id uuid;
begin
  for r in select * from jsonb_array_elements(coalesce(p_payload->'attempts','[]')) loop
    insert into public.attempts (user_id, curriculum_version, step_id, variant_id, submission_id, attempt_number, answer_text, code,
                                 mode, hints_used, solution_viewed, review_status, self_assessment, self_note, imported, created_at)
    values (p_user_id, p_version, r->>'step_id', r->>'variant_id', (r->>'submission_id')::uuid,
            coalesce((select max(attempt_number) from public.attempts a where a.user_id = p_user_id and a.curriculum_version = p_version and a.step_id = r->>'step_id'), 0) + 1,
            coalesce(r->>'answer_text',''), coalesce(r->>'code',''), r->>'mode', coalesce((r->>'hints_used')::int, 0),
            coalesce((r->>'solution_viewed')::boolean, false),
            case when r->>'review_status' in ('feedback_ready','pending_review','recorded') then r->>'review_status' else 'pending_review' end,
            r->>'self_assessment', r->>'self_note', true, coalesce((r->>'created_at')::timestamptz, now()))
    on conflict (user_id, submission_id) do nothing
    returning id into v_new_id;
    if v_new_id is not null then
      v_att := v_att + 1;
      if r ? 'feedback' and jsonb_typeof(r->'feedback') = 'object' then
        insert into public.feedback (attempt_id, user_id, rubric_version, verdict, outcome, scores, body, provider, model, imported, created_at)
        values (v_new_id, p_user_id, r->'feedback'->>'rubric_version', r->'feedback'->>'verdict', r->'feedback'->>'outcome',
                r->'feedback'->'scores', r->'feedback'->'body', r->'feedback'->>'provider', r->'feedback'->>'model', true,
                coalesce((r->'feedback'->>'created_at')::timestamptz, now()))
        on conflict (attempt_id) do nothing;
        v_fb := v_fb + 1;
      end if;
      v_new_id := null;
    end if;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_payload->'drafts','[]')) loop
    insert into public.drafts (user_id, curriculum_version, step_id, variant_id, answer_text, code, revision)
    values (p_user_id, p_version, r->>'step_id', r->>'variant_id', coalesce(r->>'answer_text',''), coalesce(r->>'code',''), 1)
    on conflict (user_id, curriculum_version, step_id) do nothing;
    if found then v_drafts := v_drafts + 1; end if;
  end loop;
  for r in select * from jsonb_array_elements(coalesce(p_payload->'step_states','[]')) loop
    insert into public.step_states (user_id, curriculum_version, step_id, status, variant_id)
    values (p_user_id, p_version, r->>'step_id', r->>'status', r->>'variant_id')
    on conflict (user_id, curriculum_version, step_id) do update
      set status = case when public.step_states.status in ('completed','skipped') then public.step_states.status else excluded.status end;
  end loop;
  if p_payload ? 'current_step_id' then
    insert into public.learner_progress (user_id, curriculum_version, current_step_id)
      values (p_user_id, p_version, p_payload->>'current_step_id')
    on conflict (user_id) do update set current_step_id = excluded.current_step_id, revision = public.learner_progress.revision + 1, updated_at = now();
  end if;
  return jsonb_build_object('attempts', v_att, 'feedback', v_fb, 'drafts', v_drafts);
end $$;

-- ---------------------------------------------------------------------------
-- Function privileges: user functions for authenticated only; service functions for service_role only.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.bootcamp_next_step(text, text),
  public.bootcamp_ensure_progress(text),
  public.bootcamp_overview(text),
  public.bootcamp_step(text, text),
  public.bootcamp_save_draft(text, text, text, text, text, int, text, boolean),
  public.bootcamp_submit(text, uuid, text, text, text, text, text, text),
  public.bootcamp_claim_evaluation(uuid, int),
  public.bootcamp_evaluation_failed(uuid, text),
  public.bootcamp_self_assess(uuid, text, text),
  public.bootcamp_step_action(text, text, text),
  public.bootcamp_heartbeat(uuid, int, text, int, text, boolean, boolean),
  public.bootcamp_end_session(uuid, jsonb),
  public.bootcamp_mock(text, int, text),
  public.bootcamp_export(text)
to authenticated;
grant execute on all functions in schema public to service_role;
