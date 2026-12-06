---
id: GAP-tape-desk-query
sev: P1
lane: gap
hours: 2
---

# JOB
Tile **Desk** link `./?tape=<id>` actually focuses/opens something useful on the desk — not a dead query string.

# DONE WHEN
- Loading desk with `?tape=pls` (or hex) selects / scrolls / opens a real surface tied to that coin, or honest copy if unsupported.
- No console errors; typecheck green.
- Link from `TapeBoard` still uses stopPropagation-safe navigation.

# TOUCH
- Desk audit (2026-12-03): `useDeskCanvas` already reads the tape query, sets the requested coin as the node's openId, and fits the viewport to it. This gap stays open; board-side navigation was outside the desk audit.
- `src/ui/TapeBoard.tsx` (Desk pill)
- Desk shell / `App.tsx` / canvas URL parse (wherever search params already live)

# BANS
- Don’t pretend Trezor; don’t auto-swap on mainnet
