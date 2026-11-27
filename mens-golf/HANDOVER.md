# Men’s Golf handover

## Origin
Generated 2026-11-27 from the Men's Basketball baseline by `tools/new-sport.mjs`.
The tests, labels (e.g. "3/4 Court Sprint", "Lane Agility") and norms are the BASELINE and
still need refining for Men’s Golf.

## Settings (src/sport.config.js)
- Sport id `mens_golf`, tables `mgolf_*`, photo bucket `mens-golf-photos`.
- Positions / event groups: GOLF (Golfer). Default for unknown: GOLF.
- Norms: PLACEHOLDER estimates (same for every group).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply `../supabase/shared/003_add_all_sports.sql`, then `supabase/schema.sql`.
Grant access: `select private.grant_sport('coach@…','mens_golf');`.
Connect the live site by adding `mens-golf` to `supabase/shared/connected-sports.txt`
(the deploy then uses the Hockey project's variables) and allowing
`https://bgsusc.github.io/bgsu-athletics/mens-golf/` in that project's Redirect URLs.
