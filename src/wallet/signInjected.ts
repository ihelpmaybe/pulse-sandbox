/**
 * Broadcast via injected EIP-1193 (eth_sendTransaction).
 * Wallet owns nonce/gas/RPC — desk rpc is only for pre-sign reads + chain switch hint.
 */
import type { Address, Hex } from "viem";
import type { SignBroadcastResult, UnsignedTx } from "../trezor/signEthereumTx";
import {
  ensureInjectedChain,
  getInjectedProvider,
} from "./eip1193";

function toHex(n: bigint): Hex {
  return `0x${n.toString(16)}` as Hex;
}

function plainInjectError(e: unknown): string {
  if (!e) return "browser wallet rejected";
  if (typeof e === "string") return e;
  if (typeof e === "object") {
    const o = e as { message?: string; shortMessage?: string; code?: number };
    if (o.code === 4001) return "Rejected in wallet";
    if (o.shortMessage) return o.shortMessage;
    if (o.message) return o.message;
  }
  return "browser wallet error";
}

function normAddr(a: string): string {
  return a.trim().toLowerCase();
}

export async function signAndBroadcastInjected(args: {
  rpcUrl: string;
  from: Address;
  chainId: number;
  tx: UnsignedTx;
}): Promise<SignBroadcastResult> {
  const provider = getInjectedProvider();
  if (!provider) {
    return {
      ok: false,
      error: "No browser wallet — install MetaMask / Rabby / Frame",
    };
  }

  try {
    await ensureInjectedChain(args.chainId, args.rpcUrl, provider);

    const chainRaw = await provider.request({ method: "eth_chainId" });
    const chainHex =
      typeof chainRaw === "string"
        ? chainRaw
        : typeof chainRaw === "number"
          ? `0x${chainRaw.toString(16)}`
          : "";
    const walletChain = chainHex ? Number.parseInt(chainHex, 16) : NaN;
    if (
      Number.isFinite(walletChain) &&
      walletChain !== args.chainId
    ) {
      return {
        ok: false,
        error: `Browser wallet still on chain ${walletChain} — desk wants ${args.chainId}. Switch network in the wallet, then retry.`,
      };
    }

    const accountsRaw = await provider.request({ method: "eth_accounts" });
    const accounts = Array.isArray(accountsRaw)
      ? accountsRaw.filter((a): a is string => typeof a === "string")
      : [];
    const fromN = normAddr(args.from);
    if (
      accounts.length > 0 &&
      !accounts.some((a) => normAddr(a) === fromN)
    ) {
      return {
        ok: false,
        error:
          "Browser wallet account ≠ desk signer — reconnect Browser wallet",
      };
    }

    // Omit chainId in tx — many injectors reject it; switchEthereumChain already ran.
    const hash = await provider.request({
      method: "eth_sendTransaction",
      params: [
        {
          from: args.from,
          ...(args.tx.to ? { to: args.tx.to } : {}),
          data: args.tx.data,
          value: toHex(args.tx.value),
        },
      ],
    });
    if (typeof hash !== "string" || !hash.startsWith("0x")) {
      return { ok: false, error: "Wallet returned no tx hash" };
    }
    return { ok: true, hash: hash as Hex };
  } catch (e) {
    return { ok: false, error: plainInjectError(e) };
  }
}
