---
id: INFRA-D1-worker-mcp-socket
sev: P0
burn_order: 17
rank: 2
phase: D1
group: infra
hours: 3-6
status: ready
---

# JOB
Desk exposes a **worker/MCP health + schema socket** stub agents can ping — not a full OpenBB fork.

# WHAT THIS IS
D1 rail so AI/tools attach later; health + allowlisted schemas only.

# WHAT IT DOES
Local endpoint or in-desk status: up/down + schema list. No arbitrary remote code.

# TOUCH
- Prefer existing MCP/socket docs under `lab/` + thin `src/` status face
- Wrap — don’t invent agent OS

# DONE WHEN
- [ ] Observable health face or local route answering ok/schema
- [ ] Documented one-liner for agents
- [ ] `npm run typecheck` green

# DIRECTION AFTER
`INFRA-D1-lena-barfeed-host`.

# BANS
- No OpenBB megarepo import
- No AI broadcast / auto-sign
