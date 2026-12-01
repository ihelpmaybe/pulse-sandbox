/**
 * Path labels on auto-wired corridor edges.
 * Average CEX walk: bank → Coinbase → withdraw ETH → OmniBridge → PulseX (bridged→PLS).
 * Not “on-ramp dumps into bridge.”
 */

export function corridorEdgeBpsLabel(edgeId: string): string | null {
  if (edgeId === "e-watch-portfolio" || edgeId === "e-rpc-pulsex") return null;
  if (edgeId === "e-onramp-bridge" || edgeId.endsWith("-bridge")) {
    return "withdraw ETH → bridge";
  }
  if (edgeId === "e-bridge-pulsex") {
    return "bridged → PLS · ~30 bps";
  }
  if (
    edgeId.endsWith("-pulsex") ||
    edgeId === "e-provex-pulsex"
  ) {
    return "~30 bps";
  }
  if (edgeId === "e-bridge-piteas" || edgeId === "e-bridge-9mm") {
    return "bridged → PLS";
  }
  if (edgeId.endsWith("-feemap") || edgeId === "e-pulsex-feemap" || edgeId === "e-provex-feemap") {
    return "fee";
  }
  if (edgeId === "e-onramp-provex") return "alt rail";
  return null;
}