/**
 * HEX stakes — on-chain read via /rpc-proxy (wrap pulse-portfolio reader pattern).
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  formatUnits,
  type Address,
  type Hex,
} from "viem";
import { batchPinnedEthCalls, pinnedEthCall } from "../lib/ethCallReads";
import { coalesce, POLITE } from "../lib/polite";
import { PULSE_DESK_CHAIN_ID } from "../modules/rpc-endpoints";

export const HEX =
  "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39" as const satisfies Address;

const HEX_STAKE_ABI = [
  {
    type: "function",
    name: "stakeCount",
    stateMutability: "view",
    inputs: [{ name: "stakerAddr", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "stakeLists",
    stateMutability: "view",
    inputs: [
      { name: "stakerAddr", type: "address" },
      { name: "stakeIndex", type: "uint256" },
    ],
    outputs: [
      { name: "stakeId", type: "uint40" },
      { name: "stakedHearts", type: "uint72" },
      { name: "stakeShares", type: "uint72" },
      { name: "lockedDay", type: "uint16" },
      { name: "stakedDays", type: "uint16" },
      { name: "unlockedDay", type: "uint16" },
      { name: "isAutoStake", type: "bool" },
    ],
  },
] as const;

/** Face cap — HexStakePanel mirrors WalletWatchHex “+N more on-chain”. */
export const HEX_STAKE_FACE_LIMIT = 12;

/** Desk Reach / Explorer one-click — read stakes for the connected wallet. */
export const HEX_STAKES_DESK_PRESET = {
  id: "hex-stakes-connected",
  label: "Read HEX stakes for connected address",
  contract: HEX,
  explorerNote: "Uses desk address as staker · HEX stakeCount + stakeLists",
} as const;

export type HexStakeRow = {
  index: number;
  stakeId: number;
  stakedDays: number;
  lockedDay: number;
  unlockedDay: number;
  hearts: bigint;
  stakeShares: bigint;
  isAutoStake: boolean;
  formattedHex: string;
};

export type HexStakeSummary =
  | {
      ok: true;
      stakeCount: number;
      shown: number;
      truncated: boolean;
      totalFormatted: string;
      rows: HexStakeRow[];
    }
  | { ok: false; error: string };

/** Abi-face / Explorer preset runner — same read path as portfolio. */
export async function runHexStakesDeskPreset(
  rpcUrl: string,
  staker: Address,
  chainId = PULSE_DESK_CHAIN_ID,
): Promise<{ ok: true; label: string } | { ok: false; error: string }> {
  const summary = await fetchHexStakeSummary(rpcUrl, staker, chainId);
  if (!summary.ok) return summary;
  if (summary.stakeCount === 0) {
    return { ok: true, label: "0 open HEX stakes at desk address" };
  }
  const more = summary.truncated
    ? ` · +${summary.stakeCount - summary.shown} more on-chain`
    : "";
  return {
    ok: true,
    label: `${summary.stakeCount} HEX stakes · shown ${summary.shown} · ≈${summary.totalFormatted} HEX staked${more}`,
  };
}

async function ethCallHex(
  rpcUrl: string,
  data: Hex,
): Promise<{ ok: true; result: Hex } | { ok: false; error: string }> {
  const r = await pinnedEthCall(rpcUrl, HEX, data);
  if (!r.ok) return r;
  return { ok: true, result: r.data };
}

export async function fetchHexStakeSummary(
  rpcUrl: string,
  staker: Address,
  chainId = PULSE_DESK_CHAIN_ID,
): Promise<HexStakeSummary> {
  return coalesce(
    `hex-stakes:${chainId}:${rpcUrl}:${staker.toLowerCase()}`,
    POLITE.watchPollMs,
    () => fetchHexStakeSummaryUncached(rpcUrl, staker, chainId),
  );
}

async function fetchHexStakeSummaryUncached(
  rpcUrl: string,
  staker: Address,
  chainId: number,
): Promise<HexStakeSummary> {
  const countData = encodeFunctionData({
    abi: HEX_STAKE_ABI,
    functionName: "stakeCount",
    args: [staker],
  });
  const countCall = await ethCallHex(rpcUrl, countData);
  if (!countCall.ok) return countCall;

  let stakeCount = 0;
  try {
    stakeCount = Number(
      decodeFunctionResult({
        abi: HEX_STAKE_ABI,
        functionName: "stakeCount",
        data: countCall.result,
      }),
    );
  } catch {
    return { ok: false, error: "stakeCount decode failed" };
  }
  if (!Number.isFinite(stakeCount) || stakeCount <= 0) {
    return {
      ok: true,
      stakeCount: 0,
      shown: 0,
      truncated: false,
      totalFormatted: "0",
      rows: [],
    };
  }

  const take = Math.min(stakeCount, HEX_STAKE_FACE_LIMIT);
  const listCalls = Array.from({ length: take }, (_, i) => ({
    target: HEX,
    data: encodeFunctionData({
      abi: HEX_STAKE_ABI,
      functionName: "stakeLists",
      args: [staker, BigInt(i)],
    }),
    label: `stakeLists[${i}]`,
  }));

  const listResults = await batchPinnedEthCalls(rpcUrl, chainId, listCalls);

  const rows: HexStakeRow[] = [];
  let totalHearts = 0n;

  for (let i = 0; i < take; i++) {
    const listCall = listResults[i];
    if (!listCall || !listCall.ok) {
      return { ok: false, error: listCall ? listCall.error : `missing stakeLists[${i}]` };
    }
    try {
      const decoded = decodeFunctionResult({
        abi: HEX_STAKE_ABI,
        functionName: "stakeLists",
        data: listCall.data,
      }) as unknown as readonly [
        bigint | number,
        bigint,
        bigint,
        number,
        number,
        number,
        boolean,
      ];
      const stakeId = Number(decoded[0]);
      const stakedHearts = BigInt(decoded[1]);
      const stakeShares = BigInt(decoded[2]);
      totalHearts += stakedHearts;
      rows.push({
        index: i,
        stakeId,
        stakedDays: Number(decoded[4]),
        lockedDay: Number(decoded[3]),
        unlockedDay: Number(decoded[5]),
        hearts: stakedHearts,
        stakeShares,
        isAutoStake: Boolean(decoded[6]),
        formattedHex: formatUnits(stakedHearts, 8),
      });
    } catch {
      return { ok: false, error: `stakeLists[${i}] decode failed` };
    }
  }

  return {
    ok: true,
    stakeCount,
    shown: rows.length,
    truncated: stakeCount > take,
    totalFormatted: formatUnits(totalHearts, 8),
    rows,
  };
}