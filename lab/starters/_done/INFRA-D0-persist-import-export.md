---
id: INFRA-D0-persist-import-export
sev: P0
burn_order: 2
lane: desk
phase: D0
group: infra
hours: 2-4
status: ready
---

# JOB
Desk persist + export/import is solid — users can save a layout and reload it without magic.

# WHAT THIS IS
Canvas/module layout persistence (`deskPersist` / export-import tidy).

# WHAT IT DOES
Export a pack/file; import restores nodes without auto-sign. Clear failure if schema unknown.

# TOUCH
- `src/desk/deskPersist.ts` (+ related export/import UI if present — grep `export`/`import` desk)

# DONE WHEN
- [ ] Export produces a file/JSON the import path accepts
- [ ] Import rejects unknown dangerous kinds or labels them (no silent trust)
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D0-rpc-polite-corner` — RPC corner + polite layer honesty.

# BANS
- No auto-execute on import
- No Origin / silent SW
