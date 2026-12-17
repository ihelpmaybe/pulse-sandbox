/**
 * Liquid Loans (Liquity fork) — contract map + BorrowerOperations prepares.
 * Addresses from PulseChain MCP liquid_loans_system (2026-11-28).
 */
import {
  encodeFunctionData,
  erc20Abi,
  maxUint256,
  parseEther,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { preparedToPlan } from "./actions/preparedToPlan";
import type { ClearSignPlan } from "../lab/clearSignFlow";

export const LL_CONTRACTS = {
  usdlToken: "0x0dEEd1486bc52aA0d3E6f8849cEC5adD6598A162",
  loanToken: "0x9159f1D2a9f51998Fc9Ab03fbd8f265ab14A1b3B",
  borrowerOperations: "0xa09bB56B39D652988C7E7d3665aA7EC7308BbF09",
  vaultManager: "0xD79bfb86fA06e8782b401bC0197d92563602D2Ab",
  stabilityPool: "0x7bFD406632483ad00c6EdF655E04De91A96f84bc",
  priceFeed: "0xc65Abc8B9B4B3cEE03430f6fc3d8A4760221A113",
  sortedVaults: "0xE1246517c3eCa1e2a198fc927296d8ff87BaBD3c",
  loanStaking: "0x853F0CD4B0083eDf7cFf5Ad9A296f02Ffb71C995",
  collSurplusPool: "0x88742a6Fd16A00Fc671fff371E4CC8ff58378596",
  activePool: "0x3983f040916681085D7949F7ee78BfA12c5CB119",
  defaultPool: "0x717A736b34308d97EeFb5bd91539E0D3B9142dBE",
  legacyPlsxTroveManager: "0x118b7CF595F6476a18538EAF4Fbecbf594338B39",
} as const satisfies Record<string, Address>;

/** Liquity-style max fee 1e18 = 100%. Floor ~0.5% → use 1% default headroom. */
export const LL_DEFAULT_MAX_FEE = parseEther("0.01"); // 1%

const ZERO = "0x0000000000000000000000000000000000000000" as Address;

const borrowerAbi = [
  {
    type: "function",
    name: "openTrove",
    stateMutability: "payable",
    inputs: [
      { name: "_maxFeePercentage", type: "uint256" },
      { name: "_LUSDAmount", type: "uint256" },
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "addColl",
    stateMutability: "payable",
    inputs: [
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "withdrawColl",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_amount", type: "uint256" },
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "withdrawLUSD",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_maxFeePercentage", type: "uint256" },
      { name: "_LUSDAmount", type: "uint256" },
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "repayLUSD",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_amount", type: "uint256" },
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "closeTrove",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
] as const;

/** Blockscout StabilityPool · provideToSP / withdrawFromSP (USDL · PLS/LOAN earn). */
const stabilityPoolAbi = [
  {
    type: "function",
    name: "provideToSP",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_amount", type: "uint256" },
      { name: "_frontEndTag", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "withdrawFromSP",
    stateMutability: "nonpayable",
    inputs: [{ name: "_amount", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "withdrawPLSGainToVault",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
] as const;

/** VaultManager · redeem USDL for PLS collateral (Blockscout verified). */
const vaultManagerRedeemAbi = [
  {
    type: "function",
    name: "redeemCollateral",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_USDLamount", type: "uint256" },
      { name: "_firstRedemptionHint", type: "address" },
      { name: "_upperPartialRedemptionHint", type: "address" },
      { name: "_lowerPartialRedemptionHint", type: "address" },
      { name: "_partialRedemptionHintNICR", type: "uint256" },
      { name: "_maxIterations", type: "uint256" },
      { name: "_maxFeePercentage", type: "uint256" },
    ],
    outputs: [],
  },
] as const;

/** Typical redeem loop cap on desk preview (gas vs coverage). */
export const LL_DEFAULT_REDEEM_MAX_ITERATIONS = 10n;

function parseUsdl(amount: string): bigint | { error: string } {
  try {
    const v = parseUnits(amount.trim(), 18);
    if (v <= 0n || v > maxUint256) return { error: "USDL amount must be > 0 and fit uint256" };
    return v;
  } catch {
    return { error: "bad USDL amount" };
  }
}

function parsePls(amount: string): bigint | { error: string } {
  try {
    const v = parseEther(amount.trim());
    if (v <= 0n || v > maxUint256) return { error: "PLS amount must be > 0 and fit uint256" };
    return v;
  } catch {
    return { error: "bad PLS amount" };
  }
}

/** Open vault: send PLS collateral, draw USDL. Hints default zero (gas-heavier). */
export function prepareLlOpenVault(args: {
  collPls: string;
  borrowUsdl: string;
  maxFee?: bigint;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan | { error: string } {
  const coll = parsePls(args.collPls);
  if (typeof coll === "object") return coll;
  const debt = parseUsdl(args.borrowUsdl);
  if (typeof debt === "object") return debt;

  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "openTrove",
    args: [
      args.maxFee ?? LL_DEFAULT_MAX_FEE,
      debt,
      args.upperHint ?? ZERO,
      args.lowerHint ?? ZERO,
    ],
  });

  return {
    id: "lend.liquidloans.open",
    title: "Liquid Loans · open vault",
    steps: [
      {
        label: `openTrove · coll ${args.collPls} PLS in · debt ${args.borrowUsdl} USDL out`,
        to: LL_CONTRACTS.borrowerOperations,
        data: data as Hex,
        value: coll,
      },
    ],
  };
}

export function prepareLlAddColl(args: {
  collPls: string;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan | { error: string } {
  const coll = parsePls(args.collPls);
  if (typeof coll === "object") return coll;
  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "addColl",
    args: [args.upperHint ?? ZERO, args.lowerHint ?? ZERO],
  });
  return {
    id: "lend.liquidloans.addColl",
    title: "Liquid Loans · add collateral",
    steps: [
      {
        label: `addColl ${args.collPls} PLS · debt unchanged`,
        to: LL_CONTRACTS.borrowerOperations,
        data: data as Hex,
        value: coll,
      },
    ],
  };
}

export function prepareLlRepayUsdl(args: {
  amountUsdl: string;
  full?: boolean;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan | { error: string } {
  const amount = parseUsdl(args.amountUsdl);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "repayLUSD",
    args: [amount, args.upperHint ?? ZERO, args.lowerHint ?? ZERO],
  });
  return {
    id: "lend.liquidloans.repay",
    title: "Liquid Loans · repay USDL",
    steps: [
      {
        label: args.full
          ? `repayLUSD ${args.amountUsdl} USDL · full repay`
          : `repayLUSD ${args.amountUsdl} USDL`,
        to: LL_CONTRACTS.borrowerOperations,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareLlCloseVault(): ClearSignPlan {
  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "closeTrove",
  });
  return {
    id: "lend.liquidloans.close",
    title: "Liquid Loans · close vault",
    steps: [
      {
        label: "closeTrove · close vault (not a repay)",
        to: LL_CONTRACTS.borrowerOperations,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function prepareLlWithdrawUsdl(args: {
  amountUsdl: string;
  maxFee?: bigint;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan | { error: string } {
  const amount = parseUsdl(args.amountUsdl);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: borrowerAbi,
    functionName: "withdrawLUSD",
    args: [
      args.maxFee ?? LL_DEFAULT_MAX_FEE,
      amount,
      args.upperHint ?? ZERO,
      args.lowerHint ?? ZERO,
    ],
  });
  return {
    id: "lend.liquidloans.draw",
    title: "Liquid Loans · draw USDL",
    steps: [
      {
        label: `withdrawLUSD ${args.amountUsdl} USDL · collateral unchanged`,
        to: LL_CONTRACTS.borrowerOperations,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

/** Deposit USDL to Stability Pool (approve + provideToSP). Earns PLS + LOAN on liquidations. */
export function prepareLlSpDeposit(args: {
  amountUsdl: string;
  frontEndTag?: Address;
}): ClearSignPlan | { error: string } {
  const amount = parseUsdl(args.amountUsdl);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: stabilityPoolAbi,
    functionName: "provideToSP",
    args: [amount, args.frontEndTag ?? ZERO],
  });
  return preparedToPlan(
    "lend.liquidloans.sp.deposit",
    "Liquid Loans · Stability Pool deposit",
    {
      to: LL_CONTRACTS.stabilityPool,
      data: data as Hex,
      value: 0n,
      needsApprove: true,
      approveTo: LL_CONTRACTS.usdlToken,
      approveData: encodeFunctionData({
        abi: erc20Abi,
        functionName: "approve",
        args: [LL_CONTRACTS.stabilityPool, amount],
      }) as Hex,
    },
    `provideToSP ${args.amountUsdl} USDL`,
    "Approve USDL for Stability Pool",
  );
}

/** Withdraw compounded USDL from Stability Pool. */
export function prepareLlSpWithdraw(args: {
  amountUsdl: string;
}): ClearSignPlan | { error: string } {
  const amount = parseUsdl(args.amountUsdl);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: stabilityPoolAbi,
    functionName: "withdrawFromSP",
    args: [amount],
  });
  return {
    id: "lend.liquidloans.sp.withdraw",
    title: "Liquid Loans · Stability Pool withdraw",
    steps: [
      {
        label: `withdrawFromSP ${args.amountUsdl} USDL`,
        to: LL_CONTRACTS.stabilityPool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

/** Claim accumulated PLS liquidation gain into your vault (SortedVaults hints). */
export function prepareLlSpClaimPlsGain(args: {
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan {
  const data = encodeFunctionData({
    abi: stabilityPoolAbi,
    functionName: "withdrawPLSGainToVault",
    args: [args.upperHint ?? ZERO, args.lowerHint ?? ZERO],
  });
  return {
    id: "lend.liquidloans.sp.claimPls",
    title: "Liquid Loans · claim SP PLS gain",
    steps: [
      {
        label: "withdrawPLSGainToVault",
        to: LL_CONTRACTS.stabilityPool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

/** Burn USDL for PLS via VaultManager.redeemCollateral (approve + redeem). */
export function prepareLlRedeemUsdl(args: {
  amountUsdl: string;
  firstRedemptionHint?: Address;
  upperPartialHint?: Address;
  lowerPartialHint?: Address;
  partialRedemptionHintNicr?: bigint;
  maxIterations?: bigint;
  maxFee?: bigint;
}): ClearSignPlan | { error: string } {
  const amount = parseUsdl(args.amountUsdl);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: vaultManagerRedeemAbi,
    functionName: "redeemCollateral",
    args: [
      amount,
      args.firstRedemptionHint ?? ZERO,
      args.upperPartialHint ?? ZERO,
      args.lowerPartialHint ?? ZERO,
      args.partialRedemptionHintNicr ?? 0n,
      args.maxIterations ?? LL_DEFAULT_REDEEM_MAX_ITERATIONS,
      args.maxFee ?? LL_DEFAULT_MAX_FEE,
    ],
  });
  return preparedToPlan(
    "lend.liquidloans.redeem",
    "Liquid Loans · redeem USDL for PLS",
    {
      to: LL_CONTRACTS.vaultManager,
      data: data as Hex,
      value: 0n,
      needsApprove: true,
      approveTo: LL_CONTRACTS.usdlToken,
      approveData: encodeFunctionData({
        abi: erc20Abi,
        functionName: "approve",
        args: [LL_CONTRACTS.vaultManager, amount],
      }) as Hex,
    },
    `redeemCollateral ${args.amountUsdl} USDL`,
    "Approve USDL for VaultManager",
  );
}
