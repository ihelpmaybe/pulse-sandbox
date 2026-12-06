---
id: GAP-mod-pulse-perch-face
sev: P1
lane: gap
hours: 2
priority: A
from_audit: DESK-MOD-pulse-perch-* rubber-stamped into _done e8035b8
---

# JOB
`pulse-perch` either gets a real in-desk face, or its done bars honestly say companion-door (open Perch tab) — not “panel + primary actions.”

# DONE WHEN
- Pick one and ship it:
  - **Deep:** desk shows status / address context / guarded next step beyond a single Open link, still typecheck green; **or**
  - **Honest door:** rewrite/reopen acceptance so face+honesty+shelf match “opens Perch with desk address · no fake bag” and move mismatched `_done` tickets out until that text matches the node.
- `npm run typecheck` green.

# TOUCH
- `src/PerchNode.tsx`
- `lab/starters/_done/DESK-MOD-pulse-perch-*.md` (reopen or leave after rewrite)
- shelf row `pulse-perch` in `src/modules/registryShelf*.ts` if labels/reality must change

# BANS
- No second wallet stack / fake Trezor
- Don’t invent a parallel Perch app inside Sandbox
- No Origin / mainnet nag
