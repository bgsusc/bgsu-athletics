# Women’s Cross Country handover

## Origin
Generated 2026-11-27 from the Men's Basketball baseline by `tools/new-sport.mjs`.
The tests, labels (e.g. "3/4 Court Sprint", "Lane Agility") and norms are the BASELINE and
still need refining for Women’s Cross Country.

## Settings (src/sport.config.js)
- Sport id `womens_cross_country`, tables `wxc_*`, photo bucket `womens-cross-country-photos`.
- Positions / event groups: MID (Middle Distance), DIST (Distance). Default for unknown: DIST.
- Norms: PLACEHOLDER estimates (same for every group).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply `../supabase/shared/003_add_all_sports.sql`, then `supabase/schema.sql`.
Grant access: `select private.grant_sport('coach@…','womens_cross_country');`.
Connect the live site by adding `womens-cross-country` to `supabase/shared/connected-sports.txt`
(the deploy then uses the Hockey project's variables) and allowing
`https://bgsusc.github.io/bgsu-athletics/womens-cross-country/` in that project's Redirect URLs.
