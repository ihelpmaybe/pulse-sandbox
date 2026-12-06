/**
 * Desk allowance scan — known Pulse spenders × watchlist tokens.
 * Blockscout has no stable token-approvals API; on-chain reads only.
 */
import type { Address } from "viem";
import { formatUnits } from "viem";
import { mapLimit } from "../lib/polite";
import { HEX_TOKEN } from "./hexGlobal";
import { NINE_MM_V2_ROUTER, NINE_MM_V3_SWAP_ROUTER } from "./nineMm";
import { NINE_MM_V3_NPM } from "./nineMmLp";
import {
  OMNI_HOME_PLS_MEDIATOR,
  OMNI_HOME_TOKEN_MEDIATOR,
} from "./omnibridgeTx";
import { readAllowance, PULSEX_V2_ROUTER } from "./pulsex";
import { PULSEX_MASTERCHEF } from "./pulsexFarm";

export type DeskSpender = { address: Address; label: string };

/** hours-012 — Pulse spenders users actually approve (DEX + bridge + HEX). */
export const DESK_KNOWN_SPENDERS: DeskSpender[] = [
  { address: PULSEX_V2_ROUTER, label: "PulseX Router02" },
  { address: PULSEX_MASTERCHEF, label: "PulseX MasterChef" },
  { address: NINE_MM_V2_ROUTER, label: "9mm V2 Router" },
  { address: NINE_MM_V3_SWAP_ROUTER, label: "9mm V3 SwapRouter" },
  { address: NINE_MM_V3_NPM, label: "9mm V3 NPM" },
  { address: HEX_TOKEN, label: "HEX (stake)" },
  { address: OMNI_HOME_TOKEN_MEDIATOR, label: "OmniBridge token mediator" },
  { address: OMNI_HOME_PLS_MEDIATOR, label: "OmniBridge PLS mediator" },
];

export type AllowanceRow = {
  token: Address;
  symbol: string;
  decimals: number;
  spender: Address;
  spenderLabel: string;
  allowance: bigint;
  allowanceLabel: string;
};

export type WatchToken = {
  address: Address;
  symbol: string;
  decimals: number;
};

export async function scanWalletAllowances(
  rpcUrl: string,
  owner: Address,
  tokens: WatchToken[],
  spenders: DeskSpender[] = DESK_KNOWN_SPENDERS,
) {
  const jobs: { token: WatchToken; spender: DeskSpender }[] = [];
  for (const token of tokens) {
    for (const spender of spenders) {
      jobs.push({ token, spender });
    }
  }

  let failed = 0;
  const hits = await mapLimit(jobs, 6, async (job) => {
    const allow = await readAllowance(
      rpcUrl,
      job.token.address,
      owner,
      job.spender.address,
    );
    if (!allow.ok) {
      failed++;
      return null;
    }
    if (allow.allowance === 0n) return null;
    return {
      token: job.token.address,
      symbol: job.token.symbol,
      decimals: job.token.decimals,
      spender: job.spender.address,
      spenderLabel: job.spender.label,
      allowance: allow.allowance,
      allowanceLabel: formatUnits(allow.allowance, job.token.decimals),
    } satisfies AllowanceRow;
  });

  const rows = hits
    .filter((r): r is AllowanceRow => r !== null)
    .sort((a, b) => {
      const sym = a.symbol.localeCompare(b.symbol);
      if (sym !== 0) return sym;
      return a.spenderLabel.localeCompare(b.spenderLabel);
    });
  return { rows, failed, total: jobs.length };
}
