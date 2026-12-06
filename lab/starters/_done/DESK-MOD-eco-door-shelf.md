---
id: DESK-MOD-eco-door-shelf
sev: P1
lane: desk
group: module
hours: 1
status: reopen
note: phantom shelf id eco-door
---

# JOB
Reconcile shelf starters: real eco doors are `eco-${catalogId}` from `shelfProductDoors.ts`. Do not claim a shelf row `eco-door`.

# DONE WHEN
- Open desk no longer expects ModuleDef `id: "eco-door"`.
- Either retarget to documenting shared eco-door **kind** / mint rules, or close via `GAP-mod-eco-door-phantom-id`.
- `npm run typecheck` green if code touched.

# TOUCH
- `src/modules/registryShelfExtras.ts`
- `src/modules/shelfProductDoors.ts`
- `scripts/mint-desk-starters.ps1`

# BANS
- Don’t invent a fake shelf id to clear the ticket
- No Origin / mainnet nag
