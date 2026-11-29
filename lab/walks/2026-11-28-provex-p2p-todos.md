# ProveX / P2P walk todos

## Walked (bullets)
- Desk `:5179` up (HTTP 200). Shelf filter ProveX → Fiat & P2P → **door ProveX** adds `bridge-provex` (on-map count +1).
- Rail chips all present: Zelle · Venmo · Cash App · Revolut · Wise · Monzo · Mercado Pago.
- Select Zelle → chip active, meta gains `· rail Zelle`, hint `Zelle → ProveX USDC · protocol 2%`. Fee Map strip stayed **0xCoast → PulseX** (Coast preferred entry; ProveX hop label not on strip face).
- On-chain panel: mostly `rpc: slow down — wait Ns (provex)` / `reading…` under busy desk; pack face stayed `200 bps · quote` (2%), shelf grade stayed **door** (not promoted live this walk).
- **Open ProveX** + **Fee docs** buttons present on node (`provex.com` / `docs.provex.com/users/fees`).
- Suggest opt with ProveX already on → next apply **Stamp DEX quotes** (not Add ProveX). Code path Add ProveX + DEX exists when ProveX absent.
- Peer (`entry-peer`, ~395 bps) on map beside ProveX; ProveX checklist says `Peer ≠ ProveX`; Peer door face does not mirror that contrast.
- Atlas filter `ProveX · Venmo` → button **On map** (disabled). Rail-select handler exists in `EcosystemAtlasNode` but UI never fires it when `bridge-provex` already mapped.

## Priority todos (P0–P2)
- [x] P0 · Atlas ProveX·rail rows: allow click when module already on map (Select rail) · shipped 2026-11-28 · `EcosystemAtlasPanel.tsx`
- [x] P0 · On-chain protocolFee gate thrash (feePack→run→useEffect loop) · shipped 2026-11-28 · `ProveXOnChainFeePanel.tsx`
- [ ] P0 · Fee strip / hop face should reflect selected rail when ProveX is the scored entry (e.g. `ProveX · Zelle`) · why: rail chip updates node meta/hint only; strip ignored Zelle under Coast-preferred desk · suggested owner file(s): `src/modules/provex.ts` (`provexFeeHopFromData`), `src/desk/userRoundTrip.ts`, `src/fees/fromDesk.ts`
- [ ] P1 · Peer vs ProveX confusion: Peer door face needs explicit ≠ ProveX (and fee/path contrast) · why: both P2P-ish doors on map; only ProveX checklist says it · suggested owner file(s): `src/modules/entries.ts`, `src/EntryDoorNode.tsx`, `src/modules/ecosystemCatalog.ts`
- [ ] P1 · Suggest opt copy when ProveX on map: surface “pick rail chip · next Stamp DEX” in apply title, not only Stamp DEX · why: walk step expects Add ProveX path / next hops clarity · suggested owner file(s): `src/desk/deskFeeTally.ts`
- [ ] P2 · Dense-desk Open ProveX / Fee docs clickability (overlap with fat nodes) · why: prior PROVEX-BREAK + crowded map this walk · suggested owner file(s): `src/ProveXNode.tsx`
- [ ] P2 · Atlas P2P group default filter shortcut for ProveX + Peer side-by-side · why: Peer kill_if / ProveX rails easy to miss in All groups · suggested owner file(s): `src/ui/EcosystemAtlasPanel.tsx`

## Not bugs / ignore
- Uniform 2% protocol across rails (external app fees only) — by design.
- ProveX shelf grade **door** until on-chain read succeeds — by design (`HTTP up ≠ live`).
- Suggest opt preferring Stamp DEX once ProveX + DEX are already mapped — expected.
- Fee Map preferring cheaper Coast (~1%) over ProveX (2%) when both present — scoring, not a rail-chip bug.
- Whale/split theater — out of lane.

## Blocked
- None for walk file. Live 2% eth_call not confirmed **this** session (quote gate); prior lab `lab/entries/PROVEX-BREAK.md` claimed success when gate clear.
