import { useCallback } from "react";
import { useReactFlow } from "@xyflow/react";
import { COAST_CST_KILL_IF, COAST_QUOTE_KILL_IF } from "../chain/coast";
import {
  patchCoastFeePack,
  resetCoastFeePack,
  type CoastNodeData,
} from "../modules/coast";

type Props = {
  nodeId: string;
  data: CoastNodeData;
};

export function CoastFeePanel({ nodeId, data }: Props) {
  const { updateNodeData } = useReactFlow();
  const feePack = data.feePack;

  const persistPack = useCallback(
    (pack: CoastNodeData["feePack"]) => {
      updateNodeData(nodeId, { feePack: pack });
    },
    [nodeId, updateNodeData],
  );

  const patchLeg = useCallback(
    (
      legId: string,
      patch: Partial<{ bps: number; note: string; label: string }>,
    ) => {
      persistPack(patchCoastFeePack(feePack, legId, patch));
    },
    [feePack, persistPack],
  );

  const resetFees = useCallback(() => {
    persistPack(resetCoastFeePack());
  }, [persistPack]);

  return (
    <div className="pulsex-trade nodrag">
      <div className="meta" style={{ marginBottom: 4 }}>
        Fee pack · manual (not live)
      </div>
      <div className="hint warn" style={{ marginBottom: 6 }}>
        kill_if · {COAST_CST_KILL_IF} · {COAST_QUOTE_KILL_IF}
      </div>
      {feePack.packNote ? (
        <div className="hint" style={{ marginBottom: 6 }}>
          {feePack.packNote}
        </div>
      ) : null}
      {feePack.legs.map((leg) => (
        <div key={leg.id} className="swap-row" style={{ alignItems: "center" }}>
          <label>
            {leg.label}
            <span style={{ fontSize: 10, color: "var(--muted)" }}>
              {" "}
              · {leg.kind}
            </span>
            {(leg.kind === "pct" || leg.kind === "slippage") && (
              <input
                type="number"
                min={0}
                step={1}
                value={leg.bps ?? 0}
                onChange={(e) =>
                  patchLeg(leg.id, {
                    bps: Number.parseInt(e.target.value, 10) || 0,
                  })
                }
              />
            )}
            {leg.kind === "gas" && (
              <input
                type="text"
                value={leg.note ?? ""}
                placeholder="Gas note"
                onChange={(e) => patchLeg(leg.id, { note: e.target.value })}
              />
            )}
          </label>
        </div>
      ))}
      <button type="button" className="nodrag" onClick={resetFees}>
        Reset 0xCoast defaults
      </button>
    </div>
  );
}