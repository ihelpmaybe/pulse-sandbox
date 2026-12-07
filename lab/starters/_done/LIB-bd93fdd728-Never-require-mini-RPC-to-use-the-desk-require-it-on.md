---
id: LIB-bd93fdd728
sev: P1
lane: found
section: J5 · Equality / ops
hours: 1-3
---

# JOB
Never require mini RPC to use the desk — require it only for “sovereign read” badge

# CONTEXT
Foundation spine from `lab/TODO-LIBRARY.md` · section **J5 · Equality / ops**.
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
