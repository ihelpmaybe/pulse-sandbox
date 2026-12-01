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
  return `0x${n.toString(16)}` as Hex;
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
  const nonceRes = await rpcCall<Hex>(
    rpcUrl,
    "eth_getTransactionCount",
    [from, "pending"],
    { user: true, bypassCache: true },
  );
  if (!nonceRes.ok) return { ok: false, error: nonceRes.error };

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

  const gasLimit = (BigInt(est.result) * 120n) / 100n; // +20%
  const fair = await readFairTxFees(rpcUrl);
  const nonce = BigInt(nonceRes.result);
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
      raw = (
        res.payload.serializedTx.startsWith("0x")
          ? res.payload.serializedTx
          : `0x${res.payload.serializedTx}`
      ) as Hex;
    } else {
      const r = res.payload?.r;
      const s = res.payload?.s;
      const vRaw = res.payload?.v;
      if (!r || !s || vRaw === undefined) {
        return { ok: false, error: "Trezor returned no signature" };
      }
      const vBig =
        typeof vRaw === "string"
          ? BigInt(vRaw.startsWith("0x") ? vRaw : `0x${vRaw}`)
          : BigInt(vRaw);
      const sig = {
        r: (r.startsWith("0x") ? r : `0x${r}`) as Hex,
        s: (s.startsWith("0x") ? s : `0x${s}`) as Hex,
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

    const sent = await rpcCall<Hex>(args.rpcUrl, "eth_sendRawTransaction", [raw]);
    if (!sent.ok) return { ok: false, error: sent.error };
    return { ok: true, hash: sent.result };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}
