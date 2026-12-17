/**
 * 9mm V3 concentrated liquidity — NPM mint / increase / decrease / collect.
 * Addresses: HexBonds dex-contracts (2026-10-12) · Blockscout 9mm-V3-POS.
 */
import { encodeFunctionData, erc20Abi, type Address, type Hex } from "viem";
import type { CoinDef } from "../modules/coins";
import { WPLS, parseAmount, pathToken, tradeableCoins } from "./pulsex";

export { parseAmount };
import { minWithSlippage } from "./pulsexLp";

/** V3 NonfungiblePositionManager (LP NFTs). */
export const NINE_MM_V3_NPM =
  "0xCC05bf158202b4F461Ede8843d76dcd7Bbad07f2" as const satisfies Address;

export const NINE_MM_V3_FACTORY =
  "0xe50DbDC88E87a2C92984d794bcF3D1d76f619C68" as const satisfies Address;

export type NineMmNpmClaimGrade = "verified" | "guessed" | "todo";

export const NINE_MM_V3_NPM_PIN = {
  address: NINE_MM_V3_NPM,
  claimGrade: "verified" as NineMmNpmClaimGrade,
  source: "HexBonds · scan.pulsechain 9mm-V3-POS · factory() = v3 Factory",
};

export const NINE_MM_V3_FEE_TIERS = [100, 500, 2500, 3000, 10000] as const;

const npmAbi = [
  {
    type: "function",
    name: "mint",
    stateMutability: "payable",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "token0", type: "address" },
          { name: "token1", type: "address" },
          { name: "fee", type: "uint24" },
          { name: "tickLower", type: "int24" },
          { name: "tickUpper", type: "int24" },
          { name: "amount0Desired", type: "uint256" },
          { name: "amount1Desired", type: "uint256" },
          { name: "amount0Min", type: "uint256" },
          { name: "amount1Min", type: "uint256" },
          { name: "recipient", type: "address" },
          { name: "deadline", type: "uint256" },
        ],
      },
    ],
    outputs: [
      { name: "tokenId", type: "uint256" },
      { name: "liquidity", type: "uint128" },
      { name: "amount0", type: "uint256" },
      { name: "amount1", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "increaseLiquidity",
    stateMutability: "payable",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "tokenId", type: "uint256" },
          { name: "amount0Desired", type: "uint256" },
          { name: "amount1Desired", type: "uint256" },
          { name: "amount0Min", type: "uint256" },
          { name: "amount1Min", type: "uint256" },
          { name: "deadline", type: "uint256" },
        ],
      },
    ],
    outputs: [
      { name: "liquidity", type: "uint128" },
      { name: "amount0", type: "uint256" },
      { name: "amount1", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "decreaseLiquidity",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "tokenId", type: "uint256" },
          { name: "liquidity", type: "uint128" },
          { name: "amount0Min", type: "uint256" },
          { name: "amount1Min", type: "uint256" },
          { name: "deadline", type: "uint256" },
        ],
      },
    ],
    outputs: [
      { name: "amount0", type: "uint256" },
      { name: "amount1", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "collect",
    stateMutability: "nonpayable",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "tokenId", type: "uint256" },
          { name: "recipient", type: "address" },
          { name: "amount0Max", type: "uint128" },
          { name: "amount1Max", type: "uint128" },
        ],
      },
    ],
    outputs: [
      { name: "amount0", type: "uint256" },
      { name: "amount1", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "positions",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [
      { name: "nonce", type: "uint96" },
      { name: "operator", type: "address" },
      { name: "token0", type: "address" },
      { name: "token1", type: "address" },
      { name: "fee", type: "uint24" },
      { name: "tickLower", type: "int24" },
      { name: "tickUpper", type: "int24" },
      { name: "liquidity", type: "uint128" },
      { name: "feeGrowthInside0LastX128", type: "uint256" },
      { name: "feeGrowthInside1LastX128", type: "uint256" },
      { name: "tokensOwed0", type: "uint128" },
      { name: "tokensOwed1", type: "uint128" },
    ],
  },
] as const;

export type PreparedNineMmV3Lp = {
  to: Address;
  data: Hex;
  value: bigint;
  approvals: { token: Address; data: Hex; symbol: string }[];
};

const UINT128_MAX = (1n << 128n) - 1n;
const V3_MIN_TICK = -887_272;
const V3_MAX_TICK = 887_272;

function deadlineTs(deadlineSec?: number): bigint {
  const v =
    typeof deadlineSec === "number" && Number.isFinite(deadlineSec)
      ? Math.floor(deadlineSec)
      : Math.floor(Date.now() / 1000) + 20 * 60;
  return BigInt(Math.max(0, v));
}

export function nineMmLpCoins(): CoinDef[] {
  return tradeableCoins().filter((c) => c.id !== "pls");
}

export function npmArmGate(): string | null {
  if (NINE_MM_V3_NPM_PIN.claimGrade === "todo") {
    return "9mm V3 NPM address not pinned — cannot arm LP";
  }
  if (NINE_MM_V3_NPM_PIN.claimGrade === "guessed") {
    return "9mm V3 NPM address unverified — pin address before arm";
  }
  return null;
}

function sortTokens(
  tokenA: CoinDef,
  tokenB: CoinDef,
): {
  token0: CoinDef;
  token1: CoinDef;
  amount0: bigint;
  amount1: bigint;
} {
  const addrA = pathToken(tokenA) as Address;
  const addrB = pathToken(tokenB) as Address;
  const aFirst = addrA.toLowerCase() < addrB.toLowerCase();
  return aFirst
    ? { token0: tokenA, token1: tokenB, amount0: 0n, amount1: 0n }
    : { token0: tokenB, token1: tokenA, amount0: 0n, amount1: 0n };
}

function approvalRows(
  rows: { token: CoinDef; amount: bigint }[],
): PreparedNineMmV3Lp["approvals"] {
  const out: PreparedNineMmV3Lp["approvals"] = [];
  for (const { token, amount } of rows) {
    if (amount <= 0n) continue;
    out.push({
      token: token.address as Address,
      symbol: token.symbol,
      data: encodeFunctionData({
        abi: erc20Abi,
        functionName: "approve",
        args: [NINE_MM_V3_NPM, amount],
      }),
    });
  }
  return out;
}

export function prepareMintNineMmV3Lp(args: {
  tokenA: CoinDef;
  tokenB: CoinDef;
  amountA: bigint;
  amountB: bigint;
  fee: number;
  tickLower: number;
  tickUpper: number;
  recipient: Address;
  slippageBps: number;
  deadlineSec?: number;
}): PreparedNineMmV3Lp | { error: string } {
  const gate = npmArmGate();
  if (gate) return { error: gate };
  if (
    args.tokenA.id === args.tokenB.id ||
    pathToken(args.tokenA).toLowerCase() === pathToken(args.tokenB).toLowerCase()
  ) {
    return { error: "pick two different tokens" };
  }
  if (
    !Number.isInteger(args.tickLower) ||
    !Number.isInteger(args.tickUpper) ||
    args.tickLower < V3_MIN_TICK ||
    args.tickUpper > V3_MAX_TICK ||
    args.tickLower >= args.tickUpper
  ) {
    return { error: "ticks must be integers with tickLower < tickUpper in V3 range" };
  }
  if (args.amountA < 0n || args.amountB < 0n) {
    return { error: "amounts must be >= 0" };
  }
  const sorted = sortTokens(args.tokenA, args.tokenB);
  const aIs0 = sorted.token0.id === args.tokenA.id;
  const amount0Desired = aIs0 ? args.amountA : args.amountB;
  const amount1Desired = aIs0 ? args.amountB : args.amountA;
  if (amount0Desired <= 0n && amount1Desired <= 0n) {
    return { error: "amounts must be > 0" };
  }
  const amount0Min = minWithSlippage(amount0Desired, args.slippageBps);
  const amount1Min = minWithSlippage(amount1Desired, args.slippageBps);
  const data = encodeFunctionData({
    abi: npmAbi,
    functionName: "mint",
    args: [
      {
        token0: pathToken(sorted.token0) as Address,
        token1: pathToken(sorted.token1) as Address,
        fee: args.fee,
        tickLower: args.tickLower,
        tickUpper: args.tickUpper,
        amount0Desired,
        amount1Desired,
        amount0Min,
        amount1Min,
        recipient: args.recipient,
        deadline: deadlineTs(args.deadlineSec),
      },
    ],
  });
  return {
    to: NINE_MM_V3_NPM,
    data,
    value: 0n,
    approvals: approvalRows([
      { token: sorted.token0, amount: amount0Desired },
      { token: sorted.token1, amount: amount1Desired },
    ]),
  };
}

export function prepareIncreaseNineMmV3Lp(args: {
  tokenId: bigint;
  token0: CoinDef;
  token1: CoinDef;
  amount0Desired: bigint;
  amount1Desired: bigint;
  slippageBps: number;
  deadlineSec?: number;
}): PreparedNineMmV3Lp | { error: string } {
  const gate = npmArmGate();
  if (gate) return { error: gate };
  if (args.tokenId < 0n) return { error: "bad tokenId" };
  if (
    args.amount0Desired < 0n ||
    args.amount1Desired < 0n ||
    (args.amount0Desired === 0n && args.amount1Desired === 0n)
  ) {
    return { error: "amounts must be > 0" };
  }
  const amount0Min = minWithSlippage(args.amount0Desired, args.slippageBps);
  const amount1Min = minWithSlippage(args.amount1Desired, args.slippageBps);
  const data = encodeFunctionData({
    abi: npmAbi,
    functionName: "increaseLiquidity",
    args: [
      {
        tokenId: args.tokenId,
        amount0Desired: args.amount0Desired,
        amount1Desired: args.amount1Desired,
        amount0Min,
        amount1Min,
        deadline: deadlineTs(args.deadlineSec),
      },
    ],
  });
  return {
    to: NINE_MM_V3_NPM,
    data,
    value: 0n,
    approvals: approvalRows([
      { token: args.token0, amount: args.amount0Desired },
      { token: args.token1, amount: args.amount1Desired },
    ]),
  };
}

export function prepareDecreaseNineMmV3Lp(args: {
  tokenId: bigint;
  liquidity: bigint;
  amount0Min?: bigint;
  amount1Min?: bigint;
  deadlineSec?: number;
}): PreparedNineMmV3Lp | { error: string } {
  const gate = npmArmGate();
  if (gate) return { error: gate };
  if (args.tokenId < 0n) return { error: "bad tokenId" };
  if (args.liquidity <= 0n || args.liquidity > UINT128_MAX) {
    return { error: "liquidity must be > 0 and fit uint128" };
  }
  const min0 = args.amount0Min ?? 0n;
  const min1 = args.amount1Min ?? 0n;
  if (min0 < 0n || min1 < 0n) return { error: "min amounts must be >= 0" };
  const data = encodeFunctionData({
    abi: npmAbi,
    functionName: "decreaseLiquidity",
    args: [
      {
        tokenId: args.tokenId,
        liquidity: args.liquidity,
        amount0Min: min0,
        amount1Min: min1,
        deadline: deadlineTs(args.deadlineSec),
      },
    ],
  });
  return {
    to: NINE_MM_V3_NPM,
    data,
    value: 0n,
    approvals: [],
  };
}

/** Collect fees / owed tokens from an existing position NFT. */
export function prepareCollectNineMmV3Lp(args: {
  tokenId: bigint;
  recipient: Address;
  amount0Max?: bigint;
  amount1Max?: bigint;
}): PreparedNineMmV3Lp | { error: string } {
  const gate = npmArmGate();
  if (gate) return { error: gate };
  if (args.tokenId < 0n) return { error: "bad tokenId" };
  const max0 = args.amount0Max ?? UINT128_MAX;
  const max1 = args.amount1Max ?? UINT128_MAX;
  if (max0 < 0n || max0 > UINT128_MAX || max1 < 0n || max1 > UINT128_MAX) {
    return { error: "collect max must fit uint128" };
  }
  const data = encodeFunctionData({
    abi: npmAbi,
    functionName: "collect",
    args: [
      {
        tokenId: args.tokenId,
        recipient: args.recipient,
        amount0Max: max0,
        amount1Max: max1,
      },
    ],
  });
  return {
    to: NINE_MM_V3_NPM,
    data,
    value: 0n,
    approvals: [],
  };
}

export { WPLS, npmAbi };