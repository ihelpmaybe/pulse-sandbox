/**
 * Shared HEX desk reads — globals + stakes + bag for Hex front + Portfolio.
 */
import { useCallback, useEffect, useState } from "react";
import { fetchHexGlobalFace, type HexGlobalFace } from "../chain/hexGlobal";
import {
  fetchHexStakeSummary,
  type HexStakeSummary,
} from "../chain/hexStakes";
import { fetchCoinBalance, formatUnits } from "../lib/tokenBalances";
import { HEX_COIN } from "../modules/hex";

export function useHexDeskData(rpcUrl: string, address: string | null) {
  const [globals, setGlobals] = useState<HexGlobalFace | null>(null);
  const [globalsAt, setGlobalsAt] = useState<number | null>(null);
  const [stakes, setStakes] = useState<HexStakeSummary | null>(null);
  const [balLabel, setBalLabel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setBusy(true);
    setErr(null);
    try {
      const g = await fetchHexGlobalFace(rpcUrl);
      setGlobals(g);
      setGlobalsAt(Date.now());
      if (!g.ok) setErr(g.error);

      if (address) {
        const [s, b] = await Promise.all([
          fetchHexStakeSummary(rpcUrl, address as `0x${string}`),
          fetchCoinBalance(rpcUrl, HEX_COIN, address),
        ]);
        setStakes(s);
        if (!s.ok) setErr(s.error);
        if (b.ok) {
          setBalLabel(`${formatUnits(b.raw, HEX_COIN.decimals)} HEX`);
        } else {
          setBalLabel(null);
        }
      } else {
        setStakes(null);
        setBalLabel(null);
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

  return {
    globals,
    globalsAt,
    stakes,
    balLabel,
    busy,
    err,
    refresh,
  };
}
