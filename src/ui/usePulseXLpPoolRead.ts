import { useCallback, useEffect, useState } from "react";
import type { Address } from "viem";
import type { CoinDef } from "../modules/coins";
import {
  readPulsexV2Pool,
  readPulsexV2TokenPair,
  type PoolReadOk,
  type TokenPairReserves,
} from "../chain/pulsexPoolRead";
import { fetchDexQuote } from "../lib/dexscreener";
import { fetchNineMmPriceUsd } from "../lib/nineMmPrices";
import { publishOnChainReality } from "../modules/reality";

type LpMode = "add" | "remove";
type AddPairKind = "pls" | "token";

const POOL_STALE_MS = 120_000;

export function usePulseXLpPoolRead(args: {
  rpcUrl: string;
  lpMode: LpMode;
  addKind: AddPairKind;
  token: CoinDef | undefined;
  tokenB: CoinDef | undefined;
  onError: (msg: string | null) => void;
}) {
  const { rpcUrl, lpMode, addKind, token, tokenB, onError } = args;
  const [pool, setPool] = useState<PoolReadOk | null>(null);
  const [tokenPair, setTokenPair] = useState<TokenPairReserves | null>(null);
  const [poolStatus, setPoolStatus] = useState("idle");
  const [poolAt, setPoolAt] = useState<number | null>(null);
  const [liqUsd, setLiqUsd] = useState<number | null>(null);
  const [nineMmUsd, setNineMmUsd] = useState<number | null>(null);
  const [poolTick, setPoolTick] = useState(0);
  const [, setStaleTick] = useState(0);

  const loadPool = useCallback(async (signal: AbortSignal) => {
    publishOnChainReality("trade-pulsex-lp", false);
    setPool(null);
    setTokenPair(null);
    setPoolAt(null);
    setLiqUsd(null);
    setNineMmUsd(null);
    if (lpMode === "add" && addKind === "token") {
      if (!token || !tokenB || token.id === tokenB.id) {
        setTokenPair(null);
        setPool(null);
        setPoolStatus("pick two different tokens");
        return;
      }
      setPoolStatus("reading pool…");
      onError(null);
      const r = await readPulsexV2TokenPair(
        rpcUrl,
        token.address as Address,
        tokenB.address as Address,
      );
      if (signal.aborted) return;
      if (!r.ok) {
        setTokenPair(null);
        setPool(null);
        setPoolStatus(r.error);
        return;
      }
      setTokenPair(r.pool);
      publishOnChainReality("trade-pulsex-lp", true);
      setPool(null);
      setPoolAt(Date.now());
      setPoolStatus("on-chain");
      return;
    }
    if (!token) {
      setPool(null);
      setTokenPair(null);
      setLiqUsd(null);
      setPoolAt(null);
      setPoolStatus("no token");
      return;
    }
    setPoolStatus("reading pool…");
    onError(null);
    setNineMmUsd(null);
    setTokenPair(null);
    const r = await readPulsexV2Pool(rpcUrl, token.address as Address);
    if (signal.aborted) return;
    if (!r.ok) {
      setPool(null);
      setLiqUsd(null);
      setPoolAt(null);
      setPoolStatus(r.error);
      return;
    }
    setPool({ ok: true, pool: r.pool });
    publishOnChainReality("trade-pulsex-lp", true);
    const refreshedAt = Date.now();
    setPoolAt(refreshedAt);
    setPoolStatus("on-chain");
    setStaleTick((n) => n + 1);
    const [dex, nmm] = await Promise.all([
      fetchDexQuote(token.address),
      fetchNineMmPriceUsd(token.address),
    ]);
    if (signal.aborted) return;
    setLiqUsd(dex.liquidityUsd > 0 ? dex.liquidityUsd : null);
    setNineMmUsd(nmm);
  }, [addKind, lpMode, onError, rpcUrl, token, tokenB]);

  useEffect(() => {
    const controller = new AbortController();
    void loadPool(controller.signal);
    return () => controller.abort();
  }, [loadPool, poolTick, addKind]);

  useEffect(() => {
    if (poolAt == null) return;
    const t = window.setInterval(() => setStaleTick((n) => n + 1), 15_000);
    return () => window.clearInterval(t);
  }, [poolAt]);

  const poolStale =
    poolStatus !== "reading pool…" &&
    poolAt != null &&
    Date.now() - poolAt > POOL_STALE_MS;

  return {
    pool,
    tokenPair,
    poolStatus,
    poolAt,
    liqUsd,
    nineMmUsd,
    poolStale,
    refreshPool: () => setPoolTick((t) => t + 1),
  };
}
