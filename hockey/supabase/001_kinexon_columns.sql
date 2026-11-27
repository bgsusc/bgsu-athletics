-- Hockey: store Kinexon hockey-load data (replacing Firstbeat for workload).
-- Adds six NULLABLE columns to public.test_sessions in the Hockey project
-- ("BGSU Hockey Dashboard"). Nothing existing is changed or removed: force-plate
-- and Firstbeat columns, rows, indexes and RLS policies stay as they are.
-- Written by hockey/src/services/import/import.js (Kinexon tab), read by the
-- Workload page (hockey/src/features/workload).
alter table public.test_sessions
  add column if not exists kinexon_load          numeric,  -- Accumulated Hockey Load
  add column if not exists kinexon_load_per_min  numeric,  -- Hockey Load / min
  add column if not exists kinexon_exertions     numeric,  -- Hockey Exertions
  add column if not exists kinexon_skating_min   numeric,  -- Time Skating (minutes)
  add column if not exists kinexon_gliding_min   numeric,  -- Time Gliding (minutes)
  add column if not exists kinexon_session_type  text;     -- Practice / Game / Other (picked at import)
