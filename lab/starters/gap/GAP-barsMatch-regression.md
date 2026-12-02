---
id: GAP-barsMatch-regression
sev: P1
lane: gap
hours: 1
---

# JOB
barsMatch / gecko prefer path still rejects fake close-only series; small smoke so ATL truth does not regress.

# DONE WHEN
- Fake fixture rejected; real-like accepted
- typecheck or script smoke green

# TOUCH
- src/lib/tapeFeed.ts

# BANS
- No second app / fake PLSX burns / Lab HD as Trezor / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
