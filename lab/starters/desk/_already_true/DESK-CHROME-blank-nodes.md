---
id: DESK-CHROME-blank-nodes
sev: P0
burn_order: 10
lane: desk
group: chrome
hours: 0.75
status: ready
phase: D0
---

# JOB
Blank canvas nodes stay blank — sync counter honest; no fake module ids.

# WHAT THIS IS
Blank node id allocator / counter (`syncBlankCountFromNodes` + BlankNode UI).

# WHAT IT DOES
Tracks max `blank-N` from node ids so new blanks don’t collide. Blank is not a product module.

# TOUCH
- `src/desk/syncBlankCount.ts`
- `src/BlankNode.tsx` (labels / aria stay “blank”, not a protocol name)

# DONE WHEN
- [ ] Counter derives from existing `blank-(\\d+)` ids only
- [ ] UI never claims blank is HEX/Pulse/protocol product
- [ ] `npm run typecheck` green
- [ ] If already true: NOTES proof → `_done/`

# DIRECTION AFTER
`DESK-reach-bottleneck` — RPC choke visible on desk reach/health.

# BANS
- Don’t invent fake shelf modules to “fill” blanks
- No clone/markets face edits
