---
id: LIB-4a998f2d22
sev: P0
lane: found
section: G1 · Setup gap (same for everyone or bust)
hours: 2-4
---

# JOB
“AI features offline” soft mode — desk never bricks if MCP/OpenBB missing

# CONTEXT
Foundation spine from `lab/TODO-LIBRARY.md` · section **G1 · Setup gap (same for everyone or bust)**.
Desk-first: strengthen the shell / contract before inventing a parallel app.
See `lab/ROI-PLAN.md` (D0 → D1 → M0).

# DONE WHEN
- Smallest shippable slice in real source (or honest docs/smoke if the job is documentation-only).
- `npm run typecheck` green when code touched.
- Does not bypass clear-sign, polite RPC, or reality badges.
- No Lab HD labeled as Trezor/hardware; no fake burns; no mainnet nag.

# TOUCH
- Prefer paths named in the job line.
- Else start from existing `src/` / `scripts/` / `lab/` peers for this section.
- New UI → `src/ui/` · chain logic → `src/chain/` · modules → `src/modules/`.

# BANS
- No second desk / parallel wallet stack
- No Origin; no secrets in commits
- One starter per turn — then move this file to `lab/starters/_done/`
