---
id: SW-af981b1afa
sev: P2
lane: swarm
hours: 1-3
---

# JOB
Walk **spot-audit** â€” sample N contract reads vs live RPC; pass/warn/fail badge before â€œtrusted walkâ€ label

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
