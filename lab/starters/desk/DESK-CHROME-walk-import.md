---
id: DESK-CHROME-walk-import
sev: P1
lane: desk
group: chrome
hours: 2
status: empty
---

# JOB
Walk pack import view-only — list steps, never auto-broadcast.

# DONE WHEN
- Import shows steps
- no sendTx

# TOUCH
- src/modules/walkPack.ts
- WalkPackPoster

# NOTES
(empty)

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
