/**
 * Shared constants, ABIs, and types for the extended testnet verification loop.
 */
import { parseAbi, parseEther, type Address } from "viem";

export const TAX_SUPPLY = parseEther("1000000");
export const TAX_LIQ = parseEther("50000");
export const WPLS_LIQ = parseEther("0.2");
export const WRAP_PLS = parseEther("0.25");
export const TAX_BUY = parseEther("0.05");
export const TAX_SELL = parseEther("1000");
export const EXACT_SAND = parseEther("100");
/** Padded exact-out above this is a bad quote. Do not attach it. */
export const EXACT_VALUE_CAP = parseEther("0.05");
export const BADGE_ID = 0n;

export const routerAbi = parseAbi([
  "function addLiquidity(address tokenA, address tokenB, uint256 amountADesired, uint256 amountBDesired, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline)",
  "function removeLiquidityETH(address token, uint256 liquidity, uint256 amountTokenMin, uint256 amountETHMin, address to, uint256 deadline)",
  "function swapExactETHForTokensSupportingFeeOnTransferTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable",
  "function swapExactTokensForETHSupportingFeeOnTransferTokens(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline)",
  "function swapETHForExactTokens(uint256 amountOut, address[] path, address to, uint256 deadline) payable",
  "function getAmountsIn(uint256 amountOut, address[] path) view returns (uint256[] amounts)",
]);

export const reservesAbi = parseAbi([
  "function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
]);

export const wplsAbi = parseAbi(["function deposit() payable"]);

export const badgeAbi = parseAbi([
  "function mint() returns (uint256)",
  "function transfer(address to, uint256 id)",
  "function burn(uint256 id)",
  "function ownerOf(uint256 id) view returns (address)",
  "function minted() view returns (uint256)",
  "function balanceOf(address owner) view returns (uint256)",
]);

export type LoopStep =
  | "wait"
  | "approve-lp"
  | "remove"
  | "deploy-tax"
  | "wrap"
  | "approve-tax"
  | "approve-wpls"
  | "add-tax"
  | "buy-tax"
  | "approve-tax-sell"
  | "sell-tax"
  | "exact-sand"
  | "deploy-badge"
  | "mint"
  | "transfer-badge"
  | "burn"
  | "revoke-sand"
  | "revoke-tax"
  | "revoke-wpls"
  | "revoke-lp"
  | "shipped";

export type LoopSaved = {
  lpStart: string | null;
  tax: string | null;
  badge: string | null;
  bought: boolean;
  sold: boolean;
  exact: boolean;
  sent: boolean;
  /** Set when revoke-sand/tax/wpls/lp finished and the panel shows Loop finished. */
  complete?: boolean;
};

/** Browser record of the long testnet loop. Keyed by owner address. */
export const TEST_LOOP_STORE = "pulse-sandbox.testLoop.v1";

export const EMPTY_LOOP: LoopSaved = {
  lpStart: null,
  tax: null,
  badge: null,
  bought: false,
  sold: false,
  exact: false,
  sent: false,
};

export type LoopBag = {
  pls: bigint;
  pair: Address | null;
  lp: bigint;
  lpSupply: bigint;
  lpAllowance: bigint;
  sandReserve: bigint;
  wplsReserve: bigint;
  sandBal: bigint;
  sandAllowance: bigint;
  wpls: bigint;
  wplsAllowance: bigint;
  taxCode: boolean;
  taxBal: bigint;
  taxAllowance: bigint;
  taxInPair: bigint;
  badgeCode: boolean;
  minted: bigint;
  badgeBal: bigint;
};

export function deadline(): bigint {
  return BigInt(Math.floor(Date.now() / 1000) + 20 * 60);
}

export function min90(amount: bigint): bigint {
  return (amount * 90n) / 100n;
}

/** Parse a stored non-negative integer string safely without throwing. */
export function parseNonNegativeBigInt(raw: string | null | undefined): bigint | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const value = BigInt(trimmed);
    return value >= 0n ? value : null;
  } catch {
    return null;
  }
}
