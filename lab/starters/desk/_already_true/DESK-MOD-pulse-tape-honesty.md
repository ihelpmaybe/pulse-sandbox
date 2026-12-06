---
id: DESK-MOD-pulse-tape-honesty
sev: P3
lane: desk
group: module
hours: 1-2
status: ready
phase: M0-surface
priority: defer-until-D1
---

# JOB
Honesty pass for the **desk Tape module** — door vs live, fee story vs live, Lab HD ≠ Trezor, no mainnet nag CTA.

# WHAT THIS IS
In-desk Tape shelf/panel chrome — **not** the pulsechain.com markets face and **not** `lab/starters/clone/**`.

# WHAT IT DOES
Audit copy/badges so demo/live/door packing never lies; strip any “try a tiny swap” homework.

# TOUCH
- Desk Tape module/panel files under `src/modules/` / `src/ui/` that the shelf opens for Tape (**grep** `tape` module id — use those paths)
- FeeFaceBadge / DoorPackOnlyHint if used by that panel

# DONE WHEN
- [ ] No fake quotes / no Trezor-labeled HD
- [ ] Door vs deep honesty matches `lab/starters/README.md`
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`DESK-MOD-pulse-tape-face` only if panel still missing primary actions — else next chrome/node P0/P1.

# BANS
- **Hard:** do not edit `src/ui/PulseHome.tsx`, `TapeBoard.tsx`, `TapeChart.tsx`, `pulse-home.css`, `tape.css`, `tapeFeed.ts` for this starter — those are other-AI / markets contamination (`lab/clone/DESK-SEAT-CONTAMINATION.md`)
- No Origin / silent SW
