import type { Node } from "@xyflow/react";
import { tallyDeskFees, type DeskOptSuggestion } from "./deskFeeTally";

type Props = {
  nodes: Node[];
  /** Last “Suggest opt” / Apply result — strip shows under the tally. */
  suggestion?: DeskOptSuggestion | null;
};

/** Top-bar Fee Map — tallies packs from doors on the canvas (not a module). */
export function FeeStripHint({ nodes, suggestion }: Props) {
  const tally = tallyDeskFees(nodes);
  const optLine = suggestion?.line ?? tally.nextHop;
  const optTitle = suggestion?.title ?? tally.title;
  return (
    <span className="fee-strip-cluster" title={tally.title}>
      <span className="fee-strip-brand" title="About how much you keep after fees">
        Fees
      </span>
      <span className={`fee-strip-hint${tally.found ? "" : " fee-strip-cta"}`}>
        {tally.face}
      </span>
      {optLine ? (
        <span className="fee-strip-opt" title={optTitle}>
          {optLine}
        </span>
      ) : null}
    </span>
  );
}

/** @deprecated Import from `./feeMapNodeRead` — re-export for old paths. */
export {
  feeMapAmountInFromNodes,
  feeMapPlanningTokenFromNodes,
  type FeeMapPlanningToken,
} from "./feeMapNodeRead";
