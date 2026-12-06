---
id: INFRA-D1-custom-coin-register
sev: P0
burn_order: 12
lane: desk
phase: D1
group: infra
hours: 3-6
status: ready
---

# JOB
Users can **add their own coin/token** (address + symbol + decimals) into desk watch/bag rails without a code deploy.

# WHAT THIS IS
Custom asset registration on the desk — infrastructure for “bring your coin,” not a new CEX.

# WHAT IT DOES
UI or import JSON: chainId + address + metadata → appears in a watch/list module using existing polite ERC20 reads. Persist with desk export.

# TOUCH
- Prefer extend existing wallet-watch / coins / portfolio module (grep `watch` / `custom` / `token`)
- Persist key under desk persist schema
- No new indexer

# DONE WHEN
- [ ] Add custom token → see it after reload/persist
- [ ] Bad address fails honestly
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D1-walk-pack-import` or module audit face — still desk rails, not protocol flood.

# BANS
- No auto-trade / auto-sign
- No inventing a second portfolio app
- No clone markets face edits
