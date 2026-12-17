import { useCallback, useEffect, useMemo, useState } from "react";
import { useNodes, useReactFlow } from "@xyflow/react";
import { formatUnits, parseAmount } from "../chain/pulsex";
import {
  corridorFromDraft,
  corridorFromHops,
  DEFAULT_AMOUNT_IN_BASE,
  DEMO_CORRIDOR_PITEAS,
  DEMO_CORRIDOR_PULSEX,
  canPullCorridorB,
  listDeskDexVenues,
  ROUTE_OPT_MODULE,
  type CorridorDraft,
} from "../modules/route-opt";
import { scanDeskQuoteFreshness } from "../fees/deskQuoteScan";
import { RouteOptCompareStrip } from "./RouteOptCompareStrip";
import { RouteOptCorridorEditor } from "./RouteOptCorridorEditor";
import { RouteOptRankList } from "./RouteOptRankList";
import {
  parseRouteOptWei,
  useRouteOptSession,
} from "./useRouteOptSession";

function cloneDraft(d: CorridorDraft): CorridorDraft {
  return {
    id: d.id,
    label: d.label,
    hops: d.hops.map((h) => ({ ...h })),
  };
}

const ROUTE_OPT_AMOUNT_MODE_KEY = "pulse-sandbox-route-opt-amount-mode";
const ROUTE_OPT_AMOUNT_DECIMALS = 18;

export function RouteOptPanel() {
  const { getNodes } = useReactFlow();
  const [draftA, setDraftA] = useState(() => cloneDraft(DEMO_CORRIDOR_PULSEX));
  const [draftB, setDraftB] = useState(() => cloneDraft(DEMO_CORRIDOR_PITEAS));
  const [amountWei, setAmountWei] = useState(DEFAULT_AMOUNT_IN_BASE.toString());
  const [amountDisplay, setAmountDisplay] = useState(() =>
    formatUnits(DEFAULT_AMOUNT_IN_BASE, ROUTE_OPT_AMOUNT_DECIMALS, 8),
  );
  const [amountMode, setAmountMode] = useState<"wei" | "human">(() => {
    try {
      const m = sessionStorage.getItem(ROUTE_OPT_AMOUNT_MODE_KEY);
      if (m === "wei" || m === "human") return m;
    } catch {
      /* ignore */
    }
    return "wei";
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(ROUTE_OPT_AMOUNT_MODE_KEY, amountMode);
    } catch {
      /* ignore */
    }
  }, [amountMode]);

  const deskNodes = useNodes();
  const corridorBCanPull = useMemo(
    () => canPullCorridorB(deskNodes),
    [deskNodes],
  );
  const dexVenues = useMemo(() => listDeskDexVenues(deskNodes), [deskNodes]);
  const needsExplicitAlt = dexVenues.length > 2;
  const quoteFresh = useMemo(
    () => scanDeskQuoteFreshness(deskNodes),
    [deskNodes],
  );
  const quoteFreshLabel = useMemo(() => {
    if (quoteFresh.maxQuoteAt <= 0) return "no stamped quotes on desk";
    const ageSec = Math.max(
      0,
      Math.floor((Date.now() - quoteFresh.maxQuoteAt) / 1000),
    );
    const age =
      ageSec < 60
        ? `${ageSec}s`
        : ageSec < 3600
          ? `${Math.floor(ageSec / 60)}m`
          : `${Math.floor(ageSec / 3600)}h`;
    return `newest stamp ${age} ago · ${quoteFresh.quotedNodeIds.length} node(s)`;
  }, [quoteFresh.maxQuoteAt, quoteFresh.quotedNodeIds.length]);

  const {
    deskHopsA,
    deskHopsB,
    rank,
    setRank,
    error,
    altVenueId,
    setAltVenueId,
    pullAFromDesk,
    clearDeskA,
    pullBFromDesk,
    clearDeskB,
    runRank,
    deskLiveHint,
  } = useRouteOptSession({
    getNodes,
    corridorBCanPull,
    needsExplicitAlt,
    amountMode,
    amountWei,
    amountDisplay,
  });

  const corridorA = useMemo(() => {
    if (deskHopsA?.corridor.hops.length) {
      return corridorFromHops(
        deskHopsA.corridor.hops,
        deskHopsA.corridor.id,
        deskHopsA.corridor.label,
      );
    }
    return corridorFromDraft(draftA);
  }, [deskHopsA, draftA]);

  const corridorB = useMemo(() => {
    if (deskHopsB?.corridor.hops.length) {
      return corridorFromHops(
        deskHopsB.corridor.hops,
        deskHopsB.corridor.id,
        deskHopsB.corridor.label,
      );
    }
    return corridorFromDraft(draftB);
  }, [deskHopsB, draftB]);

  const toggleAmountMode = useCallback(() => {
    const wei = parseRouteOptWei(amountWei);
    if (amountMode === "wei") {
      setAmountDisplay(
        wei != null && wei > 0n
          ? formatUnits(wei, ROUTE_OPT_AMOUNT_DECIMALS, 8)
          : "",
      );
      setAmountMode("human");
      return;
    }
    const human = amountDisplay.trim();
    const base = parseAmount(human, ROUTE_OPT_AMOUNT_DECIMALS);
    setAmountWei(base != null && base > 0n ? base.toString() : "");
    setAmountMode("wei");
  }, [amountDisplay, amountMode, amountWei]);

  return (
    <div className="pulsex-trade nodrag route-opt-panel">
      <div className="hint law">{ROUTE_OPT_MODULE.notes}</div>

      <label className="amount-label">
        Notional in ({amountMode === "wei" ? "base wei" : "human · 18 dec"})
        <div className="swap-row" style={{ gap: 6, alignItems: "center" }}>
          <input
            value={amountMode === "wei" ? amountWei : amountDisplay}
            onChange={(e) => {
              const v = e.target.value;
              if (amountMode === "wei") {
                setAmountWei(v);
              } else {
                setAmountDisplay(v);
                const base = parseAmount(v, ROUTE_OPT_AMOUNT_DECIMALS);
                setAmountWei(base != null && base > 0n ? base.toString() : "");
              }
              setRank(null);
            }}
            inputMode="decimal"
            placeholder={amountMode === "wei" ? "1000000000000000000" : "1.0"}
            style={{ flex: 1, minWidth: 0 }}
          />
          <button type="button" onClick={toggleAmountMode} title="Switch wei ↔ human">
            {amountMode === "wei" ? "human" : "wei"}
          </button>
        </div>
      </label>
      <div className="hint">
        Each stamp must quote the previous hop’s output. The first stamp must match the input above.
      </div>
      <div className="hint" title="scanDeskQuoteFreshness · read-only">
        Desk quote age: {quoteFreshLabel}
      </div>

      <RouteOptCompareStrip />

      <div className="route-opt-corridor-grid">
        <RouteOptCorridorEditor
          title="Corridor A"
          draft={draftA}
          onChange={(d) => {
            setDraftA(d);
            setRank(null);
          }}
          hopCount={deskHopsA ? deskHopsA.corridor.hops.length : undefined}
          liveHint={deskLiveHint}
        />
        <RouteOptCorridorEditor
          title="Corridor B"
          draft={draftB}
          onChange={(d) => {
            setDraftB(d);
            setRank(null);
          }}
          hopCount={deskHopsB ? deskHopsB.corridor.hops.length : undefined}
          liveHint={
            deskHopsB
              ? "desk pull · alt DEX"
              : corridorBCanPull
                ? needsExplicitAlt
                  ? "pick alt venue then Pull B"
                  : "can Pull B (2+ DEX)"
                : "demo bps or add 2 DEX nodes"
          }
        />
      </div>

      {error ? <div className="hint err">{error}</div> : null}

      {needsExplicitAlt ? (
        <label className="amount-label route-opt-alt-venue-label">
          Alt DEX for Pull B
          <select
            value={altVenueId}
            onChange={(e) =>
              setAltVenueId(e.target.value as "pulsex" | "piteas" | "9mm" | "")
            }
            aria-label="alt DEX venue"
          >
            <option value="">Pick venue…</option>
            {dexVenues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="swap-actions">
        <button type="button" onClick={pullAFromDesk} title="Fee Map pull into corridor A">
          Pull A from desk
        </button>
        {deskHopsA ? (
          <button type="button" onClick={clearDeskA}>
            Clear A (bps demo)
          </button>
        ) : null}
        <button
          type="button"
          onClick={pullBFromDesk}
          title="Alternate DEX preference (Piteas before PulseX)"
          disabled={!corridorBCanPull || (needsExplicitAlt && !altVenueId)}
        >
          Pull B from desk
        </button>
        {deskHopsB ? (
          <button type="button" onClick={clearDeskB}>
            Clear B (demo)
          </button>
        ) : null}
        <button
          type="button"
          className="primary"
          onClick={() => runRank(corridorA, corridorB)}
        >
          Rank
        </button>
      </div>

      {deskHopsB?.pulled.notes.length ? (
        <div className="hint">{deskHopsB.pulled.notes.slice(0, 4).join(" · ")}</div>
      ) : null}

      {deskHopsA?.pulled.notes.length ? (
        <div className="hint">{deskHopsA.pulled.notes.slice(0, 6).join(" · ")}</div>
      ) : null}

      {!rank && !error ? (
        <div className="hint fee-map-inbound-empty" role="status">
          Pull two stamped corridors from the desk to compare their quoted outputs.
        </div>
      ) : null}

      {rank ? (
        <RouteOptRankList
          amountIn={rank.amountIn}
          winnerId={rank.winnerId}
          usedLiveStamp={rank.usedLiveStamp}
          freshQuotesOnDesk={quoteFresh.maxQuoteAt > 0}
          rows={[
            {
              corridorId: corridorA.id,
              label: deskHopsA?.corridor.label ?? draftA.label,
              result: rank.a,
            },
            {
              corridorId: corridorB.id,
              label: deskHopsB?.corridor.label ?? draftB.label,
              result: rank.b,
            },
          ]}
        />
      ) : null}
    </div>
  );
}
