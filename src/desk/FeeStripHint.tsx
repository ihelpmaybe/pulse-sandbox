/**
 * Fee essays left the status strip (human topbar cut).
 * Keep re-exports so old fee-map helpers still resolve.
 */

/** @deprecated Fee strip removed from topbar — import tally from deskFeeTally if needed. */
export function FeeStripHint(): null {
  return null;
}

/** @deprecated Import from `./feeMapNodeRead` — re-export for old paths. */
export {
  feeMapAmountInFromNodes,
  feeMapPlanningTokenFromNodes,
  type FeeMapPlanningToken,
} from "./feeMapNodeRead";
