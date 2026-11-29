/** PulseX LP — Router02 add/remove liquidity (calldata + device sign in-panel). */

export const PULSEX_LP_MODULE = {
  id: "trade-pulsex-lp",
  type: "pulsex-lp" as const,
  label: "PulseX LP",
  notes:
    "v2 reserves read · ratio quote · addLiquidityETH · approve token · slippage mins",
} as const;