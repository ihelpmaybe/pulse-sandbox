/**
 * HEX front — globals, bag, in-desk stakeStart/stakeEnd (not bookmarks).
 */
import { useCallback, useEffect, useState } from "react";
import { fetchHexGlobalFace, type HexGlobalFace } from "../chain/hexGlobal";
import {
  fetchHexStakeSummary,
  type HexStakeRow,
  type HexStakeSummary,
} from "../chain/hexStakes";
import { openDexScreenerToken } from "../lib/dexscreener";
import { formatTapePrice, loadTapeSpot } from "../lib/tapeFeed";
import { fetchCoinBalance, formatUnits } from "../lib/tokenBalances";
import { HEX_COIN } from "../modules/hex";
import { TAPE_PAIRS } from "../modules/tapePairs";
import { HexChartPanel } from "./HexChartPanel";
import { HexGoodAccountingFold } from "./HexGoodAccountingFold";
import { HexStakePanel } from "./HexStakePanel";
import { formatAgeLabel } from "./useQuoteGate";

const HEX_TAPE = TAPE_PAIRS.find((p) => p.id === "hex");

type Props = {
  rpcUrl: string;
  address: string | null;
};

export function HexFrontPanel({ rpcUrl, address }: Props) {
  const [globals, setGlobals] = useState<HexGlobalFace | null>(null);
  const [globalsAt, setGlobalsAt] = useState<number | null>(null);
  const [stakes, setStakes] = useState<HexStakeSummary | null>(null);
  const [bal, setBal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [, setTick] = useState(0);
  /** hours-033 — same DexScreener tape as markets page */
  const [tapePrice, setTapePrice] = useState<number | null>(null);
  const [tapeErr, setTapeErr] = useState<string | null>(null);

  useEffect(() => {
    if (globalsAt == null) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [globalsAt]);

  const refresh = useCallback(async () => {
    setBusy(true);
    setErr(null);
    try {
      const g = await fetchHexGlobalFace(rpcUrl);
      setGlobals(g);
      setGlobalsAt(Date.now());
      if (!g.ok) setErr(g.error);

      if (HEX_TAPE) {
        try {
          const spot = await loadTapeSpot(HEX_TAPE.pair, HEX_TAPE.side);
          setTapePrice(spot.priceUsd);
          setTapeErr(spot.priceUsd == null ? "tape price down" : null);
        } catch (e) {
          setTapePrice(null);
          setTapeErr(e instanceof Error ? e.message : "tape price down");
        }
      }

      if (address) {
        const [s, b] = await Promise.all([
          fetchHexStakeSummary(rpcUrl, address as `0x${string}`),
          fetchCoinBalance(rpcUrl, HEX_COIN, address),
        ]);
        setStakes(s);
        if (b.ok) {
          setBal(`${formatUnits(b.raw, HEX_COIN.decimals)} HEX`);
        } else {
          setBal(null);
        }
      } else {
        setStakes(null);
        setBal(null);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "HEX read failed");
    } finally {
      setBusy(false);
    }
  }, [address, rpcUrl]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const age = globalsAt != null ? formatAgeLabel(globalsAt) : null;
  const gOk = globals?.ok === true ? globals : null;
  const stakeRows: HexStakeRow[] =
    stakes?.ok === true ? stakes.rows : [];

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
        <div
          className="hex-globals"
          title="HEX globals() + currentDay via desk RPC"
        >
          <span>share rate {gOk.tShareRateHexLabel}</span>
          <span>day {gOk.currentDay}</span>
          <span>locked {gOk.lockedHexLabel}</span>
          {age ? <span className="muted">{age}</span> : null}
        </div>
      ) : err ? (
        <div className="hint hex-err warn">
          HEX share rate / day read failed · {err}
        </div>
      ) : (
        <div className="hint">loading protocol…</div>
      )}
      {tapePrice != null ? (
        <div className="hint addr-live" title="Same DexScreener tape as markets">
          HEX tape {formatTapePrice(tapePrice)}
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
        balLabel={bal}
        onRefresh={() => void refresh()}
        stakeCount={stakes?.ok ? stakes.stakeCount : null}
        truncated={stakes?.ok ? stakes.truncated : false}
      />
      <HexGoodAccountingFold stakes={stakeRows} />
    </div>
  );
}
