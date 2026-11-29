/**
 * Bridge old Prepared* tx shapes onto ClearSignPlan (approve + call).
 */
import type { Address, Hex } from "viem";
import type { ClearSignPlan, ClearSignStep } from "../../lab/clearSignFlow";

export type ApproveStepLike = {
  label: string;
  to: Address;
  data: Hex;
};

export type PreparedLike = {
  to: Address;
  data: Hex;
  value: bigint;
  needsApprove?: boolean;
  approveTo?: Address;
  approveData?: Hex;
  /** When set, replaces single approveTo/approveData. */
  approveSteps?: ApproveStepLike[];
};

export function preparedToPlan(
  id: string,
  title: string,
  prepared: PreparedLike,
  callLabel: string,
  approveLabel = "Approve",
): ClearSignPlan {
  const steps: ClearSignStep[] = [];
  if (prepared.approveSteps?.length) {
    for (const a of prepared.approveSteps) {
      steps.push({ label: a.label, to: a.to, data: a.data, value: 0n });
    }
  } else if (prepared.needsApprove && prepared.approveTo && prepared.approveData) {
    steps.push({
      label: approveLabel,
      to: prepared.approveTo,
      data: prepared.approveData,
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
