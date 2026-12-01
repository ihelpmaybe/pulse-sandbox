/**
 * HEX stakes on the Portfolio card — same on-chain read + HexStakePanel as HEX front.
 */
import { useCallback, useEffect, useState } from "react";
import { fetchHexGlobalFace } from "../chain/hexGlobal";
import {
  fetchHexStakeSummary,
  type HexStakeRow,
  type HexStakeSummary,
} from "../chain/hexStakes";
import { fetchCoinBalance, formatUnits } from "../lib/tokenBalances";
import { HEX_COIN } from "../modules/hex";
import { HexStakePanel } from "./HexStakePanel";

type Props = {
  rpcUrl: string;
  address: string | null;
};

export function PortfolioHexStakes({ rpcUrl, address }: Props) {
  const [stakes, setStakes] = useState<HexStakeSummary | null>(null);
  const [currentDay, setCurrentDay] = useState<number | null>(null);
  const [balLabel, setBalLabel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!address) {
      setStakes(null);
      setBalLabel(null);
      setCurrentDay(null);
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const [g, s, b] = await Promise.all([
        fetchHexGlobalFace(rpcUrl),
        fetchHexStakeSummary(rpcUrl, address as `0x${string}`),
        fetchCoinBalance(rpcUrl, HEX_COIN, address),
      ]);
      setCurrentDay(g.ok ? g.currentDay : null);
      setStakes(s);
      if (!s.ok) setErr(s.error);
      if (b.ok) {
        setBalLabel(`${formatUnits(b.raw, HEX_COIN.decimals)} HEX`);
      } else {
        setBalLabel(null);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "HEX stakes failed");
    } finally {
      setBusy(false);
    }
  }, [address, rpcUrl]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const rows: HexStakeRow[] = stakes?.ok === true ? stakes.rows : [];
  const count = stakes?.ok === true ? stakes.stakeCount : 0;

  return (
    <div className="portfolio-hex-stakes nodrag">
      <div className="portfolio-hex-stakes-bar">
        <strong>HEX stakes</strong>
        <span className="portfolio-bag-meta">
          {address
            ? busy
              ? "reading…"
              : stakes?.ok && stakes.truncated
                ? `${count}+ open · face ${stakes.shown}`
                : `${count} open`
            : "need desk address"}
        </span>
      </div>
      {err ? <div className="hint warn">{err}</div> : null}
      {!address ? (
        <div className="hint">Paste 0x… in Lab bar to list stakes</div>
      ) : (
        <HexStakePanel
          stakes={rows}
          currentDay={currentDay}
          balLabel={balLabel}
          onRefresh={() => void refresh()}
          stakeCount={stakes?.ok ? stakes.stakeCount : null}
          truncated={stakes?.ok ? stakes.truncated : false}
        />
      )}
    </div>
  );
}
