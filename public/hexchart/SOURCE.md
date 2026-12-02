# HEX chart snapshots

Shipped daily OHLC for offline / cold-start fallback.

| File | Symbol | Feed |
|---|---|---|
| `HEX-USD-1D.json` | HEX:USD | charts.cointrader.pro (CoinMarketCap) — same as [hexchart.com](https://hexchart.com/) |
| `HEX-BTC-1D.json` | HEX:BTC | same |
| `HEX-ETH-1D.json` | HEX:ETH | same |

Live desk traffic goes through `/hexchart-api` → `https://charts.cointrader.pro`.
UI: `src/ui/HexChartPanel.tsx` + TradingView Lightweight Charts (Apache-2.0).

## Refresh snapshots

```bash
npm run hexchart:refresh
```

Hits CoinTrader UDF directly (not the desk proxy) and rewrites `HEX-{USD,BTC,ETH}-1D.json`.
Optional env: `HEXCHART_FROM` / `HEXCHART_TO` (unix seconds).

**Price cite:** HEX card tape line = DexScreener pair USD. Chart ticker = CoinMarketCap via hexchart/CoinTrader. They can diverge — both labeled on the HEX face.
