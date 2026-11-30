/** Hoodi testnet swap card — shelf id. Chain calls live in chain/hoodiSwap.ts. */

export const HOODI_SWAP_ID = "trade-hoodi" as const;

export const HOODI_SWAP_MODULE = {
  id: HOODI_SWAP_ID,
  type: "hoodi-swap" as const,
  label: "Hoodi swap",
  law: "Hoodi only · wrap ETH to WETH · deposit for vault shares",
} as const;

export type HoodiSwapNodeData = {
  label: string;
  law: string;
};

export function defaultHoodiSwapNodeData(): HoodiSwapNodeData {
  return {
    label: HOODI_SWAP_MODULE.label,
    law: HOODI_SWAP_MODULE.law,
  };
}
