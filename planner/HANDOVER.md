# Program Planner handover

Whiteboard for planning a mesocycle before entering it in TeamBuildr. Independent Vite app, no
runtime dependencies, no Supabase, no sign-in, no athlete data (maxes are example lifts, not people).

## Files
- `src/parse.js`: shorthand to set groups and back. Unreadable text is an error, never a guess.
- `src/metrics.js`: weights, volume load, relative volume, average intensity, week comparison.
- `src/progress.js`: "Fill" (weekly steps, deloads).
- `src/presets.js`: loading schemes and training-day splits. Cells are ordinary shorthand.
- `src/store.js`: plan model, repair of imported files, localStorage, applying presets.
- `src/exercises.js`: exercise library in sections (add names there), search words, and which max each uses.
  Coaches' own exercises are saved in their browser (`bgsu-planner:exercises`), not in this file.
- `src/teambuildr.js`: a week written for TeamBuildr's Build screen, and its CSV.
- `src/quick.js`: Quick plan lines (sets, reps, %) to and from shorthand.
- `src/drills.js`: speed drills and conditioning modalities by goal (add names there). Coaches' own are saved in
  their browser (`bgsu-planner:drills`).
- `src/running.js`: Speed & agility and Conditioning rows: reading boxes, weekly volume, progressing weeks.
- `src/progressions.js`: ready-made speed and conditioning progressions. `src/run-view.js`: both pages.
- `src/sheet.js`: entry sheet and CSV (percentages converted to true 1RM).
- `src/main.js`, `src/styles.css`: interface.

## Decisions
- A cell stores only its text; every number is recalculated from it.
- A bare number after `@` is a percentage up to 120, otherwise a weight.
- Rep ranges count at the midpoint, AMRAP sets at the written number, per-side work twice.
- A deload is compared with the week before it. The week after a deload is compared with the last
  loading week, so the rebound is not flagged as a jump.
- Sets without a weight are counted as "not in volume", not as zero.
- `%6RM` style loads and RPE estimates use an approximate rep-max table (`RM` in `metrics.js`).
- Saving: localStorage, one key per plan (`bgsu-planner:plan:<id>`). Sharing between coaches or
  devices would need a Supabase table, which is an owner decision.

- A new plan starts with one main lift on each of four days and no sets. A template's accessory rows (such as BBB) are
  always shown; "Main lift only" folds one day on screen and changes nothing in the plan.
- Days are numbered everywhere (`dayTitle` in `sheet.js`); a day with its own name reads "Day 2: Upper".
- Quick plan is the first page: a plain grid of sets, reps and % per week, no totals. It edits the same cells
  as the board. Half-typed or unreadable entries are kept and flagged, not counted.
- Quick plan's scheme menu fills a page that has exercise names but no sets; otherwise it opens the scheme as
  a new plan. Each exercise's ⋯ menu has its own schemes too (without the whole-week presets).
- The board's Plan menu lists saved plans, then every preset. Picking a preset opens it as a new plan on 4 days
  (New plan offers other splits). If nothing in it was changed, the next preset picked replaces it.
- Entry sheet: four weeks side by side by default (equal sets grouped), or one week set by set.

- TeamBuildr page: TeamBuildr's published pages say Build takes comma-separated reps, ranges and `5+`, `A` for
  as many as possible, and custom % of a tracked 1RM (checked December 2026 from search results; its site was not
  reachable, and nothing was tried in a TeamBuildr account). No documented import of a whole program from a
  file was found, so the page is copy and paste, box by box.

- Speed & agility and Conditioning use the plan's own weeks but their own days (`plan.run.speed`, `plan.run.cond`).
  Each week holds sets, reps, distance/time, intensity and rest as typed. Plans saved before December 2026 have no
  `run`; loading adds an empty page. Adding, deleting or duplicating a week changes lifts and runs together.
- Speed volume: distance by goal, distance at 95% or faster, distance-weighted intensity (technique drills left out)
  and jump contacts (throws left out). Build-up distance counts. Conditioning volume: work time, distance, time with
  rest. Rows whose time is unknown are counted in "Rows not in total time", never guessed.
- `% MAS` turns time into distance only when a team MAS (m/s) is entered.
- `fit()` in `main.js` sizes the week grid to the screen: it ends above the bottom edge, and long plans show only
  whole weeks (swipe for the rest).
- Adding a progression never replaces what is planned; it adds weeks if the plan is shorter.

## Speed and conditioning sources
- BGSU staff 2022 summer speed (weeks 1-12, main drills only) and conditioning (phases 1-3), and the staff speed and
  agility presentation.
- Mladen Jovanovic, *HIIT Manual*; Joel Jamieson, *Ultimate MMA Conditioning*; James Smith, *Applied Sprint Training*.
  Mladen's and Smith's weeks are theirs. Jamieson gives ranges, so except for explosive repeats the weekly steps are
  ours inside his ranges, and the page says so. "General examples" are ours. Same copyright rule as below: numbers
  and our own descriptions only.

## Presets
- 5/3/1 (main sets, BBB, FSL, SSL, BBS, deload) and APRE 3/6/10 (sets and adjustment table) were
  checked against published descriptions (secondary sources) in December 2026.
- Dan Baker presets are his 2007 cycle variants and 2013 in-season waves, transcribed from Tables 5.23
  and 5.24 of Mladen Jovanovic, *Strength Training Manual* Vol. 2 (2019), which reprints them with
  Baker's permission.
- Mladen Jovanovic presets are one example of most of his set and rep methods, from Tables 5.36-5.55 of the
  same book, using the "Perc Drop" percentages (he also gives slightly different "RIR Inc" ones).
  The book is copyrighted: only set, rep and percentage numbers are used, with our own descriptions.
  Never add the PDF or its text to this public repo.
- Juggernaut presets come from the staff e-books: the four waves from the "Juggernaut Method: Wave Cycling"
  chart (its unload weeks, which it marks optional); Cowboy Method squat and bench from Chad Wesley Smith's
  e-book (its deadlift and conditioning work is left out); Smolov Jr., pause squats and dead squats from the
  *Juggernaut Squat Manual* (dead squat week 2 is printed as "67.%" and entered as 67.5%). The chart does not
  say what its percentages are of; they are entered as training max, which is how the method is usually run.
  Same copyright rule as above.
- A preset whose rows have `day` and `exercise` is a whole training week: it brings its own days and is
  offered only under New plan.
- General presets (3:1, 3/2/1 waves, triphasic-style, in-season) are planning values.

## Tests
`npm test --prefix planner` (parsing, math, presets, import repair) and, after `npm run build`,
`node tests/planner-check.js` from the repo root (real browser, whole workflow). Both run in CI.
