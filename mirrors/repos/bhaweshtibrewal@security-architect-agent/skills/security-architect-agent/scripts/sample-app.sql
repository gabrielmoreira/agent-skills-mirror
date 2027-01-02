-- An invented app with planted mistakes, for a new and empty Postgres on your own machine. Never run it on a real one.
-- It stops before it changes anything when it finds a table or the role anon, as in each Supabase project. Run it with psql -f.
\set ON_ERROR_STOP on
begin;
do $$ begin
  if exists (select 1 from pg_roles where rolname in ('anon', 'authenticated')) or exists (select 1 from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm', 'f')) then
    raise exception 'This Postgres is in use: it has tables or the role anon. Nothing was changed. Use a new and empty one.';
  end if;
end $$;
create role anon nologin; create role authenticated nologin;
create schema auth; create schema storage;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.user', true), '')::uuid $$;
grant usage on schema public, auth to anon, authenticated;
create table storage.buckets (id text primary key, public boolean); insert into storage.buckets values ('logos', true), ('invoices', false);
create table profiles (id uuid primary key, display_name text, plan text default 'free', credits int default 10);
create table memberships (user_id uuid, team_id int, role text);
create table projects (id int primary key, team_id int, title text);
create table notes (id int primary key, body text);
create table guests (id int primary key, body text);
grant select, insert, update, delete on profiles, memberships, projects, notes, guests to authenticated; grant select on profiles, memberships, projects, notes, guests to anon;
alter table profiles enable row level security; alter table memberships enable row level security; alter table projects enable row level security; alter table guests enable row level security;
create policy "own profile" on profiles for update to authenticated using ((select auth.uid()) = id);
create policy "read own" on profiles for select to authenticated using ((select auth.uid()) = id);
create policy "join" on memberships for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "team projects" on projects for select to authenticated using (team_id in (select m.team_id from memberships m where m.user_id = (select auth.uid())));
create policy "signed in" on guests for delete to authenticated using ((select auth.uid()) is not null);
create function add_credits(who uuid, n int) returns void language sql security definer as $$ update public.profiles set credits = credits + n where id = who $$;
create view all_profiles as select id, plan from profiles; grant select on all_profiles to authenticated;
commit;
