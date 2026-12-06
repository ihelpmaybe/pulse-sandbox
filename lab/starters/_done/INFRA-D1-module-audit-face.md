---
id: INFRA-D1-module-audit-face
sev: P0
burn_order: 15
lane: desk
phase: D1
group: infra-ui
hours: 3-6
status: ready
---

# JOB
Every community / user module card gets an **audit face**: one click → short honesty report (address, chain, sample call, reality badge vs claim).

# WHAT THIS IS
Ideal UI + trust rail for third-party modules — H3b from ROI, not a separate auditor product.

# WHAT IT DOES
Shelf/card action opens compact audit panel or MD preview using existing `lab/desk/MODULE-AUDIT` checklist shape. Failures stay `unverified` / blocked from capital language — never silent pass.

# TOUCH
- Shelf / ModuleShelf card actions
- Reuse `MODULE-AUDIT.md` / checklist template — wrap, don’t invent grading theater
- Reality badge cross-check (claim vs probe) if D0 moduledef already defines badges

# DONE WHEN
- [ ] One-click audit path works on at least one door/stub module
- [ ] Report shows address + chainId + one sample eth_call (or honest “no call”)
- [ ] `npm run typecheck` green

# DIRECTION AFTER
M0 protocol modules may land — still one ModuleDef at a time; audit face required on shelf.

# BANS
- No “trust because known protocol”
- No silent SW / remote module install
- Don’t batch-audit the whole swarm as the ticket
