# Phiat — desk clear-sign

**Status:** LendingPool + WETHGateway prepares + shelf `lend-phiat`.

| Piece | Value |
|-------|--------|
| Pool | `0x2409aF0251DCB89EE3Dee572629291f9B087c668` |
| Gateway | `0xABaB0c99eC3FE4b5858Eb54eD18dEDCA223a77B4` |
| Provider | `0x746fE703B81EA56499C62A447d67183C850DcAcA` |
| Code | `src/chain/phiat.ts` · `src/ui/PhiatPanel.tsx` |

Ops: deposit PLS (gateway) / ERC-20 · withdraw · borrow · repay (variable).

**Desk reads (live):** `fetchPhiatAccount` (`src/chain/phiat.ts`) → position strip on `PhiatPanel` — coll / debt / health via desk RPC + `coalesce` · read failures on card face (`hint warn`), not console-only.

**MCP:** `phiat_dashboard` is optional supplement — not required for desk clear-sign.

**Risk:** oracle incident ~2026-08 — desk clearsigns; does not vouch solvency.

Deep-link: https://dapp.phiat.io · MCP RO: `phiat_dashboard`
