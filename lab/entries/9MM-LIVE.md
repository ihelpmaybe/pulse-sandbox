# 9mm trade · live quote path

**When:** 2026-11-28  
**Why:** HTTP swap API dead · desk uses on-chain quoters from data.9mm.pro.

## Contracts (PulseChain 369)

| Role | Address |
|------|---------|
| QuoterV2 `quoteExactInput` | `0x500260dd7c27ece20b89ea0808d05a13cf867279` |
| V3 SwapRouter `exactInput` | `0x7bE8fbe502191bBBCb38b02f2d4fA0D628301bEA` |
| Mixed-route quoter | `0xBa53762F281A293B6bE73C9D2d3b740C433635cA` (not wired) |
| V2 `getAmountsOut` | `0xcC73b59F8D7b7c532703bDfea2808a28a488cF47` |
| V3 NPM (LP NFT) | `0xCC05bf158202b4F461Ede8843d76dcd7Bbad07f2` |

## Desk

- `src/chain/nineMm.ts` — eth_call via `/rpc-proxy`
- `NineMmQuotePanel` on trade-9mm node · quote-only · **`lastQuote` on node** for Fee Map pull (same shape as PulseX)
- Status **Recheck** = 1 PLS→HEX on-chain quoter (not `9mm.pro` HTTP probe)
- `data.9mm.pro` USD hint on quote + PulseX LP panel
- Module reality: **live**

## Smoke (agent)

1000 PLS → HEX · V2 `amountOut` = `471169867` (8 dp HEX ≈ 4.71) · V3 best fee 500 = `472707279`

## Blockers / not done

- Mixed-route quoter path encoding
- Universal Router (`0x6541…f60d`) — app default; desk uses verified SwapRouter above
- In-desk position NFT list / tick picker (still 9mm.pro)
- Mint uses manual ticks + amounts (no quoter tie-in yet)