---
id: DESK-CS-stake-hex-start
sev: P0
lane: desk
group: clearsign
hours: 1-3
status: empty
---

# JOB
Clear-sign face for **stake-hex-start**: spender, chain, amounts, middle address, honest router/version labels.

# DONE WHEN
- Sign preview shows all material fields
- Lab walk would fail if label lies
- typecheck green

# TOUCH
- src/ui/ClearSignTxSummary.tsx
- relevant panel + chain/actions

# NOTES
(empty)

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
