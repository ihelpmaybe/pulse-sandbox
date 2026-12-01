/**
 * POWERCITY Stability Pool — provideToSP / withdrawFromSP / withdrawETHGainToTrove.
 * SP addresses from TroveManager.stabilityPool() on PulseChain (Blockscout 2026-11-28).
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { rpcCall } from "../lib/rpcCall";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import {
  type PowercityCdpProduct,
  powercityProduct,
} from "./powercityCdp";

const ZERO = "0x0000000000000000000000000000000000000000" as Address;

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
    name: "withdrawETHGainToTrove",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
    outputs: [],
  },
] as const;

function parseStable(amount: string, symbol: string): bigint | { error: string } {
  try {
    const v = parseUnits(amount.trim(), 18);
    if (v <= 0n) return { error: `${symbol} amount must be > 0` };
    return v;
  } catch {
    return { error: `bad ${symbol} amount` };
  }
}

export function preparePcSpDeposit(args: {
  product: PowercityCdpProduct;
  amountStable: string;
  frontEndTag?: Address;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  const amount = parseStable(args.amountStable, pc.stableSymbol);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: stabilityPoolAbi,
    functionName: "provideToSP",
    args: [amount, args.frontEndTag ?? ZERO],
  });
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [pc.stabilityPool, amount],
  });
  return {
    id: `lend.powercity.${args.product}.sp.deposit`,
    title: `POWERCITY ${pc.label} · Stability Pool deposit`,
    steps: [
      {
        label: `Approve ${pc.stableSymbol} → Stability Pool`,
        to: pc.stable,
        data: approveData as Hex,
        value: 0n,
      },
      {
        label: `deposit · ${pc.label} · ${args.amountStable} ${pc.stableSymbol}`,
        to: pc.stabilityPool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePcSpWithdraw(args: {
  product: PowercityCdpProduct;
  amountStable: string;
}): ClearSignPlan | { error: string } {
  const pc = powercityProduct(args.product);
  const amount = parseStable(args.amountStable, pc.stableSymbol);
  if (typeof amount === "object") return amount;
  const data = encodeFunctionData({
    abi: stabilityPoolAbi,
    functionName: "withdrawFromSP",
    args: [amount],
  });
  return {
    id: `lend.powercity.${args.product}.sp.withdraw`,
    title: `POWERCITY ${pc.label} · Stability Pool withdraw`,
    steps: [
      {
        label: `withdraw · ${pc.label} · ${args.amountStable} ${pc.stableSymbol} · not a deposit`,
        to: pc.stabilityPool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

export function preparePcSpClaimCollGain(args: {
  product: PowercityCdpProduct;
  upperHint?: Address;
  lowerHint?: Address;
}): ClearSignPlan {
  const pc = powercityProduct(args.product);
  const data = encodeFunctionData({
    abi: stabilityPoolAbi,
    functionName: "withdrawETHGainToTrove",
    args: [args.upperHint ?? ZERO, args.lowerHint ?? ZERO],
  });
  return {
    id: `lend.powercity.${args.product}.sp.claimColl`,
    title: `POWERCITY ${pc.label} · claim SP collateral gain`,
    steps: [
      {
        label: "withdrawETHGainToTrove (hints default 0)",
        to: pc.stabilityPool,
        data: data as Hex,
        value: 0n,
      },
    ],
  };
}

const spDepositAbi = [
  {
    type: "function",
    name: "getCompoundedLUSDDeposit",
    stateMutability: "view",
    inputs: [{ name: "_depositor", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
] as const;

export type PcSpBalanceRow = {
  product: PowercityCdpProduct;
  label: string;
  symbol: string;
  amount: string;
};

async function fetchOneSpDeposit(
  rpcUrl: string,
  owner: Address,
  product: PowercityCdpProduct,
): Promise<{ ok: true; amount: bigint } | { ok: false; error: string }> {
  const pc = powercityProduct(product);
  const data = encodeFunctionData({
    abi: spDepositAbi,
    functionName: "getCompoundedLUSDDeposit",
    args: [owner],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: pc.stabilityPool, data },
    "latest",
  ]);
  if (!call.ok) return { ok: false, error: call.error };
  if (!call.result || call.result === "0x") {
    return { ok: false, error: `empty ${pc.label} SP deposit` };
  }
  try {
    const amount = decodeFunctionResult({
      abi: spDepositAbi,
      functionName: "getCompoundedLUSDDeposit",
      data: call.result,
    }) as bigint;
    return { ok: true, amount };
  } catch {
    return { ok: false, error: `${pc.label} SP decode failed` };
  }
}

/** hours-076 — earn and flex as two balances, never summed */
export async function fetchPcSpFaceBalances(
  rpcUrl: string,
  owner: Address,
): Promise<
  { ok: true; rows: PcSpBalanceRow[] } | { ok: false; error: string }
> {
  const rows: PcSpBalanceRow[] = [];
  for (const product of ["earn", "flex"] as const) {
    const r = await fetchOneSpDeposit(rpcUrl, owner, product);
    if (!r.ok) return r;
    const pc = powercityProduct(product);
    rows.push({
      product,
      label: pc.label,
      symbol: pc.stableSymbol,
      amount: formatUnits(r.amount, 18),
    });
  }
  return { ok: true, rows };
}