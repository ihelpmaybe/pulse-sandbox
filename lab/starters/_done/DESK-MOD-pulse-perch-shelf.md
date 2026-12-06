---
id: DESK-MOD-pulse-perch-shelf
sev: P1
lane: desk
group: module
hours: 1-2
status: shipped
---

# JOB
Make the Pulse Perch companion discoverable in the wallet reference group.

# DONE WHEN
- The pulse-perch row appears under wallet / reference and describes opening Perch with the selected desk address.
- The row is unlocked, has canSign set to false, and creates the Perch door card.

# TOUCH
- `src/modules/registryShelf.ts`

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
