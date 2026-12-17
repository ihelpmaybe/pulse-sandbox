/**
 * Liberty V3 — settle hop from quote API methodParameters (router often unverified on scan).
 */
import { getAddress, isAddress, isHex, type Address, type Hex } from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { preparedToPlan } from "./actions/preparedToPlan";

/** PulseChain USDC router from Liberty registry (chain 369) — scan unverified 2026-11-28. */
export const LIBERTY_PULSE_USDC_ROUTER =
  "0x78f63fe16C83728c16C0aE44b0c19D7dD105c215" as const satisfies Address;

export type LibertyQuoteSettle = {
  routerTo: string;
  srcChain: number;
  dstChain: number;
  approval?: {
    token: string;
    spender: string;
    calldata: string;
  } | null;
  calldata: string;
  value: string;
};

export function parseLibertySettleFromQuote(
  j: Record<string, unknown>,
  srcChain: number,
  dstChain: number,
): LibertyQuoteSettle | { error: string } {
  const to = String(j.to ?? "");
  if (!isAddress(to)) return { error: "quote missing valid `to` router" };

  const mp = (j.methodParameters ?? {}) as Record<string, unknown>;
  const calldata = String(mp.calldata ?? "");
  if (!calldata.startsWith("0x") || !isHex(calldata)) {
    return { error: "quote missing methodParameters.calldata" };
  }

  const valueRaw = String(mp.value ?? "0x0");
  let value = "0";
  try {
    value = BigInt(valueRaw).toString();
  } catch {
    value = "0";
  }

  let approval: LibertyQuoteSettle["approval"] = null;
  const appr = j.approval;
  if (appr && typeof appr === "object") {
    const a = appr as Record<string, unknown>;
    const token = String(a.token ?? "");
    const spender = String(a.spender ?? "");
    const approveData = String(a.calldata ?? "");
    if (
      isAddress(token) &&
      isAddress(spender) &&
      approveData.startsWith("0x") &&
      isHex(approveData)
    ) {
      approval = {
        token: getAddress(token),
        spender: getAddress(spender),
        calldata: approveData,
      };
    }
  }

  return {
    routerTo: getAddress(to),
    srcChain,
    dstChain,
    approval,
    calldata,
    value,
  };
}

export function libertySettleChainLabel(chainId: number): string {
  const known: Record<number, string> = {
    1: "Ethereum",
    56: "BSC",
    137: "Polygon",
    369: "PulseChain",
    8453: "Base",
    42161: "Arbitrum",
    43114: "Avalanche",
    10: "Optimism",
    4663: "Robinhood",
  };
  return known[chainId] ? `${known[chainId]} (${chainId})` : `chain ${chainId}`;
}

export function prepareLibertySettleFromQuote(
  settle: LibertyQuoteSettle,
): ClearSignPlan | { error: string } {
  if (!isAddress(settle.routerTo)) return { error: "bad router" };
  if (!isHex(settle.calldata) || settle.calldata.length % 2 !== 0) {
    return { error: "bad calldata" };
  }

  let value = 0n;
  try {
    value = BigInt(settle.value);
  } catch {
    return { error: "bad value" };
  }
  if (value < 0n) return { error: "bad value" };

  const steps: ClearSignPlan["steps"] = [];
  if (settle.approval) {
    if (!isAddress(settle.approval.token)) return { error: "bad approval token" };
    if (
      !isHex(settle.approval.calldata) ||
      settle.approval.calldata.length % 2 !== 0
    ) {
      return { error: "bad approval calldata" };
    }
    steps.push({
      label: `Approve · ${libertySettleChainLabel(settle.srcChain)}`,
      to: settle.approval.token as Address,
      data: settle.approval.calldata as Hex,
      value: 0n,
    });
  }
  steps.push({
    label: `Liberty swap · ${libertySettleChainLabel(settle.srcChain)}`,
    to: settle.routerTo as Address,
    data: settle.calldata as Hex,
    value,
  });

  return {
    id: "bridge.liberty.settle.quote",
    title: `Liberty · settle (quote) · ${libertySettleChainLabel(settle.srcChain)}→${libertySettleChainLabel(settle.dstChain)}`,
    steps,
  };
}

/** Paste methodParameters from Liberty quote JSON or wallet dry-run. */
export function prepareLibertySettleRaw(args: {
  routerTo: string;
  calldata: string;
  valueWei?: string;
  approvalToken?: string;
  approvalCalldata?: string;
  srcChain?: number;
}): ClearSignPlan | { error: string } {
  if (!isAddress(args.routerTo)) return { error: "router address" };
  let data = args.calldata.trim();
  if (!data.startsWith("0x")) data = `0x${data}`;
  if (!isHex(data) || data.length % 2 !== 0) return { error: "calldata hex" };

  let value = 0n;
  if (args.valueWei?.trim()) {
    try {
      value = BigInt(args.valueWei.trim());
    } catch {
      return { error: "value wei" };
    }
    if (value < 0n) return { error: "value wei" };
  }

  const prepared: Parameters<typeof preparedToPlan>[2] = {
    to: getAddress(args.routerTo),
    data: data as Hex,
    value,
  };

  if (args.approvalToken?.trim() && args.approvalCalldata?.trim()) {
    if (!isAddress(args.approvalToken)) return { error: "approval token" };
    let ad = args.approvalCalldata.trim();
    if (!ad.startsWith("0x")) ad = `0x${ad}`;
    if (!isHex(ad) || ad.length % 2 !== 0) return { error: "approval calldata" };
    prepared.needsApprove = true;
    prepared.approveTo = getAddress(args.approvalToken);
    prepared.approveData = ad as Hex;
  }

  const chainHint =
    args.srcChain != null ? libertySettleChainLabel(args.srcChain) : "source chain";

  return preparedToPlan(
    "bridge.liberty.settle.raw",
    `Liberty · settle (raw) · ${chainHint}`,
    prepared,
    "Liberty router · swap",
    "Approve src token",
  );
}