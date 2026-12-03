/** Generic walk checklist grid — file/share packs, not only built-in CEX. */
import type { RouteWalkKind, RouteWalkStep } from "../modules/route-walk";
import type { WalkPackV1 } from "../modules/walkPack";
import { formatAmt } from "../desk/portfolioBagCache";

const KIND_CLASS: Record<RouteWalkKind, string> = {
  door: "route-walk-step--door",
  wallet: "route-walk-step--wallet",
  bridge: "route-walk-step--bridge",
  dex: "route-walk-step--dex",
  play: "route-walk-step--play",
  stake: "route-walk-step--play",
  lend: "route-walk-step--play",
  chart: "route-walk-step--dex",
  data: "route-walk-step--wallet",
};

type Props = {
  children?: import("react").ReactNode;
  steps: readonly RouteWalkStep[];
  title?: string;
  summary?: string;
  packHash?: string;
  defaultOpen?: boolean;
};

export function WalkPackPoster({
  steps,
  children,
  title,
  summary,
  packHash,
  defaultOpen = false,
}: Props) {
  const head =
    summary ??
    (title ? `${title} · ${steps.length} steps` : `Walk · ${steps.length} steps`);
  return (
    <details className="route-walk-in-card nodrag nopan" open={defaultOpen || undefined}>
      <summary title={title}>{head}</summary>
      {packHash ? (
        <p className="walk-pack-hash" title="Content hash">
          pack {packHash.slice(0, 12)}…
        </p>
      ) : null}
      <ol className="route-walk-grid" aria-label={title ?? "Walk steps"}>
        {steps.map((step, i) => (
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
      {children}
    </details>
  );
}

export function WalkPackPosterFromV1({
  pack,
  defaultOpen,
}: {
  pack: WalkPackV1;
  defaultOpen?: boolean;
}) {
  const bag = pack.data?.bag;
  return (
    <WalkPackPoster
      steps={pack.walk.steps}
      title={pack.walk.title ?? pack.walk.id}
      packHash={pack.provenance.sha256}
      defaultOpen={defaultOpen}
    >
      {bag && Array.isArray(bag.holdings) && (
        <details>
          <summary>Portfolio snapshot from file · {bag.holdings.length} holdings</summary>
          {typeof bag.at === "string" && <p>Recorded {bag.at}</p>}
          <ul>
            {bag.holdings.map((holding, index) =>
              holding && typeof holding.symbol === "string" && Number.isFinite(holding.amount)
                ? <li key={index}>{holding.symbol} · {formatAmt(holding.amount)}</li>
                : null,
            )}
          </ul>
        </details>
      )}
    </WalkPackPoster>
  );
}
