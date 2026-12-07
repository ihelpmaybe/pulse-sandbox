# SW-0726ab3367 — takeBlankStart audit (parked)

`takeBlankStart` + `BLANK_START_KEY` (`pulse-sandbox-blank-start-v3`) one-time clears `pulse-sandbox-desk` on first hydrate, then return visits keep saved maps. Novice empty-desk corridor is manual **Ensure core** / **Seed starter** (`ensureStarterDesk`), not auto on blank migrate — matches `lab/walks/fixer-queue.json` note (2026-12-01).

Proof: `npm run smoke:desk-blank-start` (localStorage mock + hydrate wiring).