# BGSU Athletics Portal

A small Vite + vanilla JS landing page that lists the independent sport dashboards (Hockey, Volleyball, Baseball, Men's Basketball) and links to them. Each sport remains its own app (`hockey/`, `volleyball/`, `baseball/`) with its own dependencies, tests, build and Supabase sign-in. The portal contains no authentication and no athlete data: choosing a card only navigates to `<sport>/`, where that sport's login screen applies.

## Run locally (one command, one port)

```powershell
npm.cmd run install:all   # root + every sport (npm ci)
npm.cmd run dev           # http://127.0.0.1:5170/  (PORT=... to change)
```

The dev tool mounts each sport's own Vite dev server at `/hockey/` and `/volleyball/` and the portal at `/`. Sport-specific `.env.local` files (Supabase URL/anon key) are read from each sport folder as usual.

## Build and preview for deployment

```powershell
npm.cmd run build         # dist/ (portal) + dist/hockey/ + dist/volleyball/
npm.cmd run preview       # serves dist/ at http://127.0.0.1:5171/
```

`dist/` is a static site; host it at any path. All asset URLs are relative (`base: './'`), so no ports or hostnames are hardcoded. Each sport still builds alone with `npm run build` inside its folder.

## How navigation works

Cards are plain links with registry-relative paths (`hockey/`), so direct URLs, refresh and back/forward are ordinary browser behavior. On load the portal fetches each enabled sport's path and shows the card only if an HTML application (not the portal itself) answers there; otherwise the card is hidden and a console warning names the sport.

## Add a sport

1. Add an entry to `SPORTS` in `tools/new-sport.mjs` (name, folder, table prefix, positions or
   event groups with common spellings, baseline norms), then run `npm run new-sport -- <id>`.
   It copies the Men's Basketball baseline into `<folder>/` with its own `src/sport.config.js`,
   labels and `supabase/schema.sql`.
2. Add a card to `src/sports.js` (`id` = folder, `path: '<folder>/'`). Dev, build, install,
   tests and the deploy workflow pick it up from there.
3. Database (shared Hockey project): allow the sport id in `private.sport_access`, apply the
   sport's `supabase/schema.sql`, then list the folder in `supabase/shared/connected-sports.txt`.

## Tests

```powershell
npm.cmd test               # registry, filtering, synthetic third sport, missing paths
npm.cmd run build
npm.cmd run test:browser   # needs Chrome (BGSU_BROWSER to override); runs against dist/ and the dev server
npm.cmd run test:all       # everything plus both sport suites
```

## Program Planner (`planner/`)

A whiteboard for laying out a mesocycle before entering it in TeamBuildr: exercises down the side, weeks across the top. **Quick plan** is a bare grid of sets, reps and %; the **Board** (shorthand, `5x5 @75`) and **Entry sheet** show the plan in full, **Speed & agility** and **Conditioning** lay out drills and modalities the same way with weekly volume, and the **TeamBuildr** page writes each week for copying into TeamBuildr. It shows volume load, average intensity and week-to-week change, and includes 5/3/1, APRE, Dan Baker, Mladen Jovanović, Juggernaut and general presets. Registered under `tools` in `src/sports.js`. No sign-in and no database: plans stay in the coach's browser, with Export/Import files for backup. See `planner/HANDOVER.md`.

## Production configuration still required

- Per-sport Supabase URL and anon key (build-time `VITE_SUPABASE_*` in each sport's environment). None is committed.
- Host `dist/` and confirm Supabase auth redirect/allowed-origin settings for the final URL.
- Optional future SSO: the portal is independent of auth; an SSO gate can wrap `startPortal` in `src/main.js` without changing the cards.

## Sports Home and Demo Mode

Each sport shows a **Sports Home** link (login screen and dashboard) that is a plain relative link (`../`), so it returns to the portal in local dev (`/hockey/` -> `/`) and when the site is hosted under any sub-directory, with no hostnames in code.

Each sport also has an **Explore Demo** button on its login screen that opens the full dashboard from synthetic, in-memory data (URL fragment `#demo`). Demo Mode needs no credentials or network, creates no Supabase client, and is separate from Coach Login. See `hockey/HANDOVER.md` / `volleyball/HANDOVER.md` ("Demo Mode") for details and for how a new sport adds its own demo fixtures.

## GitHub Pages deployment

- **Site:** https://bgsusc.github.io/bgsu-athletics/ (Hockey `/hockey/`, Volleyball `/volleyball/`, Baseball `/baseball/`, Men's Basketball `/mens-basketball/`; Demo: append `#demo`)
- **Repo:** https://github.com/bgsusc/bgsu-athletics, deploys from the `main` branch via `.github/workflows/deploy-pages.yml` (Settings > Pages > Source: GitHub Actions).
- **Publish an update:** commit, then `git push origin main`. The workflow installs from lockfiles, runs unit tests, builds the portal and both sports, runs `tests/pages-check.js` (serves `dist/` under `/bgsu-athletics/` and drives all 23 features in Demo Mode), then deploys. It can also be run manually from the Actions tab.
- **Local:** `npm run install:all`, `npm run dev`, `npm run build`, `npm run preview`, `node tests/pages-check.js` (needs Chrome; `BGSU_BROWSER` overrides the path). All asset URLs are relative (`base: './'`), so no base-path config is needed.
- **Supabase (optional; without it the site is demo-only):** add repository **variables** (Settings > Secrets and variables > Actions > Variables) `HOCKEY_SUPABASE_URL`, `HOCKEY_SUPABASE_ANON_KEY`, `VOLLEYBALL_SUPABASE_URL`, `VOLLEYBALL_SUPABASE_ANON_KEY`, and optionally `BASEBALL_SUPABASE_URL`, `BASEBALL_SUPABASE_ANON_KEY` (Baseball shares the Hockey Supabase project, so these are Hockey's values; see `baseball/HANDOVER.md`). The workflow writes them to each sport's own `.env.production`. These are public browser values; never use a service-role key. Hockey's `VITE_HOCKEY_NICKNAME_ALIASES` / `VITE_HOCKEY_FORMER_PLAYERS` contain athlete names and are intentionally not set in CI.
- **Auth redirects (per Supabase project, Auth > URL Configuration):** Hockey: add `https://bgsusc.github.io/bgsu-athletics/hockey/`; Volleyball: add `https://bgsusc.github.io/bgsu-athletics/volleyball/`; set Site URL to the matching one. Live login on the hosted site has not been verified.
- **Troubleshooting:** open the failed run in the Actions tab; the failing step names the cause (tests, build output, browser check). Blank page: check the Network tab for 404s on assets.
- **Roll back:** `git revert <bad-commit>` and push (never force-push), or re-run an earlier successful workflow run from the Actions tab.

## Navigation behavior (deliberately unchanged)

Switching sidebar features does not change the URL. Refresh keeps Demo Mode (`#demo`) but returns to the dashboard; Back/Forward move between pages and between the demo and non-demo views, with no broken states (checked in a real browser). URL-based feature routing was evaluated and **not** added: the fragment is already used by Demo Mode and by Supabase's password-recovery/auth redirects (`#access_token=...`), so fragment routing would collide with both; a query-string router would touch the shared layout, the demo reload logic and the login flow in both independent apps. That is a routing rewrite, not a small isolated change. If it is wanted later, add `?feature=<id>` handling in each sport's `layout/layout.js` (`start` and `navigate`) and keep `#demo` exactly as is.

## Data rules worth knowing

- **Invalid test dates:** a session whose `test_date` is missing, malformed or impossible (e.g. `2026-13-45`) is skipped when sessions load, with a console warning and an on-screen notice. It is never repaired or guessed. `isValidTestDate` in each sport's `services/scoring/outliers.js` is the single definition; outlier checks ignore a malformed reference date instead of throwing (the hard range check still applies).
- **Demo names have no digits on purpose:** the identity normalisation strips digits, so numbered names would be merged into one athlete.
