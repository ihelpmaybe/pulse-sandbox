/**
 * Average-user Coinbase walk steps — data only.
 * Face lives inside the Coinbase door (`RouteWalkPoster`), not a map module.
 */

export const ROUTE_WALK_ID = "route-walk-cex" as const;

export type RouteWalkKind =
  | "door"
  | "wallet"
  | "bridge"
  | "dex"
  | "play"
  | "stake"
  | "lend"
  | "chart"
  | "data";

export type RouteWalkStep = {
  id: string;
  label: string;
  detail: string;
  kind: RouteWalkKind;
  moduleId?: string;
  params?: Record<string, string | number | boolean>;
};

/** Left→right story a real cash-in / cash-out user walks. */
export const ROUTE_WALK_STEPS: readonly RouteWalkStep[] = [
  {
    id: "bank-in",
    label: "Bank",
    detail: "debit / ACH",
    kind: "door",
  },
  {
    id: "cb-buy",
    label: "Coinbase",
    detail: "buy ETH",
    kind: "door",
  },
  {
    id: "withdraw",
    label: "Your wallet",
    detail: "withdraw ETH",
    kind: "wallet",
  },
  {
    id: "eth-rpc",
    label: "Ethereum",
    detail: "ETH RPC · land",
    kind: "wallet",
  },
  {
    id: "omni-in",
    label: "OmniBridge",
    detail: "ETH → Pulse",
    kind: "bridge",
  },
  {
    id: "pulse-rpc",
    label: "Pulse RPC",
    detail: "chainId 369",
    kind: "play",
  },
  {
    id: "pulsex",
    label: "PulseX",
    detail: "bridged → PLS",
    kind: "dex",
  },
  {
    id: "play",
    label: "Use Pulse",
    detail: "trade · LP · lend",
    kind: "play",
  },
  {
    id: "sell",
    label: "Sell bag",
    detail: "back to bridged",
    kind: "dex",
  },
  {
    id: "omni-out",
    label: "OmniBridge",
    detail: "burn → claim ETH",
    kind: "bridge",
  },
  {
    id: "cb-sell",
    label: "Coinbase",
    detail: "deposit · sell",
    kind: "door",
  },
  {
    id: "bank-out",
    label: "Bank",
    detail: "cash out",
    kind: "door",
  },
] as const;
