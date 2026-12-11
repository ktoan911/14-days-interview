-- LOCAL TESTING ONLY. Emulates the parts of a Supabase project that the
-- migration relies on (roles, auth schema, auth.uid()). Never run on Supabase.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin noinherit bypassrls; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text unique, created_at timestamptz not null default now());
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
                  (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
-- Supabase's platform default: new tables are granted to the API roles. Emulate it so the
-- migration's revokes are actually exercised by the tests.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

-- Dev-only credential store for the local dev auth provider.
create schema if not exists dev_auth;
create table if not exists dev_auth.credentials (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  password_hash text not null
);
revoke all on schema dev_auth from public, anon, authenticated, service_role;
