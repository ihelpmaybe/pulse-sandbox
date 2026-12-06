---
id: GAP-pls-scale-join
sev: P1
lane: gap
hours: 2
---

# JOB
USD via PLS scale (quoteInUsd) does not blank honest series when join window is tight; document or fix the 3600s drop.

# DONE WHEN
- USD/PLS switch still paints bars on liquid coins
- typecheck green

# TOUCH
- src/lib/tapeFeed.ts quoteInUsd

# BANS
- No second app / fake PLSX burns / Lab HD as Trezor / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
