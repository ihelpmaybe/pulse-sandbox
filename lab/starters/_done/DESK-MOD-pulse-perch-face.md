---
id: DESK-MOD-pulse-perch-face
sev: P1
lane: desk
group: module
hours: 2-4
status: shipped
---

# JOB
Open the Perch companion from its desk card.

# DONE WHEN
- Adding Pulse Perch from the shelf shows an Open Perch link that opens a new tab.
- Selecting a desk address shows that address on the card and includes it in the link. Clearing the selection restores the base URL.

# TOUCH
- `src/PerchNode.tsx`

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
