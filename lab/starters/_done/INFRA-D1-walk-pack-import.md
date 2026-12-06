---
id: INFRA-D1-walk-pack-import
sev: P0
burn_order: 14
lane: desk
phase: D1
group: infra
hours: 3-6
status: ready
---

# JOB
Users can **import a walk pack** (JSON route of desk steps) into the desk without hand-wiring each hop.

# WHAT THIS IS
D1 rail for shareable / user-built flows — reuse existing walk-pack schema + smoke, not a new engine.

# WHAT IT DOES
Import allowlisted walk-pack JSON → validate kinds → land as runnable/editable walk on the desk. Reject unknown kinds honestly (malicious fixture pattern).

# TOUCH
- Existing walk pack parse/allowlist (`lab/walks/`, `route-walk`, `scripts/smoke-walk-pack.mjs`)
- Thin import UI or desk action wired to that parser
- Persist imported pack with desk state if persist D0 already shipped

# DONE WHEN
- [ ] Golden CEX (or existing) fixture imports cleanly
- [ ] Malicious/unknown `kind` rejected with clear copy
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D1-module-audit-face` — one-click honesty report on community/user modules.

# BANS
- No arbitrary remote code from URL
- Don’t invent a second walk runtime
- No protocol door flood as “content” for this ticket
