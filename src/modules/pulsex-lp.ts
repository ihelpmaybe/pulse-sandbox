/** PulseX LP — V2 Router02 add/remove liquidity (calldata + device sign in-panel). */

export const PULSEX_LP_MODULE = {
  id: "trade-pulsex-lp",
  type: "pulsex-lp" as const,
  label: "PulseX LP V2",
  notes:
    "V2 reserves read · Router02 · ratio quote · addLiquidityETH · approve token · slippage mins · V1 pools are external",
} as const;