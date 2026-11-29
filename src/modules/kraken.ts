/**
 * Kraken — CEX entry door (fiat → ETH → bridge path) · deep-link only.
 */
import type { KrakenTickerSnap } from "../chain/krakenTicker";
import type { FeeHop, FeeLeg } from "../fees/types";

export type KrakenFeeFields = {
  spreadBps: number;
  wireUsd: number;
  withdrawalUsd: number;
};

export type KrakenNodeData = {
  label: string;
  law: string;
  origin: string;
  feeHop: FeeHop;
  /** Public ticker snap for Fee Map planning (ETH/USD). */
  ethTicker?: KrakenTickerSnap | null;
};

export const KRAKEN_ORIGIN = "https://www.kraken.com";

export const KRAKEN_MODULE = {
  id: "entry-kraken",
  type: "kraken" as const,
  label: "Kraken",
  law: "CEX door · fee pack manual · deep-link · typical path ETH → official bridge",
} as const;

export const KRAKEN_LEG_IDS = {
  spread: "kraken-spread",
  wire: "kraken-wire",
  withdrawal: "kraken-withdrawal",
} as const;

/** Guessed defaults — claim_grade: guessed (ramps-INDEX). */
export const DEFAULT_KRAKEN_FEES: KrakenFeeFields = {
  spreadBps: 26,
  wireUsd: 10,
  withdrawalUsd: 2,
};

const HOP_ID = "hop-kraken";

export function buildKrakenFeeLegs(fees: KrakenFeeFields): FeeLeg[] {
  return [
    {
      id: KRAKEN_LEG_IDS.spread,
      label: "Trade spread / tier",
      kind: "pct",
      bps: Math.max(0, Math.trunc(fees.spreadBps)),
      source: "manual",
      note: "Maker/taker band — guessed",
    },
    {
      id: KRAKEN_LEG_IDS.wire,
      label: "Wire / deposit",
      kind: "flat",
      flatUsd: Math.max(0, fees.wireUsd),
      source: "manual",
      note: "Fiat rail flat — guessed",
    },
    {
      id: KRAKEN_LEG_IDS.withdrawal,
      label: "Withdrawal / send",
      kind: "flat",
      flatUsd: Math.max(0, fees.withdrawalUsd),
      source: "manual",
      note: "ETH withdraw to bridge — guessed",
    },
  ];
}

export function buildKrakenFeeHop(
  fees: KrakenFeeFields = DEFAULT_KRAKEN_FEES,
): FeeHop {
  return {
    id: HOP_ID,
    label: KRAKEN_MODULE.label,
    role: "onramp",
    legs: buildKrakenFeeLegs(fees),
  };
}

export function parseKrakenFees(hop: FeeHop): KrakenFeeFields {
  const spread = hop.legs.find((l) => l.id === KRAKEN_LEG_IDS.spread);
  const wire = hop.legs.find((l) => l.id === KRAKEN_LEG_IDS.wire);
  const withdrawal = hop.legs.find((l) => l.id === KRAKEN_LEG_IDS.withdrawal);
  return {
    spreadBps: spread?.bps ?? DEFAULT_KRAKEN_FEES.spreadBps,
    wireUsd: wire?.flatUsd ?? DEFAULT_KRAKEN_FEES.wireUsd,
    withdrawalUsd: withdrawal?.flatUsd ?? DEFAULT_KRAKEN_FEES.withdrawalUsd,
  };
}

export function summarizeKrakenPack(fees: KrakenFeeFields): string {
  const pct = (fees.spreadBps / 100).toFixed(2);
  return `Kraken: ${pct}% spread · $${fees.wireUsd.toFixed(2)} wire · $${fees.withdrawalUsd.toFixed(2)} withdraw · guessed`;
}

export function defaultKrakenNodeData(): KrakenNodeData {
  return {
    label: KRAKEN_MODULE.label,
    law: KRAKEN_MODULE.law,
    origin: KRAKEN_ORIGIN,
    feeHop: buildKrakenFeeHop(),
  };
}

export function krakenFeeHopFromData(data: KrakenNodeData): FeeHop {
  return {
    ...data.feeHop,
    label: KRAKEN_MODULE.label,
    role: "onramp",
    legs: data.feeHop.legs,
  };
}