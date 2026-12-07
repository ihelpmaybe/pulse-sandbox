/**
 * Average-user Coinbase walk steps — data only.
 * Face lives inside the Coinbase door (`RouteWalkPoster`), not a map module.
 *
 * Walk pack schema v1 (TODO-LIBRARY D1): each step has `kind`, optional `moduleId`, optional `params`.
 */

export const ROUTE_WALK_ID = "route-walk-cex" as const;

/** Ordered allowlist — must stay aligned with `walkPack.WALK_KIND_ALLOWLIST`. */
export const ROUTE_WALK_KINDS = [
  "door",
  "wallet",
  "bridge",
  "dex",
  "play",
  "stake",
  "lend",
  "chart",
  "data",
] as const;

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

const ROUTE_KIND_SET = new Set<string>(ROUTE_WALK_KINDS);

export function isRouteWalkKind(value: string): value is RouteWalkKind {
  return ROUTE_KIND_SET.has(value);
}

function isWalkParams(
  raw: unknown,
): raw is Record<string, string | number | boolean> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return false;
  return Object.values(raw).every(
    (v) => typeof v === "string" || typeof v === "number" || typeof v === "boolean",
  );
}

/** D1 step shape — kind required; module id + param hints encouraged for replay. */
export function isWalkSchemaStep(step: RouteWalkStep): boolean {
  if (!isRouteWalkKind(step.kind)) return false;
  if (step.moduleId !== undefined && typeof step.moduleId !== "string") return false;
  if (step.params !== undefined && !isWalkParams(step.params)) return false;
  return (
    typeof step.id === "string" &&
    typeof step.label === "string" &&
    typeof step.detail === "string"
  );
}

/** Built-in CEX walk must ship full schema (module + params on every step). */
export function builtinRouteWalkSchemaError(): string | null {
  for (const step of ROUTE_WALK_STEPS) {
    if (!isWalkSchemaStep(step)) {
      return `builtin step "${step.id}" failed walk schema v1 shape`;
    }
    if (!step.moduleId?.trim()) {
      return `builtin step "${step.id}" missing moduleId`;
    }
    if (!step.params || !Object.keys(step.params).length) {
      return `builtin step "${step.id}" missing params hints`;
    }
  }
  return null;
}

/** Unique module ids in walk order (for desk stamp / expandWalk). */
export function uniqueModuleIdsInWalkOrder(
  steps: readonly RouteWalkStep[],
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const step of steps) {
    const id = step.moduleId?.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

/**
 * Desk modules placed by `stampCexWalk` — includes Trezor signing hop not named on every walk step.
 */
export const STAMP_CEX_WALK_MODULE_IDS = [
  "onramp-coinbase",
  "network-ethereum",
  "pulse-bridge",
  "trade-pulsex",
  "trezor-wallet",
] as const;

/**
 * Desk `stampCexWalk` module list — minimal map modules (Trezor signing hop; Pulse RPC
 * steps stay on the walk poster / full expand, not this quick stamp).
 */
export function routeWalkModuleIdsForDeskStamp(): readonly string[] {
  return STAMP_CEX_WALK_MODULE_IDS;
}

/** Every step module id must be a known desk module (stamp set or pulse home RPC). */
export function routeWalkStepModuleAllowlist(): readonly string[] {
  const walkIds = uniqueModuleIdsInWalkOrder(ROUTE_WALK_STEPS);
  return [...new Set([...STAMP_CEX_WALK_MODULE_IDS, ...walkIds])];
}
