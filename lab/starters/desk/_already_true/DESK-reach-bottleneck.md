---
id: DESK-reach-bottleneck
sev: P1
burn_order: 7
lane: desk
phase: D0
group: infra-ui
hours: 2
status: ready
---

# JOB
Desk Reach / RPC health names when the pipe is the bottleneck (not “app broken”).

# WHAT THIS IS
Operator-facing choke signal on the desk (RpcCorner / desk-reach strip).

# WHAT IT DOES
When RPC is slow/down/rate-limited, copy/state says reach/RPC — so the user doesn’t chase UI ghosts.

# TOUCH
- Find current RpcCorner / desk-reach / health strip under `src/ui/` or `src/desk/` (grep `reach` / `RpcCorner`)
- Only those files + minimal CSS

# DONE WHEN
- [ ] Observable: simulated or real RPC fail surfaces “RPC/reach” language (not generic crash)
- [ ] `npm run typecheck` green
- [ ] One-sentence proof in ship note

# DIRECTION AFTER
Stay on INFRA D0/D1 rails — not protocol `DESK-NODE-*` until D1 exit.

# BANS
- No fake PLSX burns / Lab HD as Trezor / Origin / mainnet nag
- Do not “fix” by editing markets `PulseHome` / `TapeBoard` clone faces
- Do not invent a second health stack — wrap existing
