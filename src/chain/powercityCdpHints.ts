/**
 * POWERCITY TroveManager reads — coll / debt / live ICR on desk RPC.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  formatUnits,
  type Address,
} from "viem";
import { rpcCall } from "../lib/rpcCall";
import {
  type PowercityCdpProduct,
  powercityProduct,
} from "./powercityCdp";

const troveManagerViewsAbi = [
  {
    type: "function",
    name: "getEntireDebtAndColl",
    stateMutability: "view",
    inputs: [{ name: "_borrower", type: "address" }],
    outputs: [
      { name: "debt", type: "uint256" },
      { name: "coll", type: "uint256" },
      { name: "pendingLUSDDebtReward", type: "uint256" },
      { name: "pendingCollReward", type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "getCurrentICR",
    stateMutability: "view",
    inputs: [{ name: "_borrower", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

async function ethCall(
  rpcUrl: string,
  to: Address,
  data: `0x${string}`,
): Promise<{ ok: true; data: `0x${string}` } | { ok: false; error: string }> {
  const call = await rpcCall<string>(rpcUrl, "eth_call", [
    { to, data },
    "latest",
  ]);
  if (!call.ok) return call;
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty eth_call" };
  }
  return { ok: true, data: call.result as `0x${string}` };
}

function icrToPercent(icr: bigint): string {
  if (icr <= 0n || icr >= 10n ** 40n) return "—";
  const pct = (icr * 100n) / 10n ** 18n;
  const frac = (icr * 100n) % 10n ** 18n;
  if (frac < 10n ** 16n) return `${pct}%`;
  const tenths = (icr * 1000n) / 10n ** 18n;
  return `${Number(tenths) / 10}%`;
}

export async function fetchPcTroveFace(
  rpcUrl: string,
  borrower: Address,
  product: PowercityCdpProduct,
): Promise<{ line: string; debt: bigint } | { error: string }> {
  const pc = powercityProduct(product);

  const debtData = encodeFunctionData({
    abi: troveManagerViewsAbi,
    functionName: "getEntireDebtAndColl",
    args: [borrower],
  });
  const debtCall = await ethCall(rpcUrl, pc.troveManager, debtData);
  if (!debtCall.ok) return { error: debtCall.error };

  let debt: bigint;
  let coll: bigint;
  try {
    [debt, coll] = decodeFunctionResult({
      abi: troveManagerViewsAbi,
      functionName: "getEntireDebtAndColl",
      data: debtCall.data,
    }) as [bigint, bigint, bigint, bigint];
  } catch {
    return { error: `failed to decode ${pc.label} trove debt/collateral` };
  }

  if (debt === 0n && coll === 0n) {
    return {
      error: `no ${pc.label} trove at desk address — open first or switch product`,
    };
  }

  const icrData = encodeFunctionData({
    abi: troveManagerViewsAbi,
    functionName: "getCurrentICR",
    args: [borrower],
  });
  const icrCall = await ethCall(rpcUrl, pc.troveManager, icrData);
  let icrLabel = "—";
  if (icrCall.ok) {
    try {
      const icr = decodeFunctionResult({
        abi: troveManagerViewsAbi,
        functionName: "getCurrentICR",
        data: icrCall.data,
      }) as bigint;
      icrLabel = icrToPercent(icr);
    } catch {
      icrLabel = "—";
    }
  }

  const nicr =
    debt > 0n ? ((coll * 10n ** 20n) / debt).toString() : "—";

  const line = `Trove · ${formatUnits(coll, pc.collateralDecimals)} ${pc.collateralSymbol} coll · ${formatUnits(debt, 18)} ${pc.stableSymbol} debt · ICR ${icrLabel} · NICR ${nicr}`;

  return { line, debt };
}