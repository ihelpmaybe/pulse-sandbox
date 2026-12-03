---
id: DESK-CHROME-strip
sev: P1
lane: desk
group: chrome
hours: 1-2
status: empty
---

# JOB
Desk strip cues (gas/fee/stamp) readable and non-lying.

# DONE WHEN
- Strip matches armed chain

# TOUCH
- src/desk/DeskStrip.tsx
- GasStrip.tsx

# NOTES
(empty)

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
