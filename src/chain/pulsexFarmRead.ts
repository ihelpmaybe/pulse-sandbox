/**
 * PulseX MasterChef pool catalog — poolInfo + LP pair labels via desk RPC.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  erc20Abi,
  type Address,
} from "viem";
import { PULSE_COINS } from "../modules/coins";
import { ethCall, readPairCalls } from "./pairReads";
import { chefAbi, PULSEX_MASTERCHEF } from "./pulsexFarm";

const poolLengthAbi = [
  {
    type: "function",
    name: "poolLength",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  ...chefAbi,
] as const;

const pairAbi = [
  {
    type: "function",
    name: "token0",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
  },
  {
    type: "function",
    name: "token1",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
  },
] as const;

function tokenLabel(addr: Address): string {
  const lc = addr.toLowerCase();
  const known = PULSE_COINS.find((c) => c.address.toLowerCase() === lc);
  if (known) return known.symbol;
  return `${addr.slice(2, 6)}…${addr.slice(-4)}`;
}

async function readErc20Symbol(
  rpcUrl: string,
  token: Address,
): Promise<string> {
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "symbol",
  });
  const call = await ethCall(rpcUrl, token, data);
  if (!call.ok) return tokenLabel(token);
  try {
    const sym = decodeFunctionResult({
      abi: erc20Abi,
      functionName: "symbol",
      data: call.data,
    }) as string;
    return sym.length > 12 ? tokenLabel(token) : sym;
  } catch {
    return tokenLabel(token);
  }
}

async function labelLpToken(
  rpcUrl: string,
  lp: Address,
): Promise<string> {
  const fields = ["token0", "token1"] as const;
  const [t0Call, t1Call] = await readPairCalls(rpcUrl, lp,
    fields.map((name) => ({
      name,
      data: encodeFunctionData({ abi: pairAbi, functionName: name }),
    })),
  );
  if (!t0Call?.ok || !t1Call?.ok) {
    return lp.slice(0, 10) + "…";
  }
  let token0: Address;
  let token1: Address;
  try {
    token0 = decodeFunctionResult({
      abi: pairAbi,
      functionName: "token0",
      data: t0Call.data,
    }) as Address;
    token1 = decodeFunctionResult({
      abi: pairAbi,
      functionName: "token1",
      data: t1Call.data,
    }) as Address;
  } catch {
    return lp.slice(0, 10) + "…";
  }
  const [s0, s1] = await Promise.all([
    readErc20Symbol(rpcUrl, token0),
    readErc20Symbol(rpcUrl, token1),
  ]);
  return `${s0}/${s1}`;
}

export type PulsexFarmPoolRow = {
  pid: number;
  lpToken: Address;
  allocPoint: bigint;
  label: string;
};

export async function readPulsexFarmPoolCatalog(
  rpcUrl: string,
): Promise<
  | { ok: true; pools: PulsexFarmPoolRow[]; chef: Address }
  | { ok: false; error: string }
> {
  const lenData = encodeFunctionData({
    abi: poolLengthAbi,
    functionName: "poolLength",
  });
  const lenCall = await ethCall(rpcUrl, PULSEX_MASTERCHEF, lenData);
  if (!lenCall.ok) return { ok: false, error: lenCall.error };

  let poolLength: number;
  try {
    poolLength = Number(
      decodeFunctionResult({
        abi: poolLengthAbi,
        functionName: "poolLength",
        data: lenCall.data,
      }) as bigint,
    );
  } catch {
    return { ok: false, error: "MasterChef poolLength decode failed" };
  }
  if (!Number.isFinite(poolLength) || poolLength <= 0) {
    return { ok: false, error: "MasterChef poolLength invalid" };
  }

  const maxPools = Math.min(poolLength, 256);
  const pools: PulsexFarmPoolRow[] = [];
  for (let pid = 0; pid < maxPools; pid++) {
    const infoData = encodeFunctionData({
      abi: poolLengthAbi,
      functionName: "poolInfo",
      args: [BigInt(pid)],
    });
    const infoCall = await ethCall(rpcUrl, PULSEX_MASTERCHEF, infoData);
    if (!infoCall.ok) continue;

    let lpToken: Address;
    let allocPoint: bigint;
    try {
      [lpToken, allocPoint] = decodeFunctionResult({
        abi: poolLengthAbi,
        functionName: "poolInfo",
        data: infoCall.data,
      }) as [Address, bigint, bigint, bigint];
    } catch {
      continue;
    }

    const label = await labelLpToken(rpcUrl, lpToken);
    pools.push({ pid, lpToken, allocPoint, label });
  }

  return { ok: true, pools, chef: PULSEX_MASTERCHEF };
}