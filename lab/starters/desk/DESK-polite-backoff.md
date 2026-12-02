---
id: DESK-polite-backoff
sev: P1
lane: desk
hours: 2
---

# JOB
Polite RPC: backoff + single-flight so public endpoints are not stampeded.

# DONE WHEN
- Burst load backs off
- typecheck green

# TOUCH
- src/lib/polite.ts and callers

# BANS
- No second app / fake PLSX burns / Lab HD as Trezor / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
