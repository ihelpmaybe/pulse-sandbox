/**
 * HEX stakeStart / stakeEnd — prepare clear-sign calldata (viem encode).
 * Same Connect broadcast path as PulseX. Not a bookmark.
 */
import {
  encodeFunctionData,
  formatUnits,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { HEX_TOKEN } from "./hexGlobal";
import type { HexStakeRow } from "./hexStakes";

/** Min/max stakedDays on HEX (protocol). */
export const HEX_STAKE_DAYS_MIN = 1;
export const HEX_STAKE_DAYS_MAX = 5555;

export const HEX_STAKE_WRITE_ABI = [
  {
    type: "function",
    name: "stakeStart",
    stateMutability: "nonpayable",
    inputs: [
      { name: "newStakedHearts", type: "uint256" },
      { name: "newStakedDays", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "stakeEnd",
    stateMutability: "nonpayable",
    inputs: [
      { name: "stakeIndex", type: "uint256" },
      { name: "stakeIdParam", type: "uint40" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "stakeGoodAccounting",
    stateMutability: "nonpayable",
    inputs: [
      { name: "stakerAddr", type: "address" },
      { name: "stakeIndex", type: "uint256" },
      { name: "stakeIdParam", type: "uint40" },
    ],
    outputs: [],
  },
] as const;

export type PreparedHexTx = {
  to: Address;
  data: Hex;
  value: bigint;
  label: string;
};

export function parseHexAmount(human: string): bigint | null {
  const t = human.trim();
  if (!t || !/^\d+(\.\d+)?$/.test(t)) return null;
  try {
    const v = parseUnits(t, 8);
    return v > 0n ? v : null;
  } catch {
    return null;
  }
}

export function parseStakeDays(raw: string): number | null {
  const n = Number(raw.trim());
  if (!Number.isInteger(n)) return null;
  if (n < HEX_STAKE_DAYS_MIN || n > HEX_STAKE_DAYS_MAX) return null;
  return n;
}

export function prepareStakeStart(
  hearts: bigint,
  stakedDays: number,
): PreparedHexTx {
  const data = encodeFunctionData({
    abi: HEX_STAKE_WRITE_ABI,
    functionName: "stakeStart",
    args: [hearts, BigInt(stakedDays)],
  });
  const hexFace = formatUnits(hearts, 8);
  /** hours-028 — clear-sign shows days and HEX before confirm */
  return {
    to: HEX_TOKEN,
    data,
    value: 0n,
    label: `stakeStart · ${hexFace} HEX · ${stakedDays} days`,
  };
}

export function prepareStakeEnd(
  stakeIndex: number,
  stakeId: number,
  opts?: { formattedHex?: string; mature?: boolean },
): PreparedHexTx {
  const data = encodeFunctionData({
    abi: HEX_STAKE_WRITE_ABI,
    functionName: "stakeEnd",
    args: [BigInt(stakeIndex), stakeId],
  });
  const principal = opts?.formattedHex?.trim();
  const early = opts?.mature === false;
  /** hours-029/032 — names the stake; payout estimate = principal (interest/penalty not simulated) */
  const payout = principal
    ? early
      ? ` · early end · estimate ≤${principal} HEX principal (penalty not simulated)`
      : ` · estimate ~${principal} HEX principal (interest not simulated)`
    : early
      ? " · early end · penalty applies on-chain"
      : "";
  return {
    to: HEX_TOKEN,
    data,
    value: 0n,
    label: `stakeEnd · #${stakeIndex} id ${stakeId}${payout}`,
  };
}

/** Open stake, past end day — goodAccounting may apply (on-chain rules). */
export function hexStakeGoodAccountingOpen(
  row: HexStakeRow,
  currentDay: number | null,
): boolean {
  if (currentDay == null) return false;
  if (row.unlockedDay !== 0) return false;
  return currentDay >= row.lockedDay + row.stakedDays;
}

export function prepareStakeGoodAccounting(
  staker: Address,
  stakeIndex: number,
  stakeId: number,
): PreparedHexTx {
  const data = encodeFunctionData({
    abi: HEX_STAKE_WRITE_ABI,
    functionName: "stakeGoodAccounting",
    args: [staker, BigInt(stakeIndex), stakeId],
  });
  return {
    to: HEX_TOKEN,
    data,
    value: 0n,
    label: `goodAccounting · #${stakeIndex}`,
  };
}
