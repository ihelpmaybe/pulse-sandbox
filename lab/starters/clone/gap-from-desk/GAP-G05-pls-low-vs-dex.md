---
id: GAP-G05-pls-low-vs-dex
sev: P1
lane: gap
hours: 1-2
---

# JOB
Close clone backlog **G05**: featured PLS ATL/Low $ matches DexScreener UI within a documented tolerance after cool-down (no wrong scale).

# DONE WHEN
- Side-by-side note or scripted compare under `lab/clone/` (DexScreener vs our Low)
- Tolerance written in the note (e.g. &lt; 1% or known Gecko/Dex convention delta)
- Check off G05 in `lab/clone/BACKLOG.md`
- `npm run typecheck` green if code touched

# TOUCH
- `src/lib/tapeFeed.ts` / `src/ui/TapeBoard.tsx` / `src/ui/TapeChart.tsx` as needed
- `lab/clone/BACKLOG.md` G05 row

# BANS
- No TradingView SaaS embed
- No fake burn totals
- Move this file to `lab/starters/_done/` when shipped
