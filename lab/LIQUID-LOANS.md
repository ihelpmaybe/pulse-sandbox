# Liquid Loans — desk clear-sign

**Status:** BorrowerOperations prepare + shelf module `lend-liquidloans` live (Action Kit).

| Piece | Path |
|-------|------|
| Contracts | `src/chain/liquidLoans.ts` (MCP `liquid_loans_system` 2026-11-28) |
| Panel | `src/ui/LiquidLoansPanel.tsx` |
| Node | `src/LiquidLoansNode.tsx` |

Ops: open / addColl / withdrawLUSD / repayLUSD / closeTrove. Preview pulls **SortedVaults** insert hints (`src/chain/liquidLoansHints.ts`).

**Stability Pool:** `prepareLlSpDeposit` / `prepareLlSpWithdraw` / `prepareLlSpClaimPlsGain` (`withdrawPLSGainToVault`) · fold `LiquidLoansStabilityFold`.

**Redeem:** `prepareLlRedeemUsdl` (`VaultManager.redeemCollateral`) · `fetchLlRedemptionFirstHint` (SortedVaults.getLast) · fold `LiquidLoansRedeemFold`.

**Desk reads (live):** vault face strip on `LiquidLoansPanel` — `fetchLlEntireDebtColl` (coll / debt / NICR / liq ~USDL/PLS) via desk RPC; failures use `hint warn` on the card face. Preview ops call `fetchLlHintsForOp` (SortedVaults); SP claim + redeem folds call `fetchLlHintsForSpPlsGain` / `fetchLlRedemptionFirstHint` — hint/RPC failures on fold face, not console-only.

**MCP:** `liquid_loans_*` is optional supplement — not required for desk clear-sign.

Deep-link: https://liquidloans.io · MCP RO: `liquid_loans_*`
