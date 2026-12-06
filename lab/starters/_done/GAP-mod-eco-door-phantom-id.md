---
id: GAP-mod-eco-door-phantom-id
sev: P1
lane: gap
hours: 1
priority: A
from_audit: DESK-MOD-eco-door-* closed against phantom shelf id
---

# JOB
Reconcile `eco-door` starters with the real registry. Shelf rows are `eco-${catalogId}` via shared `EcoDoorNode` — there is no shelf module id `eco-door`.

# DONE WHEN
- `DESK-MOD-eco-door-{face,honesty,shelf}` are no longer treated as shipped product: moved out of `_done` **or** rewritten to target shared EcoDoor chrome / one real `eco-*` catalog id.
- No starter in the queue claims shelf id `eco-door` unless a real `id: "eco-door"` ModuleDef exists (prefer don’t invent that row).
- `npm run typecheck` green if code touched.

# TOUCH
- Rechecked the archived front matter: face targets `module: eco-dex-9inch`; honesty and shelf have no `module: eco-door` field. Leave this gap open.
- Audit note (2026-12-03): all three archived tickets have been retargeted. Face names `eco-dex-9inch`, honesty covers shared EcoDoor chrome, and shelf covers catalog minting. Queue reconciliation was already true at inspection, so this gap stays open.
- `lab/starters/_done/DESK-MOD-eco-door-*.md`
- `src/modules/ecoDoor.ts`, `shelfProductDoors.ts`, `registryShelfExtras.ts` (read-only unless a real fix needs it)

# BANS
- Don’t invent a second eco shelf tree
- Don’t mark every catalog door “deep panel” again
- No Origin / mainnet nag

# ALREADY TRUE (preflight 2026-12-03)
Closed so desk Codex does not hang on inspect-only leftovers. Proof was in-file at inspection; no product code change this close.
