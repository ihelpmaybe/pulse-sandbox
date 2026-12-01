/** Hedron shelf face — HSI Watch (Live) · mint at hedron.pro (HQ). */
import { HEDRON_HUB } from "../modules/hedronHub";

export function HedronHubStrip() {
  return (
    <div className="nodrag hedron-hub-strip" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
      <a
        className="primary"
        href={HEDRON_HUB.watchLive}
        target="_blank"
        rel="noopener noreferrer"
      >
        HSI Watch · Live
      </a>
      <a
        className="secondary"
        href={HEDRON_HUB.mintHq}
        target="_blank"
        rel="noopener noreferrer"
      >
        Mint · hedron.pro
      </a>
    </div>
  );
}