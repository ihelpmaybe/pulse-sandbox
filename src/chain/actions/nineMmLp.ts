/**
 * 9mm V3 LP — ClearSignPlan builders (Action Kit).
 */
import type { Address } from "viem";
import type { ClearSignPlan, ClearSignStep } from "../../lab/clearSignFlow";
import type { CoinDef } from "../../modules/coins";
import {
  prepareCollectNineMmV3Lp,
  prepareDecreaseNineMmV3Lp,
  prepareIncreaseNineMmV3Lp,
  prepareMintNineMmV3Lp,
  type PreparedNineMmV3Lp,
} from "../nineMmLp";

function preparedToLpPlan(
  id: string,
  title: string,
  prepared: PreparedNineMmV3Lp,
  callLabel: string,
): ClearSignPlan {
  const steps: ClearSignStep[] = [];
  for (const a of prepared.approvals) {
    steps.push({
      label: `Approve ${a.symbol} for NPM`,
      to: a.token,
      data: a.data,
      value: 0n,
    });
  }
  steps.push({
    label: callLabel,
    to: prepared.to,
    data: prepared.data,
    value: prepared.value,
  });
  return { id, title, steps };
}

function wrapPrepare(
  id: string,
  title: string,
  callLabel: string,
  fn: () => PreparedNineMmV3Lp | { error: string },
): ClearSignPlan | { error: string } {
  const r = fn();
  if ("error" in r) return r;
  return preparedToLpPlan(id, title, r, callLabel);
}

export function prepareNineMmV3MintPlan(args: {
  tokenA: CoinDef;
  tokenB: CoinDef;
  amountA: bigint;
  amountB: bigint;
  fee: number;
  tickLower: number;
  tickUpper: number;
  recipient: Address;
  slippageBps: number;
}): ClearSignPlan | { error: string } {
  return wrapPrepare(
    "dex.9mm.v3.lp.mint",
    `9mm V3 mint · ${args.tokenA.symbol}/${args.tokenB.symbol}`,
    `mint · fee ${args.fee} · ticks ${args.tickLower}…${args.tickUpper}`,
    () => prepareMintNineMmV3Lp(args),
  );
}

export function prepareNineMmV3IncreasePlan(args: {
  tokenId: bigint;
  token0: CoinDef;
  token1: CoinDef;
  amount0Desired: bigint;
  amount1Desired: bigint;
  recipient: Address;
  slippageBps: number;
}): ClearSignPlan | { error: string } {
  return wrapPrepare(
    "dex.9mm.v3.lp.increase",
    `9mm V3 increase · #${args.tokenId.toString()}`,
    `increaseLiquidity · #${args.tokenId.toString()}`,
    () => prepareIncreaseNineMmV3Lp(args),
  );
}

export function prepareNineMmV3DecreasePlan(args: {
  tokenId: bigint;
  liquidity: bigint;
}): ClearSignPlan | { error: string } {
  return wrapPrepare(
    "dex.9mm.v3.lp.decrease",
    `9mm V3 decrease · #${args.tokenId.toString()}`,
    `decreaseLiquidity · #${args.tokenId.toString()}`,
    () => prepareDecreaseNineMmV3Lp(args),
  );
}

export function prepareNineMmV3CollectPlan(args: {
  tokenId: bigint;
  recipient: Address;
}): ClearSignPlan | { error: string } {
  return wrapPrepare(
    "dex.9mm.v3.lp.collect",
    `9mm V3 collect · #${args.tokenId.toString()}`,
    `collect · #${args.tokenId.toString()}`,
    () => prepareCollectNineMmV3Lp(args),
  );
}