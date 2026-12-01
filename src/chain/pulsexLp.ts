/**
 * PulseX Router02 liquidity encoders — addLiquidityETH / addLiquidity / removeLiquidityETH.
 */
import { encodeFunctionData, erc20Abi, type Address, type Hex } from "viem";
import { PULSE_COINS, type CoinDef } from "../modules/coins";
import {
  PULSEX_V2_ROUTER,
  WPLS,
  formatUnits,
  parseAmount,
} from "./pulsex";

export { PULSEX_V2_ROUTER, WPLS, parseAmount, formatUnits };

const routerLiquidityAbi = [
  {
    type: "function",
    name: "addLiquidityETH",
    stateMutability: "payable",
    inputs: [
      { name: "token", type: "address" },
      { name: "amountTokenDesired", type: "uint256" },
      { name: "amountTokenMin", type: "uint256" },
      { name: "amountETHMin", type: "uint256" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [
      { name: "amountToken", type: "uint256" },
      { name: "amountETH", type: "uint256" },
      { name: "liquidity", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "addLiquidity",
    stateMutability: "nonpayable",
    inputs: [
      { name: "tokenA", type: "address" },
      { name: "tokenB", type: "address" },
      { name: "amountADesired", type: "uint256" },
      { name: "amountBDesired", type: "uint256" },
      { name: "amountAMin", type: "uint256" },
      { name: "amountBMin", type: "uint256" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [
      { name: "amountA", type: "uint256" },
      { name: "amountB", type: "uint256" },
      { name: "liquidity", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "removeLiquidityETH",
    stateMutability: "nonpayable",
    inputs: [
      { name: "token", type: "address" },
      { name: "liquidity", type: "uint256" },
      { name: "amountTokenMin", type: "uint256" },
      { name: "amountETHMin", type: "uint256" },
      { name: "to", type: "address" },
      { name: "deadline", type: "uint256" },
    ],
    outputs: [
      { name: "amountToken", type: "uint256" },
      { name: "amountETH", type: "uint256" },
    ],
  },
] as const;

export function lpTokens(): CoinDef[] {
  return PULSE_COINS.filter((c) => c.id !== "pls" && c.id !== "wpls");
}

function deadlineTs(deadlineSec?: number): bigint {
  return BigInt(deadlineSec ?? Math.floor(Date.now() / 1000) + 20 * 60);
}

export function minWithSlippage(amount: bigint, slippageBps: number): bigint {
  const slip = BigInt(Math.max(0, Math.min(10_000, slippageBps)));
  return amount - (amount * slip) / 10_000n;
}

export function encodeAddLiquidityETH(args: {
  token: Address;
  amountTokenDesired: bigint;
  amountTokenMin: bigint;
  amountEthMin: bigint;
  to: Address;
  deadline?: number;
}): Hex {
  return encodeFunctionData({
    abi: routerLiquidityAbi,
    functionName: "addLiquidityETH",
    args: [
      args.token,
      args.amountTokenDesired,
      args.amountTokenMin,
      args.amountEthMin,
      args.to,
      deadlineTs(args.deadline),
    ],
  });
}

export function encodeAddLiquidity(args: {
  tokenA: Address;
  tokenB: Address;
  amountADesired: bigint;
  amountBDesired: bigint;
  amountAMin: bigint;
  amountBMin: bigint;
  to: Address;
  deadline?: number;
}): Hex {
  return encodeFunctionData({
    abi: routerLiquidityAbi,
    functionName: "addLiquidity",
    args: [
      args.tokenA,
      args.tokenB,
      args.amountADesired,
      args.amountBDesired,
      args.amountAMin,
      args.amountBMin,
      args.to,
      deadlineTs(args.deadline),
    ],
  });
}

export function encodeRemoveLiquidityETH(args: {
  token: Address;
  liquidity: bigint;
  amountTokenMin: bigint;
  amountEthMin: bigint;
  to: Address;
  deadline?: number;
}): Hex {
  return encodeFunctionData({
    abi: routerLiquidityAbi,
    functionName: "removeLiquidityETH",
    args: [
      args.token,
      args.liquidity,
      args.amountTokenMin,
      args.amountEthMin,
      args.to,
      deadlineTs(args.deadline),
    ],
  });
}

export type PreparedLpTx = {
  to: Address;
  data: Hex;
  value: bigint;
  needsApprove: boolean;
  approveTo?: Address;
  approveData?: Hex;
  approveSteps?: { label: string; to: Address; data: Hex }[];
};

export function prepareAddLiquidityETH(args: {
  token: CoinDef;
  amountTokenDesired: bigint;
  amountEthDesired: bigint;
  recipient: Address;
  slippageBps: number;
  deadlineSec?: number;
}): PreparedLpTx {
  const amountTokenMin = minWithSlippage(args.amountTokenDesired, args.slippageBps);
  const amountEthMin = minWithSlippage(args.amountEthDesired, args.slippageBps);
  const data = encodeAddLiquidityETH({
    token: args.token.address as Address,
    amountTokenDesired: args.amountTokenDesired,
    amountTokenMin,
    amountEthMin,
    to: args.recipient,
    deadline: args.deadlineSec,
  });
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [PULSEX_V2_ROUTER, args.amountTokenDesired],
  });
  return {
    to: PULSEX_V2_ROUTER,
    data,
    value: args.amountEthDesired,
    needsApprove: true,
    approveTo: args.token.address as Address,
    approveData,
  };
}

export function prepareAddLiquidity(args: {
  tokenA: CoinDef;
  tokenB: CoinDef;
  amountADesired: bigint;
  amountBDesired: bigint;
  recipient: Address;
  slippageBps: number;
  deadlineSec?: number;
}): PreparedLpTx {
  const amountAMin = minWithSlippage(args.amountADesired, args.slippageBps);
  const amountBMin = minWithSlippage(args.amountBDesired, args.slippageBps);
  const data = encodeAddLiquidity({
    tokenA: args.tokenA.address as Address,
    tokenB: args.tokenB.address as Address,
    amountADesired: args.amountADesired,
    amountBDesired: args.amountBDesired,
    amountAMin,
    amountBMin,
    to: args.recipient,
    deadline: args.deadlineSec,
  });
  const approveA = encodeLpApproveToken(
    PULSEX_V2_ROUTER,
    args.amountADesired,
  );
  const approveB = encodeLpApproveToken(
    PULSEX_V2_ROUTER,
    args.amountBDesired,
  );
  return {
    to: PULSEX_V2_ROUTER,
    data,
    value: 0n,
    needsApprove: true,
    approveSteps: [
      {
        label: `Approve ${args.tokenA.symbol} for Router02`,
        to: args.tokenA.address as Address,
        data: approveA,
      },
      {
        label: `Approve ${args.tokenB.symbol} for Router02`,
        to: args.tokenB.address as Address,
        data: approveB,
      },
    ],
  };
}

/** ERC-20 approve calldata for Router02 (send tx to token contract). */
export function encodeLpApprove(amount: bigint): Hex {
  return encodeLpApproveToken(PULSEX_V2_ROUTER, amount);
}

export function encodeLpApproveToken(spender: Address, amount: bigint): Hex {
  return encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [spender, amount],
  });
}

/** Expected token/PLS out for burning `liquidity` of a WPLS pair (pro-rata reserves). */
export function quoteRemoveLiquidityEthAmounts(args: {
  liquidity: bigint;
  totalSupply: bigint;
  tokenReserve: bigint;
  wplsReserve: bigint;
  slippageBps: number;
}): {
  amountTokenExpected: bigint;
  amountEthExpected: bigint;
  amountTokenMin: bigint;
  amountEthMin: bigint;
} | null {
  if (
    args.liquidity <= 0n ||
    args.totalSupply <= 0n ||
    args.tokenReserve <= 0n ||
    args.wplsReserve <= 0n
  ) {
    return null;
  }
  const amountTokenExpected =
    (args.liquidity * args.tokenReserve) / args.totalSupply;
  const amountEthExpected =
    (args.liquidity * args.wplsReserve) / args.totalSupply;
  return {
    amountTokenExpected,
    amountEthExpected,
    amountTokenMin: minWithSlippage(amountTokenExpected, args.slippageBps),
    amountEthMin: minWithSlippage(amountEthExpected, args.slippageBps),
  };
}

/** Remove LP for token/PLS pair — approve LP pair token to Router02, then remove. */
export function prepareRemoveLiquidityETH(args: {
  token: CoinDef;
  /** V2 pair (LP token) address. */
  pair: Address;
  liquidity: bigint;
  amountTokenMin?: bigint;
  amountEthMin?: bigint;
  recipient: Address;
  slippageBps?: number;
  deadlineSec?: number;
}): PreparedLpTx {
  const amountTokenMin = args.amountTokenMin ?? 0n;
  const amountEthMin = args.amountEthMin ?? 0n;
  const data = encodeRemoveLiquidityETH({
    token: args.token.address as Address,
    liquidity: args.liquidity,
    amountTokenMin,
    amountEthMin,
    to: args.recipient,
    deadline: args.deadlineSec,
  });
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [PULSEX_V2_ROUTER, args.liquidity],
  });
  return {
    to: PULSEX_V2_ROUTER,
    data,
    value: 0n,
    needsApprove: true,
    approveTo: args.pair,
    approveData,
  };
}