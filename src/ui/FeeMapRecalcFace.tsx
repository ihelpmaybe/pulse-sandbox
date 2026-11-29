import { formatUnits } from "../chain/pulsex";
import type { LiveStampMismatch } from "../fees/liveStampCheck";

export type FeeMapRecalcView = {
  amountIn: string;
  amountOut: string;
  totalCost: string;
  priceUsd: number;
  hopLines: string[];
  warnings: string[];
};

type Props = {
  decimals: number;
  pullToast: string | null;
  stampHint: string | null;
  pullNotes: string[] | null;
  stampMismatch: LiveStampMismatch | null;
  result: FeeMapRecalcView | null;
  onSetAmountFromStamp: () => void;
};

export function FeeMapRecalcFace({
  decimals,
  pullToast,
  stampHint,
  pullNotes,
  stampMismatch,
  result,
  onSetAmountFromStamp,
}: Props) {
  return (
    <>
      {pullToast ? (
        <div className="fee-map-pull-toast" role="status">
          {pullToast}
        </div>
      ) : null}

      {stampHint && !pullToast ? <div className="hint">{stampHint}</div> : null}

      {pullNotes?.length ? (
        <div
          className={`hint${pullNotes[0]?.startsWith("Nothing pulled") ? " warn" : ""}`}
        >
          {pullNotes.join(" · ")}
        </div>
      ) : null}

      {stampMismatch ? (
        <div
          className="hint warn"
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <span>LiveStamp ≠ amount ({stampMismatch.hopLabel})</span>
          <span className="fee-map-stamp-compare">
            <span title="Corridor start amount">
              corridor {formatUnits(stampMismatch.corridorIn, decimals, 8)}
            </span>
            <span className="fee-map-stamp-compare-sep">vs</span>
            <span title="Hop liveStamp amountInWei">
              stamp {formatUnits(stampMismatch.stampIn, decimals, 8)}
            </span>
          </span>
          <button
            type="button"
            onClick={onSetAmountFromStamp}
            title="Match start amount to stamp"
          >
            Set amountIn to stamp
          </button>
        </div>
      ) : null}

      {result ? (
        <div className="fee-map-net">
          <div className="fee-map-net-line">
            <span className="fee-map-net-in">{result.amountIn}</span>
            <span className="fee-map-net-arrow">→</span>
            <span className="fee-map-net-out">{result.amountOut}</span>
          </div>
          <div className="hint">
            fees ≈ {result.totalCost} · USD flats @ ${result.priceUsd}/unit
            (manual)
          </div>
          {result.hopLines.length ? (
            <div className="fee-map-hop-lines">
              {result.hopLines.map((line) => (
                <div key={line} className="hint">
                  {line}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      {result?.warnings.length ? (
        <div className="hint warn">{result.warnings.join(" · ")}</div>
      ) : null}
    </>
  );
}