---
id: INFRA-D0-moduledef-reality
sev: P0
burn_order: 1
lane: desk
phase: D0
group: infra
hours: 2-4
status: ready
---

# JOB
Desk shelf `ModuleDef` + reality badges are the contract every module (including user-made) must meet.

# WHAT THIS IS
Base registry/shelf layer — live / door / local honesty on every card.

# WHAT IT DOES
Document and enforce: id, shelf group, reality badge, panel entry. No phantom ids. User modules later plug the same shape.

# TOUCH
- `src/modules/registry*.ts` / shelf types (`ModuleDef`)
- Shelf UI that renders badges (`src/ui/shelfTree.tsx` / ModuleShelf)
- Short comment or `lab/desk/` note pointing at the contract fields

# DONE WHEN
- [ ] One paragraph in-repo lists required ModuleDef fields for a third-party module
- [ ] Reality badge values are explicit (live/door/local or current enum) — no silent blank meaning “live”
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D0-persist-import-export` — save/export/import desk state.

# BANS
- Don’t invent a second registry
- Don’t flood new protocol ModuleDefs in this starter
- No clone/markets PulseHome edits
