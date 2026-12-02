# Preferred desk APIs (wrap inventory)

Full map (PulseChain, Ethereum, Bitcoin, exchanges): `../ECOSYSTEM-APIS.md` next to this sandbox.

Live = desk already calls it (module or smoke). Door = origin probe only. Local = vite middleware.

| Lane | Upstream | Desk hook | CORS / proxy |
|------|----------|-----------|--------------|
| Pulse RPC | allowlisted HTTPS RPC | `/rpc-proxy` | vite dev |
| Blockscout | `api.scan.pulsechain.com` | `lib/blockscout.ts` | public |
| PulseX quote | on-chain Router02 | `chain/pulsex.ts` | via rpc-proxy |
| 9mm quote | on-chain QuoterV2 | `chain/nineMm.ts` | via rpc-proxy |
| Piteas | `sdk.piteas.io` | `chain/piteas.ts` | may need proxy later |
| Liberty quote | `apis.libertyswap.finance/v3/swap/quote` | `chain/liberty.ts` | **`/liberty-quote`** |
| Rubic quote | `api-v2.rubic.exchange/.../quoteBest` | `chain/rubic.ts` | **`/rubic-quote`** |
| ChangeNOW estimate | `vip-api.changenow.io/v3/exchange/estimate` | `chain/changenow.ts` | **`/changenow-quote`** |
| Kraken | public ticker (no key) | `chain/krakenTicker.ts` | CORS OK |
| Hyperlane IGP | Ethereum eth_call | `/hyperlane-igp-quote` | vite dev |
| Desk reach | mixed | `/desk-reach` | vite dev |
| HEX stakes | HEX token `stakeCount` / `stakeLists` | `chain/hexStakes.ts` | via rpc-proxy |
| 9mm metadata | `data.9mm.pro` | smoke only | HTTP |
| Coinbase | — | **skip** — no public quote API without key | `lab/fees/coinbase.md` |
| Liquid Loans | desk RPC + MCP `liquid_loans_*` | **live** vault face / hints / clear-sign · MCP optional | `lab/LIQUID-LOANS.md` |
| Phiat | desk RPC `getUserAccountData` + MCP `phiat_dashboard` | **live** `PhiatPanel` position strip + clear-sign · MCP optional | `lab/PHIAT.md` |
| Powercity | desk RPC TroveManager + SP contracts | **live** `PowercityCdpPanel` trove / SP face + clear-sign | `lab/ABI-FIRST.md` |
| PHUX | on-chain Vault `0x7F51…473c` + routeFinder | **live** `PhuxVaultFold` dig + guided join/exit · swap `userData` paste | `chain/phux.ts` |
| PHAME | desk RPC PositionRouter storage reads | **live** `PhamePerpFold` position face + clear-sign · path/prices paste | `chain/phame.ts` |
| Mintra NFT | `app.mintra.ai` | **door** — no public bag API filed | `modules/nft.ts` |

Smoke output: `lab/smoke-last.json` from `scripts/smoke-live-apis.mjs`.

```bash
npm run smoke
```

| Desk feature | API / source | Notes |
|--------------|--------------|-------|
| Wallet Watcher | rpc-proxy + Blockscout | live balances / tokentx |
| Gas strip | `eth_gasPrice` via rpc-proxy | `lib/gasLive.ts` |
| Kraken planning | `GET /kraken-ticker` → public REST | Fee Map $/unit one-click from Kraken node |
| Fee Map inbound compare | stamped `lastQuote` on Liberty / Rubic / ChangeNOW | no re-quote engine |
| Desk persist | `localStorage` + export JSON | `lastQuote` on node `.data` round-trips |

See also: `lab/DESK-REACH.md` · `src/lib/deskReachTargets.ts` · `lab/BACKLOG-PRUNE.md`.