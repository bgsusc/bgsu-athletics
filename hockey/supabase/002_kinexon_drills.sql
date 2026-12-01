-- Hockey: Kinexon Down on Pads (goalies) and per-drill (phase) team breakdown.
-- Hockey project ("BGSU Hockey Dashboard"). Adds one nullable column and one new table;
-- nothing existing is changed or removed.

-- Goalies' "Down on Pads" count from the Kinexon player summary.
alter table public.test_sessions add column if not exists kinexon_down_on_pads numeric;

-- Kinexon drill (phase) export: team min / average / max per drill and metric, per session.
create table if not exists public.kinexon_drills (
  id bigint generated always as identity primary key,
  test_date date not null,
  session_type text,                 -- Practice / Game / Other (picked at import)
  drill_order integer not null,      -- order the drills appear in the export
  drill_name text not null,
  metric text not null,              -- load, load_per_min, exertions, skating_min, gliding_min, down_on_pads
  num_phases numeric,
  observations numeric,
  min_value numeric,
  avg_value numeric,
  max_value numeric,
  source_file text,
  created_by text,
  created_at timestamptz default now()
);
create index if not exists kinexon_drills_date on public.kinexon_drills (test_date);

-- Same access as Hockey's other tables (session_drills, test_sessions): approved Hockey coaches only.
alter table public.kinexon_drills enable row level security;
create policy approved_coach_select on public.kinexon_drills for select to authenticated using ((select private.is_approved_coach()));
create policy approved_coach_insert on public.kinexon_drills for insert to authenticated with check ((select private.is_approved_coach()));
create policy approved_coach_update on public.kinexon_drills for update to authenticated using ((select private.is_approved_coach())) with check ((select private.is_approved_coach()));
create policy approved_coach_delete on public.kinexon_drills for delete to authenticated using ((select private.is_approved_coach()));
