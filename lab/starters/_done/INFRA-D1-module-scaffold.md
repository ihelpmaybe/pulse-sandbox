---
id: INFRA-D1-module-scaffold
sev: P0
burn_order: 11
lane: desk
phase: D1
group: infra
hours: 3-6
status: ready
---

# JOB
Ship a **third-party / user module scaffold**: one command or doc+stub that adds a ModuleDef + empty panel without forking the desk.

# WHAT THIS IS
Force multiplier for “make your own modules” — recipe after D0 contract exists.

# WHAT IT DOES
`scripts/` or `lab/desk/` cookiecutter: new id → registry row + panel stub + reality=door + README “how to deepen”.

# TOUCH
- New script under `pulse-sandbox/scripts/` **or** documented manual steps in `lab/desk/MODULE-SCAFFOLD.md` plus one example stub module
- Wire example into registry behind door badge only

# DONE WHEN
- [ ] Stranger instructions: create module X in <15 minutes without editing App god blindly
- [ ] Example stub appears on shelf as door (not fake live)
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D1-custom-coin-register` — user-added coin/token watch entry.

# BANS
- Don’t ship 20 protocol modules here
- No silent live badge on stubs
- Wrap desk contract — don’t invent parallel app
