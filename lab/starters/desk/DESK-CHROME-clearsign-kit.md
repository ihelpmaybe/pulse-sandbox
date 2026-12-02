---
id: DESK-CHROME-clearsign-kit
sev: P0
lane: desk
group: chrome
hours: 3
status: empty
---

# JOB
Clear-sign kit is the only write path; summary shows chain/spender/amounts/middle addr.

# DONE WHEN
- Grep: no bypass sendTx outside kit
- summary always shown

# TOUCH
- src/ui/ClearSignTxSummary.tsx
- chain/actions

# NOTES
(empty)

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
