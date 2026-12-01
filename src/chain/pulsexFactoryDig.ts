/**
 * PulseX v2 factory dig — core token/WPLS pairs only (no allPairs scan).
 */
import { type Address } from "viem";
import { coalesce, POLITE } from "../lib/polite";
import { PULSE_COINS } from "../modules/coins";
import { PULSEX_V2_FACTORY, readPulsexV2Pool } from "./pulsexPoolRead";

const CORE_IDS = ["hex", "plsx"] as const;

export type CoreWplsDigRow = {
  symbol: string;
  token: Address;
  wplsReserve: bigint;
  pair: Address;
};

export type CoreWplsDig =
  | { ok: true; factory: typeof PULSEX_V2_FACTORY; top: CoreWplsDigRow; rows: CoreWplsDigRow[] }
  | { ok: false; error: string };

export async function digTopCoreWplsPair(rpcUrl: string): Promise<CoreWplsDig> {
  return coalesce(`pulsex-core-wpls:${rpcUrl}`, POLITE.watchPollMs, () =>
    digTopCoreWplsPairUncached(rpcUrl),
  );
}

async function digTopCoreWplsPairUncached(rpcUrl: string): Promise<CoreWplsDig> {
  const rows: CoreWplsDigRow[] = [];
  for (const id of CORE_IDS) {
    const coin = PULSE_COINS.find((c) => c.id === id);
    if (!coin) continue;
    const read = await readPulsexV2Pool(rpcUrl, coin.address as Address);
    if (!read.ok) continue;
    rows.push({
      symbol: coin.symbol,
      token: coin.address as Address,
      wplsReserve: read.pool.wplsReserve,
      pair: read.pool.pair,
    });
  }
  if (rows.length === 0) {
    return { ok: false, error: "no core v2 pairs resolved" };
  }
  const top = rows.reduce((a, b) => (a.wplsReserve >= b.wplsReserve ? a : b));
  return { ok: true, factory: PULSEX_V2_FACTORY, top, rows };
}