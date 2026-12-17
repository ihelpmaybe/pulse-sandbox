import { useCallback, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import {
  patchProveXFeePack,
  resetProveXFeePack,
  resolveProveXFeePack,
  type ProveXNodeData,
} from "../modules/provex";

const MAX_FEE_BPS = 10_000;

type Props = {
  nodeId: string;
  data: ProveXNodeData;
};

export function ProveXFeePanel({ nodeId, data }: Props) {
  const { updateNodeData } = useReactFlow();
  const feePack = resolveProveXFeePack(data?.feePack);
  const [open, setOpen] = useState(false);

  const persistPack = useCallback(
    (pack: ProveXNodeData["feePack"]) => {
      updateNodeData(nodeId, { feePack: pack });
    },
    [nodeId, updateNodeData],
  );

  const patchLeg = useCallback(
    (
      legId: string,
      patch: Partial<{ bps: number; note: string; label: string }>,
    ) => {
      persistPack(patchProveXFeePack(feePack, legId, patch));
    },
    [feePack, persistPack],
  );

  const resetFees = useCallback(() => {
    persistPack(resetProveXFeePack());
  }, [persistPack]);

  const protocol = feePack.legs.find((l) => l.id === "provex-service");
  const gas = feePack.legs.find((l) => l.id === "provex-pls-gas");
  const grade =
    protocol?.source === "quote"
      ? "live"
      : protocol?.source === "manual"
        ? "story"
        : protocol?.source ?? "story";

  return (
    <div className="door-fee nodrag">
      <div className="door-fee-face">
        <span className="door-fee-title">
          {protocol?.bps ?? 200} bps
          <span className="door-fee-grade"> · {grade}</span>
        </span>
        <span className="door-fee-gas" title={gas?.note}>
          gas ×2
        </span>
        <button
          type="button"
          className="nodrag"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          {open ? "Hide" : "Details"}
        </button>
      </div>
      {open ? (
        <div className="door-fee-details">
          {feePack.packNote ? (
            <div className="hint" style={{ marginBottom: 6 }}>
              {feePack.packNote}
            </div>
          ) : null}
          {feePack.legs.map((leg) => (
            <div
              key={leg.id}
              className="swap-row"
              style={{ alignItems: "center" }}
            >
              <label>
                {leg.label}
                <span style={{ fontSize: 10, color: "var(--muted)" }}>
                  {" "}
                  · {leg.kind} · {leg.source}
                </span>
                {(leg.kind === "pct" || leg.kind === "slippage") && (
                  <input
                    type="number"
                    min={0}
                    max={MAX_FEE_BPS}
                    step={1}
                    value={leg.bps ?? 0}
                    onChange={(e) => {
                      const parsed = Number.parseInt(e.target.value, 10);
                      const clamped = Number.isFinite(parsed)
                        ? Math.min(MAX_FEE_BPS, Math.max(0, parsed))
                        : 0;
                      patchLeg(leg.id, { bps: clamped });
                    }}
                  />
                )}
                {leg.kind === "gas" && (
                  <input
                    type="text"
                    value={leg.note ?? ""}
                    placeholder="Gas note"
                    onChange={(e) =>
                      patchLeg(leg.id, { note: e.target.value })
                    }
                  />
                )}
                {leg.kind !== "gas" &&
                  leg.kind !== "pct" &&
                  leg.kind !== "slippage" && (
                    <input
                      type="text"
                      value={leg.note ?? ""}
                      placeholder="Note"
                      onChange={(e) =>
                        patchLeg(leg.id, { note: e.target.value })
                      }
                    />
                  )}
              </label>
            </div>
          ))}
          <button type="button" className="nodrag" onClick={resetFees}>
            Reset ProveX defaults
          </button>
        </div>
      ) : null}
    </div>
  );
}
