/**
 * OmniBridge token mediator — encode relayTokens (+ approve) and Foreign AMB claim.
 * Addresses from official bridge build / Cryptospecting T2 (2026-10).
 */
import {
  decodeFunctionData,
  encodeFunctionData,
  erc20Abi,
  keccak256,
  parseAbi,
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

const claimTransferAbi = parseAbi([
  "function handleNativeTokens(address token, address recipient, uint256 value)",
  "function handleBridgedTokens(address token, address recipient, uint256 value)",
]);

/** AMB ArbitraryMessage header followed by the two chain IDs and mediator calldata. */
function claimTransfer(message: Hex) {
  const bytes = message.slice(2);
  const field = (start: number, length: number) => bytes.slice(start * 2, (start + length) * 2);
  if (field(32, 20) !== OMNI_HOME_TOKEN_MEDIATOR.slice(2).toLowerCase() ||
      field(52, 20) !== OMNI_FOREIGN_TOKEN_MEDIATOR.slice(2).toLowerCase()) return null;
  const sourceSize = parseInt(field(76, 1), 16);
  const destSize = parseInt(field(77, 1), 16);
  if (!(sourceSize > 0 && destSize > 0 && sourceSize <= 32 && destSize <= 32)) return null;
  try {
    if (BigInt("0x" + field(79, sourceSize)) !== 369n ||
        BigInt("0x" + field(79 + sourceSize, destSize)) !== 1n) return null;
    const payload: Hex = `0x${bytes.slice(2 * (79 + sourceSize + destSize))}`;
    const { args, functionName } = decodeFunctionData({ abi: claimTransferAbi, data: payload });
    const [token, recipient, value] = args;
    return { token, recipient, value, functionName };
  } catch {
    return null;
  }
}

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
  const transfer = claimTransfer(msg.ok.toLowerCase() as Hex);

  const data = encodeFunctionData({
    abi: foreignAmbExecuteAbi,
    functionName: "executeSignatures",
    args: [msg.ok, sigs.ok],
  });

  return {
    id: "bridge.omni.claimEth",
    title: "OmniBridge claim on Ethereum",
    broadcastChainId: 1,
    steps: [
      {
        label: transfer
          ? `Foreign AMB · ${transfer.functionName} · ${transfer.value} raw token units · token ${transfer.token}`
          : `Foreign AMB executeSignatures · undecoded message · hash ${keccak256(msg.ok)}`,
        payTo: transfer?.recipient,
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
    broadcastChainId: args.direction === "eth-to-pulse" ? 1 : 369,
    steps: [
      {
        label: `Approve ${args.tokenSymbol} (${tokenShort}) → mediator`,
        to: args.token,
        data: approveData,
        value: 0n,
        payTo: mediator,
      },
      {
        label: `OmniBridge ${dirLabel} · relayTokens ${args.amount.trim()} ${args.tokenSymbol} · token ${args.token}`,
        to: mediator,
        payTo: args.receiver,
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
