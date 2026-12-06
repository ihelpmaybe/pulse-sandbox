---
id: DESK-CHROME-update-chip
sev: P0
burn_order: 9
lane: desk
group: chrome
hours: 0.5
status: ready
phase: D0
---

# JOB
Update chip is optional only — user clicks Reload or Later; never silent auto-reload.

# WHAT THIS IS
Desk SW update remind (`DeskUpdateChip` + `registerSw`).

# WHAT IT DOES
When a waiting worker exists, show Update available → Reload (apply) or Later (dismiss). Nothing swaps under the user.

# TOUCH
- `src/ui/DeskUpdateChip.tsx`
- `src/registerSw.ts` (read: confirm no `skipWaiting` on install / no forced reload except Reload click)

# DONE WHEN
- [ ] Chip offers Reload + Later (or equivalent); no auto `location.reload` without click
- [ ] `registerSw` has no install-time `skipWaiting` / autoUpdate registerType
- [ ] `npm run typecheck` green
- [ ] If already true: NOTES proof line → `_done/`

# DIRECTION AFTER
`DESK-CHROME-blank-nodes` — blank node ids stay honest blanks.

# BANS
- No silent SW takeover
- No Origin
- No clone/markets PulseHome edits
