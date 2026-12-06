import { useMemo } from "react";
import { parseAmount, formatUnits } from "../chain/pulsex";
import type { FeeLeg } from "../fees/types";

type Props = {
  leg: FeeLeg;
  decimals: number;
  onPatch: (patch: Partial<FeeLeg>) => void;
  onRemove: () => void;
};

export function FeeMapLegRow({ leg, decimals, onPatch, onRemove }: Props) {
  const flatUsdMode = leg.kind === "flat" && leg.flatUsd !== undefined && !leg.flatWei;
  const sourceLabel = {
    quote: "From quote",
    estimate: "Estimate",
    manual: "Manual",
  }[leg.source] ?? "Source unknown";
  const selectValue =
    leg.kind === "flat"
      ? "flat"
      : leg.kind === "gas"
        ? "gas"
        : leg.kind === "slippage"
          ? "slippage"
          : "pct";

  const flatHuman = useMemo(() => {
    if (leg.kind !== "flat") return "";
    if (leg.flatWei) {
      try {
        return formatUnits(BigInt(leg.flatWei), decimals, 12);
      } catch {
        return leg.flatWei;
      }
    }
    if (leg.flatUsd !== undefined) {
      return String(leg.flatUsd);
    }
    return "";
  }, [decimals, leg.flatUsd, leg.flatWei, leg.kind]);

  return (
    <div className="fee-map-leg">
      <div className="leg-label">
        <span className="hint">{sourceLabel}</span>
        <input
          value={leg.label}
          onChange={(e) => onPatch({ label: e.target.value })}
          placeholder="leg"
          aria-label="leg label"
        />
      </div>
      <select
        value={selectValue}
        onChange={(e) => {
          const kind = e.target.value as FeeLeg["kind"];
          if (kind === "pct" || kind === "slippage") {
            onPatch({
              kind,
              bps: leg.bps ?? 30,
              flatWei: undefined,
              flatUsd: undefined,
              source: "manual",
            });
          } else if (kind === "gas") {
            onPatch({
              kind,
              bps: undefined,
              flatWei: undefined,
              flatUsd: undefined,
              note: leg.note ?? "",
              source: "manual",
            });
          } else {
            onPatch({
              kind: "flat",
              bps: undefined,
              flatWei: leg.flatWei ?? "0",
              source: "manual",
            });
          }
        }}
      >
        <option value="pct">bps</option>
        <option value="flat">flat</option>
        <option value="gas">gas</option>
        <option value="slippage">slip</option>
      </select>
      {leg.kind === "gas" ? (
        <input
          value={leg.note ?? ""}
          onChange={(e) => onPatch({ note: e.target.value, kind: "gas" })}
          placeholder="gas note · optional flatUsd"
          aria-label="gas note"
          title={leg.source ? `source: ${leg.source}` : undefined}
        />
      ) : leg.kind === "flat" ? (
        <input
          value={flatHuman}
          onChange={(e) => {
            const raw = e.target.value.trim();
            if (flatUsdMode) {
              const n = Number(raw);
              onPatch({
                flatUsd: Number.isFinite(n) && n >= 0 ? n : 0,
                flatWei: undefined,
                source: "manual",
              });
              return;
            }
            const w = parseAmount(raw, decimals);
            onPatch({
              flatWei: w === null ? "0" : w.toString(),
              flatUsd: undefined,
              source: "manual",
            });
          }}
          inputMode="decimal"
          placeholder="0"
          aria-label={flatUsdMode ? "flat USD" : "flat amount"}
          title={flatUsdMode ? "USD (on-ramp pack)" : undefined}
        />
      ) : (
        <input
          type="number"
          min={0}
          value={leg.bps ?? 0}
          onChange={(e) =>
            onPatch({
              bps: Number(e.target.value),
              kind: leg.kind === "slippage" ? "slippage" : "pct",
              source: "manual",
            })
          }
          aria-label="basis points"
        />
      )}
      <button type="button" onClick={onRemove} title="Remove leg">
        −
      </button>
    </div>
  );
}
