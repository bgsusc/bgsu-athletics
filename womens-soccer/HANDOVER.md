# Women’s Soccer handover

## Origin
Generated 2026-11-27 from the Men's Basketball baseline by `tools/new-sport.mjs`.
The tests, labels (e.g. "3/4 Court Sprint", "Lane Agility") and norms are the BASELINE and
still need refining for Women’s Soccer.

## Settings (src/sport.config.js)
- Sport id `womens_soccer`, tables `wsoc_*`, photo bucket `womens-soccer-photos`.
- Positions / event groups: GK (Goalkeeper), DEF (Defender), MID (Midfielder), FWD (Forward). Default for unknown: MID.
- Norms: PLACEHOLDER estimates (same for every group).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply `../supabase/shared/003_add_all_sports.sql`, then `supabase/schema.sql`.
Grant access: `select private.grant_sport('coach@…','womens_soccer');`.
Connect the live site by adding `womens-soccer` to `supabase/shared/connected-sports.txt`
(the deploy then uses the Hockey project's variables) and allowing
`https://bgsusc.github.io/bgsu-athletics/womens-soccer/` in that project's Redirect URLs.

## Workload (Catapult)
Added 2026-12-16. Sidebar → Performance → **Workload (Catapult)** (`src/features/workload/`).
- Data: table `wsoc_catapult_sessions`, one row per athlete + date + Catapult activity
  (re-importing the same file replaces those rows; upsert key `athlete_name, session_date, activity_name`).
  Values are stored metric (m, m/s, minutes, PlayerLoad AU); the page can show yd/mph.
- **Live database step (once):** run `supabase/002_catapult_workload.sql` in the shared project's
  SQL Editor. Until then the page shows a notice and imports cannot be saved. New installs get the
  table from `supabase/schema.sql`.
- Import: **↑ IMPORT CATAPULT** on the Workload page (not the general Import dialog). Takes an
  OpenField CSV or Excel export. Header detection is in `catapult.js` (`detectColumns`); metadata
  lines above the header are skipped. Recognised columns: Player Name, Date, Activity Name, Period
  Name, Position, Total Duration, Total Distance, High Speed Running / Velocity Band 5 distance,
  Sprint Distance / Velocity Band 6 distance, Total Player Load, Player Load Per Minute, Maximum
  Velocity (m/s, km/h or mph from the header), Acceleration / Deceleration efforts (prefers a
  total or B3 column). Yards are converted. Dates: ISO, m/d/y, or d/m/y when any day > 12.
  Period splits are summed unless a whole-session row (period "Session"/"Total"/blank) exists.
  Names must match the roster (same matcher as the main importer); unmatched names are listed
  and not saved.
- ACWR: rolling-average 7:28 (7-day total ÷ 28-day total/4) on PlayerLoad, distance, HSR or
  sprint (selector). Blank until 21 days of history. Zones: >1.5 high, 1.3–1.5 caution,
  0.8–1.3 optimal, <0.8 under-loaded. The flag panel includes athletes absent that day (marked *).
- HSR / sprint thresholds are whatever the Catapult account's velocity bands are set to — the
  dashboard does not recalculate them. Check with staff that bands 5/6 match the team's definition.
- The old Kinexon/Firstbeat import code in `src/services/import/import.js` came from the
  basketball baseline and has no tab in the Import dialog; it is unused.
- Demo Mode has 6 weeks of synthetic Catapult sessions (`buildDemoCatapult` in demo-data.js).
