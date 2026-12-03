import { useCallback, useEffect, useState } from "react";
import { PULSE_COINS } from "../modules/coins";
import { fetchPulseChainTvl } from "../lib/defillama";
import { fetchDexQuotes, type DexScreenerQuote } from "../lib/dexscreener";
import { formatUsd } from "../desk/portfolioBagCache";
import { allowNow, msUntilAllowed, POLITE } from "../lib/polite";

const CORE_ADDRS = PULSE_COINS.filter((c) => c.id !== "pls").map((c) =>
  c.address.toLowerCase(),
);

type Row = {
  symbol: string;
  q: DexScreenerQuote;
};

export function EcosystemStatsPanel() {
  const [tvl, setTvl] = useState<number | null>(null);
  const [tvlErr, setTvlErr] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [waitSec, setWaitSec] = useState(0);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    if (!allowNow("ecosystem-stats", POLITE.quoteMinMs)) {
      setWaitSec(
        Math.ceil(msUntilAllowed("ecosystem-stats", POLITE.quoteMinMs) / 1000),
      );
      return;
    }
    setBusy(true);
    setWaitSec(0);
    try {
      const [tvlSnap, dexMap] = await Promise.all([
        fetchPulseChainTvl(),
        fetchDexQuotes(CORE_ADDRS),
      ]);
      setTvl(tvlSnap.tvlUsd);
      setTvlErr(tvlSnap.error);
      const next: Row[] = [];
      for (const c of PULSE_COINS) {
        if (c.id === "pls") continue;
        const q = dexMap[c.address.toLowerCase()];
        if (!q) continue;
        next.push({ symbol: c.symbol, q });
      }
      next.sort(
        (a, b) => (b.q.liquidityUsd || 0) - (a.q.liquidityUsd || 0),
      );
      setRows(next);
      setCheckedAt(new Date());
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const ms = msUntilAllowed("ecosystem-stats", POLITE.quoteMinMs);
      setWaitSec(ms > 0 ? Math.ceil(ms / 1000) : 0);
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="ecosystem-stats nodrag">
      <div className="title-row">
        <div className="meta">
          {tvl != null
            ? `Pulse TVL ${formatUsd(tvl)}`
            : tvlErr
              ? `TVL · ${tvlErr}`
              : busy ? "Loading TVL…" : "TVL unavailable"}
        </div>
        <button
          type="button"
          disabled={busy || waitSec > 0}
          onClick={() => void refresh()}
        >
          {busy ? "…" : waitSec > 0 ? `wait ${waitSec}s` : "Refresh"}
        </button>
      </div>
      <div className="ecosystem-stats-grid">
        {rows.slice(0, 8).map((r) => (
          <div key={r.symbol} className="ecosystem-stats-card">
            <strong>{r.symbol}</strong>
            <span>
              {r.q.priced && r.q.priceUsd != null
                ? formatUsd(r.q.priceUsd)
                : "—"}
            </span>
            <span className="hint">
              liq {formatUsd(r.q.liquidityUsd || null)}
              {r.q.change24hPct != null
                ? ` · 24h ${r.q.change24hPct >= 0 ? "+" : ""}${r.q.change24hPct.toFixed(1)}%`
                : ""}
            </span>
          </div>
        ))}
      </div>
      <div className="hint law">
        DefiLlama + DexScreener · advisory · not settlement
        {checkedAt && <time dateTime={checkedAt.toISOString()}> · checked {checkedAt.toLocaleTimeString()}</time>}
      </div>
    </div>
  );
}
