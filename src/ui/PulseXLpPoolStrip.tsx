import type { CoinDef } from "../modules/coins";
import { fmtUsd } from "../lib/dexscreener";
import { formatAgeLabel } from "./useQuoteGate";

type Props = {
  pairLabel: string;
  fullPair?: string;
  poolStatus: string;
  poolAt: number | null;
  poolStale: boolean;
  poolOk: boolean;
  reserveLine: string | null;
  liqUsd: number | null;
  nineMmUsd: number | null;
  token: CoinDef | undefined;
  onRefresh: () => void;
};

/** v2 pool face strip + reserve/TVL hints — shared age labels with trade Recheck. */
export function PulseXLpPoolStrip({
  pairLabel,
  fullPair,
  poolStatus,
  poolAt,
  poolStale,
  poolOk,
  reserveLine,
  liqUsd,
  nineMmUsd,
  token,
  onRefresh,
}: Props) {
  return (
    <>
      <div className="lp-pool-strip">
        <span className="lp-pool-label">v2 pool</span>
        <span className="lp-pool-meta" title={poolOk ? fullPair : undefined}>
          {poolOk ? pairLabel : poolStatus}
          {poolOk && poolAt != null
            ? poolStale
              ? ` · stale · ${formatAgeLabel(poolAt)}`
              : ` · ${formatAgeLabel(poolAt)}`
            : null}
        </span>
        <button type="button" onClick={onRefresh}>
          ↻
        </button>
      </div>
      {poolStale ? (
        <div className="hint warn">pool face stale &gt;2m — refresh ↻</div>
      ) : null}
      {reserveLine ? (
        <div className="hint addr-live">reserves {reserveLine}</div>
      ) : null}
      {liqUsd !== null ? (
        <div className="hint">DexScreener TVL ~{fmtUsd(liqUsd, 0)}</div>
      ) : null}
      {nineMmUsd !== null ? (
        <div
          className="hint"
          title="data.9mm.pro price hint — not PulseX on-chain reserves"
        >
          9mm data ~${nineMmUsd.toFixed(4)} {token?.symbol} · not PulseX reserves
        </div>
      ) : null}
    </>
  );
}