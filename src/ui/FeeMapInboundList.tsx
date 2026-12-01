import type { InboundCompareRow } from "../fees/inboundQuoteCompare";

type Props = {
  rows: InboundCompareRow[];
  hint: string | null;
};

export function FeeMapInboundList({ rows, hint }: Props) {
  if (rows.length > 0) {
    return (
      <div className="fee-map-inbound-strip">
        {rows.map((row) => (
          <div
            key={`${row.venue}-${row.at}`}
            className={`fee-map-inbound-chip${
              row.isBest ? " fee-map-inbound-chip--best" : ""
            }`}
            title={row.detail}
          >
            {row.isBest ? "best net · " : ""}
            {row.venue}: {row.destLabel}
          </div>
        ))}
      </div>
    );
  }
  const emptyCopy =
    hint?.trim() ||
    "No fresh inbound stamps — quote Liberty, Rubic, or ChangeNOW on the desk.";
  return (
    <div className="hint fee-map-inbound-empty" role="status">
      Cheapest inbound: {emptyCopy}
    </div>
  );
}