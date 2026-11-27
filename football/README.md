# BGSU Football — S&C Performance Analytics

Independent Vite / vanilla-JS app generated from the Men's Basketball baseline
(`tools/new-sport.mjs`). It shares no code with any other sport at runtime.

- **Baseline tests:** weekly VALD force plate jumps (Force Plate + Readiness Hub), approach jump,
  standing vertical, sprint, agility, mile run, front squat, bench press. Refine for this sport.
- **Positions / event groups:** QB (Quarterback), RB (Running Back), WR (Wide Receiver), TE (Tight End), OL (Offensive Line), DL (Defensive Line), LB (Linebacker), DB (Defensive Back), SP (Specialist).
- Sport settings live in `src/sport.config.js`.

```bash
npm ci && npm run dev     # add #demo for synthetic Demo Mode
npm test                  # unit tests (synthetic data)
BGSU_BROWSER=/path/to/chrome npm run test:demo
```
