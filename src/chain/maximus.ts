/**
 * Maximus — TEAM + perpetual pools (Blockscout verified · ABI-first).
 */
import {
  encodeFunctionData,
  erc20Abi,
  maxUint256,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { fetchContractFace, formatWriteFace, type ContractFace } from "./abiFace";
import { preparedToPlan } from "./actions/preparedToPlan";
import { HEX_TOKEN } from "./hexGlobal";

export const MAXIMUS_TEAM =
  "0xB7c9E99Da8A857cE576A830A9c19312114d9dE02" as const satisfies Address;

/** Perpetual pool tokens (Δ Discounts catalog · all verified Maximus on scan). */
export const MAXIMUS_POOLS = [
  { id: "pMAXI", address: "0x0d86EB9f43C57f6FF3BC9E23D8F9d82503f0e84b" },
  { id: "pDECI", address: "0x6b32022693210cD2Cfc466b9Ac0085DE8fC34eA6" },
  { id: "pLUCKY", address: "0x6B0956258fF7bd7645aa35369B55B61b8e6d6140" },
  { id: "pTRIO", address: "0xF55cD1e399e1cc3D95303048897a680be3313308" },
  { id: "pBASE", address: "0xe9f84d418B008888A992Ff8c6D22389C2C3504e0" },
] as const satisfies readonly { id: string; address: Address }[];

export const MAXIMUS_TEAM_WRITES = [
  "stakeTeam",
  "endCompletedStake",
  "earlyEndStakeTeam",
  "prepareClaim",
  "extendStake",
  "restakeExpiredStake",
  "mintTEAM",
] as const;

export const MAXIMUS_POOL_WRITES = [
  "pledgeHEX",
  "stakeHEX",
  "redeemHEX",
  "endStakeHEX",
  "mintHedron",
] as const;

const teamWriteAbi = [
  {
    type: "function",
    name: "stakeTeam",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "endCompletedStake",
    stateMutability: "nonpayable",
    inputs: [
      { name: "stakeID", type: "uint256" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "earlyEndStakeTeam",
    stateMutability: "nonpayable",
    inputs: [
      { name: "stakeID", type: "uint256" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "prepareClaim",
    stateMutability: "nonpayable",
    inputs: [{ name: "ticker", type: "string" }],
    outputs: [],
  },
] as const;

const poolWriteAbi = [
  {
    type: "function",
    name: "pledgeHEX",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "stakeHEX",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "redeemHEX",
    stateMutability: "nonpayable",
    inputs: [{ name: "amount_MAXI", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "endStakeHEX",
    stateMutability: "nonpayable",
    inputs: [
      { name: "stakeIndex", type: "uint256" },
      { name: "stakeIdParam", type: "uint40" },
    ],
    outputs: [],
  },
] as const;

function parseAmountWei(raw: string, label: string): bigint | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  try {
    if (s.includes(".") && !s.startsWith("0x")) {
      return parseUnits(s, 18);
    }
    return BigInt(s);
  } catch {
    return { error: `${label}: bad amount` };
  }
}

function parseUint(raw: string, label: string): bigint | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  try {
    return BigInt(s);
  } catch {
    return { error: `${label}: bad uint` };
  }
}

function parsePool(raw: string): Address | { error: string } {
  const hit = MAXIMUS_POOLS.find(
    (p) => p.id === raw.trim() || p.address.toLowerCase() === raw.trim().toLowerCase(),
  );
  if (!hit) return { error: "pool: pick pMAXI…pBASE or paste pool address" };
  return hit.address as Address;
}

export async function digMaximusTeamFace(): Promise<ContractFace | { error: string }> {
  const r = await fetchContractFace(MAXIMUS_TEAM);
  if (!r.ok) return { error: r.error };
  return r;
}

export function formatMaximusTeamFace(face: ContractFace): string {
  return formatWriteFace(face, 28);
}

export function prepareMaximusTeamStake(args: {
  amountHuman: string;
}): ClearSignPlan | { error: string } {
  const amount = parseAmountWei(args.amountHuman, "TEAM");
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: teamWriteAbi,
    functionName: "stakeTeam",
    args: [amount],
  });
  return preparedToPlan(
    "stake.maximus.teamStake",
    "Maximus TEAM · stakeTeam",
    {
      to: MAXIMUS_TEAM,
      data: data as Hex,
      value: 0n,
      needsApprove: true,
      approveTo: MAXIMUS_TEAM,
      approveData: encodeFunctionData({
        abi: erc20Abi,
        functionName: "approve",
        args: [MAXIMUS_TEAM, maxUint256],
      }) as Hex,
    },
    `stakeTeam · ${args.amountHuman.trim()} TEAM`,
    "Approve TEAM",
  );
}

export function prepareMaximusTeamEnd(args: {
  stakeId: string;
  amountHuman: string;
  early?: boolean;
}): ClearSignPlan | { error: string } {
  const stakeID = parseUint(args.stakeId, "stakeID");
  if (typeof stakeID === "object") return stakeID;
  const amount = parseAmountWei(args.amountHuman, "amount");
  if (typeof amount === "object") return amount;
  const fn = args.early ? "earlyEndStakeTeam" : "endCompletedStake";
  const data = encodeFunctionData({
    abi: teamWriteAbi,
    functionName: fn,
    args: [stakeID, amount],
  });
  return {
    id: args.early ? "stake.maximus.teamEarlyEnd" : "stake.maximus.teamEnd",
    title: `Maximus TEAM · ${fn}`,
    steps: [
      {
        label: `${fn} · stake ${stakeID}`,
        to: MAXIMUS_TEAM,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareMaximusTeamClaim(args: {
  ticker: string;
}): ClearSignPlan | { error: string } {
  const ticker = args.ticker.trim();
  if (!ticker) return { error: "ticker required (e.g. MAXI)" };
  const data = encodeFunctionData({
    abi: teamWriteAbi,
    functionName: "prepareClaim",
    args: [ticker],
  });
  return {
    id: "stake.maximus.teamClaim",
    title: "Maximus TEAM · prepareClaim",
    steps: [
      {
        label: `prepareClaim · ${ticker}`,
        to: MAXIMUS_TEAM,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareMaximusPoolPledge(args: {
  pool: string;
  amountHuman: string;
}): ClearSignPlan | { error: string } {
  const pool = parsePool(args.pool);
  if (typeof pool === "object") return pool;
  const amount = parseAmountWei(args.amountHuman, "HEX");
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: poolWriteAbi,
    functionName: "pledgeHEX",
    args: [amount],
  });
  return preparedToPlan(
    "stake.maximus.poolPledge",
    "Maximus pool · pledgeHEX",
    {
      to: pool,
      data: data as Hex,
      value: 0n,
      needsApprove: true,
      approveTo: HEX_TOKEN,
      approveData: encodeFunctionData({
        abi: erc20Abi,
        functionName: "approve",
        args: [pool, maxUint256],
      }) as Hex,
    },
    `pledgeHEX · ${args.amountHuman.trim()} HEX`,
    "Approve pHEX for pool",
  );
}

export function prepareMaximusPoolStakeHex(args: {
  pool: string;
}): ClearSignPlan | { error: string } {
  const pool = parsePool(args.pool);
  if (typeof pool === "object") return pool;
  const data = encodeFunctionData({
    abi: poolWriteAbi,
    functionName: "stakeHEX",
    args: [],
  });
  return {
    id: "stake.maximus.poolStakeHex",
    title: "Maximus pool · stakeHEX",
    steps: [
      {
        label: "stakeHEX",
        to: pool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareMaximusPoolRedeem(args: {
  pool: string;
  amountHuman: string;
}): ClearSignPlan | { error: string } {
  const pool = parsePool(args.pool);
  if (typeof pool === "object") return pool;
  const amount = parseAmountWei(args.amountHuman, "pool token");
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: poolWriteAbi,
    functionName: "redeemHEX",
    args: [amount],
  });
  return {
    id: "stake.maximus.poolRedeem",
    title: "Maximus pool · redeemHEX",
    steps: [
      {
        label: `redeemHEX · ${args.amountHuman.trim()}`,
        to: pool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareMaximusPoolEndStake(args: {
  pool: string;
  stakeIndex: string;
  stakeId: string;
}): ClearSignPlan | { error: string } {
  const pool = parsePool(args.pool);
  if (typeof pool === "object") return pool;
  const stakeIndex = parseUint(args.stakeIndex, "stakeIndex");
  if (typeof stakeIndex === "object") return stakeIndex;
  const stakeId = parseUint(args.stakeId, "stakeId");
  if (typeof stakeId === "object") return stakeId;
  if (stakeId > 0xffff_ffff_ffn) {
    return { error: "stakeId: must fit uint40" };
  }
  const stakeId40 = Number(stakeId);
  const data = encodeFunctionData({
    abi: poolWriteAbi,
    functionName: "endStakeHEX",
    args: [stakeIndex, stakeId40],
  });
  return {
    id: "stake.maximus.poolEndStake",
    title: "Maximus pool · endStakeHEX",
    steps: [
      {
        label: `endStakeHEX · idx ${stakeIndex} id ${stakeId}`,
        to: pool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}