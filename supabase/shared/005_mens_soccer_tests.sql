-- Men's Soccer: replace the basketball baseline tests with the soccer tests.
-- Renames columns of public.msoc_athletes only (empty when written); nothing else changes.
-- Matches mens-soccer/supabase/schema.sql and mens-soccer/src/services/data/persistence.js.
alter table public.msoc_athletes rename column approach_jump      to vert_jump;
alter table public.msoc_athletes rename column approach_jump_date to vert_jump_date;
alter table public.msoc_athletes rename column court_sprint       to fly_10;
alter table public.msoc_athletes rename column court_sprint_date  to fly_10_date;
alter table public.msoc_athletes rename column lane_agility       to sprint_30;
alter table public.msoc_athletes rename column lane_agility_date  to sprint_30_date;
alter table public.msoc_athletes rename column mile_run           to broad_jump;
alter table public.msoc_athletes rename column mile_run_date      to broad_jump_date;
alter table public.msoc_athletes rename column front_squat_max      to trap_bar_max;
alter table public.msoc_athletes rename column front_squat_max_date to trap_bar_max_date;
alter table public.msoc_athletes rename column bench_max          to pull_up_max;
alter table public.msoc_athletes rename column bench_max_date     to pull_up_max_date;
