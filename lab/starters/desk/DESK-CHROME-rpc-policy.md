---
id: DESK-CHROME-rpc-policy
sev: P0
lane: desk
group: chrome
hours: 1-2
status: empty
---

# JOB
RPC URL policy: https-only public, LAN rules, blocked metadata hosts.

# DONE WHEN
- Bad URL rejected with honest message

# TOUCH
- src/lib/rpcUrlPolicy.ts
- proxy

# NOTES
(empty)

# BANS
- No second desk / parallel wallet stack
- Lab HD ≠ Trezor/hardware
- No fake burns / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
