/**
 * Module registry — locked core vs shelf (user adds to the map).
 */
import type { Edge, Node } from "@xyflow/react";
import { makePulseNetworkNode } from "../NetworkNode";
import { MODULE_REGISTRY } from "./registryShelf";

export type { ModuleDef, ModuleKind } from "./registryTypes";

export type {
  ShelfGroup,
  ShelfSubgroup,
} from "./shelf";
export {
  SHELF_GROUP_LABELS,
  SHELF_GROUP_ORDER,
  SHELF_SUBGROUP_LABELS,
  SHELF_SUBGROUP_ORDER,
} from "./shelf";

export { MODULE_REGISTRY };

/** Edge Suite → Wallet when both land on the map. */
export function suiteWalletEdge(): Edge {
  return {
    id: "e-suite-wallet",
    source: "trezor-suite",
    target: "trezor-wallet",
    animated: true,
  };
}

export const LOCKED_MODULES = MODULE_REGISTRY.filter((m) => m.locked);
export const SHELF_MODULES = MODULE_REGISTRY.filter(
  (m) => !m.locked && !m.shelfHide,
);

export function lockedDeskNodes(): Node[] {
  return [makePulseNetworkNode({ x: 80, y: 160 })];
}

/** No core edge — network node owns RPC dropdown. */
export function lockedDeskEdges(): Edge[] {
  return [];
}