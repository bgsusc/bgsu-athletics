# Women’s Cross Country application instructions

- Read HANDOVER.md before editing. Women’s Cross Country is independent: never import from another sport's folder.
- Sport settings (positions, norms, demo roster, table prefix) live in src/sport.config.js.
- Never commit .env files, Supabase keys, athlete names, photos or data. Tests use synthetic data only.
- If you add or rename an athlete field, update supabase/schema.sql too; tests/schema.test.js enforces it.
- Required checks from womens-cross-country/: npm test; npm run build; BGSU_BROWSER=<chrome> npm run test:demo.
