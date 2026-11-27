# Swimming & Diving handover

## Origin
Generated 2026-11-27 from the Men's Basketball baseline by `tools/new-sport.mjs`.
The tests, labels (e.g. "3/4 Court Sprint", "Lane Agility") and norms are the BASELINE and
still need refining for Swimming & Diving.

## Settings (src/sport.config.js)
- Sport id `swimming_diving`, tables `swim_*`, photo bucket `swimming-diving-photos`.
- Positions / event groups: SPR (Sprint), MID (Middle Distance), DIST (Distance), DIVE (Diving). Default for unknown: MID.
- Norms: PLACEHOLDER estimates (same for every group).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply `../supabase/shared/003_add_all_sports.sql`, then `supabase/schema.sql`.
Grant access: `select private.grant_sport('coach@…','swimming_diving');`.
Connect the live site by adding `swimming-diving` to `supabase/shared/connected-sports.txt`
(the deploy then uses the Hockey project's variables) and allowing
`https://bgsusc.github.io/bgsu-athletics/swimming-diving/` in that project's Redirect URLs.
