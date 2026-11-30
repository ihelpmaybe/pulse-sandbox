/** Compact average-walk face — lives inside Coinbase door, not a map module. */
import {
  ROUTE_WALK_STEPS,
  type RouteWalkKind,
} from "../modules/route-walk";

const KIND_CLASS: Record<RouteWalkKind, string> = {
  door: "route-walk-step--door",
  wallet: "route-walk-step--wallet",
  bridge: "route-walk-step--bridge",
  dex: "route-walk-step--dex",
  play: "route-walk-step--play",
};

type Props = {
  /** Collapsed by default inside the door card. */
  defaultOpen?: boolean;
};

export function RouteWalkPoster({ defaultOpen = false }: Props) {
  return (
    <details className="route-walk-in-card nodrag nopan" open={defaultOpen || undefined}>
      <summary title="Bank → Coinbase → ETH → Omni → Pulse → out">
        Average walk · {ROUTE_WALK_STEPS.length} steps
      </summary>
      <ol className="route-walk-grid" aria-label="CEX average walk">
        {ROUTE_WALK_STEPS.map((step, i) => (
          <li
            key={step.id}
            className={`route-walk-chip ${KIND_CLASS[step.kind]}`}
          >
            <span className="route-walk-num">{i + 1}</span>
            <span className="route-walk-label">{step.label}</span>
            <span className="route-walk-detail">{step.detail}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}
