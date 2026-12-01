/**
 * DefiLlama Pulse TVL — via desk proxy (CORS). Advisory third-party estimate.
 */

import { politeFetch } from "./polite";

export type PulseTvlSnap = {
  tvlUsd: number | null;
  tokenSymbol: string | null;
  at: string;
  error: string | null;
};

export async function fetchPulseChainTvl(): Promise<PulseTvlSnap> {
  const at = new Date().toISOString();
  try {
    const r = await politeFetch("/defillama-pulse-tvl", { method: "GET" });
    if (!r.ok) {
      return {
        tvlUsd: null,
        tokenSymbol: null,
        at,
        error: `HTTP ${r.status}`,
      };
    }
    const j = (await r.json()) as {
      tvl?: number;
      tokenSymbol?: string;
      error?: string;
    };
    if (j.error) {
      return { tvlUsd: null, tokenSymbol: null, at, error: j.error };
    }
    const tvl = Number(j.tvl);
    return {
      tvlUsd: Number.isFinite(tvl) ? tvl : null,
      tokenSymbol: j.tokenSymbol ?? "PLS",
      at,
      error: null,
    };
  } catch (e) {
    return {
      tvlUsd: null,
      tokenSymbol: null,
      at,
      error: e instanceof Error ? e.message : "unreachable",
    };
  }
}
