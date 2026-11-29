import { useCallback, useEffect, useMemo, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import {
  fetchKrakenTicker,
  formatKrakenTickerLine,
} from "../chain/krakenTicker";
import {
  buildKrakenFeeHop,
  parseKrakenFees,
  summarizeKrakenPack,
  type KrakenFeeFields,
  type KrakenNodeData,
} from "../modules/kraken";
import { FEE_MAP_MODULE } from "../modules/fee-map";
import type { FeeMapNodeData } from "../FeeMapNode";

type Props = {
  nodeId: string;
  data: KrakenNodeData;
};

function parseNum(raw: string, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function KrakenFeePanel({ nodeId, data }: Props) {
  const { updateNodeData, getNodes } = useReactFlow();
  const [tickerStatus, setTickerStatus] = useState("idle");

  const fees = useMemo(() => parseKrakenFees(data.feeHop), [data.feeHop]);

  const refreshTicker = useCallback(async () => {
    setTickerStatus("fetching…");
    const out = await fetchKrakenTicker();
    if (out.ok) {
      updateNodeData(nodeId, { ethTicker: out.snap });
      setTickerStatus(formatKrakenTickerLine(out.snap));
    } else {
      setTickerStatus(out.error);
    }
  }, [nodeId, updateNodeData]);

  useEffect(() => {
    if (data.ethTicker) {
      setTickerStatus(formatKrakenTickerLine(data.ethTicker));
      return;
    }
    void refreshTicker();
  }, [data.ethTicker, refreshTicker]);

  const commit = useCallback(
    (patch: Partial<KrakenFeeFields>) => {
      const nextFees: KrakenFeeFields = {
        spreadBps: patch.spreadBps ?? fees.spreadBps,
        wireUsd: patch.wireUsd ?? fees.wireUsd,
        withdrawalUsd: patch.withdrawalUsd ?? fees.withdrawalUsd,
      };
      updateNodeData(nodeId, {
        feeHop: buildKrakenFeeHop(nextFees),
      });
    },
    [fees, nodeId, updateNodeData],
  );

  const summary = useMemo(() => summarizeKrakenPack(fees), [fees]);

  const applyEthToFeeMap = useCallback(() => {
    const snap = data.ethTicker;
    if (!snap?.lastUsd) return;
    const feeMap = getNodes().find((n) => n.id === FEE_MAP_MODULE.id);
    if (!feeMap) {
      setTickerStatus("add Fee Map module first");
      return;
    }
    const cur = feeMap.data as FeeMapNodeData;
    const corridor = cur.corridor;
    updateNodeData(FEE_MAP_MODULE.id, {
      corridor: { ...corridor, planningPriceUsd: snap.lastUsd },
    });
    setTickerStatus(
      `${formatKrakenTickerLine(snap)} · Fee Map $/unit → ${snap.lastUsd.toFixed(2)}`,
    );
  }, [data.ethTicker, getNodes, updateNodeData]);

  const spreadPctDisplay = (fees.spreadBps / 100).toFixed(2);

  return (
    <div className="pulsex-trade nodrag">
      <div className="hint law">fee pack · manual legs · claim_grade guessed</div>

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
          Wire ($)
          <input
            type="number"
            min={0}
            step={0.01}
            value={fees.wireUsd}
            onChange={(e) =>
              commit({ wireUsd: parseNum(e.target.value, fees.wireUsd) })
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

      <div className="dr-bar" style={{ marginTop: 6 }}>
        <span className="hint" title="Public Kraken ticker · set Fee Map planning price to last for ETH-notional flats">
          {tickerStatus}
        </span>
        <button type="button" onClick={() => void refreshTicker()}>
          Ticker
        </button>
        <button
          type="button"
          disabled={!data.ethTicker?.lastUsd}
          onClick={applyEthToFeeMap}
          title="Set Fee Map planning $/unit from Kraken ETH last"
        >
          → Fee Map $
        </button>
      </div>

      <div className="quote-out" title="Stored on node for corridor math">
        {summary} · spread ≈ {spreadPctDisplay}%
      </div>

      <details className="hint" style={{ fontSize: 11, color: "var(--muted)" }}>
        <summary>Leg ids (Fee Map)</summary>
        <ul style={{ margin: "6px 0 0", paddingLeft: 16 }}>
          {data.feeHop.legs.map((leg) => (
            <li key={leg.id}>
              <code>{leg.id}</code> · {leg.kind}
              {leg.bps != null ? ` · ${leg.bps} bps` : ""}
              {leg.flatUsd != null ? ` · $${leg.flatUsd}` : ""}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}