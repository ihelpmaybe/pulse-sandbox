import { useCallback } from "react";
import { useReactFlow } from "@xyflow/react";
import { feeMapPlanningTokenFromNodes } from "../desk/feeMapNodeRead";
import {
  OFFICIAL_BRIDGE_DIRECTION_LABELS,
  patchBridgeFeePack,
  resetOfficialBridgeFeePack,
  resolveOfficialBridgeFeePack,
  type OfficialBridgeDirection,
  type OfficialBridgeFeePackMap,
  type BridgeFeePack,
} from "../fees/bridgePacks";
import type { BridgeNodeData } from "../BridgeNode";

type Props = {
  nodeId: string;
  data: BridgeNodeData;
};

export function BridgeFeePanel({ nodeId, data }: Props) {
  const { updateNodeData, getNodes } = useReactFlow();
  const planningToken = feeMapPlanningTokenFromNodes(getNodes());
  const direction: OfficialBridgeDirection =
    data.bridgeDirection ?? "eth-to-pulse";
  const feePack = resolveOfficialBridgeFeePack(
    direction,
    data.officialFeePacks,
    data.feePack,
  );

  const persist = useCallback(
    (nextDirection: OfficialBridgeDirection, pack: BridgeFeePack) => {
      const officialFeePacks: OfficialBridgeFeePackMap = {
        ...data.officialFeePacks,
        [nextDirection]: pack,
      };
      updateNodeData(nodeId, {
        bridgeDirection: nextDirection,
        feePack: pack,
        officialFeePacks,
      });
    },
    [data.officialFeePacks, nodeId, updateNodeData],
  );

  const selectDirection = useCallback(
    (next: OfficialBridgeDirection) => {
      if (next === direction) return;
      const nextPack = resolveOfficialBridgeFeePack(
        next,
        data.officialFeePacks,
        undefined,
      );
      const officialFeePacks: OfficialBridgeFeePackMap = {
        ...data.officialFeePacks,
        ...(data.feePack && !data.officialFeePacks?.[direction]
          ? { [direction]: data.feePack }
          : {}),
        [next]: nextPack,
      };
      updateNodeData(nodeId, {
        bridgeDirection: next,
        feePack: nextPack,
        officialFeePacks,
        lastOnChainFee: null,
      });
    },
    [data.feePack, data.officialFeePacks, direction, nodeId, updateNodeData],
  );

  const patchLeg = useCallback(
    (
      legId: string,
      patch: Partial<{ bps: number; note: string; label: string }>,
    ) => {
      persist(direction, patchBridgeFeePack(feePack, legId, {
        ...patch,
        source: "manual",
        ...(patch.bps !== undefined ? { note: undefined } : {}),
      }));
    },
    [direction, feePack, persist],
  );

  const resetFees = useCallback(() => {
    persist(direction, resetOfficialBridgeFeePack(direction));
  }, [direction, persist]);

  return (
    <div className="pulsex-trade nodrag">
      <div className="meta" style={{ marginBottom: 4 }}>
        Bridge fee plan
      </div>
      {planningToken === "HEX" ? (
        <div className="hint warn" style={{ marginBottom: 6 }}>
          Fee Map · HEX (8 dec) — Recheck stamps HEX getFee on active direction
        </div>
      ) : null}
      <div className="venue-picks" style={{ marginBottom: 6 }}>
        {(Object.keys(OFFICIAL_BRIDGE_DIRECTION_LABELS) as OfficialBridgeDirection[]).map(
          (dir) => (
            <button
              key={dir}
              type="button"
              className={dir === direction ? "selected" : ""}
              onClick={() => selectDirection(dir)}
            >
              {OFFICIAL_BRIDGE_DIRECTION_LABELS[dir]}
            </button>
          ),
        )}
      </div>
      {feePack.packNote ? (
        <div className="hint" style={{ marginBottom: 6 }}>
          Route story · {feePack.packNote}
        </div>
      ) : null}
      {feePack.legs.map((leg) => (
        <div key={leg.id} className="swap-row" style={{ alignItems: "center" }}>
          <label>
            {leg.label}
            <span style={{ fontSize: 10, color: "var(--muted)" }}>
              {" "}
              · {leg.kind} · {leg.source === "quote" ? "last fee read" : "planning estimate"}
            </span>
            {leg.source === "quote" && leg.note && <span className="hint"> {leg.note}</span>}
            {(leg.kind === "pct" || leg.kind === "slippage") && (
              <input
                type="number"
                min={0}
                step={1}
                value={leg.bps ?? 0}
                onChange={(e) =>
                  patchLeg(leg.id, {
                    bps: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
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
            {leg.kind !== "gas" &&
              leg.kind !== "pct" &&
              leg.kind !== "slippage" && (
                <input
                  type="text"
                  value={leg.note ?? ""}
                  placeholder="Note"
                  onChange={(e) => patchLeg(leg.id, { note: e.target.value })}
                />
              )}
          </label>
        </div>
      ))}
      <button type="button" className="nodrag" onClick={resetFees}>
        Reset {OFFICIAL_BRIDGE_DIRECTION_LABELS[direction]} defaults
      </button>
    </div>
  );
}
