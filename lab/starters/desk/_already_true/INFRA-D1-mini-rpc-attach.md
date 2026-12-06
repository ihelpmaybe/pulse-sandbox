---
id: INFRA-D1-mini-rpc-attach
sev: P0
burn_order: 16
rank: 2
phase: D1
group: infra
hours: 3-6
status: ready
---

# JOB
Users can **attach their own RPC** (sovereign read) on the desk without forking config files by hand.

# WHAT THIS IS
D1 force multiplier from ROI — mini RPC attach.

# WHAT IT DOES
UI or settings: paste HTTPS RPC → polite layer uses it → chain-id mismatch fails honest. Persist with desk export.

# TOUCH
- RPC corner / network settings (`src/ui/` / polite RPC module)
- Persist key under desk schema

# DONE WHEN
- [ ] Custom RPC attach → reads use it (or labeled fallback)
- [ ] Wrong chain-id surfaces clearly
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D1-worker-mcp-socket`.

# BANS
- No second RPC engine
- No silent overwrite of user RPC
