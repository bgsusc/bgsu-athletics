# Softball handover

## Origin
Generated 2026-11-27 from the Men's Basketball baseline by `tools/new-sport.mjs`.
The tests, labels (e.g. "3/4 Court Sprint", "Lane Agility") and norms are the BASELINE and
still need refining for Softball.

## Settings (src/sport.config.js)
- Sport id `softball`, tables `sb_*`, photo bucket `softball-photos`.
- Positions / event groups: P (Pitcher), C (Catcher), IF (Infielder), OF (Outfielder). Default for unknown: IF.
- Norms: PLACEHOLDER estimates (same for every group).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply `../supabase/shared/003_add_all_sports.sql`, then `supabase/schema.sql`.
Grant access: `select private.grant_sport('coach@…','softball');`.
Connect the live site by adding `softball` to `supabase/shared/connected-sports.txt`
(the deploy then uses the Hockey project's variables) and allowing
`https://bgsusc.github.io/bgsu-athletics/softball/` in that project's Redirect URLs.
