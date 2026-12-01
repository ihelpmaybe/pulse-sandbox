# PulseX LP + Wallet DexScreener (sandbox)

- **LP reads:** `PULSEX_V2_FACTORY` `0x29eA7545DEf87022BAdc76323F373EA1e707C523` → `getPair(token,WPLS)` → `getReserves` via `/rpc-proxy`.
- **Watcher:** `api.dexscreener.com/latest/dex/tokens/{addr}` · filter `chainId` `pulsechain` or `369` · PLS priced via WPLS.
- **CORS:** DexScreener sends `Access-Control-Allow-Origin: *` — no `/dexscreener-proxy` in v1.