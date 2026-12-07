---
id: SW-0ec5543906
sev: P2
lane: swarm
hours: 1-3
---

# JOB
**J2**: Resolve **:8545 collision** â€” Anvil lab vs Lite mini on same socket (`rpc-endpoints.ts` L31â€“33, L70); document mutual exclusion or separate default port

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
