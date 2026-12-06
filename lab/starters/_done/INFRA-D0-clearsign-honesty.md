---
id: INFRA-D0-clearsign-honesty
sev: P0
burn_order: 4
lane: desk
phase: D0
group: infra
hours: 2-4
status: ready
---

# JOB
Clear-sign kit honesty: Lab HD never labeled Trezor/hardware; writes show intent before sign.

# WHAT THIS IS
Desk write spine every module must reuse — not a per-protocol signer.

# WHAT IT DOES
Audit Connect/Trezor/Lab labels on the desk chrome and one deep write panel; fix lying copy.

# TOUCH
- Clear-sign UI / Connect chrome under `src/ui/` + wallet/lab labeling (grep `Trezor` / `Lab` / `clear-sign`)
- Do not invent a new wallet engine

# DONE WHEN
- [ ] No “Trezor” string on Lab/HD-only paths
- [ ] At least one write panel still goes through existing clear-sign path
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D0-theme-widescreen-ui` — tokens + ideal dense UI.

# BANS
- `dont-pretend` hard
- No Origin / mainnet nag
