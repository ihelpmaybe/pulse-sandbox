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
    moduleId: "onramp-coinbase",
    params: { service: "bank deposit" },
    label: "Bank",
    detail: "authorize payment with your bank",
    kind: "door",
  },
  {
    id: "cb-buy",
    moduleId: "onramp-coinbase",
    params: { asset: "ETH" },
    label: "Coinbase",
    detail: "buy ETH on Coinbase",
    kind: "door",
  },
  {
    id: "withdraw",
    moduleId: "onramp-coinbase",
    params: { asset: "ETH", chainId: 1 },
    label: "Coinbase withdrawal",
    detail: "send ETH from Coinbase to your wallet",
    kind: "door",
  },
  {
    id: "eth-rpc",
    moduleId: "network-ethereum",
    params: { chainId: 1 },
    label: "Ethereum",
    detail: "ETH RPC · land",
    kind: "wallet",
  },
  {
    id: "omni-in",
    moduleId: "pulse-bridge",
    params: { fromChainId: 1, toChainId: 369 },
    label: "OmniBridge",
    detail: "ETH → Pulse",
    kind: "bridge",
  },
  {
    id: "pulse-rpc",
    moduleId: "network-pulsechain",
    params: { chainId: 369 },
    label: "Pulse RPC",
    detail: "chainId 369",
    kind: "play",
  },
  {
    id: "pulsex",
    moduleId: "trade-pulsex",
    params: { outputAsset: "PLS" },
    label: "PulseX",
    detail: "bridged → PLS",
    kind: "dex",
  },
  {
    id: "play",
    moduleId: "network-pulsechain",
    params: { chainId: 369 },
    label: "Use Pulse",
    detail: "trade · LP · lend",
    kind: "play",
  },
  {
    id: "sell",
    moduleId: "trade-pulsex",
    params: { chainId: 369 },
    label: "Sell bag",
    detail: "back to bridged",
    kind: "dex",
  },
  {
    id: "omni-out",
    moduleId: "pulse-bridge",
    params: { fromChainId: 369, toChainId: 1 },
    label: "OmniBridge",
    detail: "burn → claim ETH",
    kind: "bridge",
  },
  {
    id: "cb-sell",
    moduleId: "onramp-coinbase",
    params: { asset: "ETH" },
    label: "Coinbase",
    detail: "check the deposit on Coinbase, then sell there",
    kind: "door",
  },
  {
    id: "bank-out",
    moduleId: "onramp-coinbase",
    params: { service: "bank payout" },
    label: "Bank",
    detail: "request a bank payout on Coinbase",
    kind: "door",
  },
] as const;
