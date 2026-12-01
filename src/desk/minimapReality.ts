import { realityForModule } from "../modules/reality";

/** Bump vs shelf badges — minimap sits on #0c0e12; fee nodes need extra separation. */
const MINIMAP_REALITY: Record<string, string> = {
  live: "#3a6b52",
  door: "#5c4a32",
  local: "#3a4f68",
  down: "#6b3a3a",
  unknown: "#3a404c",
};

const MINIMAP_FEE_IDS = new Set(["fee-map-main", "route-opt-main"]);

export function minimapNodeColor(nodeId: string): string {
  if (MINIMAP_FEE_IDS.has(nodeId)) return "#52a878";
  return MINIMAP_REALITY[realityForModule(nodeId)] ?? MINIMAP_REALITY.unknown;
}