/**
 * Batch revoke ERC-20 allowances — ClearSign Action Kit.
 */
import { encodeFunctionData, erc20Abi, formatUnits, maxUint256 } from "viem";
import type { ClearSignPlan } from "../../lab/clearSignFlow";
import type { AllowanceRow } from "../walletApprovals";

export function prepareBatchRevokePlan(
  rows: AllowanceRow[],
  chainId?: number,
): ClearSignPlan | { error: string } {
  if (!rows.length) return { error: "pick at least one allowance" };
  const steps = rows.map((r) => {
    const data = encodeFunctionData({
      abi: erc20Abi,
      functionName: "approve",
      args: [r.spender, 0n],
    });
    return {
      label: `Revoke ${r.spenderLabel} allowance · last scanned ${r.allowance === maxUint256 ? "unlimited" : formatUnits(r.allowance, r.decimals)} ${r.symbol} → 0`,
      to: r.token,
      data,
      value: 0n,
    };
  });
  return {
    id: "wallet.batchRevoke",
    title: `Revoke ${rows.length} allowance${rows.length === 1 ? "" : "s"}`,
    steps,
    ...(chainId != null ? { broadcastChainId: chainId } : {}),
  };
}
