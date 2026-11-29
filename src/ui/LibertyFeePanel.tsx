import { useCallback } from "react";
import { useReactFlow } from "@xyflow/react";
import {
  patchLibertyFeePack,
  resetLibertyFeePack,
  type LibertyNodeData,
} from "../modules/liberty";

type Props = {
  nodeId: string;
  data: LibertyNodeData;
};

export function LibertyFeePanel({ nodeId, data }: Props) {
  const { updateNodeData } = useReactFlow();
  const feePack = data.feePack;

  const persistPack = useCallback(
    (pack: LibertyNodeData["feePack"]) => {
      updateNodeData(nodeId, { feePack: pack });
    },
    [nodeId, updateNodeData],
  );

  const patchLeg = useCallback(
    (
      legId: string,
      patch: Partial<{ bps: number; note: string; label: string }>,
    ) => {
      persistPack(patchLibertyFeePack(feePack, legId, patch));
    },
    [feePack, persistPack],
  );

  const resetFees = useCallback(() => {
    persistPack(resetLibertyFeePack());
  }, [persistPack]);

  return (
    <div className="pulsex-trade nodrag">
      <div className="meta" style={{ marginBottom: 4 }}>
        Fee pack · Quote stamps protocol %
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
        Reset Liberty defaults
      </button>
    </div>
  );
}