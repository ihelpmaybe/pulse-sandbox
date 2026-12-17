/**
 * Continuation of the testnet market: pull half the pool, trade a taxed coin,
 * exact-out the clean pool, mint one badge, then revoke approvals.
 * Same PulseX v2 router. Not a new AMM.
 */
import { parseEther } from "viem";
import {
  TAX_BUY,
  TAX_LIQ,
  TAX_SELL,
  WPLS_LIQ,
  WRAP_PLS,
  min90,
  parseNonNegativeBigInt,
  type LoopBag,
  type LoopSaved,
  type LoopStep,
} from "./testLoopTypes";

export {
  BADGE_ID,
  EMPTY_LOOP,
  EXACT_SAND,
  TAX_BUY,
  TAX_LIQ,
  TAX_SELL,
  TAX_SUPPLY,
  TEST_LOOP_STORE,
  WPLS_LIQ,
  WRAP_PLS,
  type LoopBag,
  type LoopSaved,
  type LoopStep,
} from "./testLoopTypes";
export {
  planAddTax,
  planApproveLp,
  planApproveTaxFor,
  planApproveTaxSell,
  planApproveWpls,
  planBurn,
  planBuyTax,
  planDeployBadge,
  planDeployTax,
  planExact,
  planMint,
  planRemove,
  planRevoke,
  planSellTax,
  planTransferBadge,
  planWrap,
} from "./testLoopPlans";
export { exactValue, readLoop, supportingMin } from "./testLoopRead";

export function pullAmount(bag: LoopBag, saved: LoopSaved): bigint {
  const parsed = parseNonNegativeBigInt(saved.lpStart);
  const start = parsed != null && parsed > 0n ? parsed : bag.lp;
  const half = start / 2n;
  if (half <= 0n || bag.lp < half) return bag.lp;
  return half;
}

export function nextLoopStep(bag: LoopBag, saved: LoopSaved): LoopStep {
  const start = parseNonNegativeBigInt(saved.lpStart);
  if (start == null || start <= 0n) return "wait";
  const stillIn = bag.lp > (start * 60n) / 100n;
  if (stillIn) {
    const half = pullAmount(bag, saved);
    if (half <= 0n) return "wait";
    if (bag.lpAllowance < half) return "approve-lp";
    return "remove";
  }
  if (!saved.tax || !bag.taxCode) return "deploy-tax";
  if (bag.taxInPair === 0n) {
    if (bag.wpls < WPLS_LIQ) return "wrap";
    if (bag.taxAllowance < TAX_LIQ) return "approve-tax";
    if (bag.wplsAllowance < WPLS_LIQ) return "approve-wpls";
    return "add-tax";
  }
  if (!saved.bought) return "buy-tax";
  if (!saved.sold) {
    if (bag.taxAllowance < TAX_SELL) return "approve-tax-sell";
    return "sell-tax";
  }
  if (!saved.exact) return "exact-sand";
  if (!saved.badge || !bag.badgeCode) return "deploy-badge";
  if (bag.minted === 0n) return "mint";
  if (!saved.sent) return "transfer-badge";
  if (bag.badgeBal > 0n) return "burn";
  if (bag.sandAllowance > 0n) return "revoke-sand";
  if (bag.taxAllowance > 0n) return "revoke-tax";
  if (bag.wplsAllowance > 0n) return "revoke-wpls";
  if (bag.lpAllowance > 0n) return "revoke-lp";
  return "shipped";
}

/** True when every router approval from the long loop is zero (shipped bar). */
export function loopRevokesClear(bag: LoopBag): boolean {
  return (
    bag.sandAllowance === 0n &&
    bag.taxAllowance === 0n &&
    bag.wplsAllowance === 0n &&
    bag.lpAllowance === 0n
  );
}

export function loopLabel(step: LoopStep): string {
  switch (step) {
    case "wait":
      return "Reading wallet…";
    case "approve-lp":
      return "Approve the pool receipt";
    case "remove":
      return "Pull half the pool";
    case "deploy-tax":
      return "Deploy tax coin";
    case "wrap":
      return "Wrap 0.25 PLS";
    case "approve-tax":
      return "Approve tax coin";
    case "approve-wpls":
      return "Approve wrapped PLS";
    case "add-tax":
      return "Open the tax pool";
    case "buy-tax":
      return "Buy the taxed coin";
    case "approve-tax-sell":
      return "Approve the tax sell";
    case "sell-tax":
      return "Sell the taxed coin";
    case "exact-sand":
      return "Buy exact SAND";
    case "deploy-badge":
      return "Deploy the badge";
    case "mint":
      return "Mint the badge";
    case "transfer-badge":
      return "Send the badge";
    case "burn":
      return "Burn the badge";
    case "revoke-sand":
      return "Revoke SAND";
    case "revoke-tax":
      return "Revoke tax coin";
    case "revoke-wpls":
      return "Revoke wrapped PLS";
    case "revoke-lp":
      return "Revoke the receipt";
    default:
      return "Loop shipped";
  }
}

/** Native PLS this step still has to attach. */
export function loopValue(step: LoopStep, exactIn: bigint | null): bigint {
  if (step === "wrap") return WRAP_PLS;
  if (step === "buy-tax") return TAX_BUY;
  if (step === "exact-sand") return exactIn ?? parseEther("0.02");
  return 0n;
}

export function removalMins(bag: LoopBag, liquidity: bigint): { sandMin: bigint; plsMin: bigint } {
  if (bag.lpSupply <= 0n || liquidity <= 0n) return { sandMin: 0n, plsMin: 0n };
  const sandOut = (liquidity * bag.sandReserve) / bag.lpSupply;
  const plsOut = (liquidity * bag.wplsReserve) / bag.lpSupply;
  return { sandMin: min90(sandOut), plsMin: min90(plsOut) };
}
