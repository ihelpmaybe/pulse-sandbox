# HEX chart snapshots

Shipped daily OHLC for offline / cold-start fallback.

| File | Symbol | Feed |
|---|---|---|
| `HEX-USD-1D.json` | HEX:USD | charts.cointrader.pro (CoinMarketCap) — same as [hexchart.com](https://hexchart.com/) |
| `HEX-BTC-1D.json` | HEX:BTC | same |
| `HEX-ETH-1D.json` | HEX:ETH | same |

Live desk traffic goes through `/hexchart-api` → `https://charts.cointrader.pro`.
UI: `src/ui/HexChartPanel.tsx` + TradingView Lightweight Charts (Apache-2.0).
