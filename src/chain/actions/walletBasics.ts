/**
 * Wallet basics — send PLS / ERC-20, approve, revoke.
 * First actions on the Clear-Sign Action Kit.
 */
import {
  encodeFunctionData,
  erc20Abi,
  getAddress,
  isAddress,
  maxUint256,
  parseEther,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan, ClearSignStep } from "../../lab/clearSignFlow";

const ZERO = "0x0000000000000000000000000000000000000000" as Address;

export function parseDeskAddress(raw: string): Address | null {
  const s = raw.trim();
  if (!isAddress(s, { strict: false })) return null;
  try {
    return getAddress(s);
  } catch {
    return null;
  }
}

export function prepareSendPls(args: {
  to: Address;
  amountPls: string;
}): ClearSignPlan | { error: string } {
  let value: bigint;
  try {
    value = parseEther(args.amountPls.trim());
  } catch {
    return { error: "bad PLS amount" };
  }
  if (value <= 0n) return { error: "amount must be > 0" };
  const step: ClearSignStep = {
    label: `Send ${args.amountPls.trim()} PLS`,
    to: args.to,
    data: "0x" as Hex,
    value,
    payTo: args.to,
  };
  return {
    id: "wallet.sendPls",
    title: "Send PLS",
    steps: [step],
  };
}

function tokenFace(symbol: string | undefined, token: Address): string {
  const s = (symbol || "").trim();
  if (s) return s;
  /** hours-018 — missing symbol shows short address, not blank */
  return `${token.slice(0, 6)}…${token.slice(-4)}`;
}

export function prepareSendErc20(args: {
  token: Address;
  tokenSymbol: string;
  decimals: number;
  to: Address;
  amount: string;
}): ClearSignPlan | { error: string } {
  const face = tokenFace(args.tokenSymbol, args.token);
  let amount: bigint;
  try {
    amount = parseUnits(args.amount.trim(), args.decimals);
  } catch {
    return { error: `bad ${face} amount` };
  }
  if (amount <= 0n) return { error: "amount must be > 0" };
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "transfer",
    args: [args.to, amount],
  });
  return {
    id: "wallet.sendErc20",
    title: `Send ${face}`,
    steps: [
      {
        label: `transfer ${args.amount.trim()} ${face}`,
        to: args.token,
        data,
        value: 0n,
        payTo: args.to,
      },
    ],
  };
}

export function prepareApproveErc20(args: {
  token: Address;
  tokenSymbol: string;
  decimals: number;
  spender: Address;
  amount: string;
  /** true = set allowance to 0 */
  revoke?: boolean;
}): ClearSignPlan | { error: string } {
  let amount: bigint;
  if (args.revoke) {
    amount = 0n;
  } else {
    try {
      amount = parseUnits(args.amount.trim(), args.decimals);
    } catch {
      return { error: `bad ${args.tokenSymbol} amount` };
    }
    if (amount <= 0n) return { error: "amount must be > 0 (or use revoke)" };
  }
  if (args.spender === ZERO) return { error: "bad spender" };
  if (amount > maxUint256) return { error: "Allowance exceeds the ERC-20 maximum" };
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [args.spender, amount],
  });
  const unlimited = amount === maxUint256;
  const amountFace = args.revoke
    ? "0"
    : unlimited
      ? "unlimited"
      : args.amount.trim();
  const spenderShort = `${args.spender.slice(0, 8)}…${args.spender.slice(-4)}`;
  return {
    id: args.revoke ? "wallet.revoke" : "wallet.approve",
    title: args.revoke
      ? `Revoke ${args.tokenSymbol}`
      : `Approve ${args.tokenSymbol}`,
    steps: [
      {
        label: args.revoke
          ? `approve ${args.tokenSymbol} → 0 · spender ${spenderShort}`
          : `approve ${amountFace} ${args.tokenSymbol} · spender ${spenderShort}`,
        to: args.token,
        data,
        value: 0n,
        /** hours-019 — spender visible on clear-sign as payTo */
        payTo: args.spender,
      },
    ],
  };
}
