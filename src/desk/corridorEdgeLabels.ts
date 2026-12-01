/**
 * Path labels on auto-wired corridor edges.
 * Average CEX walk: bank → Coinbase → withdraw ETH → OmniBridge → PulseX (bridged→PLS).
 * Not “on-ramp dumps into bridge.”
 */

export function corridorEdgeBpsLabel(edgeId: string): string | null {
  if (edgeId === "e-watch-portfolio" || edgeId === "e-rpc-pulsex") return null;
  /* hours-015 — path story lines keep a path label */
  if (edgeId === "e-onramp-bridge" || edgeId.endsWith("-bridge")) {
    return "path · withdraw ETH → bridge";
  }
  if (edgeId === "e-bridge-pulsex") {
    return "path · bridged → PLS · ~30 bps";
  }
  if (edgeId.endsWith("-pulsex") || edgeId === "e-provex-pulsex") {
    return "path · ~30 bps";
  }
  if (edgeId === "e-bridge-piteas" || edgeId === "e-bridge-9mm") {
    return "path · bridged → PLS";
  }
  if (
    edgeId.endsWith("-feemap") ||
    edgeId === "e-pulsex-feemap" ||
    edgeId === "e-provex-feemap"
  ) {
    return "path · fee";
  }
  if (edgeId === "e-onramp-provex") return "path · alt rail";
  if (edgeId.includes("provex") || edgeId.includes("coast") || edgeId.includes("onramp")) {
    return "path";
  }
  return null;
}