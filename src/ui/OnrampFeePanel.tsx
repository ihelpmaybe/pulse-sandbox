import { useCallback, useMemo } from "react";
import { useReactFlow } from "@xyflow/react";
import { feeMapAmountInFromNodes } from "../desk/feeMapNodeRead";
import {
  buildOnrampFeeHop,
  parseOnrampFees,
  summarizeOnrampPack,
  type OnrampFeeFields,
  type OnrampNodeData,
} from "../modules/onramp";
type Props = {
  nodeId: string;
  data: OnrampNodeData;
};

function parseNum(raw: string, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function feeMapAmountWarn(
  nodes: { type?: string; data?: unknown }[],
): string | null {
  const amountIn = feeMapAmountInFromNodes(nodes);
  /* null should not happen — top-bar planning defaults to $100 */
  if (amountIn === null) return null;
  const raw = amountIn.trim();
  if (!raw) {
    return "advanced Fee Map node · set start amount > 0 for pct math";
  }
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) {
    return "Fee Map amount must be > 0";
  }
  return null;
}

export function OnrampFeePanel({ nodeId, data }: Props) {
  const { updateNodeData, getNodes } = useReactFlow();

  const fees = useMemo(() => parseOnrampFees(data.feeHop), [data.feeHop]);

  const amountWarn = useMemo(
    () => feeMapAmountWarn(getNodes()),
  [getNodes]);

  const commit = useCallback(
    (patch: Partial<OnrampFeeFields> & { venueLabel?: string }) => {
      const nextVenue = patch.venueLabel ?? data.venueLabel;
      const nextFees: OnrampFeeFields = {
        spreadBps: patch.spreadBps ?? fees.spreadBps,
        fixedUsd: patch.fixedUsd ?? fees.fixedUsd,
        withdrawalUsd: patch.withdrawalUsd ?? fees.withdrawalUsd,
      };
      updateNodeData(nodeId, {
        venueLabel: nextVenue,
        feeHop: buildOnrampFeeHop(
          nextVenue,
          nextFees,
          data.feeHop.id,
          data.feeHop.role ?? "onramp",
        ),
      });
    },
    [data.feeHop.id, data.feeHop.role, data.venueLabel, fees, nodeId, updateNodeData],
  );

  const summary = useMemo(
    () => summarizeOnrampPack(data.venueLabel, fees),
    [data.venueLabel, fees],
  );

  const spreadPctDisplay = (fees.spreadBps / 100).toFixed(2);

  return (
    <div className="pulsex-trade nodrag">
      <div className="hint law">
        fee pack · manual legs · top-bar Fee Map scores $100→10× from this pack
      </div>
      {amountWarn ? (
        <div className="hint warn" title="Corridor Recalc uses amountIn × spread bps">
          {amountWarn}
        </div>
      ) : null}

      <label className="amount-label">
        Venue label
        <input
          type="text"
          value={data.venueLabel}
          onChange={(e) => commit({ venueLabel: e.target.value.trim() || "Coinbase" })}
          spellCheck={false}
        />
      </label>

      <div className="swap-row" style={{ gridTemplateColumns: "1fr 1fr 1fr" }}>
        <label>
          Spread (bps)
          <input
            type="number"
            min={0}
            step={1}
            value={fees.spreadBps}
            onChange={(e) =>
              commit({ spreadBps: parseNum(e.target.value, fees.spreadBps) })
            }
          />
        </label>
        <label>
          Trade ($)
          <input
            type="number"
            min={0}
            step={0.01}
            value={fees.fixedUsd}
            onChange={(e) =>
              commit({ fixedUsd: parseNum(e.target.value, fees.fixedUsd) })
            }
          />
        </label>
        <label>
          Withdraw ($)
          <input
            type="number"
            min={0}
            step={0.01}
            value={fees.withdrawalUsd}
            onChange={(e) =>
              commit({
                withdrawalUsd: parseNum(e.target.value, fees.withdrawalUsd),
              })
            }
          />
        </label>
      </div>

      <div className="quote-out" title="Stored on node for corridor math">
        {summary} · spread ≈ {spreadPctDisplay}%
      </div>

      <PackLegDetail legs={data.feeHop.legs} />
    </div>
  );
}

function PackLegDetail({
  legs,
}: {
  legs: OnrampNodeData["feeHop"]["legs"];
}) {
  return (
    <details className="hint" style={{ fontSize: 11, color: "var(--muted)" }}>
      <summary>Leg ids (Fee Map)</summary>
      <ul style={{ margin: "6px 0 0", paddingLeft: 16 }}>
        {legs.map((leg) => (
          <li key={leg.id}>
            <code>{leg.id}</code> · {leg.kind}
            {leg.bps != null ? ` · ${leg.bps} bps` : ""}
            {leg.flatUsd != null ? ` · $${leg.flatUsd}` : ""}
          </li>
        ))}
      </ul>
    </details>
  );
}