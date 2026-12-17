import { useCallback, useEffect, useRef, useState } from "react";
import {
  faceSymbol,
  formatAmt,
  formatBagAge,
  formatUsd,
  readBagSnapshot,
  sumPricedHoldings,
  writeBagSnapshot,
  type DeskBagHolding,
  type DeskBagSnapshot,
} from "../desk/portfolioBagCache";
import { buildDegradedBagSnapshot } from "../lib/deskBagDegraded";
import { downloadJson } from "../desk/deskPersist";
import { portfolioReport } from "../desk/portfolioReport";
import { LenaViewHost } from "./LenaViewHost";
import type { WalkPackBar } from "../modules/walkPack";
import {
  PORTFOLIO_VENUES,
  portfolioOpenUrl,
  type PortfolioVenue,
} from "../modules/portfolio";

import { useDesk } from "../desk/DeskContext";
import { deskChainProfile } from "../modules/desk-chains";


type Props = {
  address: string | null;
  oursUp: boolean;
  rpcUrl: string;
};

type LoadState = "idle" | "loading" | "ok" | "err";

type AgentBagJson = {
  at?: string;
  address?: string;
  totals?: { pricedUsd?: number; unpricedCount?: number };
  holdings?: Array<{
    symbol?: string;
    kind?: string;
    amount?: number;
    usd?: number | null;
    priced?: boolean;
  }>;
};

type AgentHolding = NonNullable<AgentBagJson["holdings"]>[number] & {
  address?: string;
  tokenAddress?: string;
};

function toSnap(address: string, j: AgentBagJson): DeskBagSnapshot {
  if (!Array.isArray(j?.holdings)) throw new Error("Scanner response is missing holdings");
  if (
    j.address != null &&
    (typeof j.address !== "string" || j.address.toLowerCase() !== address.toLowerCase())
  ) {
    throw new Error("Scanner returned holdings for a different wallet");
  }
  const holdings: DeskBagHolding[] = (j.holdings as AgentHolding[])
    .filter((h): h is AgentHolding => h != null && typeof h === "object")
    .map((h) => {
      const tokenAddress = h.tokenAddress || h.address || null;
      const priced = !!h.priced && h.usd != null && Number.isFinite(Number(h.usd));
      const rawAmount = Number(h.amount);
      return {
        symbol: faceSymbol(h.symbol, tokenAddress),
        kind: String(h.kind || "token"),
        amount: Number.isFinite(rawAmount) ? rawAmount : 0,
        usd: priced ? Number(h.usd) : null,
        priced,
        tokenAddress,
      };
    });
  const pricedUsd = sumPricedHoldings(holdings);
  const unpricedCount = holdings.filter((h) => !h.priced).length;
  return {
    v: 1,
    address,
    at: typeof j.at === "string" && j.at.trim() ? j.at : new Date().toISOString(),
    pricedUsd,
    unpricedCount,
    holdings,
    source: "ours",
  };
}

async function loadBagSnapshot(
  address: string,
  oursUp: boolean,
  rpcUrl: string,
  signal?: AbortSignal,
) {
  if (oursUp) {
    try {
      const response = await fetch(
        `/portfolio-bag?address=${encodeURIComponent(address)}`,
        { signal },
      );
      if (response.ok) return toSnap(address, await response.json());
    } catch (e) {
      if (signal?.aborted) throw e;
      // An unavailable scanner or unusable response falls back to desk balances.
    }
  }
  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }
  return buildDegradedBagSnapshot(rpcUrl, address);
}

/** Compact bag — deep local scanner when up; desk network fallback when down. */
export function PortfolioBagPanel(props: Props) {
  return <WalletBagPanel key={props.address?.toLowerCase() ?? ""} {...props} />;
}

function WalletBagPanel({ address, oursUp, rpcUrl }: Props) {
  const { chainId, isPulseHome } = useDesk();
  const chainLabel = deskChainProfile(chainId).label;
  const [state, setState] = useState<LoadState>("idle");
  const [err, setErr] = useState<string | null>(null);
  const [snap, setSnap] = useState<DeskBagSnapshot | null>(null);
  const [showDust, setShowDust] = useState(false);
  const [selectedKind, setSelectedKind] = useState("");
  const [includeChart, setIncludeChart] = useState(false);
  const [bars, setBars] = useState<WalkPackBar[]>([]);
  const mountedRef = useRef(true);
  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const autoDegraded = useRef<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      abortRef.current = null;
      autoDegraded.current = null;
    };
  }, []);

  useEffect(() => {
    setShowDust(false);
    if (!address) {
      setSnap(null);
      setState("idle");
      setErr(null);
      return;
    }
    const cached = readBagSnapshot(address);
    if (cached) {
      setSnap(cached);
      setState("ok");
    } else {
      setSnap(null);
      setState("idle");
    }
    setErr(null);
  }, [address]);

  const refresh = useCallback(async () => {
    if (!address) {
      setErr("Paste a 0x… in the Lab bar first");
      setState("err");
      return;
    }
    const seq = ++reqSeqRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState("loading");
    setErr(null);
    try {
      const next = await loadBagSnapshot(address, oursUp, rpcUrl, controller.signal);
      if (!mountedRef.current || reqSeqRef.current !== seq || controller.signal.aborted) {
        return;
      }
      const time = Math.floor(Date.parse(next.at) / 1000);
      if (next.source === "ours" && Number.isFinite(time) && Number.isFinite(next.pricedUsd)
        && next.holdings.some(h => h.priced)) {
        const value = next.pricedUsd;
        setBars(previous => [
          ...previous.filter(bar => bar.time !== time),
          { time, open: value, high: value, low: value, close: value, volume: 0 },
        ].sort((a, b) => a.time - b.time).slice(-256));
      }
      writeBagSnapshot(next);
      setSnap(next);
      setSelectedKind((kind) => next.holdings.some((h) => h.kind === kind) ? kind : "");
      setState("ok");
      setErr(null);
    } catch (e) {
      if (!mountedRef.current || reqSeqRef.current !== seq || controller.signal.aborted) {
        return;
      }
      setState("err");
      setErr(e instanceof Error ? e.message : "bag failed");
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }, [address, oursUp, rpcUrl]);

  /** Scanner optional — cold open loads core coins from desk RPC when :3131 is down. */
  useEffect(() => {
    if (!address || oursUp) return;
    if (readBagSnapshot(address)) return;
    const key = address.toLowerCase();
    if (autoDegraded.current === key) return;
    autoDegraded.current = key;
    void refresh();
  }, [address, oursUp, refresh]);

  const holdings = snap?.holdings ?? [];
  const kinds = [...new Set(holdings.map((h) => h.kind))].sort();
  const visibleHoldings = selectedKind ? holdings.filter((h) => h.kind === selectedKind) : holdings;
  const priced = visibleHoldings.filter(
    (h) => h.priced && h.amount > 0,
  );
  const dust = visibleHoldings.filter(
    (h) => !h.priced || h.amount <= 0,
  );
  const faceRows = showDust ? [...priced.slice(0, 48), ...dust] : priced.slice(0, 24);
  const faceTotal = sumPricedHoldings(priced);

  const peerVenues = PORTFOLIO_VENUES.filter((v) => v.kind === "remote");
  const sourceLabel =
    snap?.source === "degraded"
      ? " · desk network"
      : snap?.source === "ours"
        ? " · deep scan"
        : "";

  return (
    <div className="portfolio-bag nodrag">
      <div className="portfolio-bag-bar">
        <button
          type="button"
          className="primary"
          disabled={state === "loading" || !address}
          onClick={() => void refresh()}
          title={
            oursUp
              ? "Deep scan via local scanner. Cached until Refresh."
              : "Scanner offline — loads core coins from desk network"
          }
        >
          {state === "loading"
            ? "Scanning…"
            : snap
              ? "Refresh bag"
              : "Load bag"}
        </button>
        {snap && address && snap.address.toLowerCase() === address.toLowerCase() && (
          <>
          <button type="button" onClick={() => void downloadJson(snap, `portfolio-${snap.address}.json`, { sources: ["pulse-portfolio"] })}>
            Export holdings JSON
          </button>
          <label>
            <input type="checkbox" checked={includeChart} onChange={e => setIncludeChart(e.target.checked)} />
            Include pricing coverage chart (SVG)
          </label>
          <button type="button" onClick={() => void downloadJson(portfolioReport(snap, includeChart), `portfolio-report-${snap.address}.json`, { sources: ["pulse-portfolio", "portfolio-report"] })}>
            Export report bundle
          </button>
          </>
        )}
        {snap ? (
          <span className="portfolio-bag-meta">
            {priced.length > 0 && `${formatUsd(faceTotal)} · `}{formatBagAge(snap.at)}
            {sourceLabel}
            {dust.length > 0 && !showDust
              ? ` · ${dust.length} hidden`
              : dust.some((h) => !h.priced)
                ? ` · ${dust.filter((h) => !h.priced).length} unpriced`
                : ""}
          </span>
        ) : (
          <span className="portfolio-bag-meta">
            {address
              ? oursUp
                ? "Your bag — Load once, Refresh when balances change"
                : "Basic bag — core coins from the desk network (full scanner optional)"
              : "Set a desk address to load holdings"}
          </span>
        )}
      </div>
      <div className="hint law">
        Desk signer · {address ? <code>{address}</code> : "No address selected"}
      </div>
      {!isPulseHome ? (
        <div className="hint warn">
          Desk network · {chainLabel}. The full scanner reports PulseChain holdings.
        </div>
      ) : null}
      {!oursUp && isPulseHome ? (
        <div className="hint warn">
          Optional: run the full scanner app for a deeper bag (not required)
        </div>
      ) : null}
      {err ? <div className="hint warn">{err}</div> : null}
      {bars.length > 0 && (
        <LenaViewHost source="portfolio" chart={{ symbol: "USD", interval: "per scan", bars }} />
      )}
      {kinds.length > 1 && (
        <label>
          Position kind{" "}
          <select value={selectedKind} onChange={(event) => setSelectedKind(event.target.value)}>
            <option value="">All positions</option>
            {kinds.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
          </select>
        </label>
      )}
      {faceRows.length > 0 ? (
        <div className="portfolio-bag-grid">
          {faceRows.map((h, i) => (
            <div
              key={`${h.symbol}-${h.kind}-${i}`}
              className={`portfolio-bag-card${h.priced ? "" : " unpriced"}`}
              title={h.priced ? undefined : "unpriced / thin — not in total"}
            >
              <strong>{faceSymbol(h.symbol, h.tokenAddress)}</strong>
              <span>{formatAmt(h.amount)}</span>
              <span>{h.priced ? formatUsd(h.usd) : ""}</span>
            </div>
          ))}
        </div>
      ) : null}
      {dust.length > 0 ? (
        <button
          type="button"
          className="portfolio-bag-dust"
          onClick={() => setShowDust((v) => !v)}
        >
          {showDust ? "Hide" : "Show"} {dust.length} unpriced / dust-like
        </button>
      ) : null}
      {dust.length > 0 ? (
        <div className="hint law">
          Unpriced rows stay hidden by default — tiny inbound junk is often
          dust / bait, not something to chase or trust as a contact.
        </div>
      ) : null}
      <details className="portfolio-bag-peers">
        <summary>Open in other faces (optional)</summary>
        <div className="portfolio-bag-peer-grid">
          {peerVenues.map((v: PortfolioVenue) => (
            <button
              key={v.id}
              type="button"
              disabled={!address}
              onClick={() => {
                if (!address) return;
                window.open(
                  portfolioOpenUrl(v, address),
                  "_blank",
                  "noopener,noreferrer",
                );
              }}
              title={v.role}
            >
              {v.label}
            </button>
          ))}
        </div>
      </details>
    </div>
  );
}
