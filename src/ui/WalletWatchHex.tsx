import { useEffect, useState } from "react";
import type { HexGlobalFace } from "../chain/hexGlobal";
import type { HexStakeSummary } from "../chain/hexStakes";
import { formatAgeLabel } from "./useQuoteGate";

type Props = {
  hexStakes: HexStakeSummary | null;
  hexGlobal?: HexGlobalFace | null;
  hexGlobalAt?: number | null;
  /** T-share already on main strip — stakes summary omits duplicate globals line. */
  shareOnMainStrip?: boolean;
};

export function WalletWatchHex({
  hexStakes,
  hexGlobal,
  hexGlobalAt,
  shareOnMainStrip = false,
}: Props) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (shareOnMainStrip || hexGlobalAt == null) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [hexGlobalAt, shareOnMainStrip]);

  const shareAge =
    hexGlobalAt != null ? formatAgeLabel(hexGlobalAt) : null;
  const shareLine =
    hexGlobal?.ok === true
      ? `T-share ${hexGlobal.tShareRateHexLabel} HEX · day ${hexGlobal.currentDay}${shareAge ? ` · ${shareAge}` : ""}`
      : null;

  const stakesOk = hexStakes?.ok === true ? hexStakes : null;
  const hasStakes = Boolean(stakesOk && stakesOk.stakeCount > 0);

  if (shareOnMainStrip) {
    if (!hasStakes) return null;
  } else {
    if (!shareLine && !hasStakes) return null;
    if (!stakesOk || !hasStakes) {
      return (
        <div
          className="ww-hex"
          title="HEX globals() via rpc-proxy · coalesced with Coins"
        >
          <span>{shareLine}</span>
        </div>
      );
    }
  }

  if (!stakesOk || !hasStakes) return null;

  return (
    <details className="ww-hex-details" open={stakesOk.stakeCount <= 3}>
      <summary className="ww-hex" title="HEX contract stakeLists via RPC">
        <span>
          HEX stakes {stakesOk.stakeCount}
          {stakesOk.truncated ? "+" : ""}
        </span>
        <span>
          face {stakesOk.shown} · ≈{stakesOk.totalFormatted} HEX
        </span>
      </summary>
      <ul className="ww-hex-rows">
        {stakesOk.rows.map((row) => (
          <li key={row.index}>
            <span className="idx">#{row.index}</span>
            <span className="days">{row.stakedDays}d</span>
            <span className="amt">{row.formattedHex} HEX</span>
          </li>
        ))}
        {stakesOk.truncated ? (
          <li className="ww-hex-more muted">
            +{stakesOk.stakeCount - stakesOk.shown} more on-chain
          </li>
        ) : null}
      </ul>
    </details>
  );
}