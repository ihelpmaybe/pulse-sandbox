/**
 * PulseChain validator deposit contract — prepare-only clear-sign.
 * 0x3693693693693693693693693693693693693693 · 32M PLS per deposit.
 */
import {
  encodeFunctionData,
  isHex,
  parseEther,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";

export const VALIDATOR_DEPOSIT_CONTRACT =
  "0x3693693693693693693693693693693693693693" as const satisfies Address;

/** Standard validator stake size (PLS). */
export const VALIDATOR_DEPOSIT_PLS = parseEther("32000000");

const depositAbi = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "payable",
    inputs: [
      { name: "pubkey", type: "bytes" },
      { name: "withdrawal_credentials", type: "bytes" },
      { name: "signature", type: "bytes" },
      { name: "deposit_data_root", type: "bytes32" },
    ],
    outputs: [],
  },
] as const;

function parseBytesField(raw: string, label: string): Hex | { error: string } {
  let s = raw.trim();
  if (!s) return { error: `${label} required` };
  if (!s.startsWith("0x")) s = `0x${s}`;
  if (!isHex(s) || s.length % 2 !== 0) return { error: `${label}: invalid hex` };
  if (s.length < 4) return { error: `${label}: empty bytes` };
  return s as Hex;
}

function parseBytes32Field(raw: string): Hex | { error: string } {
  const b = parseBytesField(raw, "deposit_data_root");
  if (typeof b === "object") return b;
  if (b.length !== 66) {
    return { error: "deposit_data_root must be 32 bytes (0x + 64 hex chars)" };
  }
  return b;
}

export function prepareValidatorDeposit(args: {
  pubkey: string;
  withdrawalCredentials: string;
  signature: string;
  depositDataRoot: string;
  /** Override value (wei); default 32M PLS. */
  valuePls?: string;
}): ClearSignPlan | { error: string } {
  const pubkey = parseBytesField(args.pubkey, "pubkey");
  if (typeof pubkey === "object") return pubkey;
  const withdrawalCredentials = parseBytesField(
    args.withdrawalCredentials,
    "withdrawal_credentials",
  );
  if (typeof withdrawalCredentials === "object") return withdrawalCredentials;
  const signature = parseBytesField(args.signature, "signature");
  if (typeof signature === "object") return signature;
  const depositDataRoot = parseBytes32Field(args.depositDataRoot);
  if (typeof depositDataRoot === "object") return depositDataRoot;

  let value = VALIDATOR_DEPOSIT_PLS;
  if (args.valuePls?.trim()) {
    try {
      value = parseEther(args.valuePls.trim());
    } catch {
      return { error: "bad value PLS" };
    }
    if (value <= 0n) return { error: "value must be > 0" };
  }

  const data = encodeFunctionData({
    abi: depositAbi,
    functionName: "deposit",
    args: [pubkey, withdrawalCredentials, signature, depositDataRoot],
  });

  return {
    id: "validator.deposit",
    title: "Validator · 32M PLS deposit",
    steps: [
      {
        label: `deposit() · ${args.valuePls?.trim() || "32000000"} PLS`,
        to: VALIDATOR_DEPOSIT_CONTRACT,
        data: data as Hex,
        value,
      },
    ],
  };
}