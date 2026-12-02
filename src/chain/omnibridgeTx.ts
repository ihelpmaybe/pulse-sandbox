/**
 * OmniBridge token mediator — encode relayTokens (+ approve) and Foreign AMB claim.
 * Addresses from official bridge build / Cryptospecting T2 (2026-10).
 */
import {
  encodeFunctionData,
  erc20Abi,
  parseUnits,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";

/** Ethereum foreign token mediator (EternalStorageProxy → ForeignOmnibridge). */
export const OMNI_FOREIGN_TOKEN_MEDIATOR =
  "0x1715a3E4A142d8b698131108995174F37aEBA10D" as const satisfies Address;

/** PulseChain home token mediator. */
export const OMNI_HOME_TOKEN_MEDIATOR =
  "0x4fD0aaa7506f3d9cB8274bdB946Ec42A1b8751Ef" as const satisfies Address;

/** Ethereum PLS mediator (WPLS on ETH ↔ PLS). */
export const OMNI_FOREIGN_PLS_MEDIATOR =
  "0xe20E337DB2a00b1C37139c873B92a0AAd3F468bF" as const satisfies Address;

/** PulseChain PLS mediator. */
export const OMNI_HOME_PLS_MEDIATOR =
  "0x0e18d0d556b652794EF12Bf68B2dC857EF5f3996" as const satisfies Address;

/** AMB foreign (Ethereum) — claim surface later. */
export const OMNI_FOREIGN_AMB =
  "0xd0764FAe29E0a6a96fF685f71CfC685456D5636c" as const satisfies Address;

/** AMB home (Pulse). */
export const OMNI_HOME_AMB =
  "0x6ef79FD6f9f840264332884240539Ed7A2dA8b2b" as const satisfies Address;

/** Gnosis BasicForeignAMB — relay validator-signed message on Ethereum. */
const foreignAmbExecuteAbi = [
  {
    type: "function",
    name: "executeSignatures",
    stateMutability: "nonpayable",
    inputs: [
      { name: "_data", type: "bytes" },
      { name: "_signatures", type: "bytes" },
    ],
    outputs: [],
  },
] as const;

const relayAbi = [
  {
    type: "function",
    name: "relayTokens",
    stateMutability: "nonpayable",
    inputs: [
      { name: "token", type: "address" },
      { name: "_receiver", type: "address" },
      { name: "_value", type: "uint256" },
    ],
    outputs: [],
  },
] as const;

export type OmniDirection = "eth-to-pulse" | "pulse-to-eth";

function normalizeHexBytes(
  raw: string,
  field: string,
): { ok: Hex } | { error: string } {
  const s = raw.trim().replace(/\s/g, "");
  if (!s) return { error: `${field} required` };
  const with0x = (s.startsWith("0x") ? s : `0x${s}`) as string;
  if (!/^0x[a-fA-F0-9]*$/.test(with0x)) {
    return { error: `${field} must be hex` };
  }
  if (with0x.length <= 2) return { error: `${field} too short` };
  if ((with0x.length - 2) % 2 !== 0) {
    return { error: `${field} hex length must be even` };
  }
  return { ok: with0x as Hex };
}

/**
 * Pulse→ETH step 2: Foreign AMB `executeSignatures(_data, _signatures)` on Ethereum (chainId 1).
 * `_data` = `encodedData` from UserRequestForSignature on the Pulse burn tx.
 * `_signatures` = Home AMB validator blob (desk fetches via omnibridgeClaimFetch / corridor).
 */
export function prepareOmniClaimEth(args: {
  message: string;
  signatures: string;
}): ClearSignPlan | { error: string } {
  const msg = normalizeHexBytes(args.message, "message");
  if ("error" in msg) return msg;
  const sigs = normalizeHexBytes(args.signatures, "signatures");
  if ("error" in sigs) return sigs;

  const data = encodeFunctionData({
    abi: foreignAmbExecuteAbi,
    functionName: "executeSignatures",
    args: [msg.ok, sigs.ok],
  });

  return {
    id: "bridge.omni.claimEth",
    title: "OmniBridge claim · Ethereum AMB · bridged asset (eUSDC / eWETH)",
    broadcastChainId: 1,
    steps: [
      {
        label: "executeSignatures (Foreign AMB)",
        to: OMNI_FOREIGN_AMB,
        data,
        value: 0n,
      },
    ],
  };
}

/** Claim section — linear corridor after Pulse burn. */
export const OMNI_CLAIM_FETCH_HINT =
  "Paste Pulse burn tx → auto-load message + validator sigs (Pulse RPC) · then switch desk to Ethereum for Confirm.";

export function omniTokenMediator(direction: OmniDirection): Address {
  return direction === "eth-to-pulse"
    ? OMNI_FOREIGN_TOKEN_MEDIATOR
    : OMNI_HOME_TOKEN_MEDIATOR;
}

/** ERC-20 bridge: approve mediator → relayTokens(token, receiver, amount). */
export function prepareOmniRelayErc20(args: {
  direction: OmniDirection;
  token: Address;
  tokenSymbol: string;
  decimals: number;
  amount: string;
  receiver: Address;
}): ClearSignPlan | { error: string } {
  let value: bigint;
  try {
    value = parseUnits(args.amount.trim(), args.decimals);
  } catch {
    return { error: "bad amount" };
  }
  if (value <= 0n) return { error: "amount must be > 0" };

  const mediator = omniTokenMediator(args.direction);
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [mediator, value],
  });
  const relayData = encodeFunctionData({
    abi: relayAbi,
    functionName: "relayTokens",
    args: [args.token, args.receiver, value],
  });

  const dirLabel =
    args.direction === "eth-to-pulse" ? "ETH→Pulse" : "Pulse→ETH";
  const tokenShort = `${args.token.slice(0, 6)}…${args.token.slice(-4)}`;

  return {
    id:
      args.direction === "eth-to-pulse"
        ? "bridge.omni.deposit"
        : "bridge.omni.burn",
    title: `OmniBridge ${dirLabel} · ${args.tokenSymbol} ${tokenShort}`,
    steps: [
      {
        label: `Approve ${args.tokenSymbol} (${tokenShort}) → mediator`,
        to: args.token,
        data: approveData,
        value: 0n,
        payTo: args.token,
      },
      {
        label: `relayTokens ${args.amount.trim()} ${args.tokenSymbol} (${tokenShort})`,
        to: mediator,
        data: relayData as Hex,
        value: 0n,
      },
    ],
  };
}

/**
 * Broadcast note: eth-to-pulse steps must hit Ethereum RPC + chainId 1.
 * Desk today is Pulse-native — panel must switch RPC before confirm.
 */
export const OMNI_ETH_CHAIN_NOTE =
  "ETH→Pulse relay signs on Ethereum (chainId 1) · Pulse→ETH burn on Pulse then claim on ETH AMB";

export const OMNI_CLAIM_ETH_NOTE =
  "Claim signs on Ethereum (chainId 1) · Foreign AMB executeSignatures";
