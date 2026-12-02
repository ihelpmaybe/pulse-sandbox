/** Generic walk checklist grid — file/share packs, not only built-in CEX. */
import type { RouteWalkKind, RouteWalkStep } from "../modules/route-walk";
import type { WalkPackV1 } from "../modules/walkPack";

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
  steps: readonly RouteWalkStep[];
  title?: string;
  summary?: string;
  packHash?: string;
  defaultOpen?: boolean;
};

export function WalkPackPoster({
  steps,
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
  return (
    <WalkPackPoster
      steps={pack.walk.steps}
      title={pack.walk.title ?? pack.walk.id}
      packHash={pack.provenance.sha256}
      defaultOpen={defaultOpen}
    />
  );
}