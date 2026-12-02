---
id: SW-8d51b2e295
sev: P2
lane: swarm
hours: 1-3
---

# JOB
`TestMarketPanel`: wrong-chain gate + **Use Pulse testnet** arms chainId 943 (`PULSE_TEST_CHAIN_ID`)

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
