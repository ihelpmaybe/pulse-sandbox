/**
 * PHAME — GMX v1-style PositionRouter on PulseChain (Blockscout verified).
 * PositionRouter 0x8B5c…7a2D · Vault 0x3dC4…7cA26 (doc / DefiLlama).
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  getAddress,
  isAddress,
  isHex,
  maxUint256,
  type Address,
  type Hex,
} from "viem";
import { rpcCall } from "../lib/rpcCall";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { fetchContractFace, formatWriteFace, type ContractFace } from "./abiFace";
import { preparedToPlan } from "./actions/preparedToPlan";

export const PHAME_POSITION_ROUTER =
  "0x8B5cCB7e0b77DbB2a1A701288Fe4351D4D067a2D" as const satisfies Address;

export const PHAME_VAULT =
  "0x3dC4033fF5c04FdE3369937434961ca47AC7cA26" as const satisfies Address;

/** Blockscout dig 2026-11-28 — trader-facing writes first. */
export const PHAME_TRADER_WRITES = [
  "createIncreasePosition",
  "createIncreasePositionETH",
  "createDecreasePosition",
  "cancelIncreasePosition",
  "cancelDecreasePosition",
] as const;

const positionRouterAbi = [
  {
    type: "function",
    name: "createIncreasePosition",
    stateMutability: "payable",
    inputs: [
      { name: "_path", type: "address[]" },
      { name: "_indexToken", type: "address" },
      { name: "_amountIn", type: "uint256" },
      { name: "_minOut", type: "uint256" },
      { name: "_sizeDelta", type: "uint256" },
      { name: "_isLong", type: "bool" },
      { name: "_acceptablePrice", type: "uint256" },
      { name: "_executionFee", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "createIncreasePositionETH",
    stateMutability: "payable",
    inputs: [
      { name: "_path", type: "address[]" },
      { name: "_indexToken", type: "address" },
      { name: "_minOut", type: "uint256" },
      { name: "_sizeDelta", type: "uint256" },
      { name: "_isLong", type: "bool" },
      { name: "_acceptablePrice", type: "uint256" },
      { name: "_executionFee", type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "createDecreasePosition",
    stateMutability: "payable",
    inputs: [
      { name: "_path", type: "address[]" },
      { name: "_indexToken", type: "address" },
      { name: "_collateralDelta", type: "uint256" },
      { name: "_sizeDelta", type: "uint256" },
      { name: "_isLong", type: "bool" },
      { name: "_receiver", type: "address" },
      { name: "_acceptablePrice", type: "uint256" },
      { name: "_minOut", type: "uint256" },
      { name: "_executionFee", type: "uint256" },
      { name: "_withdrawETH", type: "bool" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "cancelIncreasePosition",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_key", type: "bytes32" },
      { name: "_executionFeeReceiver", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "cancelDecreasePosition",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_key", type: "bytes32" },
      { name: "_executionFeeReceiver", type: "address" },
    ],
    outputs: [],
  },
] as const;

export function phameTraderWriteSummary(): string {
  return PHAME_TRADER_WRITES.join(", ");
}

export async function digPhameRouterFace(): Promise<ContractFace | { error: string }> {
  const r = await fetchContractFace(PHAME_POSITION_ROUTER);
  if (!r.ok) return { error: r.error };
  return r;
}

export function formatPhameDigFace(face: ContractFace): string {
  return formatWriteFace(face, 24);
}

function parseAddr(raw: string, label: string): Address | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  if (!isAddress(s)) return { error: `${label}: bad address` };
  return getAddress(s);
}

function parseUint(raw: string, label: string): bigint | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  try {
    const v = BigInt(s);
    if (v < 0n || v > maxUint256) return { error: `${label}: must fit uint256` };
    return v;
  } catch {
    return { error: `${label}: bad number` };
  }
}

function parseBytes32(raw: string, label: string): Hex | { error: string } {
  let s = raw.trim();
  if (!s) return { error: `${label} required` };
  if (!s.startsWith("0x")) s = `0x${s}`;
  if (!isHex(s)) return { error: `${label}: invalid hex` };
  if (s.length !== 66) return { error: `${label}: must be 32 bytes` };
  return s as Hex;
}

function parsePath(raw: string): Address[] | { error: string } {
  const parts = raw
    .split(/[\s,]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return { error: "swap path required (comma-separated)" };
  const out: Address[] = [];
  for (const p of parts) {
    if (!isAddress(p)) return { error: `bad path token: ${p}` };
    out.push(getAddress(p));
  }
  return out;
}

function parseBool(raw: string): boolean | { error: string } {
  const s = raw.trim().toLowerCase();
  if (s === "true" || s === "1" || s === "long") return true;
  if (s === "false" || s === "0" || s === "short") return false;
  return { error: "isLong: true/false" };
}

function approvePathHead(path: Address[]) {
  const token = path[0]!;
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [PHAME_POSITION_ROUTER, maxUint256],
  });
  return {
    needsApprove: true,
    approveTo: token,
    approveData: data as Hex,
  };
}

export function preparePhameIncreasePosition(args: {
  path: string;
  indexToken: string;
  amountIn: string;
  minOut: string;
  sizeDelta: string;
  isLong: string;
  acceptablePrice: string;
  executionFee: string;
  /** Payable on top of executionFee if router expects native top-up — usually 0. */
  valueWei?: string;
}): ClearSignPlan | { error: string } {
  const path = parsePath(args.path);
  if ("error" in path) return path;
  const indexToken = parseAddr(args.indexToken, "indexToken");
  if (typeof indexToken === "object") return indexToken;
  const amountIn = parseUint(args.amountIn, "amountIn");
  if (typeof amountIn === "object") return amountIn;
  const minOut = parseUint(args.minOut, "minOut");
  if (typeof minOut === "object") return minOut;
  const sizeDelta = parseUint(args.sizeDelta, "sizeDelta");
  if (typeof sizeDelta === "object") return sizeDelta;
  const isLong = parseBool(args.isLong);
  if (typeof isLong === "object") return isLong;
  const acceptablePrice = parseUint(args.acceptablePrice, "acceptablePrice");
  if (typeof acceptablePrice === "object") return acceptablePrice;
  const executionFee = parseUint(args.executionFee, "executionFee");
  if (typeof executionFee === "object") return executionFee;

  let value = executionFee;
  if (args.valueWei?.trim()) {
    const v = parseUint(args.valueWei, "value");
    if (typeof v === "object") return v;
    value = v;
  }

  const data = encodeFunctionData({
    abi: positionRouterAbi,
    functionName: "createIncreasePosition",
    args: [
      path,
      indexToken,
      amountIn,
      minOut,
      sizeDelta,
      isLong,
      acceptablePrice,
      executionFee,
    ],
  });

  const appr = approvePathHead(path);
  return preparedToPlan(
    "perp.phame.increase",
    "PHAME · createIncreasePosition",
    {
      to: PHAME_POSITION_ROUTER,
      data: data as Hex,
      value,
      needsApprove: appr.needsApprove,
      approveTo: appr.approveTo,
      approveData: appr.approveData,
    },
    "PositionRouter · open/increase",
    "Approve collateral",
  );
}

export function preparePhameIncreasePositionEth(args: {
  path: string;
  indexToken: string;
  minOut: string;
  sizeDelta: string;
  isLong: string;
  acceptablePrice: string;
  executionFee: string;
  /** msg.value — collateral (WPLS path) + executionFee per PHAME UI. */
  valueWei: string;
}): ClearSignPlan | { error: string } {
  const path = parsePath(args.path);
  if ("error" in path) return path;
  const indexToken = parseAddr(args.indexToken, "indexToken");
  if (typeof indexToken === "object") return indexToken;
  const minOut = parseUint(args.minOut, "minOut");
  if (typeof minOut === "object") return minOut;
  const sizeDelta = parseUint(args.sizeDelta, "sizeDelta");
  if (typeof sizeDelta === "object") return sizeDelta;
  const isLong = parseBool(args.isLong);
  if (typeof isLong === "object") return isLong;
  const acceptablePrice = parseUint(args.acceptablePrice, "acceptablePrice");
  if (typeof acceptablePrice === "object") return acceptablePrice;
  const executionFee = parseUint(args.executionFee, "executionFee");
  if (typeof executionFee === "object") return executionFee;
  const value = parseUint(args.valueWei, "value");
  if (typeof value === "object") return value;

  const data = encodeFunctionData({
    abi: positionRouterAbi,
    functionName: "createIncreasePositionETH",
    args: [path, indexToken, minOut, sizeDelta, isLong, acceptablePrice, executionFee],
  });

  return preparedToPlan(
    "perp.phame.increaseEth",
    "PHAME · createIncreasePositionETH",
    { to: PHAME_POSITION_ROUTER, data: data as Hex, value },
    "PositionRouter · open/increase (ETH)",
  );
}

export function preparePhameDecreasePosition(args: {
  path: string;
  indexToken: string;
  collateralDelta: string;
  sizeDelta: string;
  isLong: string;
  receiver: string;
  acceptablePrice: string;
  minOut: string;
  executionFee: string;
  withdrawEth: string;
}): ClearSignPlan | { error: string } {
  const path = parsePath(args.path);
  if ("error" in path) return path;
  const indexToken = parseAddr(args.indexToken, "indexToken");
  if (typeof indexToken === "object") return indexToken;
  const collateralDelta = parseUint(args.collateralDelta, "collateralDelta");
  if (typeof collateralDelta === "object") return collateralDelta;
  const sizeDelta = parseUint(args.sizeDelta, "sizeDelta");
  if (typeof sizeDelta === "object") return sizeDelta;
  const isLong = parseBool(args.isLong);
  if (typeof isLong === "object") return isLong;
  const receiver = parseAddr(args.receiver, "receiver");
  if (typeof receiver === "object") return receiver;
  const acceptablePrice = parseUint(args.acceptablePrice, "acceptablePrice");
  if (typeof acceptablePrice === "object") return acceptablePrice;
  const minOut = parseUint(args.minOut, "minOut");
  if (typeof minOut === "object") return minOut;
  const executionFee = parseUint(args.executionFee, "executionFee");
  if (typeof executionFee === "object") return executionFee;
  const withdrawEth = parseBool(args.withdrawEth);
  if (typeof withdrawEth === "object") return withdrawEth;

  const data = encodeFunctionData({
    abi: positionRouterAbi,
    functionName: "createDecreasePosition",
    args: [
      path,
      indexToken,
      collateralDelta,
      sizeDelta,
      isLong,
      receiver,
      acceptablePrice,
      minOut,
      executionFee,
      withdrawEth,
    ],
  });

  return preparedToPlan(
    "perp.phame.decrease",
    "PHAME · createDecreasePosition",
    { to: PHAME_POSITION_ROUTER, data: data as Hex, value: executionFee },
    "PositionRouter · close/decrease",
  );
}

export function preparePhameCancelIncrease(args: {
  requestKey: string;
  executionFeeReceiver: string;
}): ClearSignPlan | { error: string } {
  const key = parseBytes32(args.requestKey, "requestKey");
  if (typeof key === "object") return key;
  const receiver = parseAddr(args.executionFeeReceiver, "executionFeeReceiver");
  if (typeof receiver === "object") return receiver;

  const data = encodeFunctionData({
    abi: positionRouterAbi,
    functionName: "cancelIncreasePosition",
    args: [key, receiver],
  });

  return preparedToPlan(
    "perp.phame.cancelIncrease",
    "PHAME · cancelIncreasePosition",
    { to: PHAME_POSITION_ROUTER, data: data as Hex, value: 0n },
    "PositionRouter · cancel increase",
  );
}

export function preparePhameCancelDecrease(args: {
  requestKey: string;
  executionFeeReceiver: string;
}): ClearSignPlan | { error: string } {
  const key = parseBytes32(args.requestKey, "requestKey");
  if (typeof key === "object") return key;
  const receiver = parseAddr(args.executionFeeReceiver, "executionFeeReceiver");
  if (typeof receiver === "object") return receiver;

  const data = encodeFunctionData({
    abi: positionRouterAbi,
    functionName: "cancelDecreasePosition",
    args: [key, receiver],
  });

  return preparedToPlan(
    "perp.phame.cancelDecrease",
    "PHAME · cancelDecreasePosition",
    { to: PHAME_POSITION_ROUTER, data: data as Hex, value: 0n },
    "PositionRouter · cancel decrease",
  );
}

const vaultPosAbi = [
  {
    type: "function",
    name: "getPosition",
    stateMutability: "view",
    inputs: [
      { name: "_account", type: "address" },
      { name: "_collateralToken", type: "address" },
      { name: "_indexToken", type: "address" },
      { name: "_isLong", type: "bool" },
    ],
    outputs: [
      { name: "size", type: "uint256" },
      { name: "collateral", type: "uint256" },
      { name: "averagePrice", type: "uint256" },
      { name: "entryFundingRate", type: "uint256" },
      { name: "reserveAmount", type: "uint256" },
      { name: "realisedPnl", type: "uint256" },
      { name: "hasProfit", type: "bool" },
      { name: "lastIncreasedTime", type: "uint256" },
    ],
  },
] as const;

export type PhamePositionFace =
  | { ok: true; none: true }
  | { ok: true; none: false; line: string }
  | { ok: false; error: string };

/** hours-075 — Vault getPosition for this wallet before any sign */
export async function fetchPhamePositionFace(
  rpcUrl: string,
  account: Address,
  collateralToken: Address,
  indexToken: Address,
  isLong: boolean,
): Promise<PhamePositionFace> {
  const data = encodeFunctionData({
    abi: vaultPosAbi,
    functionName: "getPosition",
    args: [account, collateralToken, indexToken, isLong],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: PHAME_VAULT, data },
    "latest",
  ]);
  if (!call.ok) return { ok: false, error: call.error };
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty getPosition" };
  }
  try {
    const decoded = decodeFunctionResult({
      abi: vaultPosAbi,
      functionName: "getPosition",
      data: call.result,
    }) as readonly [
      bigint,
      bigint,
      bigint,
      bigint,
      bigint,
      bigint,
      boolean,
      bigint,
    ];
    const [size, collateral] = decoded;
    if (size === 0n && collateral === 0n) {
      return { ok: true, none: true };
    }
    return {
      ok: true,
      none: false,
      line: `size ${formatUnits(size, 30)} · coll ${formatUnits(collateral, 30)} · ${isLong ? "long" : "short"}`,
    };
  } catch {
    return { ok: false, error: "getPosition decode failed" };
  }
}