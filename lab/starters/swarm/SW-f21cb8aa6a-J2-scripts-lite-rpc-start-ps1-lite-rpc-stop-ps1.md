---
id: SW-f21cb8aa6a
sev: P2
lane: swarm
hours: 1-3
---

# JOB
**J2**: `scripts/lite-rpc-start.ps1` / `lite-rpc-stop.ps1` / `lite-rpc-health.ps1` wrapping compose â€” mirror `lab-fork-swap.ps1` pattern; desk never auto-starts (law in `lite-rpc.ts` L15)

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
