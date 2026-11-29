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

Deep-link: https://liquidloans.io · MCP RO: `liquid_loans_*`
