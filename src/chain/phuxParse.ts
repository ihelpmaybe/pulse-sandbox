/**
 * PHUX Vault — input validation, clear-sign labels, and ERC-20 approval helpers.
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
import { PHUX_ETH_SENTINEL, PHUX_VAULT } from "./phuxAddresses";

const EUSDC =
  "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07" as const satisfies Address;

export function tokenSignTag(asset: Address, amount: bigint): string {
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

/**
 * Decode BPT amount from standard Balancer V2 WeightedPool exit userData:
 * - kind 0: EXACT_BPT_IN_FOR_ONE_TOKEN_OUT(uint256 kind, uint256 bptAmountIn, uint256 exitTokenIndex)
 * - kind 1: EXACT_BPT_IN_FOR_TOKENS_OUT(uint256 kind, uint256 bptAmountIn)
 * - kind 2: BPT_IN_FOR_EXACT_TOKENS_OUT(uint256 kind, uint256[] amountsOut, uint256 maxBPTAmountIn)
 */
export function bptInFromUserData(userData: Hex): string | null {
  if (!userData || userData.length < 2 + 128) return null;
  try {
    const [kind, second] = decodeAbiParameters(
      [{ type: "uint256" }, { type: "uint256" }],
      userData,
    );
    if (kind === 0n || kind === 1n) {
      return `${formatUnits(second, 18)} BPT`;
    }
    if (kind === 2n) {
      const [, , maxBptIn] = decodeAbiParameters(
        [{ type: "uint256" }, { type: "uint256[]" }, { type: "uint256" }],
        userData,
      );
      return `${formatUnits(maxBptIn, 18)} BPT`;
    }
    return null;
  } catch {
    return null;
  }
}

export function exitPoolSignLine(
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

export function joinPoolSignLine(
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

function normalizeHexPrefix(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  if (s.startsWith("0x") || s.startsWith("0X")) return `0x${s.slice(2)}`;
  return `0x${s}`;
}

export function parseBytes32(raw: string, label: string): Hex | { error: string } {
  const s = normalizeHexPrefix(raw);
  if (!s) return { error: `${label} required` };
  if (!isHex(s)) return { error: `${label}: invalid hex` };
  if (s.length !== 66) return { error: `${label}: must be 32 bytes (0x + 64 hex)` };
  return s as Hex;
}

export function parseBytes(raw: string, label: string): Hex | { error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return "0x" as Hex;
  const s = normalizeHexPrefix(trimmed);
  if (!isHex(s)) return { error: `${label}: invalid hex` };
  if ((s.length - 2) % 2 !== 0) {
    return { error: `${label}: must be whole bytes (even hex length)` };
  }
  return s as Hex;
}

export function parseAddr(raw: string, label: string): Address | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  if (!isAddress(s)) return { error: `${label}: bad address` };
  return getAddress(s);
}

export function parseUint(raw: string, label: string): bigint | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  try {
    const v =
      s.includes(".") && !/[eE]/.test(s)
        ? parseUnits(s, 18)
        : BigInt(s);
    if (v < 0n) return { error: `${label}: must be non-negative` };
    if (v > maxUint256) return { error: `${label}: exceeds uint256` };
    return v;
  } catch {
    return { error: `${label}: bad number` };
  }
}

export function parseAddressList(raw: string): Address[] | { error: string } {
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

export function parseUintList(raw: string, n: number): bigint[] | { error: string } {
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
    if (isParseErr(v)) return v;
    out.push(v);
  }
  return out;
}

export function isParseErr<T>(v: T | { error: string }): v is { error: string } {
  return typeof v === "object" && v !== null && "error" in v && !Array.isArray(v);
}

export function vaultApproveIfErc20(assetIn: Address) {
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
