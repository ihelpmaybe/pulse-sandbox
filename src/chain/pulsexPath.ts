/**
 * PulseX path + amount helpers (no router calldata).
 */
import type { Address } from "viem";
import { PULSE_COINS, type CoinDef } from "../modules/coins";

/** PulseX v2 Router02 (PulseChain docs / app-linked). */
export const PULSEX_V2_ROUTER =
  "0x165C3410fC91EF562C50559f7d2289fEbed552d9" as const satisfies Address;

export const WPLS =
  "0xA1077a294dDE1B09bB078844df40758a5D0f9a27" as const satisfies Address;

/** Bridged eUSDC — Omni corridor hub. */
export const EUSDC =
  "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07" as const satisfies Address;

/**
 * Direct pairs with real depth that live flow prefers over a forced WPLS hop.
 * Keys = sorted lowercase addresses joined by `|`.
 * Source: 2026-11-28 bridge-stable smoke (eUSDC/HEX, eUSDC/PRVX, eUSDC/DAI, DAI/PRVX).
 */
const DIRECT_PAIR_KEYS = new Set(
  [
    [EUSDC, "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39"], // eUSDC/pHEX
    [EUSDC, "0xf6f8db0aba00007681f8faf16a0fda1c9b030b11"], // eUSDC/PRVX
    [EUSDC, "0xefD766cCb38EaF1dfd701853BFCe31359239F305"], // eUSDC/eDAI
    [
      "0xefD766cCb38EaF1dfd701853BFCe31359239F305",
      "0xf6f8db0aba00007681f8faf16a0fda1c9b030b11",
    ], // eDAI/PRVX
  ].map(([a, b]) => pairKey(a, b)),
);

function pairKey(a: string, b: string): string {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  return x < y ? `${x}|${y}` : `${y}|${x}`;
}

export function hasDirectPair(tokenA: Address, tokenB: Address): boolean {
  return DIRECT_PAIR_KEYS.has(pairKey(tokenA, tokenB));
}

export function tradeableCoins(): CoinDef[] {
  /* PRVX is a live desk corridor (eUSDC↔PRVX); keep it tradeable. */
  return PULSE_COINS;
}

export function isNative(coin: CoinDef): boolean {
  return coin.id === "pls" || coin.address === "0x0000000000000000000000000000000000000000";
}

export function pathToken(coin: CoinDef): Address {
  return (isNative(coin) ? WPLS : coin.address) as Address;
}

export function buildPath(tokenIn: CoinDef, tokenOut: CoinDef): Address[] {
  const a = pathToken(tokenIn);
  const b = pathToken(tokenOut);
  if (a.toLowerCase() === b.toLowerCase()) {
    throw new Error("same token");
  }
  if (a.toLowerCase() === WPLS.toLowerCase() || b.toLowerCase() === WPLS.toLowerCase()) {
    return [a, b];
  }
  /* Prefer observed deep direct pools (eUSDC hub) over default WPLS hop. */
  if (hasDirectPair(a, b)) {
    return [a, b];
  }
  return [a, WPLS, b];
}

export function parseAmount(human: string, decimals: number): bigint | null {
  const t = human.trim();
  if (!t || !/^\d+(\.\d+)?$/.test(t)) return null;
  const [w, f = ""] = t.split(".");
  const frac = (f + "0".repeat(decimals)).slice(0, decimals);
  try {
    return BigInt(w) * 10n ** BigInt(decimals) + BigInt(frac || "0");
  } catch {
    return null;
  }
}

export function formatUnits(amount: bigint, decimals: number, digits = 6): string {
  if (decimals <= 0) return amount.toString();
  const neg = amount < 0n;
  const abs = neg ? -amount : amount;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const frac = abs % base;
  const fracStr = frac.toString().padStart(decimals, "0").slice(0, digits).replace(/0+$/, "");
  const body = fracStr ? `${whole}.${fracStr}` : whole.toString();
  return neg && (whole > 0n || fracStr !== "") ? `-${body}` : body;
}
