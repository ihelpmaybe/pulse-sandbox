import { useCallback, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import {
  RUBIC_PRESETS,
  quoteRubicBest,
  quoteRubicCompare,
  type RubicCompareRoute,
  type RubicPresetId,
  type RubicQuoteOk,
} from "../chain/rubic";
import {
  buildOnrampFeeHop,
  parseOnrampFees,
  type OnrampNodeData,
} from "../modules/onramp";
import { useQuoteGate } from "./useQuoteGate";

type Props = {
  nodeId: string;
  data: OnrampNodeData;
};

export function RubicQuotePanel({ nodeId, data }: Props) {
  const { updateNodeData } = useReactFlow();
  const quoteWaitSec = useQuoteGate("rubic");
  const [presetId, setPresetId] = useState<RubicPresetId>("eth-usdc-pulse");
  const [amountHuman, setAmountHuman] = useState("100");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<RubicQuoteOk | null>(null);
  const [compare, setCompare] = useState<RubicCompareRoute[] | null>(null);

  const run = useCallback(async () => {
    setError(null);
    setQuote(null);
    setCompare(null);
    const preset = RUBIC_PRESETS.find((p) => p.id === presetId) ?? RUBIC_PRESETS[0];
    const routeOpts = {
      srcTokenBlockchain: preset.srcTokenBlockchain,
      srcTokenAddress: preset.srcTokenAddress,
      dstTokenBlockchain: preset.dstTokenBlockchain,
      dstTokenAddress: preset.dstTokenAddress,
      srcTokenAmount: amountHuman,
    };
    setBusy(true);
    const [q, cmp] = await Promise.all([
      quoteRubicBest(routeOpts),
      quoteRubicCompare(routeOpts, 3),
    ]);
    setBusy(false);
    if (!q.ok) {
      setError(q.error);
      return;
    }
    setQuote(q);

    const ranked: RubicCompareRoute[] = cmp.ok
      ? [cmp.best, ...cmp.alts]
      : [
          {
            id: q.id,
            providerType: q.providerType,
            destAmount: q.destAmount,
            destMinAmount: q.destMinAmount,
            percentFee: q.percentFee,
            durationMin: q.durationMin,
            rank: 1,
          },
        ];
    setCompare(ranked);

    const fees = parseOnrampFees(data.feeHop);
    const spreadBps =
      q.percentFee != null
        ? Math.round(q.percentFee * 100)
        : fees.spreadBps;
    const stampedHop = buildOnrampFeeHop(
      data.venueLabel,
      {
        spreadBps,
        fixedUsd: fees.fixedUsd,
        withdrawalUsd: fees.withdrawalUsd,
      },
      data.feeHop.id,
      data.feeHop.role ?? "onramp",
    );
  if (q.percentFee != null) {
      stampedHop.legs = stampedHop.legs.map((leg) =>
        leg.id === "onramp-spread"
          ? { ...leg, source: "quote" as const }
          : leg,
      );
    }
    updateNodeData(nodeId, {
      feeHop: stampedHop,
      lastQuote: {
        destAmount: q.destAmount,
        providerType: q.providerType,
        percentFee: q.percentFee,
        at: Date.now(),
        amountIn: amountHuman,
        destAmountWei: q.destAmount,
        venueId: data.venueId,
        compareProviders: ranked.map((r) => ({
          providerType: r.providerType,
          destAmount: r.destAmount,
          percentFee: r.percentFee,
          rank: r.rank,
        })),
      },
    });
  }, [
    amountHuman,
    data.feeHop,
    data.venueId,
    data.venueLabel,
    nodeId,
    presetId,
    updateNodeData,
  ]);

  const showCompare =
    compare ??
    (data.lastQuote?.compareProviders?.length
      ? data.lastQuote.compareProviders.map((r) => ({
          id: String(r.rank),
          providerType: r.providerType,
          destAmount: r.destAmount,
          destMinAmount: "",
          percentFee: r.percentFee,
          durationMin: null,
          rank: r.rank,
        }))
      : null);

  const stampCompareRow = useCallback(
    (r: RubicCompareRoute) => {
      const fees = parseOnrampFees(data.feeHop);
      const spreadBps =
        r.percentFee != null
          ? Math.round(r.percentFee * 100)
          : fees.spreadBps;
      const stampedHop = buildOnrampFeeHop(
        data.venueLabel,
        {
          spreadBps,
          fixedUsd: fees.fixedUsd,
          withdrawalUsd: fees.withdrawalUsd,
        },
        data.feeHop.id,
        data.feeHop.role ?? "onramp",
      );
      if (r.percentFee != null) {
        stampedHop.legs = stampedHop.legs.map((leg) =>
          leg.id === "onramp-spread"
            ? { ...leg, source: "quote" as const }
            : leg,
        );
      }
      updateNodeData(nodeId, {
        feeHop: stampedHop,
        lastQuote: {
          destAmount: r.destAmount,
          providerType: r.providerType,
          percentFee: r.percentFee,
          at: Date.now(),
          amountIn: amountHuman,
          destAmountWei: r.destAmount,
          venueId: data.venueId,
          compareProviders: showCompare?.map((row) => ({
            providerType: row.providerType,
            destAmount: row.destAmount,
            percentFee: row.percentFee,
            rank: row.rank,
          })),
        },
      });
    },
    [
      amountHuman,
      data.feeHop,
      data.venueId,
      data.venueLabel,
      nodeId,
      showCompare,
      updateNodeData,
    ],
  );

  return (
    <div className="rubic-quote nodrag nowheel">
      <div className="swap-row">
        <label>
          Route
          <select
            value={presetId}
            onChange={(e) => setPresetId(e.target.value as RubicPresetId)}
          >
            {RUBIC_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Amount
          <input
            type="text"
            value={amountHuman}
            onChange={(e) => setAmountHuman(e.target.value)}
          />
        </label>
        <button
          type="button"
          disabled={busy || quoteWaitSec > 0}
          onClick={() => void run()}
          title={
            quoteWaitSec > 0
              ? `gateQuote cool-down · ${quoteWaitSec}s`
              : undefined
          }
        >
          {busy ? "…" : quoteWaitSec > 0 ? `wait ${quoteWaitSec}s` : "Quote"}
        </button>
      </div>
      {error ? <div className="status status-down">{error}</div> : null}
      {quote ? (
        <div className="quote-out">
          → {quote.destAmount} {quote.destSymbol}
          {quote.destMinAmount ? ` (min ${quote.destMinAmount})` : ""} ·{" "}
          {quote.providerType}
          {quote.percentFee != null ? ` · fee ${quote.percentFee}%` : ""}
          {quote.durationMin != null ? ` · ~${quote.durationMin}m` : ""}
        </div>
      ) : null}
      {showCompare && showCompare.length > 0 ? (
        <div className="rubic-compare" role="list" aria-label="Provider compare">
          {showCompare.map((r) => (
            <div
              key={`${r.rank}-${r.providerType}`}
              className={`rubic-compare-row rubic-compare-row-stamp${
                r.rank === 1 ? " rubic-compare-best" : ""
              }`}
              role="listitem"
              tabIndex={0}
              title="Stamp this provider onto fee hop"
              onClick={() => stampCompareRow(r)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  stampCompareRow(r);
                }
              }}
            >
              <span className="rubic-compare-rank">#{r.rank}</span>
              <span className="rubic-compare-name">{r.providerType}</span>
              <span className="rubic-compare-out">{r.destAmount}</span>
              {r.percentFee != null ? (
                <span className="rubic-compare-fee">{r.percentFee}%</span>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      <div className="swap-actions">
        <button
          type="button"
          className="ghost-link"
          title={data.origin || "https://app.rubic.exchange"}
          onClick={() =>
            window.open(
              data.origin || "https://app.rubic.exchange",
              "_blank",
              "noopener,noreferrer",
            )
          }
        >
          Open Rubic · execute there
        </button>
      </div>
      <div className="hint">
        api-v2.rubic.exchange · quote only · no broadcast · Pulse→ETH hidden
        until Rubic lists routes
      </div>
    </div>
  );
}