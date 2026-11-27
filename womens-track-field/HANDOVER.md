# Women’s Track & Field handover

## Origin
Generated 2026-11-27 from the Men's Basketball baseline by `tools/new-sport.mjs`.
The tests, labels (e.g. "3/4 Court Sprint", "Lane Agility") and norms are the BASELINE and
still need refining for Women’s Track & Field.

## Settings (src/sport.config.js)
- Sport id `womens_track_field`, tables `wtf_*`, photo bucket `womens-track-field-photos`.
- Positions / event groups: SPR (Sprints and Hurdles), DIST (Distance), JUMP (Jumps), THROW (Throws), MULTI (Multi-Events). Default for unknown: SPR.
- Norms: PLACEHOLDER estimates (same for every group).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply `../supabase/shared/003_add_all_sports.sql`, then `supabase/schema.sql`.
Grant access: `select private.grant_sport('coach@…','womens_track_field');`.
Connect the live site by adding `womens-track-field` to `supabase/shared/connected-sports.txt`
(the deploy then uses the Hockey project's variables) and allowing
`https://bgsusc.github.io/bgsu-athletics/womens-track-field/` in that project's Redirect URLs.
