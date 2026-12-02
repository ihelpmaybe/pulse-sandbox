---
id: DESK-CHROME-polite-rpc
sev: P0
lane: desk
group: chrome
hours: 2
status: empty
---

# JOB
All desk eth_calls ride polite layer (budget, backoff, no stampede).

# DONE WHEN
- No unbounded Promise.all fan-out on public RPC
- typecheck green

# TOUCH
- src/lib/polite.ts
- callers

# NOTES
(empty)

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
