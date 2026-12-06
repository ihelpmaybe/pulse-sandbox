---
id: DESK-NODE-hex
sev: P3
lane: desk
group: node
hours: 1-2
status: ready
phase: M0-protocol
priority: defer-until-D1
---

# JOB
Canvas node kind **hex** renders, persists, and meets desk contract (polite reads / clear-sign honesty / reality badges).

# WHAT THIS IS
Desk canvas HEX node — not the public HEX-watch Pages app; not hex-com clone.

# WHAT IT DOES
Add/remove/persist on the canvas; face shows honest demo vs live; no pretend Trezor; no mainnet try-it CTA.

# TOUCH
- `src/desk/nodeTypes.ts` (hex registration)
- matching hex `*Node.tsx` / panel under `src/` (grep `hex` node type — use the real file names you find)
- Do **not** touch `HEX-watch/` or `hex-com/` trees

# DONE WHEN
- [ ] Hex node add/remove survives reload/persist path used by other nodes
- [ ] Honesty: Lab HD ≠ Trezor; no fake burn CTA
- [ ] `npm run typecheck` green

# DIRECTION AFTER
Next `DESK-NODE-*` P1/P2 for portfolio/perch/bridge as needed — keep door vs deep rules from `lab/starters/README.md`.

# BANS
- No second wallet stack
- No Origin / mainnet nag
- No markets PulseHome/TapeBoard clone edits
