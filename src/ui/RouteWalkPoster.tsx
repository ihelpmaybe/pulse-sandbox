/** Compact average-walk face — lives inside Coinbase door, not a map module. */
import { ROUTE_WALK_STEPS, type RouteWalkStep } from "../modules/route-walk";
import type { WalkPackV1 } from "../modules/walkPack";
import { WalkPackPoster } from "./WalkPackPoster";

type Props = {
  /** Collapsed by default inside the door card. */
  defaultOpen?: boolean;
  /** Optional pack — defaults to built-in CEX steps. */
  pack?: WalkPackV1;
  steps?: readonly RouteWalkStep[];
};

export function RouteWalkPoster({
  defaultOpen = false,
  pack,
  steps = pack?.walk.steps ?? ROUTE_WALK_STEPS,
}: Props) {
  return (
    <WalkPackPoster
      steps={steps}
      title={pack?.walk.title ?? "Average walk"}
      summary={`Average walk · ${steps.length} steps`}
      packHash={pack?.provenance.sha256}
      defaultOpen={defaultOpen}
    />
  );
}
