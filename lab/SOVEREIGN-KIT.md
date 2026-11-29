# Sovereign Action Kit

**Law:** tools first → actions on the kit → if a gap appears, fix the tool, then resume.

## Kit (do not reinvent per panel)

| Piece | Path |
|-------|------|
| Plan / hook | `src/lab/clearSignFlow.ts` (`useClearSignFlow`, `ClearSignPlan`) |
| Broadcast | `src/lab/signDeskTx.ts` (Connect · Anvil Test HD) |
| Preview UI | `src/ui/ClearSignTxSummary.tsx` |
| Backlog | `src/chain/actions/sovereignBacklog.ts` |
| Wallet basics | `src/chain/actions/walletBasics.ts` + `WalletActionsPanel` |

## How to add an on-chain capability

1. **ABI face first** — `fetchContractFace` / Desk Reach dig / `scripts/abi-face.mjs` (see `ABI-FIRST.md`). Write list = the component’s jobs.
2. Check backlog status (`live` / `kit` / `needs-tool` / `door`).
3. If `needs-tool` — encode only functions that appear on the verified write face.
4. `prepareX(…) → ClearSignPlan` (approve then call as needed).
5. Panel: `arm(plan)` → `ClearSignTxSummary` → `confirm()`.
6. Flip backlog row to `live`. Wire shelf module only if it needs its own card.

## First wave order

1. Wallet send / approve / revoke / wrap — **live** (Wallet Watcher)
2. PulseX removeLiquidityETH — **live** (LP Remove)
3. OmniBridge relayTokens deposit/burn — **live** (Bridge fold; ETH RPC for inbound)
4. Liquid Loans vault ops — **live** (shelf Liquid Loans)
5. **Next tools:** OmniBridge ETH claim · PulseX farms · 9mm V3 · SortedVault hints
6. Long tail from `sovereignBacklog.ts`

Doors (Coinbase, Coast custodial) stay doors unless real contracts appear.
