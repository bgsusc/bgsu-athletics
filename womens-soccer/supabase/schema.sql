-- BGSU Women’s Soccer dashboard tables, hosted in the SHARED Supabase project
-- ("BGSU Hockey Dashboard"). Apply AFTER ../../supabase/shared/003_add_all_sports.sql.
-- Everything is new and prefixed wsoc_; no existing Hockey or Baseball object is changed.
-- Access: only logins granted 'womens_soccer' in private.sport_access. Contains no athlete data.

-- ── Athletes: one row per player (columns = womens-soccer/src/services/data/persistence.js DB_FIELDS)
create table if not exists public.wsoc_athletes (
  id bigint generated always as identity primary key,
  canonical_name text not null,
  display_name text, initials text,
  pos text check (pos in ('GK','DEF','MID','FWD')), yr text, age integer, av text,
  name_locked boolean default false, pos_locked boolean default false,
  photo_url text, archived boolean default false,
  approach_jump numeric, approach_jump_date date,
  cmj_height numeric, cmj_height_date date,
  court_sprint numeric, court_sprint_date date,
  lane_agility numeric, lane_agility_date date,
  mile_run numeric, mile_run_date date,
  front_squat_max numeric, front_squat_max_date date,
  bench_max numeric, bench_max_date date,
  peak_power numeric, rsi numeric, asymmetry numeric, ecc_rfd numeric,
  conc_impulse numeric, ecc_impulse numeric, contraction_time numeric,
  composite numeric, tier text, trend jsonb, sources jsonb,
  updated_by text, updated_at timestamptz default now(), created_at timestamptz default now()
);

-- ── VALD force plate (and approach-jump testing) sessions
create table if not exists public.wsoc_test_sessions (
  id bigint generated always as identity primary key,
  athlete_id bigint references public.wsoc_athletes(id) on delete set null,
  athlete_name text not null,
  test_date date not null,
  jump_height numeric, takeoff_velocity numeric, peak_power numeric, rsi_mod numeric,
  asymmetry numeric, ecc_rfd numeric, conc_impulse numeric, ecc_impulse numeric,
  contraction_time numeric, conc_impulse_asym numeric, ecc_braking_asym numeric,
  approach_height_inches numeric, approach_height_feet text, approach_vert numeric, standing_reach numeric,
  session_type text, drill_name text, source_file text, created_by text,
  created_at timestamptz default now()
);
create index if not exists wsoc_test_sessions_athlete_date on public.wsoc_test_sessions (athlete_id, test_date);

-- ── Dated test results (progress tracking, best-recent values)
create table if not exists public.wsoc_kpi_history (
  id bigint generated always as identity primary key,
  athlete_id bigint references public.wsoc_athletes(id) on delete set null,
  athlete_name text not null,
  metric_key text not null,
  test_date date not null,
  value numeric not null,
  source text,
  created_at timestamptz default now()
);

-- ── Catapult GPS workload: one row per athlete + date + Catapult activity (Workload page)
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

-- ── Change history (columns match what the app writes; see Hockey's open audit-log issue)
create table if not exists public.wsoc_audit_log (
  id bigint generated always as identity primary key,
  changed_at timestamptz default now(),
  changed_by text,
  athlete_id bigint,
  athlete_name text,
  action text,
  changed_fields jsonb
);

-- ── Row-Level Security: logins granted 'womens_soccer' only
do $$
declare t text;
begin
  foreach t in array array['wsoc_athletes','wsoc_test_sessions','wsoc_kpi_history','wsoc_audit_log','wsoc_catapult_sessions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy wsoc_select on public.%I for select to authenticated using ((select private.has_sport_access(''womens_soccer'')))', t);
    execute format('create policy wsoc_insert on public.%I for insert to authenticated with check ((select private.has_sport_access(''womens_soccer'')))', t);
  end loop;
  foreach t in array array['wsoc_athletes','wsoc_test_sessions','wsoc_kpi_history','wsoc_catapult_sessions'] loop
    execute format('create policy wsoc_update on public.%I for update to authenticated using ((select private.has_sport_access(''womens_soccer''))) with check ((select private.has_sport_access(''womens_soccer'')))', t);
  end loop;
  foreach t in array array['wsoc_athletes','wsoc_test_sessions','wsoc_catapult_sessions'] loop
    execute format('create policy wsoc_delete on public.%I for delete to authenticated using ((select private.has_sport_access(''womens_soccer'')))', t);
  end loop;
end $$;

-- ── Private photo bucket (separate from Hockey's and Baseball's)
insert into storage.buckets (id, name, public) values ('womens-soccer-photos','womens-soccer-photos', false)
  on conflict (id) do update set public = false;
create policy "Women’s Soccer coaches view photos" on storage.objects for select to authenticated
  using (bucket_id = 'womens-soccer-photos' and (select private.has_sport_access('womens_soccer')));
create policy "Women’s Soccer coaches upload photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'womens-soccer-photos' and (select private.has_sport_access('womens_soccer')));
create policy "Women’s Soccer coaches delete photos" on storage.objects for delete to authenticated
  using (bucket_id = 'womens-soccer-photos' and (select private.has_sport_access('womens_soccer')));

-- Realtime (the app subscribes to athlete changes)
alter publication supabase_realtime add table public.wsoc_athletes;
