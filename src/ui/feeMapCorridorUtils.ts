import type { Corridor } from "../fees/types";

export function patchCorridor(
  base: Corridor,
  patch: Partial<Corridor> | ((c: Corridor) => Corridor),
): Corridor {
  return typeof patch === "function" ? patch(base) : { ...base, ...patch };
}

export function sumSlippageBps(corridor: Corridor): number {
  let total = 0;
  for (const hop of corridor.hops) {
    for (const leg of hop.legs) {
      if (leg.kind === "slippage" && typeof leg.bps === "number") {
        total += leg.bps;
      }
    }
  }
  return total;
}
