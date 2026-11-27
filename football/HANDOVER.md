# Football handover

## Origin
Generated 2026-11-27 from the Men's Basketball baseline by `tools/new-sport.mjs`.
The tests, labels (e.g. "3/4 Court Sprint", "Lane Agility") and norms are the BASELINE and
still need refining for Football.

## Settings (src/sport.config.js)
- Sport id `football`, tables `fb_*`, photo bucket `football-photos`.
- Positions / event groups: QB (Quarterback), RB (Running Back), WR (Wide Receiver), TE (Tight End), OL (Offensive Line), DL (Defensive Line), LB (Linebacker), DB (Defensive Back), SP (Specialist). Default for unknown: LB.
- Norms: PLACEHOLDER estimates (same for every group).

## Database (shared Supabase project "BGSU Hockey Dashboard")
Apply `../supabase/shared/003_add_all_sports.sql`, then `supabase/schema.sql`.
Grant access: `select private.grant_sport('coach@…','football');`.
Connect the live site by adding `football` to `supabase/shared/connected-sports.txt`
(the deploy then uses the Hockey project's variables) and allowing
`https://bgsusc.github.io/bgsu-athletics/football/` in that project's Redirect URLs.
