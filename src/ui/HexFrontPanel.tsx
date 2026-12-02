/**
 * HEX front — globals, bag, in-desk stakeStart/stakeEnd (not bookmarks).
 */
import { useEffect, useState } from "react";
import type { HexStakeRow } from "../chain/hexStakes";
import { openDexScreenerToken } from "../lib/dexscreener";
import {
  fetchHexChartTicker,
  formatHexChartPrice,
} from "../lib/hexChartFeed";
import { formatTapePrice, loadTapeSpot } from "../lib/tapeFeed";
import { HEX_COIN } from "../modules/hex";
import { TAPE_PAIRS } from "../modules/tapePairs";
import { HexChartPanel } from "./HexChartPanel";
import { HexGoodAccountingFold } from "./HexGoodAccountingFold";
import { HexStakePanel } from "./HexStakePanel";
import { useHexDeskData } from "./useHexDeskData";
import { formatAgeLabel } from "./useQuoteGate";

const HEX_TAPE = TAPE_PAIRS.find((p) => p.id === "hex");

type Props = {
  rpcUrl: string;
  address: string | null;
};

export function HexFrontPanel({ rpcUrl, address }: Props) {
  const { globals, globalsAt, stakes, balLabel, busy, err, refresh } =
    useHexDeskData(rpcUrl, address);
  const [, setTick] = useState(0);
  /** hours-033 — same DexScreener tape as markets page */
  const [tapePrice, setTapePrice] = useState<number | null>(null);
  const [tapeErr, setTapeErr] = useState<string | null>(null);
  /** hexchart / CoinTrader CMC — may diverge from Dex tape; cite both */
  const [chartPrice, setChartPrice] = useState<number | null>(null);
  const [chartSrc, setChartSrc] = useState<string | null>(null);

  useEffect(() => {
    if (globalsAt == null) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [globalsAt]);

  useEffect(() => {
    if (!HEX_TAPE) return;
    let cancelled = false;
    void loadTapeSpot(HEX_TAPE.pair, HEX_TAPE.side)
      .then((spot) => {
        if (cancelled) return;
        setTapePrice(spot.priceUsd);
        setTapeErr(spot.priceUsd == null ? "tape price down" : null);
      })
      .catch((e) => {
        if (cancelled) return;
        setTapePrice(null);
        setTapeErr(e instanceof Error ? e.message : "tape price down");
      });
    void fetchHexChartTicker("USD")
      .then((tick) => {
        if (cancelled) return;
        setChartPrice(tick.price);
        setChartSrc(tick.datasource);
      })
      .catch(() => {
        if (cancelled) return;
        setChartPrice(null);
        setChartSrc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [globalsAt]);

  const age = globalsAt != null ? formatAgeLabel(globalsAt) : null;
  const gOk = globals?.ok === true ? globals : null;
  const stakeRows: HexStakeRow[] = stakes?.ok === true ? stakes.rows : [];

  return (
    <div className="hex-front nodrag nowheel">
      <div className="hex-front-head">
        <button
          type="button"
          className="hex-logo-btn"
          title="Top liquid HEX pair on DexScreener"
          onClick={() => openDexScreenerToken(HEX_COIN.address)}
        >
          <img src={HEX_COIN.logo} alt="" width={40} height={40} />
        </button>
        <div className="hex-front-titles">
          <div className="hex-front-name">HEX · pHEX</div>
          <button
            type="button"
            className="hex-dex-link"
            onClick={() => openDexScreenerToken(HEX_COIN.address)}
          >
            DexScreener
          </button>
        </div>
        <button
          type="button"
          className="hex-refresh"
          disabled={busy}
          onClick={() => void refresh()}
        >
          {busy ? "…" : "Refresh"}
        </button>
      </div>

      {gOk ? (
        <>
          <div
            className="hex-globals"
            title="HEX globals() + currentDay via desk RPC"
          >
            <span>share rate {gOk.tShareRateHexLabel}</span>
            <span>day {gOk.currentDay}</span>
            <span>locked {gOk.lockedHexLabel}</span>
            {age ? <span className="muted">{age}</span> : null}
          </div>
          <details className="hex-globals-details nodrag">
            <summary>Details · protocol totals</summary>
            <div className="hint">
              stakeSharesTotal {gOk.stakeSharesTotalLabel} · claimStats{" "}
              {gOk.claimStatsLabel} · not a personal payout
            </div>
          </details>
        </>
      ) : err ? (
        <div className="hint hex-err warn">
          HEX share rate / day read failed · {err}
        </div>
      ) : (
        <div className="hint">loading protocol…</div>
      )}
      {tapePrice != null || chartPrice != null ? (
        <div
          className="hint addr-live"
          title="Dex tape = liquid pair · hexchart = CoinTrader/CMC (can diverge)"
        >
          {tapePrice != null ? (
            <span>HEX tape {formatTapePrice(tapePrice)} · Dex</span>
          ) : tapeErr ? (
            <span className="warn">tape down</span>
          ) : null}
          {tapePrice != null && chartPrice != null ? " · " : null}
          {chartPrice != null ? (
            <span>
              chart {formatHexChartPrice(chartPrice, "USD")}
              {chartSrc ? ` · ${chartSrc}` : ""}
            </span>
          ) : null}
        </div>
      ) : tapeErr ? (
        <div className="hint hex-err warn">HEX tape down · {tapeErr}</div>
      ) : null}
      {stakes && !stakes.ok ? (
        <div className="hint hex-err warn">
          Stakes read failed · {stakes.error}
        </div>
      ) : null}
      {stakes?.ok && stakes.truncated ? (
        <div className="hint warn">
          Showing {stakes.shown} of {stakes.stakeCount} stakes — older rows stay;
          refresh after stakeEnd to drop only that id
        </div>
      ) : null}

      {!address ? (
        <div className="hint">
          Desk address — Browser wallet, Trezor, or Practice money
        </div>
      ) : null}

      <HexChartPanel defaultOpen height={280} />

      <HexStakePanel
        stakes={stakeRows}
        currentDay={gOk?.currentDay ?? null}
        balLabel={balLabel}
        onRefresh={() => void refresh()}
        stakeCount={stakes?.ok ? stakes.stakeCount : null}
        truncated={stakes?.ok ? stakes.truncated : false}
        shareRateLabel={gOk?.tShareRateHexLabel ?? null}
      />
      <HexGoodAccountingFold
        stakes={stakeRows}
        currentDay={gOk?.currentDay ?? null}
      />
    </div>
  );
}
