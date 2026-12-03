---
id: TAPE-J01-universe-optional
sev: P3
lane: tape
hours: 8+
---

# JOB
Optional stretch **J01**: fuller coin universe from DexScreener PulseChain trending (cap + search). Not required for clone “first-pass done.”

# DONE WHEN
- Search/cap UX exists OR ticket killed with reason in BACKLOG
- Does not break liquid board defaults
- typecheck green

# TOUCH
- `src/modules/tapePairs.ts` / TapeBoard search
- `lab/clone/BACKLOG.md` J01

# BANS
- Don’t replace liquid official set with spam trending
- Move to `_done/` when shipped or explicitly killed
