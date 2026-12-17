/**
 * ProveX v4 EscrowV2 + OrchestratorV2 on Pulse (369).
 * ABIs: @provex/abis@2.2.0 — contracts still unverified on Blockscout.
 */
import { V4EscrowAbi as EscrowAbi, V4OrchestratorAbi as OrchestratorAbi } from "@provex/abis";
import {
  encodeFunctionData,
  erc20Abi,
  getAddress,
  isAddress,
  isHex,
  maxUint256,
  zeroAddress,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { PROVEX_PULSE_USDC } from "../modules/provex";
import { preparedToPlan } from "./actions/preparedToPlan";
import { PROVEX_ORCHESTRATOR } from "./provexFees";

export const PROVEX_ABI_PIN =
  "@provex/abis@2.2.0 · v4 EscrowV2/OrchestratorV2 (npm; scan unverified 2026-11-28)";

export const PROVEX_ESCROW_V2 =
  "0xD48184389e7FE8EFb4f16AE62d8eFad9145099e3" as const satisfies Address;

export const PROVEX_ESCROW_TRADER_WRITES = [
  "createDeposit",
  "addFunds",
  "withdrawDeposit",
] as const;

export const PROVEX_ORCHESTRATOR_TRADER_WRITES = [
  "releaseFundsToPayer",
  "cancelIntent",
  "fulfillIntent",
  "signalIntent",
] as const;

export const PROVEX_ESCROW_BLOCKER =
  "Blockscout unverified — ABI pinned from npm @provex/abis (not invented). Use app for complex create; raw paste still ok.";

/** No `dispute` selector in pinned ABI — cancelIntent is the on-chain unwind path. */
export const PROVEX_DISPUTE_NOTE =
  "No dispute() in @provex/abis v4 — desk maps dispute → cancelIntent(bytes32).";

export function provexEscrowWriteSummary(): string {
  return PROVEX_ESCROW_TRADER_WRITES.join(", ");
}

export function provexOrchestratorWriteSummary(): string {
  return PROVEX_ORCHESTRATOR_TRADER_WRITES.join(", ");
}

function parseBytes32(raw: string, label: string): Hex | { error: string } {
  let s = raw.trim();
  if (!s) return { error: `${label} required` };
  if (!s.startsWith("0x")) s = `0x${s}`;
  if (!isHex(s)) return { error: `${label}: invalid hex` };
  if (s.length !== 66) return { error: `${label}: must be 32 bytes (0x + 64 hex)` };
  return s as Hex;
}

function parseBytes(raw: string, label: string): Hex | { error: string } {
  let s = raw.trim();
  if (!s) return "0x" as Hex;
  if (!s.startsWith("0x")) s = `0x${s}`;
  if (!isHex(s) || s.length % 2 !== 0) return { error: `${label}: invalid hex` };
  return s as Hex;
}

function parseAddr(raw: string, label: string): Address | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  if (!isAddress(s)) return { error: `${label}: bad address` };
  return getAddress(s);
}

function parseUint(raw: string, label: string): bigint | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `${label} required` };
  try {
    const v = BigInt(s);
    if (v < 0n || v > maxUint256) return { error: `${label}: must fit uint256` };
    return v;
  } catch {
    return { error: `${label}: bad number` };
  }
}

function parseBool(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  return s === "true" || s === "1";
}

function erc20ApproveStep(token: Address, spender: Address, label: string) {
  return {
    label,
    to: token,
    data: encodeFunctionData({
      abi: erc20Abi,
      functionName: "approve",
      args: [spender, maxUint256],
    }) as Hex,
  };
}

/** Single payment-method createDeposit — paste gating bytes from ProveX UI when non-empty. */
export function prepareProveXCreateDeposit(args: {
  token?: string;
  amount: string;
  minIntentAmount: string;
  maxIntentAmount: string;
  paymentMethod: string;
  intentGatingService: string;
  payeeDetails: string;
  gatingData?: string;
  currencyCode: string;
  minConversionRate: string;
  retainOnEmpty?: string;
  delegate?: string;
  intentGuardian?: string;
}): ClearSignPlan | { error: string } {
  const token = args.token?.trim()
    ? parseAddr(args.token, "token")
    : (PROVEX_PULSE_USDC as Address);
  if (typeof token === "object") return token;
  const amount = parseUint(args.amount, "amount");
  if (typeof amount === "object") return amount;
  const min = parseUint(args.minIntentAmount, "minIntentAmount");
  if (typeof min === "object") return min;
  const max = parseUint(args.maxIntentAmount, "maxIntentAmount");
  if (typeof max === "object") return max;
  const paymentMethod = parseBytes32(args.paymentMethod, "paymentMethod");
  if (typeof paymentMethod === "object") return paymentMethod;
  const intentGatingService = parseAddr(
    args.intentGatingService,
    "intentGatingService",
  );
  if (typeof intentGatingService === "object") return intentGatingService;
  const payeeDetails = parseBytes32(args.payeeDetails, "payeeDetails");
  if (typeof payeeDetails === "object") return payeeDetails;
  const gatingData = parseBytes(args.gatingData ?? "0x", "gatingData");
  if (typeof gatingData === "object") return gatingData;
  const currencyCode = parseBytes32(args.currencyCode, "currencyCode");
  if (typeof currencyCode === "object") return currencyCode;
  const minConversionRate = parseUint(args.minConversionRate, "minConversionRate");
  if (typeof minConversionRate === "object") return minConversionRate;

  const delegate = args.delegate?.trim()
    ? parseAddr(args.delegate, "delegate")
    : zeroAddress;
  if (typeof delegate === "object") return delegate;
  const intentGuardian = args.intentGuardian?.trim()
    ? parseAddr(args.intentGuardian, "intentGuardian")
    : zeroAddress;
  if (typeof intentGuardian === "object") return intentGuardian;

  const data = encodeFunctionData({
    abi: EscrowAbi,
    functionName: "createDeposit",
    args: [
      {
        token,
        amount,
        intentAmountRange: { min, max },
        paymentMethods: [paymentMethod],
        paymentMethodData: [
          {
            intentGatingService,
            payeeDetails,
            data: gatingData,
          },
        ],
        currencies: [
          [
            {
              code: currencyCode,
              minConversionRate,
              oracleRateConfig: {
                adapter: zeroAddress,
                adapterConfig: "0x" as Hex,
                spreadBps: 0,
                maxStaleness: 0,
              },
            },
          ],
        ],
        delegate,
        intentGuardian,
        retainOnEmpty: parseBool(args.retainOnEmpty ?? "false"),
      },
    ],
  });

  return preparedToPlan(
    "bridge.provex.escrow.create",
    "ProveX · createDeposit",
    {
      to: PROVEX_ESCROW_V2,
      data: data as Hex,
      value: 0n,
      needsApprove: true,
      approveTo: token,
      approveData: erc20ApproveStep(token, PROVEX_ESCROW_V2, "Approve").data,
    },
    "createDeposit (EscrowV2)",
    "Approve USDC for EscrowV2",
  );
}

export function prepareProveXAddFunds(args: {
  depositId: string;
  amount: string;
  token?: string;
}): ClearSignPlan | { error: string } {
  const depositId = parseUint(args.depositId, "depositId");
  if (typeof depositId === "object") return depositId;
  const amount = parseUint(args.amount, "amount");
  if (typeof amount === "object") return amount;
  const token = args.token?.trim()
    ? parseAddr(args.token, "token")
    : (PROVEX_PULSE_USDC as Address);
  if (typeof token === "object") return token;

  const data = encodeFunctionData({
    abi: EscrowAbi,
    functionName: "addFunds",
    args: [depositId, amount],
  });

  return preparedToPlan(
    "bridge.provex.escrow.fund",
    "ProveX · addFunds",
    {
      to: PROVEX_ESCROW_V2,
      data: data as Hex,
      value: 0n,
      needsApprove: true,
      approveTo: token,
      approveData: erc20ApproveStep(token, PROVEX_ESCROW_V2, "Approve").data,
    },
    `addFunds · deposit ${depositId}`,
    "Approve USDC for EscrowV2",
  );
}

export function prepareProveXReleaseFunds(args: {
  intentHash: string;
}): ClearSignPlan | { error: string } {
  const intentHash = parseBytes32(args.intentHash, "intentHash");
  if (typeof intentHash === "object") return intentHash;

  const data = encodeFunctionData({
    abi: OrchestratorAbi,
    functionName: "releaseFundsToPayer",
    args: [intentHash],
  });

  return preparedToPlan(
    "bridge.provex.escrow.release",
    "ProveX · releaseFundsToPayer",
    { to: PROVEX_ORCHESTRATOR, data: data as Hex, value: 0n },
    `release · ${intentHash.slice(0, 12)}…`,
  );
}

/** Dispute lane — protocol exposes cancelIntent, not dispute(). */
export function prepareProveXCancelIntent(args: {
  intentHash: string;
}): ClearSignPlan | { error: string } {
  const intentHash = parseBytes32(args.intentHash, "intentHash");
  if (typeof intentHash === "object") return intentHash;

  const data = encodeFunctionData({
    abi: OrchestratorAbi,
    functionName: "cancelIntent",
    args: [intentHash],
  });

  return preparedToPlan(
    "bridge.provex.escrow.cancel",
    "ProveX · cancelIntent",
    { to: PROVEX_ORCHESTRATOR, data: data as Hex, value: 0n },
    `cancelIntent · ${intentHash.slice(0, 12)}…`,
  );
}

/** Raw paste — target orchestrator or escrow from app flow. */
export function prepareProveXEscrowRaw(args: {
  target: "orchestrator" | "escrow" | "custom";
  customTo?: string;
  calldata: string;
  valueWei?: string;
  note?: string;
}): ClearSignPlan | { error: string } {
  let to: Address;
  if (args.target === "orchestrator") {
    to = PROVEX_ORCHESTRATOR;
  } else if (args.target === "escrow") {
    to = PROVEX_ESCROW_V2;
  } else {
    if (!args.customTo?.trim() || !isAddress(args.customTo)) {
      return { error: "custom target address" };
    }
    to = getAddress(args.customTo);
  }

  let data = args.calldata.trim();
  if (!data.startsWith("0x")) data = `0x${data}`;
  if (!isHex(data) || data.length % 2 !== 0) return { error: "calldata hex required" };

  let value = 0n;
  if (args.valueWei?.trim()) {
    try {
      value = BigInt(args.valueWei.trim());
    } catch {
      return { error: "value wei" };
    }
    if (value < 0n || value > maxUint256) return { error: "value wei" };
  }

  const title =
    args.target === "custom"
      ? "ProveX · raw calldata"
      : `ProveX · raw · ${args.target}`;

  return preparedToPlan(
    "bridge.provex.escrow.raw",
    title,
    { to, data: data as Hex, value },
    args.note?.trim() || "ProveX contract call (pinned ABI kit + paste)",
  );
}