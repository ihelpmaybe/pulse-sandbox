/**
 * PHUX — calldata decoders, routeFinder digs, guided join/swap presets.
 */
import {
  decodeFunctionData,
  decodeFunctionResult,
  encodeFunctionData,
  isHex,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { rpcCall } from "../lib/rpcCall";
import { PHUX_ROUTE_FINDER } from "./phuxAddresses";
import {
  routeFinderAbi,
  vaultJoinAbi,
  vaultSwapAbi,
} from "./phuxVaultAbi";

export type PhuxJoinDecoded = {
  poolId: Hex;
  sender: Address;
  recipient: Address;
  assets: Address[];
  maxAmountsIn: bigint[];
  userData: Hex;
  fromInternalBalance: boolean;
};

/** Recent vault joinPool on scan · Blockscout internal tx 2026-11-28. */
export const PHUX_SAMPLE_JOIN_INPUT =
  "0xb95cac285f1a1021247a81d8d319bd9f0823c157981c003300020000000000000000001800000000000000000000000080537d33b9a66ff2abefa7de762526a11ac0793b00000000000000000000000080537d33b9a66ff2abefa7de762526a11ac0793b0000000000000000000000000000000000000000000000000000000000000080000000000000000000000000000000000000000000000000000000000000008000000000000000000000000000000000000000000000000000000000000000e00000000000000000000000000000000000000000000000000000000000000140000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000020000000000000000000000002b591e99afe9f32eaa6214f7b7629768c40eeb3900000000000000000000000057fde0a71132198bbec939b98976993d8d89d225000000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000001972a39c1000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000c0000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000600000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000001972a39c100000000000000000000000000000000000000000000000000000000000000000000" as const satisfies Hex;

/** Pinned decode of PHUX_SAMPLE_JOIN_INPUT (vault internal join · tx 0xc69146…). */
export const PHUX_PINNED_JOIN: PhuxJoinDecoded = {
  poolId:
    "0x5f1a1021247a81d8d319bd9f0823c157981c0033000200000000000000000018",
  sender: "0x80537d33b9A66fF2abefA7DE762526a11AC0793B",
  recipient: "0x80537d33b9A66fF2abefA7DE762526a11AC0793B",
  assets: [
    "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39",
    "0x57fde0a71132198BBeC939B98976993d8D89D225",
  ],
  maxAmountsIn: [6831094209n, 0n],
  userData:
    "0x000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000600000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000001972a39c10000000000000000000000000000000000000000000000000000000000000000",
  fromInternalBalance: true,
};

/** Vault swap() internal tx — scan 2026-11-28 · empty userData weighted pool. */
export const PHUX_SAMPLE_SWAP_TX =
  "0x6e3af83c8482d2f8e19af32990708e6ad921e5d824aed2dbfbfe5112ecc05d6a" as const satisfies Hex;

export const PHUX_SAMPLE_SWAP_INPUT =
  "0x52bbbe2900000000000000000000000000000000000000000000000000000000000000e000000000000000000000000058ab37d02696a481e2e5b5779967f3f4d237baa9000000000000000000000000000000000000000000000000000000000000000000000000000000000000000058ab37d02696a481e2e5b5779967f3f4d237baa900000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000006b0b88d85f473a70e89778d5c600f2c0e692a86c26792a250001000000000000000000bd000000000000000000000000000000000000000000000000000000000000000000000000000000000000000095b303987a60c71504d99aa1b13b4da07b0790ab000000000000000000000000a1077a294dde1b09bb078844df40758a5d0f9a2700000000000000000000000000000000000000000000007716950ae7aaa1ae5000000000000000000000000000000000000000000000000000000000000000c00000000000000000000000000000000000000000000000000000000000000000" as const satisfies Hex;

/** routeFinder token picks for guided join. */
export const PHUX_GUIDED_USDC =
  "0x15D385C2cDCE57618cE82520665b1B429f71c926" as const satisfies Address;
export const PHUX_GUIDED_WPLS =
  "0xA1077a294dDE1B09bB078844df40758a5D0f9a27" as const satisfies Address;

export type PhuxGuidedPool = "usdc" | "wpls";

export const PHUX_SWAP_USERDATA_GAP =
  "swap still needs userData from phux.io or scan trace · join is one-click below";

export function phuxGuidedPoolToken(pool: PhuxGuidedPool): Address {
  return pool === "usdc" ? PHUX_GUIDED_USDC : PHUX_GUIDED_WPLS;
}

export type PhuxSwapDecoded = {
  poolId: Hex;
  kind: number;
  assetIn: Address;
  assetOut: Address;
  amount: bigint;
  userData: Hex;
  sender: Address;
  recipient: Address;
  fromInternalBalance: boolean;
  toInternalBalance: boolean;
  limit: bigint;
  deadline: bigint;
};

/** Decode joinPool calldata (scan / tenderly paste). */
export function decodePhuxJoinCalldata(
  input: string,
): PhuxJoinDecoded | { error: string } {
  let hex = input.trim();
  if (!hex) return { error: "calldata required" };
  if (!hex.startsWith("0x")) hex = `0x${hex}`;
  if (!isHex(hex)) return { error: "calldata: invalid hex" };
  try {
    const decoded = decodeFunctionData({
      abi: vaultJoinAbi,
      data: hex as Hex,
    });
    if (decoded.functionName !== "joinPool") {
      return { error: `expected joinPool, got ${decoded.functionName}` };
    }
    const [poolId, sender, recipient, request] = decoded.args as [
      Hex,
      Address,
      Address,
      {
        assets: Address[];
        maxAmountsIn: bigint[];
        userData: Hex;
        fromInternalBalance: boolean;
      },
    ];
    return {
      poolId,
      sender,
      recipient,
      assets: request.assets,
      maxAmountsIn: request.maxAmountsIn,
      userData: request.userData,
      fromInternalBalance: request.fromInternalBalance,
    };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "joinPool decode failed",
    };
  }
}

export function phuxPinnedJoinSample(): PhuxJoinDecoded | { error: string } {
  return { ...PHUX_PINNED_JOIN };
}

/** Decode swap calldata (scan / tenderly paste). */
export function decodePhuxSwapCalldata(
  input: string,
): PhuxSwapDecoded | { error: string } {
  let hex = input.trim();
  if (!hex) return { error: "calldata required" };
  if (!hex.startsWith("0x")) hex = `0x${hex}`;
  if (!isHex(hex)) return { error: "calldata: invalid hex" };
  try {
    const decoded = decodeFunctionData({
      abi: vaultSwapAbi,
      data: hex as Hex,
    });
    if (decoded.functionName !== "swap") {
      return { error: `expected swap, got ${decoded.functionName}` };
    }
    const [singleSwap, funds, limit, deadline] = decoded.args as [
      {
        poolId: Hex;
        kind: number;
        assetIn: Address;
        assetOut: Address;
        amount: bigint;
        userData: Hex;
      },
      {
        sender: Address;
        fromInternalBalance: boolean;
        recipient: Address;
        toInternalBalance: boolean;
      },
      bigint,
      bigint,
    ];
    return {
      poolId: singleSwap.poolId,
      kind: singleSwap.kind,
      assetIn: singleSwap.assetIn,
      assetOut: singleSwap.assetOut,
      amount: singleSwap.amount,
      userData: singleSwap.userData,
      sender: funds.sender,
      recipient: funds.recipient,
      fromInternalBalance: funds.fromInternalBalance,
      toInternalBalance: funds.toInternalBalance,
      limit,
      deadline,
    };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "swap decode failed",
    };
  }
}

export function phuxPinnedSwapSample(): PhuxSwapDecoded | { error: string } {
  return decodePhuxSwapCalldata(PHUX_SAMPLE_SWAP_INPUT);
}

export type PhuxGuidedJoinPreset = PhuxJoinDecoded & {
  dugPoolId: Hex;
  samplePoolId: Hex;
  poolToken: Address;
  poolCount: bigint;
};

/** routeFinder poolId + pinned scan join shapes (userData/assets). */
export async function buildPhuxGuidedJoinPreset(
  pool: PhuxGuidedPool,
  index = 0,
  rpcUrl: string = DEFAULT_RPC_URL,
): Promise<PhuxGuidedJoinPreset | { error: string }> {
  const poolToken = phuxGuidedPoolToken(pool);
  const dug = await digPhuxPoolIdForToken(poolToken, index, rpcUrl);
  if ("error" in dug) return dug;
  const sample = phuxPinnedJoinSample();
  if ("error" in sample) return sample;
  return {
    poolId: dug.poolId,
    dugPoolId: dug.poolId,
    samplePoolId: sample.poolId,
    poolToken,
    poolCount: dug.count,
    sender: sample.sender,
    recipient: sample.recipient,
    assets: sample.assets,
    maxAmountsIn: sample.maxAmountsIn,
    userData: sample.userData,
    fromInternalBalance: sample.fromInternalBalance,
  };
}

export type PhuxGuidedSwapPreset = {
  dugPoolId: Hex;
  samplePoolId: Hex;
  poolToken: Address;
  poolCount: bigint;
  poolId: Hex;
  kind: number;
  assetIn: Address;
  assetOut: Address;
  amount: bigint;
  userData: Hex;
  userDataSource: "scan" | "empty-best-effort";
  limit: bigint;
  deadline: bigint;
};

const defaultGuidedSwapAmount = (token: Address): bigint => {
  if (token.toLowerCase() === PHUX_GUIDED_USDC.toLowerCase()) {
    return parseUnits("10", 6);
  }
  return parseUnits("10000", 18);
};

/** routeFinder poolId + scan swap userData shape (often empty) · USDC/WPLS legs. */
export async function buildPhuxGuidedSwapPreset(
  pool: PhuxGuidedPool,
  index = 0,
  rpcUrl: string = DEFAULT_RPC_URL,
): Promise<PhuxGuidedSwapPreset | { error: string }> {
  const poolToken = phuxGuidedPoolToken(pool);
  const dug = await digPhuxPoolIdForToken(poolToken, index, rpcUrl);
  if ("error" in dug) return dug;
  const sample = phuxPinnedSwapSample();
  if ("error" in sample) return sample;

  const assetIn = pool === "usdc" ? PHUX_GUIDED_USDC : PHUX_GUIDED_WPLS;
  const assetOut = pool === "usdc" ? PHUX_GUIDED_WPLS : PHUX_GUIDED_USDC;
  const userData = sample.userData;
  const userDataSource: PhuxGuidedSwapPreset["userDataSource"] =
    userData === "0x" || userData === "0x0" ? "empty-best-effort" : "scan";

  return {
    poolId: dug.poolId,
    dugPoolId: dug.poolId,
    samplePoolId: sample.poolId,
    poolToken,
    poolCount: dug.count,
    kind: 0,
    assetIn,
    assetOut,
    amount: defaultGuidedSwapAmount(assetIn),
    userData,
    userDataSource,
    limit: 0n,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 3600),
  };
}

/** Resolve poolId from PHUX routeFinder (paste token + index from phux.io). */
export async function digPhuxPoolIdForToken(
  token: Address,
  index = 0,
  rpcUrl: string = DEFAULT_RPC_URL,
): Promise<{ poolId: Hex; count: bigint } | { error: string }> {
  const countData = encodeFunctionData({
    abi: routeFinderAbi,
    functionName: "poolsByTokenCount",
    args: [token],
  });
  const countCall = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: PHUX_ROUTE_FINDER, data: countData },
    "latest",
  ]);
  if (!countCall.ok) return { error: countCall.error };
  let count: bigint;
  try {
    count = decodeFunctionResult({
      abi: routeFinderAbi,
      functionName: "poolsByTokenCount",
      data: countCall.result as Hex,
    }) as bigint;
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "poolsByTokenCount decode failed",
    };
  }
  if (count === 0n) return { error: "routeFinder: no pools for token" };
  const idx = BigInt(index);
  if (idx >= count) {
    return { error: `routeFinder: index ${index} >= count ${count}` };
  }
  const poolData = encodeFunctionData({
    abi: routeFinderAbi,
    functionName: "poolsByToken",
    args: [token, idx],
  });
  const poolCall = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: PHUX_ROUTE_FINDER, data: poolData },
    "latest",
  ]);
  if (!poolCall.ok) return { error: poolCall.error };
  try {
    const poolId = decodeFunctionResult({
      abi: routeFinderAbi,
      functionName: "poolsByToken",
      data: poolCall.result as Hex,
    }) as Hex;
    return { poolId, count };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "poolsByToken decode failed",
    };
  }
}