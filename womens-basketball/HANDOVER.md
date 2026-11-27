# Women’s Basketball handover

## Origin
Generated 2026-11-27 from the Men's Basketball baseline by `tools/new-sport.mjs`.
The tests, labels (e.g. "3/4 Court Sprint", "Lane Agility") and norms are the BASELINE and
still need refining for Women’s Basketball.

## Settings (src/sport.config.js)
- Sport id `womens_basketball`, tables `wbb_*`, photo bucket `womens-basketball-photos`.
- Positions / event groups: G (Guard), F (Forward), C (Center). Default for unknown: F.
- Norms: PLACEHOLDER estimates (per position).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply `../supabase/shared/003_add_all_sports.sql`, then `supabase/schema.sql`.
Grant access: `select private.grant_sport('coach@…','womens_basketball');`.
Connect the live site by adding `womens-basketball` to `supabase/shared/connected-sports.txt`
(the deploy then uses the Hockey project's variables) and allowing
`https://bgsusc.github.io/bgsu-athletics/womens-basketball/` in that project's Redirect URLs.
