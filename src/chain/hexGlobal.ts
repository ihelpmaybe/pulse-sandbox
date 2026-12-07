/**
 * HEX protocol globals — share rate + day via rpcCall (verified HEX ABI).
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  formatUnits,
  type Address,
  type Hex,
} from "viem";
import { coalesce, mapLimit, POLITE } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";

export const HEX_TOKEN =
  "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39" as const satisfies Address;

const HEX_GLOBAL_ABI = [
  {
    type: "function",
    name: "globals",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "lockedHeartsTotal", type: "uint72" },
      { name: "nextStakeSharesTotal", type: "uint72" },
      { name: "shareRate", type: "uint40" },
      { name: "stakePenaltyTotal", type: "uint72" },
      { name: "dailyDataCount", type: "uint16" },
      { name: "stakeSharesTotal", type: "uint72" },
      { name: "latestStakeId", type: "uint40" },
      { name: "claimStats", type: "uint128" },
    ],
  },
  {
    type: "function",
    name: "currentDay",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;

export type HexGlobalFace =
  | {
      ok: true;
      shareRateRaw: number;
      tShareRateHexLabel: string;
      currentDay: number;
      lockedHexLabel: string;
      /** Protocol totals — Details fold only; not a per-stake payout. */
      stakeSharesTotalLabel: string;
      claimStatsLabel: string;
    }
  | { ok: false; error: string };

async function hexEthCall(
  rpcUrl: string,
  data: Hex,
  opts?: { bypassCache: boolean },
): Promise<{ ok: true; result: Hex } | { ok: false; error: string }> {
  const r = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: HEX_TOKEN, data },
    "latest",
  ], opts);
  if (!r.ok) return r;
  if (!r.result || r.result === "0x") {
    return { ok: false, error: "empty eth_call" };
  }
  return { ok: true, result: r.result };
}

/** Manual shelf audit samples the declared read at latest, under the usual RPC budget. */
export async function readHexAuditDay(rpcUrl: string): Promise<bigint> {
  const call = { abi: HEX_GLOBAL_ABI, functionName: "currentDay" } as const;
  const read = await hexEthCall(rpcUrl, encodeFunctionData(call), { bypassCache: true });
  if (!read.ok) throw new Error(read.error);
  return decodeFunctionResult({ ...call, data: read.result });
}

export async function fetchHexGlobalFace(
  rpcUrl: string,
): Promise<HexGlobalFace> {
  return coalesce(`hex-global:${rpcUrl}`, POLITE.watchPollMs, () =>
    fetchHexGlobalFaceUncached(rpcUrl),
  );
}

async function fetchHexGlobalFaceUncached(
  rpcUrl: string,
): Promise<HexGlobalFace> {
  const globalsData = encodeFunctionData({
    abi: HEX_GLOBAL_ABI,
    functionName: "globals",
    args: [],
  });
  const dayData = encodeFunctionData({
    abi: HEX_GLOBAL_ABI,
    functionName: "currentDay",
    args: [],
  });

  const [globalsCall, dayCall] = await mapLimit(
    [globalsData, dayData] as const,
    POLITE.balanceConcurrency,
    (data) => hexEthCall(rpcUrl, data),
  );
  if (!globalsCall.ok) return globalsCall;
  if (!dayCall.ok) return dayCall;

  try {
    const globals = decodeFunctionResult({
      abi: HEX_GLOBAL_ABI,
      functionName: "globals",
      data: globalsCall.result,
    }) as readonly [
      bigint,
      bigint,
      number,
      bigint,
      number,
      bigint,
      number,
      bigint,
    ];
    const shareRateRaw = globals[2];
    const lockedHearts = globals[0];
    const stakeSharesTotal = globals[5];
    const claimStats = globals[7];
    const currentDay = Number(
      decodeFunctionResult({
        abi: HEX_GLOBAL_ABI,
        functionName: "currentDay",
        data: dayCall.result,
      }),
    );
    if (!Number.isFinite(shareRateRaw) || !Number.isFinite(currentDay)) {
      return { ok: false, error: "globals decode not finite" };
    }
    const tShare = shareRateRaw / 10;
    return {
      ok: true,
      shareRateRaw,
      tShareRateHexLabel: tShare.toLocaleString(undefined, {
        maximumFractionDigits: 1,
      }),
      currentDay,
      lockedHexLabel: formatUnits(lockedHearts, 8),
      stakeSharesTotalLabel: stakeSharesTotal.toLocaleString(),
      claimStatsLabel: claimStats.toString(),
    };
  } catch {
    return { ok: false, error: "globals decode failed" };
  }
}
