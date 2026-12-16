-- Women’s Soccer: Catapult GPS workload table, for a database where supabase/schema.sql
-- was already applied before the Workload (Catapult) page existed.
-- Run ONCE in the shared Supabase project ("BGSU Hockey Dashboard") → SQL Editor.
-- Adds one new wsoc_ table; changes no existing table, policy or other sport's object.
-- Safe to re-run: the table and policies are only created if they are missing.

create table if not exists public.wsoc_catapult_sessions (
  id bigint generated always as identity primary key,
  athlete_id bigint references public.wsoc_athletes(id) on delete set null,
  athlete_name text not null,
  session_date date not null,
  activity_name text not null default '',
  session_type text, period_name text,
  duration_min numeric, total_distance_m numeric, hsr_m numeric, sprint_m numeric,
  player_load numeric, player_load_per_min numeric, max_velocity_ms numeric,
  accels integer, decels integer,
  source_file text, created_by text,
  created_at timestamptz default now(),
  unique (athlete_name, session_date, activity_name)
);
create index if not exists wsoc_catapult_sessions_date on public.wsoc_catapult_sessions (session_date);

alter table public.wsoc_catapult_sessions enable row level security;

do $$
declare p text;
begin
  foreach p in array array['select','insert','update','delete'] loop
    if not exists (select 1 from pg_policies where schemaname='public' and tablename='wsoc_catapult_sessions' and policyname='wsoc_'||p) then
      execute case p
        when 'select' then 'create policy wsoc_select on public.wsoc_catapult_sessions for select to authenticated using ((select private.has_sport_access(''womens_soccer'')))'
        when 'insert' then 'create policy wsoc_insert on public.wsoc_catapult_sessions for insert to authenticated with check ((select private.has_sport_access(''womens_soccer'')))'
        when 'update' then 'create policy wsoc_update on public.wsoc_catapult_sessions for update to authenticated using ((select private.has_sport_access(''womens_soccer''))) with check ((select private.has_sport_access(''womens_soccer'')))'
        when 'delete' then 'create policy wsoc_delete on public.wsoc_catapult_sessions for delete to authenticated using ((select private.has_sport_access(''womens_soccer'')))'
      end;
    end if;
  end loop;
end $$;
