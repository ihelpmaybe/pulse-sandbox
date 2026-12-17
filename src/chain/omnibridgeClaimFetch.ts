/**
 * Home AMB — assemble validator signatures blob client-side (AMBBridgeHelper logic).
 * No Helper contract address: eth_call `numMessagesSigned` + `signature` on OMNI_HOME_AMB.
 */
import {
  concat,
  decodeEventLog,
  decodeFunctionResult,
  encodeFunctionData,
  getAddress,
  hexToBytes,
  isHex,
  keccak256,
  toHex,
  type Address,
  type Hex,
} from "viem";
import { gateQuote, mapLimit, POLITE } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";
import { OMNI_HOME_AMB } from "./omnibridgeTx";

const homeAmbReadAbi = [
  {
    type: "function",
    name: "numMessagesSigned",
    stateMutability: "view",
    inputs: [{ name: "_messageId", type: "bytes32" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "signature",
    stateMutability: "view",
    inputs: [
      { name: "_hash", type: "bytes32" },
      { name: "_index", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bytes" }],
  },
] as const;

const userRequestForSignatureEvent = {
  type: "event",
  name: "UserRequestForSignature",
  inputs: [
    { name: "messageId", type: "bytes32", indexed: true },
    { name: "encodedData", type: "bytes", indexed: false },
  ],
} as const;

const HOME_AMB_ADDR = getAddress(OMNI_HOME_AMB);

export type OmniClaimFetchOk = { ok: true; signatures: Hex; count: number };
export type OmniClaimFetchErr = { ok: false; error: string };

export const OMNI_SIGS_PENDING_ERROR =
  "0 validator signatures on Home AMB — wait and retry";

export function isOmniSigsPendingError(error: string): boolean {
  return error === OMNI_SIGS_PENDING_ERROR;
}

function parseMessageHex(raw: string): { ok: Hex } | { error: string } {
  const s = raw.trim().replace(/\s/g, "");
  if (!s) return { error: "message required" };
  const with0x = (s.startsWith("0x") ? s : `0x${s}`) as string;
  if (!isHex(with0x)) return { error: "message must be hex" };
  if (with0x.length <= 2) return { error: "message too short" };
  if ((with0x.length - 2) % 2 !== 0) {
    return { error: "message hex length must be even" };
  }
  return { ok: with0x as Hex };
}

function messageIdFromData(message: Hex): Hex {
  return keccak256(hexToBytes(message));
}

async function ethCallHomeAmb(
  rpcUrl: string,
  data: Hex,
): Promise<{ ok: true; result: Hex } | { ok: false; error: string }> {
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: OMNI_HOME_AMB, data },
    "latest",
  ]);
  if (!call.ok) return call;
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty eth_call on Home AMB" };
  }
  return { ok: true, result: call.result };
}

const AMB_PROCESSED_BIT = 1n << 255n;
const AMB_COUNT_MASK = AMB_PROCESSED_BIT - 1n;

async function readNumMessagesSigned(
  rpcUrl: string,
  messageHash: Hex,
): Promise<
  | { ok: true; count: number; processed: boolean }
  | { ok: false; error: string }
> {
  const data = encodeFunctionData({
    abi: homeAmbReadAbi,
    functionName: "numMessagesSigned",
    args: [messageHash],
  });
  const call = await ethCallHomeAmb(rpcUrl, data);
  if (!call.ok) return call;
  try {
    const n = decodeFunctionResult({
      abi: homeAmbReadAbi,
      functionName: "numMessagesSigned",
      data: call.result,
    }) as bigint;
    const processed = (n & AMB_PROCESSED_BIT) !== 0n;
    const rawCount = n & AMB_COUNT_MASK;
    if (rawCount > 255n) {
      return { ok: false, error: "invalid numMessagesSigned" };
    }
    const count = Number(rawCount);
    return { ok: true, count, processed };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "numMessagesSigned decode failed",
    };
  }
}

async function readSignatureAt(
  rpcUrl: string,
  messageId: Hex,
  index: number,
): Promise<{ ok: true; sig: Hex } | { ok: false; error: string }> {
  const data = encodeFunctionData({
    abi: homeAmbReadAbi,
    functionName: "signature",
    args: [messageId, BigInt(index)],
  });
  const call = await ethCallHomeAmb(rpcUrl, data);
  if (!call.ok) return call;
  try {
    const sig = decodeFunctionResult({
      abi: homeAmbReadAbi,
      functionName: "signature",
      data: call.result,
    }) as Hex;
    if (!sig || sig === "0x") {
      return { ok: false, error: `signature[${index}] empty` };
    }
    return { ok: true, sig };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "signature decode failed",
    };
  }
}

/**
 * Client-side `getSignatures(bytes)` — messageId = keccak256(message), then pack validator sigs.
 */
export async function fetchHomeAmbSignaturesBlob(
  rpcUrl: string,
  messageRaw: string,
): Promise<OmniClaimFetchOk | OmniClaimFetchErr> {
  const gated = gateQuote("omnibridge");
  if (gated) return { ok: false, error: gated };

  const msg = parseMessageHex(messageRaw);
  if ("error" in msg) return { ok: false, error: msg.error };

  const messageHash = messageIdFromData(msg.ok);
  const n = await readNumMessagesSigned(rpcUrl, messageHash);
  if (!n.ok) return n;
  if (!n.processed || n.count === 0) {
    return { ok: false, error: OMNI_SIGS_PENDING_ERROR };
  }

  const indices = Array.from({ length: n.count }, (_, i) => i);
  const sigs = await mapLimit(
    indices,
    POLITE.balanceConcurrency,
    async (i) => readSignatureAt(rpcUrl, messageHash, i),
  );

  /** Pack as Gnosis AMBBridgeHelper format: [uint8 count, v[], r[], s[]]. */
  const vs: Hex[] = [];
  const rs: Hex[] = [];
  const ss: Hex[] = [];
  for (let i = 0; i < sigs.length; i++) {
    const row = sigs[i];
    if (!row?.ok) {
      return { ok: false, error: row?.error ?? `signature[${i}] failed` };
    }
    const raw = row.sig;
    if (raw.length !== 132) {
      return { ok: false, error: `signature[${i}] unexpected length` };
    }
    rs.push(`0x${raw.slice(2, 66)}` as Hex);
    ss.push(`0x${raw.slice(66, 130)}` as Hex);
    vs.push(`0x${raw.slice(130, 132)}` as Hex);
  }

  const packed = concat([toHex(n.count, { size: 1 }), ...vs, ...rs, ...ss]);
  return { ok: true, signatures: packed, count: n.count };
}

type ReceiptLog = {
  address?: string;
  topics?: string[];
  data?: string;
};

type TxReceipt = {
  status?: string;
  logs?: ReceiptLog[];
};

export type OmniBurnMessageOk = {
  ok: true;
  message: Hex;
  messageId: Hex;
};
export type OmniBurnMessageErr = { ok: false; error: string };

function parseTxHash(raw: string): { ok: Hex } | { error: string } {
  const s = raw.trim();
  if (!s) return { error: "tx hash required" };
  const with0x = (s.startsWith("0x") ? s : `0x${s}`) as Hex;
  if (!/^0x[a-fA-F0-9]{64}$/.test(with0x)) {
    return { error: "tx hash must be 32-byte hex" };
  }
  return { ok: with0x };
}

/**
 * Pulse burn tx → `encodedData` from Home AMB `UserRequestForSignature` log.
 */
export async function fetchOmniClaimMessageFromBurnTx(
  rpcUrl: string,
  txHashRaw: string,
): Promise<OmniBurnMessageOk | OmniBurnMessageErr> {
  const gated = gateQuote("omnibridge");
  if (gated) return { ok: false, error: gated };

  const hash = parseTxHash(txHashRaw);
  if ("error" in hash) return { ok: false, error: hash.error };

  const receipt = await rpcCall<TxReceipt | null>(
    rpcUrl,
    "eth_getTransactionReceipt",
    [hash.ok],
  );
  if (!receipt.ok) return { ok: false, error: receipt.error };
  if (!receipt.result) {
    return { ok: false, error: "No burn receipt yet. Check the Pulse transaction hash and retry after inclusion." };
  }
  if (receipt.result.status === "0x0") {
    return { ok: false, error: "The burn transaction reverted. It produced no bridge message to claim." };
  }
  const logs = receipt.result.logs ?? [];

  for (const log of logs) {
    if (!log.address || !log.topics?.length) continue;
    let logAddr: Address;
    try {
      logAddr = getAddress(log.address);
    } catch {
      continue;
    }
    if (logAddr !== HOME_AMB_ADDR) continue;

    try {
      const decoded = decodeEventLog({
        abi: [userRequestForSignatureEvent],
        data: (log.data ?? "0x") as Hex,
        topics: log.topics as [Hex, ...Hex[]],
      });
      if (decoded.eventName !== "UserRequestForSignature") continue;

      const encodedData = decoded.args.encodedData as Hex;
      const messageId = decoded.args.messageId as Hex;
      if (!encodedData || encodedData === "0x" || encodedData.length < 66) {
        return { ok: false, error: "UserRequestForSignature had empty encodedData" };
      }
      if (encodedData.slice(0, 66).toLowerCase() !== messageId.toLowerCase()) {
        return {
          ok: false,
          error: "messageId mismatch vs encodedData header",
        };
      }
      return { ok: true, message: encodedData, messageId };
    } catch {
      continue;
    }
  }

  return {
    ok: false,
    error: "No bridge message found in this receipt. Check that the hash belongs to the Pulse outbound bridge transaction.",
  };
}
