/**
 * Sign + broadcast via Suite Connect → Trezor (same spine as address export).
 */
import {
  serializeTransaction,
  type Hex,
  type Address,
  type TransactionSerializableEIP1559,
  type TransactionSerializableLegacy,
} from "viem";
import { readFairTxFees } from "../chain/fairGasPrice";
import { rpcCall } from "../lib/rpcCall";
import {
  ensureSuiteConnect,
  ethAddressPath,
  isSuiteConnectInited,
  TrezorConnect,
} from "./suiteConnect";

function toHex(n: bigint): Hex {
  if (n < 0n) throw new Error("Transaction quantity cannot be negative");
  return `0x${n.toString(16)}` as Hex;
}

function parseHexBigInt(raw: unknown): bigint | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!/^0x[0-9a-fA-F]+$/i.test(s)) return null;
  return BigInt(s);
}

function parseChainId(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw === "string") {
    const s = raw.trim();
    if (/^0x[0-9a-fA-F]+$/i.test(s)) {
      const parsed = Number.parseInt(s, 16);
      return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
    }
    if (/^\d+$/.test(s)) {
      const parsed = Number.parseInt(s, 10);
      return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
    }
  }
  return null;
}

function parseSigV(raw: string | number | undefined): bigint | null {
  if (typeof raw === "number") {
    return Number.isSafeInteger(raw) && raw >= 0 ? BigInt(raw) : null;
  }
  if (typeof raw === "string") {
    const s = raw.trim();
    if (/^0x[0-9a-fA-F]+$/i.test(s)) return BigInt(s);
    if (/^\d+$/.test(s)) return BigInt(s);
    if (/^[0-9a-fA-F]+$/.test(s)) return BigInt(`0x${s}`);
  }
  return null;
}

function normalizeSigPart(raw: string | undefined): Hex | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  const hex = /^0x/i.test(s) ? `0x${s.slice(2)}` : `0x${s}`;
  return /^0x[0-9a-fA-F]{1,64}$/.test(hex) ? (hex as Hex) : null;
}

function deviceSignError(payload: unknown): string {
  if (typeof payload === "string" && payload.trim()) return payload.trim();
  if (payload && typeof payload === "object") {
    const bag = payload as { error?: unknown; message?: unknown; code?: unknown };
    for (const bit of [bag.error, bag.message, bag.code]) {
      if (typeof bit === "string" && bit.trim()) return bit.trim();
      if (bit && typeof bit === "object" && "message" in bit) {
        const message = (bit as { message?: unknown }).message;
        if (typeof message === "string" && message.trim()) return message.trim();
      }
    }
  }
  return "The device did not sign";
}

export type UnsignedTx = {
  /** Omitted to create a contract. */
  to?: Address;
  data: Hex;
  value: bigint;
  chainId: number;
};

export type SignBroadcastResult =
  | { ok: true; hash: Hex }
  | { ok: false; error: string };

type GatheredFees =
  | {
      ok: true;
      nonce: bigint;
      gasLimit: bigint;
      kind: "legacy";
      gasPrice: bigint;
    }
  | {
      ok: true;
      nonce: bigint;
      gasLimit: bigint;
      kind: "eip1559";
      maxFeePerGas: bigint;
      maxPriorityFeePerGas: bigint;
    }
  | { ok: false; error: string };

async function gatherFees(
  rpcUrl: string,
  from: Address,
  tx: UnsignedTx,
): Promise<GatheredFees> {
  if (!Number.isSafeInteger(tx.chainId) || tx.chainId <= 0) {
    return { ok: false, error: "Invalid transaction chainId." };
  }
  if (tx.value < 0n) {
    return { ok: false, error: "Transaction value cannot be negative." };
  }

  const chainRes = await rpcCall<Hex>(
    rpcUrl,
    "eth_chainId",
    [],
    { user: true, bypassCache: true },
  );
  if (!chainRes.ok) {
    return { ok: false, error: `chainId check failed: ${chainRes.error}` };
  }
  const rpcChainId = parseChainId(chainRes.result);
  if (rpcChainId === null) {
    return { ok: false, error: "RPC returned an invalid chainId." };
  }
  if (rpcChainId !== tx.chainId) {
    return {
      ok: false,
      error: `RPC is on chain ${rpcChainId}, but the reviewed transaction targets chain ${tx.chainId}. Switch network RPC and retry.`,
    };
  }

  const nonceRes = await rpcCall<Hex>(
    rpcUrl,
    "eth_getTransactionCount",
    [from, "pending"],
    { user: true, bypassCache: true },
  );
  if (!nonceRes.ok) return { ok: false, error: nonceRes.error };
  const nonce = parseHexBigInt(nonceRes.result);
  if (nonce === null || nonce > BigInt(Number.MAX_SAFE_INTEGER)) {
    return { ok: false, error: "RPC returned an invalid account nonce." };
  }

  const est = await rpcCall<Hex>(
    rpcUrl,
    "eth_estimateGas",
    [
      {
        from,
        ...(tx.to ? { to: tx.to } : {}),
        data: tx.data,
        value: toHex(tx.value),
      },
    ],
    { user: true, bypassCache: true },
  );
  if (!est.ok) return { ok: false, error: `estimateGas: ${est.error}` };
  const estGas = parseHexBigInt(est.result);
  if (estGas === null || estGas <= 0n) {
    return { ok: false, error: "estimateGas returned an invalid gas limit." };
  }

  const gasLimit = (estGas * 120n) / 100n; // +20%
  const fair = await readFairTxFees(rpcUrl);
  if (fair.kind === "eip1559") {
    return {
      ok: true,
      nonce,
      gasLimit,
      kind: "eip1559",
      maxFeePerGas: fair.maxFeePerGas,
      maxPriorityFeePerGas: fair.maxPriorityFeePerGas,
    };
  }
  return {
    ok: true,
    nonce,
    gasLimit,
    kind: "legacy",
    gasPrice: fair.gasPrice,
  };
}

export async function signAndBroadcastLegacy(args: {
  rpcUrl: string;
  from: Address;
  derivationPath?: string | null;
  accountIndex?: number;
  tx: UnsignedTx;
}): Promise<SignBroadcastResult> {
  try {
    if (!isSuiteConnectInited()) {
      await ensureSuiteConnect();
    }

    const path =
      args.derivationPath?.trim() ||
      ethAddressPath(args.accountIndex ?? 0);

    const fees = await gatherFees(args.rpcUrl, args.from, args.tx);
    if (!fees.ok) return { ok: false, error: fees.error };

    const sign = TrezorConnect.ethereumSignTransaction as
      | ((p: unknown) => Promise<unknown>)
      | undefined;
    if (!sign) {
      return { ok: false, error: "ethereumSignTransaction missing on Connect" };
    }

    const txBody =
      fees.kind === "eip1559"
        ? {
            to: args.tx.to ?? null,
            value: toHex(args.tx.value),
            data: args.tx.data,
            chainId: args.tx.chainId,
            nonce: toHex(fees.nonce),
            gasLimit: toHex(fees.gasLimit),
            maxFeePerGas: toHex(fees.maxFeePerGas),
            maxPriorityFeePerGas: toHex(fees.maxPriorityFeePerGas),
          }
        : {
            to: args.tx.to ?? null,
            value: toHex(args.tx.value),
            data: args.tx.data,
            chainId: args.tx.chainId,
            nonce: toHex(fees.nonce),
            gasLimit: toHex(fees.gasLimit),
            gasPrice: toHex(fees.gasPrice),
          };

    const res = (await sign({
      path,
      transaction: txBody,
    })) as {
      success?: boolean;
      payload?: {
        v?: string | number;
        r?: string;
        s?: string;
        serializedTx?: string;
        error?: string;
        code?: string;
      };
    };

    if (!res.success) {
      return { ok: false, error: deviceSignError(res.payload) };
    }

    let raw: Hex;
    if (res.payload?.serializedTx) {
      const sTx = res.payload.serializedTx.trim();
      const prefixed = /^0x/i.test(sTx) ? `0x${sTx.slice(2)}` : `0x${sTx}`;
      if (!/^0x[0-9a-fA-F]+$/.test(prefixed)) {
        return { ok: false, error: "Trezor returned malformed serialized transaction" };
      }
      raw = prefixed as Hex;
    } else {
      const rHex = normalizeSigPart(res.payload?.r);
      const sHex = normalizeSigPart(res.payload?.s);
      const vBig = parseSigV(res.payload?.v);
      if (!rHex || !sHex || vBig === null) {
        return { ok: false, error: "Trezor returned no valid signature" };
      }
      const sig = {
        r: rHex,
        s: sHex,
        v: vBig,
      };
      if (fees.kind === "eip1559") {
        const eip: TransactionSerializableEIP1559 = {
          type: "eip1559",
          chainId: args.tx.chainId,
          nonce: Number(fees.nonce),
          maxFeePerGas: fees.maxFeePerGas,
          maxPriorityFeePerGas: fees.maxPriorityFeePerGas,
          gas: fees.gasLimit,
          ...(args.tx.to ? { to: args.tx.to } : {}),
          value: args.tx.value,
          data: args.tx.data,
        };
        raw = serializeTransaction(eip, sig);
      } else {
        const legacy: TransactionSerializableLegacy = {
          type: "legacy",
          chainId: args.tx.chainId,
          nonce: Number(fees.nonce),
          gasPrice: fees.gasPrice,
          gas: fees.gasLimit,
          ...(args.tx.to ? { to: args.tx.to } : {}),
          value: args.tx.value,
          data: args.tx.data,
        };
        raw = serializeTransaction(legacy, sig);
      }
    }

    const sent = await rpcCall<Hex>(
      args.rpcUrl,
      "eth_sendRawTransaction",
      [raw],
      { user: true, bypassCache: true },
    );
    if (!sent.ok) return { ok: false, error: sent.error };
    if (typeof sent.result !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(sent.result)) {
      return { ok: false, error: "RPC returned no valid transaction hash" };
    }
    return { ok: true, hash: sent.result };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}
