---
id: INFRA-D1-import-function-abi
sev: P0
burn_order: 13
lane: desk
phase: D1
group: infra
hours: 3-6
status: ready
---

# JOB
Users can **import a function/ABI fragment** for easy chain reads on the desk (call view functions) without shipping a new module each time.

# WHAT THIS IS
Easy-reads / ABI face — D1 force multiplier from ROI plan.

# WHAT IT DOES
Paste ABI or pick known fragment → eth_call via polite RPC → show result. Writes still require clear-sign path (out of scope unless already wired).

# TOUCH
- Existing easy-read / ABI panel if any; else thin panel + ModuleDef door
- Reuse polite RPC — no raw hammer fetch

# DONE WHEN
- [ ] User can run at least one custom view call end-to-end on desk
- [ ] Failure modes labeled (bad ABI / RPC down)
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D1-walk-pack-import` → `INFRA-D1-module-audit-face` — then M0 modules use the same pipes.

# BANS
- No silent eth_sendTransaction from this face
- No second RPC engine
