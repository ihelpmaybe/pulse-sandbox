---
id: DESK-MOD-pulse-perch-honesty
sev: P1
lane: desk
group: module
hours: 1-2
status: shipped
---

# JOB
Identify Perch as a companion app and show which address the link will pass.

# DONE WHEN
- The card says Perch opens in a new tab.
- The optional address is labeled Desk address. The card shows no balance, quote, wallet connection, or signing action.

# TOUCH
- `src/PerchNode.tsx`

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
