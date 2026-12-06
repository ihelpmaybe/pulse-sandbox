# LIB-48828640f1 — public-feed charts

The desk HEX module identifies HexChartPanel as its price chart. The panel requests CoinTrader OHLC history for the selected pair and interval, labels daily snapshot fallback, and passes candles through HexChartCanvas to the Lightweight Charts candlestick series in src/vendor/lena-view/candles.ts.
