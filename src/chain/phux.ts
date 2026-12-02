/**
 * PHUX — Balancer V2 Vault on PulseChain (ABI-first, Blockscout verified).
 * Vault 0x7F51AC3…473c · no pool catalog here — paste poolId + userData from phux.io / scan.
 */
import {
  decodeAbiParameters,
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  getAddress,
  isAddress,
  isHex,
  maxUint256,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import { HEX_TOKEN } from "./hexGlobal";
import { WPLS } from "./pulsex";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { fetchContractFace, formatWriteFace, type ContractFace } from "./abiFace";
import { preparedToPlan } from "./actions/preparedToPlan";
import { PHUX_ETH_SENTINEL, PHUX_VAULT } from "./phuxAddresses";
import {
  vaultExitAbi,
  vaultJoinAbi,
  vaultSwapAbi,
} from "./phuxVaultAbi";

export {
  PHUX_ETH_SENTINEL,
  PHUX_EXAMPLE_POOL_ID,
  PHUX_ROUTE_FINDER,
  PHUX_SAMPLE_JOIN_TX,
  PHUX_VAULT,
} from "./phuxAddresses";
export * from "./phuxDecoders";

/** Blockscout dig 2026-11-28 — user-relevant writes first. */
export const PHUX_VAULT_WRITES = [
  "swap",
  "joinPool",
  "exitPool",
  "batchSwap",
  "manageUserBalance",
  "setRelayerApproval",
  "flashLoan",
  "queryBatchSwap",
  "managePoolBalance",
  "registerPool",
  "registerTokens",
  "deregisterTokens",
  "setAuthorizer",
  "setPaused",
] as const;

export function phuxVaultWriteSummary(): string {
  return PHUX_VAULT_WRITES.join(", ");
}

const EUSDC =
  "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07" as const satisfies Address;

function tokenSignTag(asset: Address, amount: bigint): string {
  const a = asset.toLowerCase();
  if (a === WPLS.toLowerCase() || a === PHUX_ETH_SENTINEL.toLowerCase()) {
    return `${formatUnits(amount, 18)} WPLS`;
  }
  if (a === EUSDC.toLowerCase()) {
    return `${formatUnits(amount, 6)} eUSDC`;
  }
  if (a === HEX_TOKEN.toLowerCase()) {
    return `${formatUnits(amount, 8)} HEX`;
  }
  return `${formatUnits(amount, 18)} ${asset.slice(0, 8)}…`;
}

function bptInFromUserData(userData: Hex): string | null {
  try {
    const parts = decodeAbiParameters(
      [{ type: "uint256" }, { type: "uint256" }],
      userData,
    );
    return `${formatUnits(parts[1], 18)} BPT`;
  } catch {
    try {
      const parts = decodeAbiParameters(
        [{ type: "uint256" }, { type: "uint256" }, { type: "uint256" }],
        userData,
      );
      return `${formatUnits(parts[1], 18)} BPT`;
    } catch {
      return null;
    }
  }
}

function exitPoolSignLine(
  poolId: Hex,
  assets: Address[],
  minAmountsOut: bigint[],
  userData: Hex,
): string {
  const outs = assets
    .map((a, i) => tokenSignTag(a, minAmountsOut[i] ?? 0n))
    .join(" + ");
  const lp = bptInFromUserData(userData);
  const poolName = `pool ${poolId.slice(0, 10)}…`;
  return lp
    ? `exitPool · ${poolName} · in ${lp} · min out ${outs}`
    : `exitPool · ${poolName} · min out ${outs}`;
}

function joinPoolSignLine(
  poolId: Hex,
  assets: Address[],
  maxAmountsIn: bigint[],
): string {
  const parts = assets.map((a, i) => tokenSignTag(a, maxAmountsIn[i] ?? 0n));
  const named = parts.join(" + ");
  const hasUsdc = assets.some((a) => a.toLowerCase() === EUSDC.toLowerCase());
  const hasWpls = assets.some(
    (a) =>
      a.toLowerCase() === WPLS.toLowerCase() ||
      a.toLowerCase() === PHUX_ETH_SENTINEL.toLowerCase(),
  );
  const poolName = hasUsdc && hasWpls ? "USDC/WPLS" : `pool ${poolId.slice(0, 10)}…`;
  return `joinPool · ${poolName} · ${named}`;
}

export async function digPhuxVaultFace(): Promise<ContractFace | { error: string }> {
  const r = await fetchContractFace(PHUX_VAULT);
  if (!r.ok) return { error: r.error };
  return r;
}

export function formatPhuxDigFace(face: ContractFace): string {
  return formatWriteFace(face, 32);
}

function parseBytes32(raw: string, label: string): Hex | { error: string } {
  let s = raw.trim();
  if (!s) return { error: `${label} required` };
  if (!s.startsWith("0x")) s = `0x${s}`;
  if (!isHex(s)) return { error: `${label}: invalid hex` };
  if (s.length !== 66) return { error: `${label}: must be 32 bytes (0x + 64 hex)` };
  return s as Hex;
}

function parseBytes(raw: string, label: string): Hex | { error: string } {
  let s = raw.trim();
  if (!s) return "0x" as Hex;
  if (!s.startsWith("0x")) s = `0x${s}`;
  if (!isHex(s)) return { error: `${label}: invalid hex` };
  return s as Hex;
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
    if (s.includes(".") && !s.includes("e")) {
      return parseUnits(s, 18);
    }
    if (s.startsWith("0x")) return BigInt(s);
    return BigInt(s);
  } catch {
    return { error: `${label}: bad number` };
  }
}

function parseAddressList(raw: string): Address[] | { error: string } {
  const parts = raw
    .split(/[\s,]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return { error: "assets list required" };
  const out: Address[] = [];
  for (const p of parts) {
    if (!isAddress(p)) return { error: `bad asset address: ${p}` };
    out.push(getAddress(p));
  }
  return out;
}

function parseUintList(raw: string, n: number): bigint[] | { error: string } {
  const parts = raw
    .split(/[\s,]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length !== n) {
    return { error: `expected ${n} amounts, got ${parts.length}` };
  }
  const out: bigint[] = [];
  for (const p of parts) {
    const v = parseUint(p, "amount");
    if (typeof v === "object" && "error" in v) return v;
    out.push(v);
  }
  return out;
}

function isParseErr<T>(v: T | { error: string }): v is { error: string } {
  return typeof v === "object" && v !== null && "error" in v && !Array.isArray(v);
}

function vaultApproveIfErc20(assetIn: Address) {
  if (assetIn.toLowerCase() === PHUX_ETH_SENTINEL.toLowerCase()) {
    return { needsApprove: false as const };
  }
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [PHUX_VAULT, maxUint256],
  });
  return {
    needsApprove: true as const,
    approveTo: assetIn,
    approveData: approveData as Hex,
  };
}

/** Raw single swap — poolId + userData pasted from PHUX UI / tenderly trace. */
export function preparePhuxVaultSwapRaw(args: {
  poolId: string;
  kind: string;
  assetIn: string;
  assetOut: string;
  amount: string;
  userData: string;
  limit: string;
  deadline: string;
  sender: string;
  recipient: string;
  fromInternalBalance?: boolean;
  toInternalBalance?: boolean;
  /** Payable value when assetIn is ETH sentinel. */
  valueWei?: string;
}): ClearSignPlan | { error: string } {
  const poolId = parseBytes32(args.poolId, "poolId");
  if (typeof poolId === "object") return poolId;
  const kind = parseUint(args.kind || "0", "swap kind");
  if (typeof kind === "object") return kind;
  if (kind > 1n) return { error: "kind: 0=GIVEN_IN · 1=GIVEN_OUT" };
  const assetIn = parseAddr(args.assetIn, "assetIn");
  if (typeof assetIn === "object") return assetIn;
  const assetOut = parseAddr(args.assetOut, "assetOut");
  if (typeof assetOut === "object") return assetOut;
  const amount = parseUint(args.amount, "amount");
  if (typeof amount === "object") return amount;
  const userData = parseBytes(args.userData, "userData");
  if (typeof userData === "object") return userData;
  const limit = parseUint(args.limit, "limit");
  if (typeof limit === "object") return limit;
  const deadline = parseUint(args.deadline, "deadline");
  if (typeof deadline === "object") return deadline;
  const sender = parseAddr(args.sender, "sender");
  if (typeof sender === "object") return sender;
  const recipient = parseAddr(args.recipient, "recipient");
  if (typeof recipient === "object") return recipient;

  let value = 0n;
  if (args.valueWei?.trim()) {
    const v = parseUint(args.valueWei, "value");
    if (typeof v === "object") return v;
    value = v;
  } else if (
    kind === 0n &&
    assetIn.toLowerCase() === PHUX_ETH_SENTINEL.toLowerCase()
  ) {
    value = amount;
  }

  const data = encodeFunctionData({
    abi: vaultSwapAbi,
    functionName: "swap",
    args: [
      {
        poolId,
        kind: Number(kind),
        assetIn,
        assetOut,
        amount,
        userData,
      },
      {
        sender,
        fromInternalBalance: !!args.fromInternalBalance,
        recipient,
        toInternalBalance: !!args.toInternalBalance,
      },
      limit,
      deadline,
    ],
  });

  const appr = vaultApproveIfErc20(assetIn);
  const needApprove =
    appr.needsApprove && kind === 0n && !args.fromInternalBalance;

  return preparedToPlan(
    "dex.phux.swapRaw",
    "PHUX Vault · swap (raw)",
    {
      to: PHUX_VAULT,
      data: data as Hex,
      value,
      ...(needApprove
        ? {
            needsApprove: true,
            approveTo: appr.approveTo,
            approveData: appr.approveData,
          }
        : {}),
    },
    `swap · pool ${poolId.slice(0, 10)}…`,
    "Approve token for Vault",
  );
}

/** Raw join — assets/maxAmounts/userData pasted; approves ERC20 assets when not internal. */
export function preparePhuxVaultJoinRaw(args: {
  poolId: string;
  sender: string;
  recipient: string;
  assets: string;
  maxAmountsIn: string;
  userData: string;
  fromInternalBalance?: boolean;
  valueWei?: string;
}): ClearSignPlan | { error: string } {
  const poolId = parseBytes32(args.poolId, "poolId");
  if (isParseErr(poolId)) return poolId;
  const sender = parseAddr(args.sender, "sender");
  if (isParseErr(sender)) return sender;
  const recipient = parseAddr(args.recipient, "recipient");
  if (isParseErr(recipient)) return recipient;
  const assets = parseAddressList(args.assets);
  if (isParseErr(assets)) return assets;
  const maxAmountsIn = parseUintList(args.maxAmountsIn, assets.length);
  if (isParseErr(maxAmountsIn)) return maxAmountsIn;
  const userData = parseBytes(args.userData, "userData");
  if (isParseErr(userData)) return userData;

  let value = 0n;
  if (args.valueWei?.trim()) {
    const v = parseUint(args.valueWei, "value");
    if (typeof v === "object") return v;
    value = v;
  }

  const data = encodeFunctionData({
    abi: vaultJoinAbi,
    functionName: "joinPool",
    args: [
      poolId,
      sender,
      recipient,
      {
        assets,
        maxAmountsIn,
        userData,
        fromInternalBalance: !!args.fromInternalBalance,
      },
    ],
  });

  const approveSteps: {
    label: string;
    to: Address;
    data: Hex;
  }[] = [];
  if (!args.fromInternalBalance) {
    for (let i = 0; i < assets.length; i++) {
      if (maxAmountsIn[i] <= 0n) continue;
      const a = assets[i]!;
      if (a.toLowerCase() === PHUX_ETH_SENTINEL.toLowerCase()) continue;
      approveSteps.push({
        label: `Approve ${a.slice(0, 8)}… for Vault`,
        to: a,
        data: encodeFunctionData({
          abi: erc20Abi,
          functionName: "approve",
          args: [PHUX_VAULT, maxUint256],
        }) as Hex,
      });
    }
  }

  return preparedToPlan(
    "dex.phux.joinRaw",
    "PHUX Vault · join (raw paste)",
    {
      to: PHUX_VAULT,
      data: data as Hex,
      value,
      ...(approveSteps.length ? { approveSteps } : {}),
    },
    joinPoolSignLine(poolId, assets, maxAmountsIn),
    "Approve for Vault",
  );
}

/** Guided join — poolId from routeFinder, userData/assets from scan sample. */
export function preparePhuxVaultJoinGuided(args: {
  poolId: Hex;
  sender: Address;
  recipient: Address;
  assets: Address[];
  maxAmountsIn: bigint[];
  userData: Hex;
  fromInternalBalance?: boolean;
  valueWei?: string;
}): ClearSignPlan | { error: string } {
  const plan = preparePhuxVaultJoinRaw({
    poolId: args.poolId,
    sender: args.sender,
    recipient: args.recipient,
    assets: args.assets.join(","),
    maxAmountsIn: args.maxAmountsIn.map(String).join(","),
    userData: args.userData,
    fromInternalBalance: args.fromInternalBalance,
    valueWei: args.valueWei,
  });
  if ("error" in plan) return plan;
  const face =
    plan.steps.find((s) => s.label.toLowerCase().includes("join"))?.label ??
    plan.steps[plan.steps.length - 1]?.label ??
    "join";
  return {
    ...plan,
    id: "dex.phux.join",
    title: `PHUX Vault · ${face}`,
  };
}

/** Guided swap — poolId from routeFinder, userData from pinned scan swap when available. */
export function preparePhuxVaultSwapGuided(args: {
  poolId: Hex;
  sender: Address;
  recipient: Address;
  assetIn: Address;
  assetOut: Address;
  amount: bigint;
  userData: Hex;
  limit?: bigint;
  deadline?: bigint;
  fromInternalBalance?: boolean;
  toInternalBalance?: boolean;
}): ClearSignPlan | { error: string } {
  const plan = preparePhuxVaultSwapRaw({
    poolId: args.poolId,
    kind: "0",
    assetIn: args.assetIn,
    assetOut: args.assetOut,
    amount: args.amount.toString(),
    userData: args.userData,
    limit: (args.limit ?? 0n).toString(),
    deadline: (args.deadline ?? BigInt(Math.floor(Date.now() / 1000) + 3600)).toString(),
    sender: args.sender,
    recipient: args.recipient,
    fromInternalBalance: args.fromInternalBalance,
    toInternalBalance: args.toInternalBalance,
  });
  if ("error" in plan) return plan;
  return { ...plan, id: "dex.phux.swap", title: "PHUX Vault · swap (guided)" };
}

export function preparePhuxVaultExitRaw(args: {
  poolId: string;
  sender: string;
  recipient: string;
  assets: string;
  minAmountsOut: string;
  userData: string;
  toInternalBalance?: boolean;
}): ClearSignPlan | { error: string } {
  const poolId = parseBytes32(args.poolId, "poolId");
  if (isParseErr(poolId)) return poolId;
  const sender = parseAddr(args.sender, "sender");
  if (isParseErr(sender)) return sender;
  const recipient = parseAddr(args.recipient, "recipient");
  if (isParseErr(recipient)) return recipient;
  const assets = parseAddressList(args.assets);
  if (isParseErr(assets)) return assets;
  const minAmountsOut = parseUintList(args.minAmountsOut, assets.length);
  if (isParseErr(minAmountsOut)) return minAmountsOut;
  const userData = parseBytes(args.userData, "userData");
  if (isParseErr(userData)) return userData;

  const data = encodeFunctionData({
    abi: vaultExitAbi,
    functionName: "exitPool",
    args: [
      poolId,
      sender,
      recipient,
      {
        assets,
        minAmountsOut,
        userData,
        toInternalBalance: !!args.toInternalBalance,
      },
    ],
  });

  return preparedToPlan(
    "dex.phux.exitRaw",
    "PHUX Vault · exit (not a join)",
    {
      to: PHUX_VAULT,
      data: data as Hex,
      value: 0n,
    },
    exitPoolSignLine(poolId, assets, minAmountsOut, userData),
  );
}