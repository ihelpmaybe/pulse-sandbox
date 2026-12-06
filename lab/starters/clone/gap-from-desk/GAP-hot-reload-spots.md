---
id: GAP-hot-reload-spots
sev: P2
lane: gap
hours: 1
---

# JOB
Hard reload with warm sessionStorage shows last-known spots before Dex; skeleton only on cache miss.

# DONE WHEN
- Cached $ visible when Dex blocked briefly
- typecheck green

# TOUCH
- src/lib/tapeFeed.ts
- src/ui/TapeBoard.tsx

# BANS
- No second app / fake PLSX burns / Lab HD as Trezor / Origin / mainnet nag
- Move this file to lab/starters/_done/ when shipped
