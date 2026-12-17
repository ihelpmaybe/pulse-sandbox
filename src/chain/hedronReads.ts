/**
 * Hedron view encoders and readers for Hedron / HSIM (no wallet).
 * Mirrors HEX-watch read faces; used by desk smoke + future watch wire.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  formatUnits,
  type Address,
  type Hex,
} from "viem";
import { HEDRON_CONTRACTS } from "./hedron";
import { rpcCall } from "../lib/rpcCall";

/**
 * HDRN PRC-20 · same address as Hedron core (not eHEX 0x57fd…).
 * PulseX list + Blockscout 2026-11-28.
 */
export const HDRN_TOKEN =
  "0x3819f64f282bf135d62168C1e513280dAF905e06" as const satisfies Address;

/** ICSA · same face as Icosa writes (catalog ICSA). */
export const ICSA_TOKEN =
  "0xfc4913214444aF5c715cc9F7b52655e788A569ed" as const satisfies Address;

const hedronReadAbi = [
  {
    type: "function",
    name: "currentDay",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;

const hsimReadAbi = [
  {
    type: "function",
    name: "hsiCount",
    stateMutability: "view",
    inputs: [{ name: "hsiOwner", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "hsiLists",
    stateMutability: "view",
    inputs: [
      { name: "hsiOwner", type: "address" },
      { name: "hsiIndex", type: "uint256" },
    ],
    outputs: [{ type: "address" }],
  },
] as const;

const erc20SymbolAbi = [
  {
    type: "function",
    name: "symbol",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
] as const;

export function encodeHedronCurrentDay(): { to: Address; data: Hex } {
  return {
    to: HEDRON_CONTRACTS.hedron,
    data: encodeFunctionData({ abi: hedronReadAbi, functionName: "currentDay" }),
  };
}

/** In-desk HDRN day face — no external bookmark. */
export async function fetchHedronCurrentDay(
  rpcUrl: string,
): Promise<{ ok: true; day: number } | { ok: false; error: string }> {
  const enc = encodeHedronCurrentDay();
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: enc.to, data: enc.data },
    "latest",
  ]);
  if (!call.ok) return call;
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty hedron.currentDay" };
  }
  try {
    const day = Number(
      decodeFunctionResult({
        abi: hedronReadAbi,
        functionName: "currentDay",
        data: call.result,
      }),
    );
    if (!Number.isFinite(day)) return { ok: false, error: "day not finite" };
    return { ok: true, day };
  } catch {
    return { ok: false, error: "hedron.currentDay decode failed" };
  }
}

export function encodeHsimHsiCount(owner: Address): { to: Address; data: Hex } {
  return {
    to: HEDRON_CONTRACTS.hsim,
    data: encodeFunctionData({
      abi: hsimReadAbi,
      functionName: "hsiCount",
      args: [owner],
    }),
  };
}

export function encodeErc20Symbol(token: Address): { to: Address; data: Hex } {
  return {
    to: token,
    data: encodeFunctionData({ abi: erc20SymbolAbi, functionName: "symbol" }),
  };
}

export type HsimHsiRow = { index: number; address: Address };

export type HsimHsiList =
  | { ok: true; count: number; rows: HsimHsiRow[]; truncated: boolean }
  | { ok: false; error: string };

const HSI_FACE_LIMIT = 24;

/** hours-067 — list this wallet's HSI as rows */
export async function fetchHsimHsiList(
  rpcUrl: string,
  owner: Address,
): Promise<HsimHsiList> {
  const countData = encodeFunctionData({
    abi: hsimReadAbi,
    functionName: "hsiCount",
    args: [owner],
  });
  const countCall = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: HEDRON_CONTRACTS.hsim, data: countData },
    "latest",
  ]);
  if (!countCall.ok) return { ok: false, error: countCall.error };
  if (!countCall.result || countCall.result === "0x") {
    return { ok: false, error: "empty hsiCount" };
  }
  let count = 0;
  try {
    count = Number(
      decodeFunctionResult({
        abi: hsimReadAbi,
        functionName: "hsiCount",
        data: countCall.result,
      }),
    );
  } catch {
    return { ok: false, error: "hsiCount decode failed" };
  }
  if (!Number.isFinite(count) || count <= 0) {
    return { ok: true, count: 0, rows: [], truncated: false };
  }
  const take = Math.min(count, HSI_FACE_LIMIT);
  const rows: HsimHsiRow[] = [];
  for (let i = 0; i < take; i++) {
    const listData = encodeFunctionData({
      abi: hsimReadAbi,
      functionName: "hsiLists",
      args: [owner, BigInt(i)],
    });
    const listCall = await rpcCall<Hex>(rpcUrl, "eth_call", [
      { to: HEDRON_CONTRACTS.hsim, data: listData },
      "latest",
    ]);
    if (!listCall.ok) return { ok: false, error: listCall.error };
    if (!listCall.result || listCall.result === "0x") {
      return { ok: false, error: `empty hsiLists[${i}]` };
    }
    try {
      const addr = decodeFunctionResult({
        abi: hsimReadAbi,
        functionName: "hsiLists",
        data: listCall.result as Hex,
      }) as Address;
      rows.push({ index: i, address: addr });
    } catch {
      return { ok: false, error: `hsiLists[${i}] decode failed` };
    }
  }
  return { ok: true, count, rows, truncated: count > take };
}

/** Format raw HDRN wei string (9 decimals) for display/risk copy. */
export function formatHdrnWeiHuman(raw: string): string | null {
  const t = raw.trim();
  if (!/^\d+$/.test(t)) return null;
  try {
    return formatUnits(BigInt(t), 9);
  } catch {
    return null;
  }
}