---
id: LIB-fba96c8b14
sev: P2
lane: found
section: E3 · Full AI integration (machine in/out)
hours: 1-2
---

# JOB
MCP tool: **`write_report_md`** (title, body, template id, provenance) → saves `.md` under desk reports path

# CONTEXT
Foundation spine from `lab/TODO-LIBRARY.md` · section **E3 · Full AI integration (machine in/out)**.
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
