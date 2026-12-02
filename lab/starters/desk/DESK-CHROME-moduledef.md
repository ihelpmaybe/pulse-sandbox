---
id: DESK-CHROME-moduledef
sev: P0
lane: desk
group: chrome
hours: 2
status: empty
---

# JOB
Every ModuleDef declares id/kind/label/canSign/reality path; no silent undefined faces.

# DONE WHEN
- Types enforce contract
- registry rows complete

# TOUCH
- src/modules/registryTypes.ts
- registryShelf*.ts

# NOTES
(empty)

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
