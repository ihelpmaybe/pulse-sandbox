/**
 * Local Anvil sim broadcast — Test HD software signer.
 * Hard-gated to 127.0.0.1:8545 + Anvil account #0. Not Trezor.
 * Pasted Lab addresses stay preview-only (no private keys on desk).
 */
import {
  createPublicClient,
  createWalletClient,
  http,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { ANVIL_RPC_URL } from "../modules/rpc-endpoints";
import { readFairGasPrice } from "../chain/fairGasPrice";
import { rpcCall } from "../lib/rpcCall";
import {
  ANVIL_ACCOUNT_0,
  ANVIL_ACCOUNT_0_PK,
  isAnvilAccount0,
} from "./anvilKeys";
import type {
  SignBroadcastResult,
  UnsignedTx,
} from "../trezor/signEthereumTx";

function toHex(n: bigint): Hex {
  if (n < 0n) throw new Error("Transaction value cannot be negative");
  return `0x${n.toString(16)}` as Hex;
}

function isLocalAnvilRpc(rpcUrl: string): boolean {
  try {
    const u = new URL(rpcUrl);
    if (u.protocol !== "http:") return false;
    const host = u.hostname;
    const port = u.port || "80";
    return (
      (host === "127.0.0.1" || host === "localhost") &&
      (port === "8545" || rpcUrl.replace(/\/$/, "") === ANVIL_RPC_URL)
    );
  } catch {
    return false;
  }
}

/** `web3_clientVersion` from Anvil — not a real Lite / Geth node on the same port. */
export function isAnvilForkClientVersion(version: string): boolean {
  return /^anvil(?:\/|\b)/i.test(version);
}

/**
 * Stricter than {@link canAnvilSimBroadcast}: same port/account gate plus peer
 * must report Anvil (Lite on :8545 must not unlock Test HD sim broadcast).
 */
export function canAnvilSimBroadcastWithPeer(
  rpcUrl: string,
  from: string | null | undefined,
  clientVersion: string,
): boolean {
  return (
    canAnvilSimBroadcast(rpcUrl, from) &&
    isAnvilForkClientVersion(clientVersion)
  );
}

/** True when Lab HD may broadcast (Anvil fork sim only). */
export function canAnvilSimBroadcast(
  rpcUrl: string,
  from: string | null | undefined,
): boolean {
  return isLocalAnvilRpc(rpcUrl) && isAnvilAccount0(from);
}

export async function anvilSimBroadcast(args: {
  rpcUrl: string;
  from: Address;
  tx: UnsignedTx;
}): Promise<SignBroadcastResult> {
  if (!canAnvilSimBroadcast(args.rpcUrl, args.from)) {
    return {
      ok: false,
      error:
        "Practice wallet · preview only on Pulse — switch Network to local Anvil :8545 with Test HD Anvil #0 to send",
    };
  }
  if (args.from.toLowerCase() !== ANVIL_ACCOUNT_0.toLowerCase()) {
    return {
      ok: false,
      error: "Practice sim from must be Test HD Anvil #0 (local fork only)",
    };
  }

  if (!Number.isSafeInteger(args.tx.chainId) || args.tx.chainId <= 0) {
    return { ok: false, error: "Invalid transaction chainId." };
  }
  if (args.tx.value < 0n) {
    return { ok: false, error: "Transaction value cannot be negative." };
  }

  try {
    const account = privateKeyToAccount(ANVIL_ACCOUNT_0_PK);
    const client = createWalletClient({
      account,
      transport: http(args.rpcUrl),
    });
    // A Pulse read node can occupy the same local port as the lab fork.
    const probe = createPublicClient({ transport: http(args.rpcUrl) });
    const version = await probe.request({ method: "web3_clientVersion" });
    if (typeof version !== "string" || !isAnvilForkClientVersion(version)) {
      return { ok: false, error: "The local RPC is not Anvil. Practice signing requires the lab fork." };
    }
    if (await client.getChainId() !== args.tx.chainId) {
      return { ok: false, error: "The local fork chain differs from the reviewed transaction." };
    }
    /** Match device gatherFees: fair gasPrice + ~20% gas limit buffer. */
    const gasPrice = await readFairGasPrice(args.rpcUrl);
    const est = await rpcCall<Hex>(
      args.rpcUrl,
      "eth_estimateGas",
      [
        {
          from: args.from,
          ...(args.tx.to ? { to: args.tx.to } : {}),
          data: args.tx.data,
          value: toHex(args.tx.value),
        },
      ],
      { user: true, bypassCache: true },
    );
    const gas =
      est.ok &&
      typeof est.result === "string" &&
      /^0x[0-9a-fA-F]+$/i.test(est.result)
        ? (BigInt(est.result) * 120n) / 100n
        : undefined;
    const hash = await client.sendTransaction({
      account,
      chain: null,
      ...(args.tx.to ? { to: args.tx.to } : {}),
      data: args.tx.data,
      value: args.tx.value,
      type: "legacy",
      gasPrice,
      ...(gas != null ? { gas } : {}),
    });
    return { ok: true, hash: hash as Hex };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "anvil sim broadcast failed",
    };
  }
}
