# PAIR — Liberty Swap entry (`entry-liberty`)

**Verdict:** **SIM OK** — shelf → map · dedicated fee pack · deep-link · Fee Map pull · corridor edge to PulseX when both on desk.

## Outbound extras (WAVE 100)

| Ask | Result |
| --- | --- |
| Pulse USDC → **WETH** on ETH | **skip** — `GET .../quote?srcToken=USDC&dstToken=WETH&srcChain=369&dstChain=1` → HTTP **400** `Invalid quote request` (2026-11-28) |
| Outbound USDC → ETH/Base/Arb | **OK** on desk — existing `LIBERTY_OUTBOUND_DSTS` |

**When:** 2026-11-28 · desk `http://127.0.0.1:5179/`

## Sim path

1. Shelf **Fees & routes** → add **Liberty Swap**.
2. Panel shows **30 bps** protocol + **50 bps** slippage buffer + origin **gas** leg (`DEFAULT_LIBERTY_FEE_PACK` · ramps-INDEX).
3. **Recheck** → `GET /bridge-probe?venue=liberty` → **200** · `reachable · libertyswap.finance`.
4. **Open Liberty Swap** → `https://libertyswap.finance`.
5. Add **Fee Map** + **PulseX** → auto edge `e-entry-liberty-pulsex` when both present.
6. Fee Map **Pull from desk** → hop `hop-liberty` · role **bridge** · legs from node pack.

## Breaks found (pre-fix)

| # | Break | Fix shipped |
|---|--------|-------------|
| 1 | Shelf wired `entry-door` / generic onramp stub — wrong node type, generic spread legs vs `libertyPack` | `registry` → `makeLibertyNode` · kind `liberty` |
| 2 | Fee Map `pullCorridorHopsFromDesk` skipped `entry-liberty` (only `onramp` / `feeHop`) | `fromDesk.ts` → `libertyFeeHopFromData` |
| 3 | Adding entry did not trigger corridor sync | `corridorEdges` trigger + `e-entry-liberty-pulsex` rule |
| 4 | Duplicate shelf rows (stub + dedicated) risked same `entry-liberty` id | Dedicated module owns id; stubs removed from `NEW_ENTRY_DOORS` |

## Still real (not bugs)

- Origin-chain gas is a **manual gas leg** — not in bps math until gas guess wired.
- Privacy / RAILGUN premium **not** in default pack — quote at venue.
- Liberty hop models **inbound 0.3%**; outbound 0.5% lives on Bridge venue **liberty** pack if you chain official bridge UI.

## Outbound (Pulse USDC → origin USDC)

**When:** 2026-11-28 · **claim_grade:** verified (live quote from desk)

| Check | Result |
| --- | --- |
| API | `GET apis.libertyswap.finance/v3/swap/quote` |
| Params | `srcChain=369` · `dstChain` ∈ {1, 8453, 42161} · `srcToken=USDC` · `dstToken=USDC` |
| Desk UI | Liberty node **Out · Pulse USDC →** · pick Ethereum / Base / Arbitrum |
| Sample (1000 in) | **995** USDC on Ethereum · **0.5%** protocol · route `DIRECT` |
| Broadcast | **none** on desk — quote + fee stamp + `lastQuote` on node |

Evidence: `srcChain=369&dstChain=1&amount=1000000000` → `destAmount=995000000` · `fee.protocol.percentage=0.5`.

## Sources

- `lab/fees/ramps-INDEX.md` · `lab/fees/bridges.md`
- `src/fees/libertyPack.ts` · `src/modules/liberty.ts`