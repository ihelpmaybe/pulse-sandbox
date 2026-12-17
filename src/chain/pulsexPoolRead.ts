/**
 * PulseX v2 pair reserves — read-only via allowlisted RPC proxy.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  type Address,
} from "viem";
import { ethCall, readPairCalls } from "./pairReads";
import { WPLS } from "./pulsex";

/** PulseX v2 Factory (same as Exodus / on-chain indexers). */
export const PULSEX_V2_FACTORY =
  "0x29eA7545DEf87022BAdc76323F373EA1e707C523" as const satisfies Address;

const ZERO_PAIR =
  "0x0000000000000000000000000000000000000000" as const satisfies Address;

const factoryAbi = [
  {
    type: "function",
    name: "getPair",
    stateMutability: "view",
    inputs: [
      { name: "tokenA", type: "address" },
      { name: "tokenB", type: "address" },
    ],
    outputs: [{ name: "pair", type: "address" }],
  },
] as const;

const pairAbi = [
  {
    type: "function",
    name: "getReserves",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "reserve0", type: "uint112" },
      { name: "reserve1", type: "uint112" },
      { name: "blockTimestampLast", type: "uint32" },
    ],
  },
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
  {
    type: "function",
    name: "totalSupply",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

function readPairFields(rpcUrl: string, pair: Address) {
  const fields = ["getReserves", "token0", "token1", "totalSupply"] as const;
  return readPairCalls(rpcUrl, pair,
    fields.map((name) => ({
      name,
      data: encodeFunctionData({ abi: pairAbi, functionName: name }),
    })),
  );
}

export type PulsexPoolReserves = {
  pair: Address;
  token0: Address;
  token1: Address;
  reserve0: bigint;
  reserve1: bigint;
  blockTimestampLast: number;
  totalSupply: bigint;
  /** WPLS leg when this is a token/WPLS v2 pair. */
  wplsReserve: bigint;
  tokenReserve: bigint;
  tokenAddress: Address;
};

export type PoolReadOk = { ok: true; pool: PulsexPoolReserves };
export type PoolReadFail = { ok: false; error: string };

export async function readPulsexV2Pool(
  rpcUrl: string,
  token: Address,
): Promise<PoolReadOk | PoolReadFail> {
  const pairData = encodeFunctionData({
    abi: factoryAbi,
    functionName: "getPair",
    args: [token, WPLS],
  });
  const pairCall = await ethCall(rpcUrl, PULSEX_V2_FACTORY, pairData);
  if (!pairCall.ok) return { ok: false, error: pairCall.error };

  let pair: Address;
  try {
    pair = decodeFunctionResult({
      abi: factoryAbi,
      functionName: "getPair",
      data: pairCall.data,
    }) as Address;
  } catch {
    return { ok: false, error: "getPair decode failed" };
  }

  if (pair.toLowerCase() === ZERO_PAIR.toLowerCase()) {
    return { ok: false, error: "no v2 pair with WPLS" };
  }

  const [reservesCall, t0Call, t1Call, supplyCall] = await readPairFields(rpcUrl, pair);

  if (!reservesCall?.ok) return { ok: false, error: reservesCall?.error ?? "reserves read failed" };
  if (!t0Call?.ok) return { ok: false, error: t0Call?.error ?? "token0 read failed" };
  if (!t1Call?.ok) return { ok: false, error: t1Call?.error ?? "token1 read failed" };
  if (!supplyCall?.ok) return { ok: false, error: supplyCall?.error ?? "totalSupply read failed" };

  let reserve0: bigint;
  let reserve1: bigint;
  let blockTimestampLast: number;
  let token0: Address;
  let token1: Address;
  let totalSupply: bigint;
  try {
    [reserve0, reserve1, blockTimestampLast] = decodeFunctionResult({
      abi: pairAbi,
      functionName: "getReserves",
      data: reservesCall.data,
    }) as [bigint, bigint, number];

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
    totalSupply = decodeFunctionResult({
      abi: pairAbi,
      functionName: "totalSupply",
      data: supplyCall.data,
    }) as bigint;
  } catch {
    return { ok: false, error: "pair fields decode failed" };
  }

  const wplsLc = WPLS.toLowerCase();
  let wplsReserve = 0n;
  let tokenReserve = 0n;
  let tokenAddress = token;

  if (token0.toLowerCase() === wplsLc) {
    wplsReserve = reserve0;
    tokenReserve = reserve1;
    tokenAddress = token1;
  } else if (token1.toLowerCase() === wplsLc) {
    wplsReserve = reserve1;
    tokenReserve = reserve0;
    tokenAddress = token0;
  } else {
    return { ok: false, error: "pair is not token/WPLS" };
  }

  if (wplsReserve === 0n || tokenReserve === 0n) {
    return { ok: false, error: "empty reserves" };
  }

  return {
    ok: true,
    pool: {
      pair,
      token0,
      token1,
      reserve0,
      reserve1,
      blockTimestampLast,
      totalSupply,
      wplsReserve,
      tokenReserve,
      tokenAddress,
    },
  };
}

/** Constant-product ratio: token out for a given WPLS (PLS) amount in. */
export function quoteTokenForWpls(
  wplsIn: bigint,
  wplsReserve: bigint,
  tokenReserve: bigint,
): bigint {
  if (wplsIn <= 0n || wplsReserve <= 0n || tokenReserve <= 0n) return 0n;
  return (wplsIn * tokenReserve) / wplsReserve;
}

export type TokenPairReserves = {
  pair: Address;
  token0: Address;
  token1: Address;
  reserve0: bigint;
  reserve1: bigint;
  totalSupply: bigint;
};

export async function readPulsexV2TokenPair(
  rpcUrl: string,
  tokenA: Address,
  tokenB: Address,
): Promise<{ ok: true; pool: TokenPairReserves } | { ok: false; error: string }> {
  const pairData = encodeFunctionData({
    abi: factoryAbi,
    functionName: "getPair",
    args: [tokenA, tokenB],
  });
  const pairCall = await ethCall(rpcUrl, PULSEX_V2_FACTORY, pairData);
  if (!pairCall.ok) return { ok: false, error: pairCall.error };

  let pair: Address;
  try {
    pair = decodeFunctionResult({
      abi: factoryAbi,
      functionName: "getPair",
      data: pairCall.data,
    }) as Address;
  } catch {
    return { ok: false, error: "getPair decode failed" };
  }

  if (pair.toLowerCase() === ZERO_PAIR.toLowerCase()) {
    return { ok: false, error: "no v2 pair for these tokens" };
  }

  const [reservesCall, t0Call, t1Call, supplyCall] = await readPairFields(rpcUrl, pair);

  if (!reservesCall?.ok) return { ok: false, error: reservesCall?.error ?? "reserves read failed" };
  if (!t0Call?.ok) return { ok: false, error: t0Call?.error ?? "token0 read failed" };
  if (!t1Call?.ok) return { ok: false, error: t1Call?.error ?? "token1 read failed" };
  if (!supplyCall?.ok) return { ok: false, error: supplyCall?.error ?? "totalSupply read failed" };

  let reserve0: bigint;
  let reserve1: bigint;
  let token0: Address;
  let token1: Address;
  let totalSupply: bigint;
  try {
    [reserve0, reserve1] = decodeFunctionResult({
      abi: pairAbi,
      functionName: "getReserves",
      data: reservesCall.data,
    }) as [bigint, bigint, number];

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
    totalSupply = decodeFunctionResult({
      abi: pairAbi,
      functionName: "totalSupply",
      data: supplyCall.data,
    }) as bigint;
  } catch {
    return { ok: false, error: "pair fields decode failed" };
  }

  if (reserve0 === 0n || reserve1 === 0n) {
    return { ok: false, error: "empty reserves" };
  }

  return {
    ok: true,
    pool: { pair, token0, token1, reserve0, reserve1, totalSupply },
  };
}

/** Constant-product: tokenB out for tokenA in (unordered pair). */
export function quoteTokenPair(
  amountIn: bigint,
  reserveIn: bigint,
  reserveOut: bigint,
): bigint {
  if (amountIn <= 0n || reserveIn <= 0n || reserveOut <= 0n) return 0n;
  return (amountIn * reserveOut) / reserveIn;
}