/**
 * HEX stakeGoodAccounting for any staker — ClearSign Action Kit.
 */
import type { Address } from "viem";
import { isAddress } from "viem";
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import { prepareStakeGoodAccounting } from "../hexStakeTx";

const UINT40_MAX = 0xffff_ffff_ff;

function parseGoodAccountingArgs(args: {
  staker: string;
  stakeIndex: number;
  stakeId: number;
}): { staker: Address; stakeIndex: number; stakeId: number } | { error: string } {
  const staker = args.staker.trim();
  if (!isAddress(staker)) return { error: "bad staker address" };
  if (!Number.isInteger(args.stakeIndex) || args.stakeIndex < 0) {
    return { error: "bad stake index" };
  }
  if (
    !Number.isInteger(args.stakeId) ||
    args.stakeId < 0 ||
    args.stakeId > UINT40_MAX
  ) {
    return { error: "bad stake id (uint40)" };
  }
  return {
    staker: staker as Address,
    stakeIndex: args.stakeIndex,
    stakeId: args.stakeId,
  };
}

function toGoodAccountingPlan(
  id: string,
  title: string,
  staker: Address,
  stakeIndex: number,
  stakeId: number,
): ClearSignPlan {
  const tx = prepareStakeGoodAccounting(staker, stakeIndex, stakeId);
  return {
    id,
    title,
    steps: [
      {
        label: tx.label,
        to: tx.to,
        data: tx.data,
        value: tx.value,
      },
    ],
  };
}

/** goodAccounting on your own mature stake (staker = desk address). */
export function prepareHexGoodAccountingOwnPlan(args: {
  staker: Address;
  stakeIndex: number;
  stakeId: number;
}): ClearSignPlan | { error: string } {
  const parsed = parseGoodAccountingArgs({
    staker: args.staker,
    stakeIndex: args.stakeIndex,
    stakeId: args.stakeId,
  });
  if ("error" in parsed) return parsed;
  return toGoodAccountingPlan(
    "hex.goodAccounting",
    `HEX goodAccounting · stake #${parsed.stakeIndex}`,
    parsed.staker,
    parsed.stakeIndex,
    parsed.stakeId,
  );
}

/** goodAccounting for any staker address (rewards stay with staker). */
export function prepareHexGoodAccountingPlan(args: {
  staker: string;
  stakeIndex: number;
  stakeId: number;
}): ClearSignPlan | { error: string } {
  const parsed = parseGoodAccountingArgs(args);
  if ("error" in parsed) return parsed;
  return toGoodAccountingPlan(
    "hex.goodAccounting.other",
    `HEX goodAccounting · ${parsed.staker.slice(0, 8)}…`,
    parsed.staker,
    parsed.stakeIndex,
    parsed.stakeId,
  );
}