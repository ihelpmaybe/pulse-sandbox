---
id: DESK-CHROME-multicall
sev: P1
lane: desk
group: chrome
hours: 2
status: empty
---

# JOB
Common multi-read desk paths use multicall/batch.

# DONE WHEN
- Fewer serial eth_calls on watch/bag faces

# TOUCH
- src/lib
- src/chain

# NOTES
(empty)

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
