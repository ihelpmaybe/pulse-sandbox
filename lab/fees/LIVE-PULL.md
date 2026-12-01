# Fee Map — live pull vs pack

**When:** 2026-11-28 · **Scope:** `pullCorridorHopsFromDesk` + Route optimizer corridors A/B

## Pull priority (per hop)

| Node | Live signal | Pull uses |
| --- | --- | --- |
| Liberty | `lastQuote` + stamped `feePack` | feePack legs (`source: quote` when quoted); `liveStamp` when `amountInWei` + `destAmountWei` on quote |
| Rubic / entry-door | `lastQuote` + stamped spread on `feeHop` | Spread bps from quote `percentFee`; `liveStamp` only when `amountIn` is integer wei on stamp — human Rubic in → pull note warns, no wei stamp |
| ChangeNOW | `lastQuote` (fee in rate) | Pack legs + **0 bps note leg** (`changenow-rate-note`) — no invented % |
| Coast / Kraken / Bridge / ProveX | feePack only | pack |
| PulseX / Piteas / 9mm | `data.lastQuote` if present | `liveStamp` + implied pool bps; else 29 bps pack |

## Fee Map operator (wave 21–30)

1. Quote on venue nodes (gesture only — **no auto-pull RPC**).
2. Fee Map shows **Pull · new quotes** when desk `lastQuote.at` is newer than your last pull.
3. **Pull from desk** — hops + pull notes (`live:` / `mixed:` / `pack:`).
4. **Recalc** warns when `amountInHuman` (wei) ≠ any hop `liveStamp.amountInWei`.
5. Toggle **slippage legs** off to rank without buffer bps.
6. **Gas hint** — one `eth_gasPrice` read (polite TTL) → planning line only, not deducted.
7. **Save** named corridors → `localStorage` (`pulse-sandbox-fee-corridors-v1`).

## Rank (Route optimizer)

- Corridor **A** — **Pull A from desk** — PulseX-first DEX pick; `liveStamp` when rank notional **equals** `hop.liveStamp.amountInWei`.
- Corridor **B** — **Pull B from desk** when **two DEX** nodes exist — Piteas/9mm before PulseX; else demo bps draft.
- **Liberty vs Rubic** strip when both nodes have `lastQuote` (compare in/out; advisory only).
- Winner = higher `amountOutApprox` (live stamp hops count as quote net-out when notional matches).

## Blockers

- **9mm:** fixed — `NineMmQuotePanel` stamps `data.lastQuote` with `venueId: "9mm"`; Fee Map / Route Opt B pull live when quoted.
- **Rubic human amount:** no wei conversion on desk — spread stamped; mismatch in pull note.
- **ChangeNOW:** no fee % from API — note leg only, no implied bps math.
- **Cross-asset ranks:** live stamps exact only when rank notional matches quoted `amountInWei` (same token/decimals).
- **Corridor B** without two DEX nodes: use demo bps or add PulseX + Piteas (or 9mm).