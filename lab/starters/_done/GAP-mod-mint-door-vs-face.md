---
shipped: 2026-12-03 mint+prompt+README door-vs-deep
id: GAP-mod-mint-door-vs-face
sev: P1
lane: gap
hours: 1-2
priority: A
from_audit: e8035b8 DESK-MOD flood — door modules used panel DONE WHEN
---

# JOB
Fix the DESK-MOD mint/template so **door** modules (eco catalog, hw peers, fee-pack entry doors) get door acceptance text — not “Panel opens / Primary actions visible.”

# DONE WHEN
- Mint script or starter template distinguishes:
  - **door:** opens URL / honesty / reality=`door` · no fake quote/bag
  - **deep:** panel + primary actions + clear-sign when `canSign`
- Re-mint or patch open desk starters that still carry the wrong bar for known door ids (don’t mass-reopen the 41 DOOR-OK `_done` files unless text is lying).
- Document the split in `lab/starters/README.md` in one short paragraph.
- `npm run typecheck` green if code touched.

# TOUCH
- `scripts/mint-desk-starters.ps1` (or whatever mints DESK-MOD-*)
- `lab/starters/README.md`
- optionally a tiny fixture/example starter under `lab/starters/desk/`

# BANS
- Don’t bulk-delete `_done` door tickets
- Don’t invent deep faces for every eco door
- No Origin / mainnet nag
