---
id: SW-081423c676
sev: P2
lane: swarm
hours: 1-3
---

# JOB
BACKLOG G03 â€” prove `barsMatch` auto-flip base/quote for DAI quote-side + HEX `chartPair` pool (`tapePairs` hex row)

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
