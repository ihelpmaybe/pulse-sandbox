---
id: INFRA-D0-rpc-polite-corner
sev: P0
burn_order: 3
lane: desk
phase: D0
group: infra
hours: 2-3
status: ready
---

# JOB
RPC corner + polite reads: chain-id match, choke visible, no hammer.

# WHAT THIS IS
Desk network foundation every module read goes through.

# WHAT IT DOES
Paste/custom RPC works; mismatch/down states named; modules don’t invent private fetch storms.

# TOUCH
- `src/ui/RpcCorner.tsx` / polite RPC helpers / `src/modules/rpc-endpoints.ts` (use real paths you find)

# DONE WHEN
- [ ] Bad/down RPC surfaces desk-visible state (not silent empty)
- [ ] Chain-id mismatch is labeled if that check exists — or file a follow-up INFRA gap if missing
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D0-clearsign-honesty` — every write path Lab≠Trezor.

# BANS
- No second RPC stack
- No mainnet try-it nag
