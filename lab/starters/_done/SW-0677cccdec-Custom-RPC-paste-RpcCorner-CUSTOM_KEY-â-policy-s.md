---
id: SW-0677cccdec
sev: P2
lane: swarm
hours: 1-3
---

# JOB
Custom RPC paste (`RpcCorner` `CUSTOM_KEY`) â€” policy still `rpcProxyAllowed` + https rule for non-LAN

# DONE WHEN
- Smallest shippable slice lands in real source (not a new essay).
- `npm run typecheck` green.
- Behavior matches the job line; no pretend hardware / fake burns / mainnet nag.

# TOUCH
- Infer from the job line (prefer existing `src/` / `scripts/` / `lab/` paths named there).
- If the line names a file, start there.

# BANS
- No second desk or parallel wallet stack
- Lab HD ≠ Trezor / hardware
- No Origin; no secrets in commits
- One starter per turn — then move this file to `lab/starters/_done/`
