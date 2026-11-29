/**
 * Vouch PLS → vPLS — ClearSign Action Kit.
 */
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import {
  prepareVouchDeposit,
  prepareVouchUnstake,
  prepareVouchWithdraw,
} from "../vouch";
import { preparedToPlan } from "./preparedToPlan";

export function prepareVouchDepositPlan(
  amountPls: string,
): ClearSignPlan | { error: string } {
  const prepared = prepareVouchDeposit(amountPls);
  if ("error" in prepared) return prepared;
  return {
    id: "stake.vouch",
    title: "Vouch · stake PLS → vPLS",
    steps: [
      {
        label: `deposit() · ${amountPls.trim()} PLS`,
        to: prepared.to,
        data: prepared.data,
        value: prepared.value,
      },
    ],
  };
}

export function prepareVouchUnstakePlan(
  amountVpls: string,
): ClearSignPlan | { error: string } {
  const prepared = prepareVouchUnstake(amountVpls);
  if ("error" in prepared) return prepared;
  return preparedToPlan(
    "stake.vouch.unstake",
    "Vouch · unstake vPLS",
    {
      to: prepared.to,
      data: prepared.data,
      value: prepared.value,
      needsApprove: true,
      approveTo: prepared.approveTo,
      approveData: prepared.approveData,
    },
    `unstake · ${amountVpls.trim()} vPLS`,
    "Approve vPLS for NetworkWithdraw",
  );
}

export function prepareVouchWithdrawPlan(
  indices: number[],
): ClearSignPlan | { error: string } {
  const prepared = prepareVouchWithdraw(indices);
  if ("error" in prepared) return prepared;
  return {
    id: "stake.vouch.claim",
    title: "Vouch · claim unstaked PLS",
    steps: [
      {
        label: `withdraw · indices ${prepared.indices.join(", ")}`,
        to: prepared.to,
        data: prepared.data,
        value: prepared.value,
      },
    ],
  };
}