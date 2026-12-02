# Protocol reads (WAVE 100 · 71–81)

All on-chain paths use `rpcCall` + `coalesce` (`src/lib/polite.ts`). No invented addresses — lab / vault pins only.

| # | Lane | Status | Hook |
|---|------|--------|------|
| 71 | HEX global share rate | **done** | `chain/hexGlobal.ts` → `globals()` + `currentDay` on pHEX · Coins face line when HEX selected |
| 72 | PulseX top pair (factory) | **done (core dig)** | `PULSEX_V2_FACTORY` `0x29eA…C523` + `chain/pulsexFactoryDig.ts` · compares HEX/WPLS vs PLSX/WPLS only — not `allPairsLength` scan |
| 73 | INC day data | **skip** | No free INC subgraph in desk; on-chain `dailyData` range = heavy |
| 74 | Liquid Loans | **desk live** | `LiquidLoansPanel` vault face + SortedVaults hints + clear-sign · MCP `liquid_loans_*` optional supplement · `lab/LIQUID-LOANS.md` |
| 75 | PhiAT | **desk live** | `PhiatPanel` · `fetchPhiatAccount` (coll / debt / health) + clear-sign · MCP `phiat_dashboard` optional · `lab/PHIAT.md` |
| 76 | Bridged USDC `totalSupply` | **done** | `0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07` · `chain/usdcSupply.ts` · Coins face when USDC selected |
| 77 | Validator oracle | **skip** | No pinned oracle contract in lab — MCP / explorer only |
| 78 | OmniBridge deposit watch | **skip** | Too heavy for desk poll; fee bps still `chain/omnibridgeFees.ts` |
| 79 | Powercity EARN / FLEX | **desk live** | `PowercityCdpPanel` · `fetchPcTroveFace` + `fetchPcSpFaceBalances` (earn/flex trove + SP rows) + clear-sign · doors optional · `lab/ABI-FIRST.md` |
| 80 | PHUX Vault | **desk live** | `PhuxVaultFold` · `digPhuxVaultFace` + guided join/exit clear-sign · swap still needs `userData` paste · `chain/phux.ts` |
| 81 | PHAME perp | **desk live** | `PhamePerpFold` · `fetchPhamePositionFace` when path+index set + clear-sign · catalog from phame.io paste · `chain/phame.ts` |

See: `chain/hexStakes.ts` (per-wallet stakes) · `chain/pulsexPoolRead.ts` (factory → pair reserves) · `lab/PULSEX-LP-DEX.md`.