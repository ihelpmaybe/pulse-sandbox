import { useCallback, useMemo, useState } from "react";
import type { Corridor } from "../fees/types";
import { FeeMapHopEditor } from "./FeeMapHopEditor";
import { makeEmptyLeg } from "../modules/fee-map";

type Hop = Corridor["hops"][number];

const HOPS_OPEN_KEY = "pulse-sandbox-fee-map-hops-open";

type Props = {
  hops: Hop[];
  decimals: number;
  collapseHops: boolean;
  onCorridor: (
    patch: Partial<Corridor> | ((c: Corridor) => Corridor),
  ) => void;
};

export function FeeMapHopList({
  hops,
  decimals,
  collapseHops,
  onCorridor,
}: Props) {
  const [hopsOpen, setHopsOpen] = useState(() => {
    try {
      return sessionStorage.getItem(HOPS_OPEN_KEY) === "1";
    } catch {
      return false;
    }
  });

  const onHopsToggle = useCallback((open: boolean) => {
    setHopsOpen(open);
    try {
      sessionStorage.setItem(HOPS_OPEN_KEY, open ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, []);
  const hopEditors = useMemo(
    () =>
      hops.map((hop, hopIdx) => (
        <FeeMapHopEditor
          key={hop.id}
          hop={hop}
          decimals={decimals}
          onLabel={(label) =>
            onCorridor((c) => ({
              ...c,
              hops: c.hops.map((h, i) => (i === hopIdx ? { ...h, label } : h)),
            }))
          }
          onAddLeg={(kind) =>
            onCorridor((c) => ({
              ...c,
              hops: c.hops.map((h, i) =>
                i === hopIdx
                  ? { ...h, legs: [...h.legs, makeEmptyLeg(kind)] }
                  : h,
              ),
            }))
          }
          onPatchLeg={(legId, patch) =>
            onCorridor((c) => ({
              ...c,
              hops: c.hops.map((h, i) =>
                i === hopIdx
                  ? {
                      ...h,
                      legs: h.legs.map((leg) =>
                        leg.id === legId ? { ...leg, ...patch } : leg,
                      ),
                    }
                  : h,
              ),
            }))
          }
          onRemoveLeg={(legId) =>
            onCorridor((c) => ({
              ...c,
              hops: c.hops.map((h, i) =>
                i === hopIdx
                  ? { ...h, legs: h.legs.filter((l) => l.id !== legId) }
                  : h,
              ),
            }))
          }
          onRemoveHop={
            hops.length > 1
              ? () =>
                  onCorridor((c) => ({
                    ...c,
                    hops: c.hops.filter((_, i) => i !== hopIdx),
                  }))
              : undefined
          }
        />
      )),
    [decimals, hops, onCorridor],
  );

  if (collapseHops) {
    return (
      <details
        className="fee-map-hops-collapse"
        open={hopsOpen}
        onToggle={(e) => onHopsToggle(e.currentTarget.open)}
      >
        <summary>
          {hops.length} hops (collapsed)
        </summary>
        <div className="fee-map-hops">{hopEditors}</div>
      </details>
    );
  }
  return <div className="fee-map-hops">{hopEditors}</div>;
}