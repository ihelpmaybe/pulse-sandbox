import type { FeeHop, FeeLeg } from "../fees/types";
import { FeeMapLegRow } from "./FeeMapLegRow";

type Props = {
  hop: FeeHop;
  decimals: number;
  onLabel: (label: string) => void;
  onAddLeg: (kind: "pct" | "flat") => void;
  onPatchLeg: (legId: string, patch: Partial<FeeLeg>) => void;
  onRemoveLeg: (legId: string) => void;
  onRemoveHop?: () => void;
};

export function FeeMapHopEditor({
  hop,
  decimals,
  onLabel,
  onAddLeg,
  onPatchLeg,
  onRemoveLeg,
  onRemoveHop,
}: Props) {
  return (
    <div className="fee-map-hop">
      <div className="fee-map-hop-head">
        <label>
          Hop
          <input
            value={hop.label}
            onChange={(e) => onLabel(e.target.value)}
            placeholder="label"
          />
        </label>
        <button type="button" onClick={() => onAddLeg("pct")} title="Add % leg">
          +%
        </button>
        <button type="button" onClick={() => onAddLeg("flat")} title="Add flat">
          +flat
        </button>
        {onRemoveHop ? (
          <button type="button" onClick={onRemoveHop} title="Remove hop">
            ×
          </button>
        ) : null}
      </div>
      {hop.legs.length === 0 ? (
        <div className="hint">no legs</div>
      ) : (
        hop.legs.map((leg) => (
          <FeeMapLegRow
            key={leg.id}
            leg={leg}
            decimals={decimals}
            onPatch={(patch) => onPatchLeg(leg.id, patch)}
            onRemove={() => onRemoveLeg(leg.id)}
          />
        ))
      )}
    </div>
  );
}