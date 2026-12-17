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
  if (n < 0n) throw new Error("Transaction value cannot be negative");
  return `0x${n.toString(16)}` as Hex;
}

function parseChainIdResponse(raw: unknown): number {
  if (typeof raw === "number") {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : NaN;
  }
  if (typeof raw === "string") {
    const s = raw.trim();
    if (/^0x[0-9a-fA-F]+$/i.test(s)) {
      const parsed = Number.parseInt(s, 16);
      return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : NaN;
    }
    if (/^\d+$/.test(s)) {
      const parsed = Number.parseInt(s, 10);
      return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : NaN;
    }
  }
  return NaN;
}

function plainInjectError(e: unknown): string {
  if (!e) return "browser wallet rejected";
  if (typeof e === "string") return e;
  if (typeof e === "object") {
    const o = e as {
      message?: string;
      shortMessage?: string;
      code?: number | string;
      cause?: { code?: number | string };
    };
    const code = o.code ?? o.cause?.code;
    if (code === 4001 || code === "4001" || code === "ACTION_REJECTED") {
      return "Rejected in wallet";
    }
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
  if (!Number.isSafeInteger(args.chainId) || args.chainId <= 0) {
    return { ok: false, error: "Invalid desk chainId for browser wallet" };
  }
  if (args.tx.chainId !== args.chainId) {
    return {
      ok: false,
      error: `Transaction chain ${args.tx.chainId} does not match target chain ${args.chainId}. Rebuild preview and retry.`,
    };
  }

  try {
    await ensureInjectedChain(args.chainId, args.rpcUrl, provider);

    const chainRaw = await provider.request({ method: "eth_chainId" });
    const walletChain = parseChainIdResponse(chainRaw);
    if (!Number.isFinite(walletChain)) {
      return {
        ok: false,
        error: "Could not verify browser wallet chainId — check network and retry.",
      };
    }
    if (walletChain !== args.chainId) {
      return {
        ok: false,
        error: `Browser wallet still on chain ${walletChain} — desk wants ${args.chainId}. Switch network in the wallet, then retry.`,
      };
    }

    const accountsRaw = await provider.request({ method: "eth_accounts" });
    const accounts = Array.isArray(accountsRaw)
      ? accountsRaw.filter((a): a is string => typeof a === "string")
      : [];
    if (accounts.length === 0) {
      return {
        ok: false,
        error: "Browser wallet is locked or disconnected — reconnect Browser wallet",
      };
    }
    const fromN = normAddr(args.from);
    if (!accounts.some((a) => normAddr(a) === fromN)) {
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
    if (typeof hash !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(hash)) {
      return { ok: false, error: "Wallet returned no valid tx hash" };
    }
    return { ok: true, hash: hash as Hex };
  } catch (e) {
    return { ok: false, error: plainInjectError(e) };
  }
}
