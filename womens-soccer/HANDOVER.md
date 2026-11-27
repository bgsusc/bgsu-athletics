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
