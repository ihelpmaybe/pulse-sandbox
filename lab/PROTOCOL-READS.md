# Protocol reads (WAVE 100 · 71–78)

All on-chain paths use `rpcCall` + `coalesce` (`src/lib/polite.ts`). No invented addresses — lab / vault pins only.

| # | Lane | Status | Hook |
|---|------|--------|------|
| 71 | HEX global share rate | **done** | `chain/hexGlobal.ts` → `globals()` + `currentDay` on pHEX · Coins face line when HEX selected |
| 72 | PulseX top pair (factory) | **done (core dig)** | `PULSEX_V2_FACTORY` `0x29eA…C523` + `chain/pulsexFactoryDig.ts` · compares HEX/WPLS vs PLSX/WPLS only — not `allPairsLength` scan |
| 73 | INC day data | **skip** | No free INC subgraph in desk; on-chain `dailyData` range = heavy |
| 74 | Liquid Loans | **desk live** | `LiquidLoansPanel` vault face + SortedVaults hints + clear-sign · MCP `liquid_loans_*` optional supplement · `lab/LIQUID-LOANS.md` |
| 75 | PhiAT | **note** | Door **https://dapp.phiat.io** · agent MCP `phiat_dashboard` — no browser eth_call in v1 · `lab/PHIAT.md` |
| 76 | Bridged USDC `totalSupply` | **done** | `0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07` · `chain/usdcSupply.ts` · Coins face when USDC selected |
| 77 | Validator oracle | **skip** | No pinned oracle contract in lab — MCP / explorer only |
| 78 | OmniBridge deposit watch | **skip** | Too heavy for desk poll; fee bps still `chain/omnibridgeFees.ts` |

See: `chain/hexStakes.ts` (per-wallet stakes) · `chain/pulsexPoolRead.ts` (factory → pair reserves) · `lab/PULSEX-LP-DEX.md`.