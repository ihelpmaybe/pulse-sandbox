---
id: GAP-gecko-token-side
sev: P1
lane: gap
hours: 2
---

# JOB
Gecko OHLC token query matches pool side for every tape pair — never silently chart the wrong leg.

# DONE WHEN
- Featured PLS low within tolerance of DexScreener after cool-down
- typecheck green

# TOUCH
- src/lib/tapeFeed.ts
- src/modules/tapePairs.ts

# BANS
- No second app / fake PLSX burns / Lab HD as Trezor / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
