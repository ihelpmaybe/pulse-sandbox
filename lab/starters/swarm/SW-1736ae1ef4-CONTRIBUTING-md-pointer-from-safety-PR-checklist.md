---
id: SW-1736ae1ef4
sev: P2
lane: swarm
hours: 1-3
---

# JOB
`CONTRIBUTING.md`: pointer from safety PR checklist to `lab/DEFENSE.md` + `lab/HARDWARE-HONEST.md`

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
