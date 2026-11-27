# Men’s Soccer handover

## Origin
Generated 2026-11-27 from the Men's Basketball baseline by `tools/new-sport.mjs`.
Refined 2026-11-27 for the coaches' soccer tests: 10 Fly, 30m Sprint, CMJ Height (inches,
force plate), Vertical Jump (jump-and-reach), Broad Jump (inches; ft' in" accepted), Pull-Up
and Trap Bar Deadlift (estimated maxes, lbs). Norms are still PLACEHOLDER estimates
(10 Fly assumes a 10 m flying sprint) until the coaches set real ones.

Metric keys / columns: fly10 `fly_10`, sprint30 `sprint_30`, cmjHeight `cmj_height`,
vertJump `vert_jump`, broadJump `broad_jump`, pullUpMax `pull_up_max`, trapBarMax `trap_bar_max`.

## Settings (src/sport.config.js)
- Sport id `mens_soccer`, tables `msoc_*`, photo bucket `mens-soccer-photos`.
- Positions / event groups: GK (Goalkeeper), DEF (Defender), MID (Midfielder), FWD (Forward). Default for unknown: MID.
- Norms: PLACEHOLDER estimates per position (sport.config.js).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply `../supabase/shared/003_add_all_sports.sql`, then `supabase/schema.sql`.
The live project was created from the baseline and then updated with
`../supabase/shared/005_mens_soccer_tests.sql` (column renames).
Grant access: `select private.grant_sport('coach@…','mens_soccer');`.
Connect the live site by adding `mens-soccer` to `supabase/shared/connected-sports.txt`
(the deploy then uses the Hockey project's variables) and allowing
`https://bgsusc.github.io/bgsu-athletics/mens-soccer/` in that project's Redirect URLs.
