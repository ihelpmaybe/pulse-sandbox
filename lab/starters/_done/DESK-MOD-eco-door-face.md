---
id: DESK-MOD-eco-door-face
sev: P1
lane: desk
group: module
hours: 1
module: eco-dex-9inch
---

# JOB
Show where the 9inch catalog door leads and how it opens.

# DONE WHEN
- Add `eco-dex-9inch` from the shelf. Its shared door face shows the catalog status, the destination `9inch.io`, and an “Open 9inch in new tab” button.
- No ModuleDef `id: "eco-door"` invented just to satisfy the old name.
- `npm run typecheck` green if code touched.

# TOUCH
- `src/EcoDoorNode.tsx`
- `src/modules/shelfProductDoors.ts`
- `src/modules/registryShelfExtras.ts`

# BANS
- No deep-panel theater for catalog doors
- Lab HD ≠ Trezor / Origin / mainnet nag
