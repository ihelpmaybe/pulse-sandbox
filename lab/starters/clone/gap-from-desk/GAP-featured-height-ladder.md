---
id: GAP-featured-height-ladder
sev: P1
lane: gap
hours: 1-2
---

# JOB
Featured tape chart height is responsive — not hardcoded ~380px on phone after the B-seat mobile pass.

# DONE WHEN
- At 390px width, featured chart height is clearly shorter than desktop (no giant empty chart eating the fold).
- Desktop featured still feels ≥ ~360px.
- `npm run typecheck` green.

# TOUCH
- `src/ui/TapeBoard.tsx` (TapeChart `height={featured ? 380 : 72}`)
- `src/styles/pulse-home.css` / `src/styles/tape.css` if CSS vars help

# BANS
- Don’t invent a new chart library
- No IDE browser babysitting — use layout script / curl / typecheck
