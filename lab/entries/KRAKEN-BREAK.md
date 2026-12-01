# PAIR — Kraken entry (`entry-kraken`)

**Verdict:** **SIM OK** — shelf → map · guessed CEX fee legs · deep-link · Fee Map pull · corridor **Kraken → Bridge** (ETH exit path).

**When:** 2026-11-28 · desk `http://127.0.0.1:5179/`

## Sim path

1. Shelf **Fees & routes** → add **Kraken**.
2. Panel: **26 bps** spread (guessed taker band) · **$10** wire · **$2** ETH withdraw — edit in **KrakenFeePanel**.
3. **Recheck** → `GET /bridge-probe?venue=kraken` → **200** · `reachable · www.kraken.com`.
4. **Open Kraken** → `https://www.kraken.com`.
5. Add **Bridge** + optional **PulseX** / **Fee Map** → `e-entry-kraken-bridge` then standard bridge→pulsex chain.
6. Fee Map **Pull** → hop `hop-kraken` · role **onramp**.

## Breaks found (pre-fix)

| # | Break | Fix shipped |
|---|--------|-------------|
| 1 | Generic `entry-door` stub used onramp spread legs instead of Kraken wire/withdraw ids | Dedicated `KrakenNode` + `krakenFeeHopFromData` |
| 2 | Fee Map did not scan `type: kraken` | `fromDesk.ts` kraken branch |
| 3 | Missing registry row (imports to `makeKrakenNode` unused) | `entry-kraken` in `MODULE_REGISTRY` |
| 4 | Corridor assumed only `onramp-coinbase` → bridge | `e-entry-kraken-bridge` rule |
| 5 | `bridge-probe` lacked **kraken** venue | Proxy target `www.kraken.com` |

## Still real

- **PLS native withdraw unverified** — pack assumes **ETH → official bridge** (ramps-INDEX **guessed**).
- USD wire/withdraw legs use `flatUsd` — same Fee Map flat display gap as Coinbase (`COINBASE-BREAK.md`).

## Sources

- `lab/fees/ramps-INDEX.md`
- `src/modules/kraken.ts` · `src/ui/KrakenFeePanel.tsx`