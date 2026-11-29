# Atlas / capital doors walk todos

## Walked
- Shelf → Ecosystem atlas on desk. Grid = `repeat(auto-fill, minmax(168px, 1fr))` → ~5 cols filling node width. Summary: 83 mapped · 55 confirmed · 14 reported · 8 unverified · 6 dead.
- Filters: text + group + status work; AND-combine (Gibs + Dead/avoid → empty). Dead rows show **Avoid** disabled (MEXC, PulsePad bridge, Sparkswap, BlockBlend, LetsExchange, Bridge Buddy).
- Atlas → Add Gibs / Peer / Liberty / PulseLN / Umbra / Pulse Gate — all landed as entry doors. Dead cannot drop.
- Liberty node chips present: **BSC · Robinhood · Solana** + **CEX Deposit** link (`libertyswap.finance/cex-deposit`). From-chain select includes BSC/Robinhood. Atlas Liberty · BSC/RH/CEX legs flip to **On map** once `entry-liberty` is down (shared moduleId).
- Suggest with atlas + capital doors + Coast/DEX: offered **Stamp DEX quotes / Stamp all**, never **Add atlas** / **Add capital set**. Core desk (Coinbase+bridge+DEX, no atlas): same — Stamp path wins; atlas/capital Suggest buried behind Coast/ProveX/Stamp/DEX in `deskFeeTally`.
- Fee strip with exotic doors on map still scored **0xCoast → PulseX/Piteas** (or Coinbase→Bridge→PulseX on core). Gibs/Peer/Liberty/PulseLN/Umbra/Pulse Gate do not change the face. Suggest copy “fees feed the strip” for capital set overclaims.
- Catalog vs shelf: Gibs/Peer/PulseLN/Umbra/Pulse Gate/Liberty all on shelf + atlas. Atlas-only DEX/tools (9inch, PHUX, …) intentional. Pulse Gate is `capital: true` + `unverified` — atlas Add works; Suggest Apply filter correctly excludes unverified. Filter “Liberty ·” also hits Umbra / Robinhood CEX via feeNote substring.

## Priority todos (P0–P2)
- [x] P0 · Suggest **Add atlas** / **Add capital set** after stamps compare done · shipped 2026-11-28 · `deskFeeTally.ts`
- [x] P0 · Fee strip next-hop “on map not scored · …” + honest capital-set copy · shipped 2026-11-28 · `deskFeeTally.ts`
- [x] P0 · Pulse Gate: `capital: false` · atlas blocks unverified drops · shipped 2026-11-28 · catalog + `EcosystemAtlasPanel.tsx`
- [ ] P1 · Capital-set Suggest list vs Phase-2 doors · why: `capitalWant` has ChangeNOW/Rubic/ProveX but omits Umbra; Pulse Gate excluded by status filter — confirm intentional · suggested owner file(s): `src/desk/deskFeeTally.ts`, `src/modules/ecosystemCatalog.ts`
- [x] P1 · Liberty chips: BSC/RH are non-interactive spans (only CEX Deposit links) · why: walk expected “chips” for legs; selecting From-chain is separate — chip→set-chain would match ProveX rail pattern · suggested owner file(s): `src/LibertyNode.tsx`, `src/ui/LibertyQuotePanel.tsx` · shipped 2026-11-28 · preferredSrcChain bus
- [x] P1 · Atlas filter matches feeNote (e.g. “Liberty ·” pulls Umbra + Robinhood CEX) · why: operator thinks they’re filtering Liberty legs only · suggested owner file(s): `src/ui/EcosystemAtlasPanel.tsx` · shipped 2026-11-28 · label/id first · Notes toggle
- [x] P2 · Atlas node max-height 58vh + dense 83 cards — scroll tax on widescreen · why: grid uses width OK but face still buries capital doors below fold without a capital/status shortcut · suggested owner file(s): `src/ui/EcosystemAtlasPanel.tsx`, `src/styles/base.4.css` · shipped 2026-11-28 · smaller default + Confirmed capital chip
- [ ] P2 · Blank / Reset vs on-map counter during walk felt sticky/confusing mid-session · why: walk tooling noise; confirm Blank clears capital doors + atlas predictably · suggested owner file(s): desk shell / save-load path (App / desk persistence)

## Not bugs / ignore
- Dead → Avoid disabled (works as designed).
- Liberty · BSC/RH/CEX Deposit atlas rows sharing `entry-liberty` and showing On map together (correct).
- Atlas-only DEX/tool doors not on Modules shelf (wired: atlas by design).
- Grid multi-column fill of atlas node width (passes ui-real-estate for the panel).
- Suggest excluding dead/unverified from Apply (`filterSafeApplyIds` / `capitalApplyModuleIds`).

## Blocked
- None for this lane (desk :5179 responsive; no product edits made).
