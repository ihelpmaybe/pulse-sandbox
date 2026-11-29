import type { Corridor } from "../fees/types";
import type { PlsUsdHint } from "../fees/gasHintApply";

type Props = {
  corridor: Corridor;
  decimals: number;
  planningPrice: number;
  includeSlippage: boolean;
  slippageTotalBps: number;
  quotesNewerThanPull: boolean;
  stampedNodeCount: number;
  gasPlsUsd: PlsUsdHint | null;
  onSync: (
    next: Partial<Corridor> | Corridor | ((c: Corridor) => Corridor),
  ) => void;
};

export function FeeMapPlanningFields({
  corridor,
  decimals,
  planningPrice,
  includeSlippage,
  slippageTotalBps,
  quotesNewerThanPull,
  stampedNodeCount,
  gasPlsUsd,
  onSync,
}: Props) {
  return (
    <>
      <div className="fee-map-meta-row">
        <label className="slip-label">
          Decimals
          <input
            type="number"
            min={0}
            max={36}
            value={decimals}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isFinite(n) && n >= 0 && n <= 36) {
                onSync({ amountInDecimals: n });
              }
            }}
          />
        </label>
        <label
          className="slip-label"
          title="Manual USD per 1 human unit — converts flatUsd"
        >
          $/unit
          <input
            type="number"
            min={0}
            step="any"
            value={planningPrice}
            onChange={(e) => {
              const n = Number(e.target.value);
              if (Number.isFinite(n) && n > 0) {
                onSync({ planningPriceUsd: n });
              }
            }}
          />
        </label>
        <label
          className="slip-label"
          title="Include slippage-buffer legs in Recalc"
        >
          <span>
            <input
              type="checkbox"
              checked={includeSlippage}
              onChange={(e) =>
                onSync({ includeSlippageLegs: e.target.checked })
              }
            />{" "}
            slippage legs
            {includeSlippage ? (
              <span className="fee-map-slippage-total">
                {" "}
                · {slippageTotalBps} bps total
              </span>
            ) : null}
          </span>
        </label>
      </div>

      <label className="fee-map-notes-row slip-label">
        Note
        <input
          value={corridor.notes ?? ""}
          onChange={(e) => onSync({ notes: e.target.value })}
          placeholder="one line — planning only"
          maxLength={80}
          aria-label="corridor note"
        />
      </label>

      {quotesNewerThanPull ? (
        <div className="hint">
          Desk quotes newer than last pull — click Pull (no auto RPC)
        </div>
      ) : stampedNodeCount ? (
        <div className="hint fee-map-stamp-hint">
          {stampedNodeCount} node(s) stamped · pull to refresh hops
        </div>
      ) : null}

      {corridor.gasPlanningLabel ? (
        <div className="hint" title="eth_gasPrice · read-only planning">
          gas @ {corridor.gasPlanningLabel}
          {corridor.gasPlanningWei
            ? ` · xfer ≈ ${corridor.gasPlanningWei} wei`
            : ""}
          {gasPlsUsd
            ? ` · PLS ≈ $${gasPlsUsd.priceUsd.toPrecision(4)} (${gasPlsUsd.source})`
            : null}
        </div>
      ) : null}
    </>
  );
}
