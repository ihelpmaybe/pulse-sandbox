/**
 * Liquid Loans SortedVaults insert hints — eth_call via desk RPC.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  type Address,
} from "viem";
import { pinnedEthCall } from "../lib/ethCallReads";
import { LL_CONTRACTS } from "./liquidLoans";

const NICR_PRECISION = 10n ** 20n;
const ZERO = "0x0000000000000000000000000000000000000000" as Address;

const sortedVaultsAbi = [
  {
    type: "function",
    name: "findInsertPosition",
    stateMutability: "view",
    inputs: [
      { name: "_NICR", type: "uint256" },
      { name: "_prevId", type: "address" },
      { name: "_nextId", type: "address" },
    ],
    outputs: [
      { name: "_upperHint", type: "address" },
      { name: "_lowerHint", type: "address" },
    ],
  },
  {
    type: "function",
    name: "getLast",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "address" }],
  },
] as const;

const stabilityPoolViewsAbi = [
  {
    type: "function",
    name: "getDepositorPLSGain",
    stateMutability: "view",
    inputs: [{ name: "_depositor", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

const vaultManagerAbi = [
  {
    type: "function",
    name: "getEntireDebtAndColl",
    stateMutability: "view",
    inputs: [{ name: "_borrower", type: "address" }],
    outputs: [
      { name: "debt", type: "uint256" },
      { name: "coll", type: "uint256" },
      { name: "pendingUSDLDebtReward", type: "uint256" },
      { name: "pendingCollReward", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "getBorrowingFee",
    stateMutability: "view",
    inputs: [{ name: "_LUSDDebt", type: "uint256" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "USDL_GAS_COMPENSATION",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

async function ethCall(
  rpcUrl: string,
  to: Address,
  data: `0x${string}`,
): Promise<{ ok: true; data: `0x${string}` } | { ok: false; error: string }> {
  return pinnedEthCall(rpcUrl, to, data);
}

function nominalIcr(collWei: bigint, debtWei: bigint): bigint | { error: string } {
  if (debtWei <= 0n) return { error: "debt must be > 0 for NICR" };
  if (collWei <= 0n) return { error: "collateral must be > 0 for NICR" };
  return (collWei * NICR_PRECISION) / debtWei;
}

export type LlSortedHints = {
  upperHint: Address;
  lowerHint: Address;
  nicr: bigint;
};

/** SortedVaults.findInsertPosition — refines once when first pass returns bracket. */
export async function resolveLlSortedHints(
  rpcUrl: string,
  nicr: bigint,
): Promise<{ ok: true; hints: LlSortedHints } | { ok: false; error: string }> {
  const data0 = encodeFunctionData({
    abi: sortedVaultsAbi,
    functionName: "findInsertPosition",
    args: [nicr, ZERO, ZERO],
  });
  const call0 = await ethCall(rpcUrl, LL_CONTRACTS.sortedVaults, data0);
  if (!call0.ok) return { ok: false, error: call0.error };

  let upperHint: Address;
  let lowerHint: Address;
  try {
    [upperHint, lowerHint] = decodeFunctionResult({
      abi: sortedVaultsAbi,
      functionName: "findInsertPosition",
      data: call0.data,
    }) as [Address, Address];
  } catch {
    return { ok: false, error: "findInsertPosition decode failed" };
  }

  const data1 = encodeFunctionData({
    abi: sortedVaultsAbi,
    functionName: "findInsertPosition",
    args: [nicr, upperHint, lowerHint],
  });
  const call1 = await ethCall(rpcUrl, LL_CONTRACTS.sortedVaults, data1);
  if (call1.ok) {
    try {
      const refined = decodeFunctionResult({
        abi: sortedVaultsAbi,
        functionName: "findInsertPosition",
        data: call1.data,
      }) as [Address, Address];
      upperHint = refined[0];
      lowerHint = refined[1];
    } catch {
      /* keep first-pass bracket */
    }
  }

  return {
    ok: true,
    hints: { upperHint, lowerHint, nicr },
  };
}

async function readGasCompensation(rpcUrl: string): Promise<bigint | { error: string }> {
  const data = encodeFunctionData({
    abi: vaultManagerAbi,
    functionName: "USDL_GAS_COMPENSATION",
  });
  const call = await ethCall(rpcUrl, LL_CONTRACTS.vaultManager, data);
  if (!call.ok) return { error: call.error };
  try {
    return decodeFunctionResult({
      abi: vaultManagerAbi,
      functionName: "USDL_GAS_COMPENSATION",
      data: call.data,
    }) as bigint;
  } catch {
    return { error: "USDL_GAS_COMPENSATION decode failed" };
  }
}

async function readBorrowingFee(
  rpcUrl: string,
  lusdAmount: bigint,
): Promise<bigint | { error: string }> {
  const data = encodeFunctionData({
    abi: vaultManagerAbi,
    functionName: "getBorrowingFee",
    args: [lusdAmount],
  });
  const call = await ethCall(rpcUrl, LL_CONTRACTS.vaultManager, data);
  if (!call.ok) return { error: call.error };
  try {
    return decodeFunctionResult({
      abi: vaultManagerAbi,
      functionName: "getBorrowingFee",
      data: call.data,
    }) as bigint;
  } catch {
    return { error: "getBorrowingFee decode failed" };
  }
}

export async function fetchLlEntireDebtColl(
  rpcUrl: string,
  borrower: Address,
): Promise<{ debt: bigint; coll: bigint } | { error: string }> {
  const data = encodeFunctionData({
    abi: vaultManagerAbi,
    functionName: "getEntireDebtAndColl",
    args: [borrower],
  });
  const call = await ethCall(rpcUrl, LL_CONTRACTS.vaultManager, data);
  if (!call.ok) return { error: call.error };
  let debt: bigint;
  let coll: bigint;
  try {
    [debt, coll] = decodeFunctionResult({
      abi: vaultManagerAbi,
      functionName: "getEntireDebtAndColl",
      data: call.data,
    }) as [bigint, bigint, bigint, bigint];
  } catch {
    return { error: "getEntireDebtAndColl decode failed" };
  }
  if (debt === 0n && coll === 0n) {
    return { error: "no vault at desk address — open first or set Lab address" };
  }
  return { debt, coll };
}

export async function nicrForLlOpen(
  rpcUrl: string,
  collWei: bigint,
  borrowWei: bigint,
): Promise<{ ok: true; nicr: bigint } | { ok: false; error: string }> {
  const gas = await readGasCompensation(rpcUrl);
  if (typeof gas === "object") return { ok: false, error: gas.error };
  const fee = await readBorrowingFee(rpcUrl, borrowWei);
  if (typeof fee === "object") return { ok: false, error: fee.error };
  const compositeDebt = borrowWei + fee + gas;
  const nicr = nominalIcr(collWei, compositeDebt);
  if (typeof nicr === "object") return { ok: false, error: nicr.error };
  return { ok: true, nicr };
}

export async function nicrForLlAddColl(
  rpcUrl: string,
  borrower: Address,
  addCollWei: bigint,
): Promise<{ ok: true; nicr: bigint } | { ok: false; error: string }> {
  const trove = await fetchLlEntireDebtColl(rpcUrl, borrower);
  if ("error" in trove) return { ok: false, error: trove.error };
  const nicr = nominalIcr(trove.coll + addCollWei, trove.debt);
  if (typeof nicr === "object") return { ok: false, error: nicr.error };
  return { ok: true, nicr };
}

export async function nicrForLlDraw(
  rpcUrl: string,
  borrower: Address,
  drawWei: bigint,
): Promise<{ ok: true; nicr: bigint } | { ok: false; error: string }> {
  const trove = await fetchLlEntireDebtColl(rpcUrl, borrower);
  if ("error" in trove) return { ok: false, error: trove.error };
  const fee = await readBorrowingFee(rpcUrl, drawWei);
  if (typeof fee === "object") return { ok: false, error: fee.error };
  const nicr = nominalIcr(trove.coll, trove.debt + drawWei + fee);
  if (typeof nicr === "object") return { ok: false, error: nicr.error };
  return { ok: true, nicr };
}

export async function nicrForLlRepay(
  rpcUrl: string,
  borrower: Address,
  repayWei: bigint,
): Promise<{ ok: true; nicr: bigint } | { ok: false; error: string }> {
  const trove = await fetchLlEntireDebtColl(rpcUrl, borrower);
  if ("error" in trove) return { ok: false, error: trove.error };
  if (repayWei >= trove.debt) {
    return { ok: false, error: "repay exceeds vault debt" };
  }
  const nicr = nominalIcr(trove.coll, trove.debt - repayWei);
  if (typeof nicr === "object") return { ok: false, error: nicr.error };
  return { ok: true, nicr };
}

export type LlHintOp = "open" | "add" | "draw" | "repay";

export async function fetchLlHintsForOp(
  rpcUrl: string,
  spec:
    | { op: "open"; collWei: bigint; borrowWei: bigint }
    | { op: "add"; borrower: Address; addCollWei: bigint }
    | { op: "draw"; borrower: Address; drawWei: bigint }
    | { op: "repay"; borrower: Address; repayWei: bigint },
): Promise<
  | { ok: true; hints: LlSortedHints }
  | { ok: false; error: string; fallbackZero: true }
> {
  let nicrRes:
    | { ok: true; nicr: bigint }
    | { ok: false; error: string };

  if (spec.op === "open") {
    nicrRes = await nicrForLlOpen(rpcUrl, spec.collWei, spec.borrowWei);
  } else if (spec.op === "add") {
    nicrRes = await nicrForLlAddColl(rpcUrl, spec.borrower, spec.addCollWei);
  } else if (spec.op === "draw") {
    nicrRes = await nicrForLlDraw(rpcUrl, spec.borrower, spec.drawWei);
  } else {
    nicrRes = await nicrForLlRepay(rpcUrl, spec.borrower, spec.repayWei);
  }

  if (!nicrRes.ok) {
    return { ok: false, error: nicrRes.error, fallbackZero: true };
  }

  const hints = await resolveLlSortedHints(rpcUrl, nicrRes.nicr);
  if (!hints.ok) {
    return { ok: false, error: hints.error, fallbackZero: true };
  }
  return hints;
}

/** Lowest-NICR vault — starting trove for redeemCollateral. */
export async function fetchLlRedemptionFirstHint(
  rpcUrl: string,
): Promise<{ ok: true; hint: Address } | { ok: false; error: string }> {
  const data = encodeFunctionData({
    abi: sortedVaultsAbi,
    functionName: "getLast",
  });
  const call = await ethCall(rpcUrl, LL_CONTRACTS.sortedVaults, data);
  if (!call.ok) return { ok: false, error: call.error };
  let hint: Address;
  try {
    hint = decodeFunctionResult({
      abi: sortedVaultsAbi,
      functionName: "getLast",
      data: call.data,
    }) as Address;
  } catch {
    return { ok: false, error: "SortedVaults.getLast decode failed" };
  }
  if (hint === ZERO) {
    return { ok: false, error: "no vaults in SortedVaults" };
  }
  return { ok: true, hint };
}

async function readDepositorPlsGain(
  rpcUrl: string,
  depositor: Address,
): Promise<bigint | { error: string }> {
  const data = encodeFunctionData({
    abi: stabilityPoolViewsAbi,
    functionName: "getDepositorPLSGain",
    args: [depositor],
  });
  const call = await ethCall(rpcUrl, LL_CONTRACTS.stabilityPool, data);
  if (!call.ok) return { error: call.error };
  try {
    return decodeFunctionResult({
      abi: stabilityPoolViewsAbi,
      functionName: "getDepositorPLSGain",
      data: call.data,
    }) as bigint;
  } catch {
    return { error: "getDepositorPLSGain decode failed" };
  }
}

/** Hints for withdrawPLSGainToVault — NICR after PLS gain lands in vault. */
export async function fetchLlHintsForSpPlsGain(
  rpcUrl: string,
  borrower: Address,
): Promise<
  | { ok: true; hints: LlSortedHints; plsGainWei: bigint }
  | { ok: false; error: string; fallbackZero: true }
> {
  const plsGain = await readDepositorPlsGain(rpcUrl, borrower);
  if (typeof plsGain === "object") {
    return { ok: false, error: plsGain.error, fallbackZero: true };
  }
  if (plsGain === 0n) {
    return { ok: false, error: "no SP PLS gain to claim", fallbackZero: true };
  }
  const trove = await fetchLlEntireDebtColl(rpcUrl, borrower);
  if ("error" in trove) {
    return { ok: false, error: trove.error, fallbackZero: true };
  }
  const nicr = nominalIcr(trove.coll + plsGain, trove.debt);
  if (typeof nicr === "object") {
    return { ok: false, error: nicr.error, fallbackZero: true };
  }
  const hints = await resolveLlSortedHints(rpcUrl, nicr);
  if (!hints.ok) {
    return { ok: false, error: hints.error, fallbackZero: true };
  }
  return { ok: true, hints: hints.hints, plsGainWei: plsGain };
}