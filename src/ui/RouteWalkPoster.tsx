/** Screenshot face — Coinbase → Pulse → Coinbase horizontal walk. */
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

export function RouteWalkPoster() {
  return (
    <div className="route-walk-poster nodrag nopan">
      <div className="route-walk-kicker">Average user route</div>
      <h2 className="route-walk-title">Coinbase → Pulse → Coinbase</h2>
      <p className="route-walk-sub">
        Coinbase → ETH RPC → OmniBridge → Pulse RPC · play · bridge out · cash
        out
      </p>
      <ol className="route-walk-rail" aria-label="CEX round-trip steps">
        {ROUTE_WALK_STEPS.map((step, i) => (
          <li key={step.id} className="route-walk-item">
            {i > 0 ? (
              <span className="route-walk-arrow" aria-hidden>
                →
              </span>
            ) : null}
            <div className={`route-walk-step ${KIND_CLASS[step.kind]}`}>
              <span className="route-walk-num">{i + 1}</span>
              <span className="route-walk-label">{step.label}</span>
              <span className="route-walk-detail">{step.detail}</span>
            </div>
          </li>
        ))}
      </ol>
      <div className="route-walk-legend" aria-hidden>
        <span className="route-walk-leg route-walk-step--door">Door</span>
        <span className="route-walk-leg route-walk-step--wallet">Wallet</span>
        <span className="route-walk-leg route-walk-step--bridge">Bridge</span>
        <span className="route-walk-leg route-walk-step--dex">DEX</span>
        <span className="route-walk-leg route-walk-step--play">On Pulse</span>
      </div>
    </div>
  );
}
