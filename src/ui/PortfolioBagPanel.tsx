import { useCallback, useEffect, useState } from "react";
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
import {
  PORTFOLIO_VENUES,
  portfolioOpenUrl,
  type PortfolioVenue,
} from "../modules/portfolio";
import { armDeskChain } from "../desk/armDeskChain";
import { useDesk } from "../desk/DeskContext";
import { deskChainProfile } from "../modules/desk-chains";
import { PULSECHAIN } from "../modules/pulsechain";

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
  const holdings: DeskBagHolding[] = ((j.holdings ?? []) as AgentHolding[]).map(
    (h) => {
      const tokenAddress = h.tokenAddress || h.address || null;
      const priced = !!h.priced && h.usd != null && Number.isFinite(Number(h.usd));
      return {
        symbol: faceSymbol(h.symbol, tokenAddress),
        kind: String(h.kind || "token"),
        amount: Number(h.amount) || 0,
        usd: priced ? Number(h.usd) : null,
        priced,
        tokenAddress,
      };
    },
  );
  const pricedUsd = sumPricedHoldings(holdings);
  const unpricedCount = holdings.filter((h) => !h.priced).length;
  return {
    v: 1,
    address,
    at: j.at || new Date().toISOString(),
    pricedUsd,
    unpricedCount,
    holdings,
    source: "ours",
  };
}

/** Compact bag — deep local scanner when up; desk network fallback when down. */
export function PortfolioBagPanel({ address, oursUp, rpcUrl }: Props) {
  const {
    chainId,
    isPulseHome,
    isEthHome,
    addressSource,
    setDeskChain,
  } = useDesk();
  const chainLabel = deskChainProfile(chainId).label;
  const [armHint, setArmHint] = useState<string | null>(null);
  const armPulseForBag = () => {
    setArmHint(null);
    void armDeskChain({
      chainId: PULSECHAIN.chainId,
      setDeskChain,
      addressSource,
      label: "PulseChain",
    }).then((r) => {
      if (r.wallet === "failed" || r.wallet === "no-provider") {
        setArmHint(r.hint);
      }
    });
  };
  const [state, setState] = useState<LoadState>("idle");
  const [err, setErr] = useState<string | null>(null);
  const [snap, setSnap] = useState<DeskBagSnapshot | null>(null);
  const [showDust, setShowDust] = useState(false);

  useEffect(() => {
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
    setState("loading");
    setErr(null);
    try {
      if (oursUp) {
        const r = await fetch(
          `/portfolio-bag?address=${encodeURIComponent(address)}`,
          { method: "GET" },
        );
        const text = await r.text();
        if (!r.ok) {
          let msg = `HTTP ${r.status}`;
          try {
            const j = JSON.parse(text) as { error?: string };
            if (j.error) msg = j.error;
          } catch {
            /* keep */
          }
          throw new Error(msg);
        }
        const j = JSON.parse(text) as AgentBagJson;
        const next = toSnap(address, j);
        writeBagSnapshot(next);
        setSnap(next);
        setState("ok");
        return;
      }

      const next = await buildDegradedBagSnapshot(rpcUrl, address);
      writeBagSnapshot(next);
      setSnap(next);
      setState("ok");
      setErr(null);
    } catch (e) {
      setState("err");
      setErr(e instanceof Error ? e.message : "bag failed");
    }
  }, [address, oursUp, rpcUrl]);

  const priced = (snap?.holdings ?? []).filter(
    (h) => h.priced && h.amount > 0,
  );
  const dust = (snap?.holdings ?? []).filter(
    (h) => !h.priced || h.amount <= 0,
  );
  const faceRows = showDust ? [...priced, ...dust] : priced;
  const faceTotal = sumPricedHoldings(faceRows.filter((h) => h.priced));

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
        {snap ? (
          <span className="portfolio-bag-meta">
            {formatUsd(faceTotal || snap.pricedUsd)} · {formatBagAge(snap.at)}
            {sourceLabel}
            {dust.length > 0 && !showDust
              ? ` · ${dust.length} hidden`
              : snap.unpricedCount > 0
                ? ` · ${snap.unpricedCount} unpriced`
                : ""}
          </span>
        ) : (
          <span className="portfolio-bag-meta">
            {address
              ? oursUp
                ? "Your bag — Load once, Refresh when balances change"
                : "Basic bag — core coins from the desk network (full scanner optional)"
              : "Connect wallet or Get address on Trezor → Load bag"}
          </span>
        )}
      </div>
      <div className="hint law">
        Bag wallet = desk signer (same address Watch uses unless Watch override
        is on)
      </div>
      {!isPulseHome ? (
        <div className="hint warn">
          {isEthHome
            ? "Desk on Ethereum — this bag reads Pulse balances. Switch to PulseChain to load it."
            : `Desk on ${chainLabel} — bag is built for Pulse; treat numbers as provisional.`}
          <div className="swap-actions" style={{ marginTop: 6 }}>
            <button
              type="button"
              className="primary nodrag"
              onClick={armPulseForBag}
            >
              Switch to PulseChain for this bag
            </button>
          </div>
          {armHint ? <div className="hint warn">{armHint}</div> : null}
        </div>
      ) : null}
      {!oursUp && isPulseHome ? (
        <div className="hint warn">
          Optional: run the full scanner app for a deeper bag (not required)
        </div>
      ) : null}
      {err ? <div className="hint warn">{err}</div> : null}
      {faceRows.length > 0 ? (
        <div className="portfolio-bag-grid">
          {faceRows.slice(0, showDust ? 48 : 24).map((h, i) => (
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
              onClick={() =>
                window.open(
                  portfolioOpenUrl(v, address),
                  "_blank",
                  "noopener,noreferrer",
                )
              }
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
