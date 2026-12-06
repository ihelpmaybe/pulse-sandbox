import { useCallback } from "react";
import { useReactFlow } from "@xyflow/react";
import {
  PROVEX_RAILS,
  type ProveXNodeData,
  type ProveXRailId,
} from "../modules/provex";

type Props = {
  nodeId: string;
  data: ProveXNodeData;
};

/**
 * All ProveX fiat entry doors — same 2% protocol; pick rail for corridor face.
 */
export function ProveXRailsPanel({ nodeId, data }: Props) {
  const { updateNodeData } = useReactFlow();
  const active = data.activeRailId ?? null;

  const setRail = useCallback(
    (id: ProveXRailId | null) => {
      updateNodeData(nodeId, {
        activeRailId: active === id ? null : id,
      });
    },
    [active, nodeId, updateNodeData],
  );

  return (
    <div className="provex-rails nodrag">
      <div className="provex-rails-label" title="Uniform 2% protocol · app fees external">
        Rails · Zelle · Venmo · Cash App · Revolut · Wise · Monzo · Mercado Pago
      </div>
      <p className="hint">These payment methods are reference examples. Check current offers and availability in ProveX.</p>
      <div className="provex-rails-grid">
        {PROVEX_RAILS.map((rail) => (
          <button
            key={rail.id}
            type="button"
            aria-pressed={active === rail.id}
            className={
              active === rail.id
                ? "provex-rail-chip active"
                : "provex-rail-chip"
            }
            title={`${rail.face} · ${rail.appFeeNote}`}
            onClick={() => setRail(rail.id)}
          >
            {rail.label}
          </button>
        ))}
      </div>
      {active ? (
        <div className="hint provex-rail-hint">
          {PROVEX_RAILS.find((r) => r.id === active)?.face} · protocol 2% ·{" "}
          {PROVEX_RAILS.find((r) => r.id === active)?.appFeeNote}
        </div>
      ) : (
        <div className="hint provex-rail-hint">
          Pick a rail for Fee strip face · fee same for all methods
        </div>
      )}
    </div>
  );
}
