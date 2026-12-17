/**
 * Desk broadcast router: Anvil sim (Test HD) · Trezor Connect · EIP-1193 inject.
 * Lab HD off-Anvil stays preview-only. Injected uses the wallet’s own RPC to send.
 */
import type { ClearSignTxLine } from "../ui/ClearSignTxSummary";
import type { Address } from "viem";
import {
  anvilSimBroadcast,
  canAnvilSimBroadcast,
} from "./anvilSimBroadcast";
import {
  signAndBroadcastLegacy,
  type SignBroadcastResult,
  type UnsignedTx,
} from "../trezor/signEthereumTx";
import { signAndBroadcastInjected } from "../wallet/signInjected";

/** Same union as desk AddressSource — keep Lab / inject / Connect paths distinct */
export type DeskAddressSource = "trezor" | "lab" | "injected" | null;

export function deskCanBroadcast(args: {
  addressSource: DeskAddressSource;
  rpcUrl: string;
  from: string | null | undefined;
}): boolean {
  if (args.addressSource === "trezor" || args.addressSource === "injected") {
    return true;
  }
  if (args.addressSource === "lab") {
    return canAnvilSimBroadcast(args.rpcUrl, args.from);
  }
  return false;
}

export function deskBroadcastHint(args: {
  addressSource: DeskAddressSource;
  rpcUrl: string;
  from: string | null | undefined;
}): string {
  if (args.addressSource === "trezor") {
    return "Review on screen, then sign on device · Connect → Suite → device";
  }
  if (args.addressSource === "injected") {
    return "Confirm in browser wallet (extension / device popup)";
  }
  if (args.addressSource === "lab" && canAnvilSimBroadcast(args.rpcUrl, args.from)) {
    return "Anvil sim · Test HD #0 · local fork only";
  }
  if (args.addressSource === "lab") {
    return "Practice money — preview only · pick Anvil :8545 + Practice money (Anvil #0) to broadcast sim";
  }
  return "No signer — Browser wallet, Trezor Connect, or Practice money";
}

function logBroadcastPath(
  path: NonNullable<DeskAddressSource>,
  args: { from: Address; chainId: number },
): void {
  try {
    if (typeof console !== "undefined" && console.debug) {
      console.debug(
        `[desk-broadcast] path=${path} chainId=${args.chainId} from=${args.from.slice(0, 10)}…`,
      );
    }
  } catch {
    /* ignore */
  }
}

export async function signAndBroadcastDesk(args: {
  rpcUrl: string;
  from: Address;
  addressSource: DeskAddressSource;
  derivationPath?: string | null;
  reviewed: readonly ClearSignTxLine[] | null;
  tx: UnsignedTx;
}): Promise<SignBroadcastResult> {
  const { tx, reviewed } = args;
  if (!reviewed?.length) {
    return { ok: false, error: "Open the transaction preview and review the details before signing." };
  }
  const matchesReview = reviewed.some(line =>
    line.chainId === tx.chainId &&
    line.to.toLowerCase() === (tx.to ?? "").toLowerCase() &&
    line.valueWei === tx.value &&
    line.data.toLowerCase() === tx.data.toLowerCase()
  );
  if (!matchesReview) {
    return { ok: false, error: "Transaction changed. Rebuild the preview and review it again." };
  }

  /** Lab HD never routes through Connect — local test-wallet sessions stay on the Anvil simulation path. */
  if (args.addressSource === "lab") {
    if (!canAnvilSimBroadcast(args.rpcUrl, args.from)) {
      return {
        ok: false,
        error:
          "Practice money preview only — Network → Anvil :8545 + Practice money (Anvil #0) for sim broadcast",
      };
    }
    logBroadcastPath("lab", { from: args.from, chainId: args.tx.chainId });
    return anvilSimBroadcast({
      rpcUrl: args.rpcUrl,
      from: args.from,
      tx: args.tx,
    });
  }

  if (args.addressSource === "injected") {
    logBroadcastPath("injected", {
      from: args.from,
      chainId: args.tx.chainId,
    });
    return signAndBroadcastInjected({
      rpcUrl: args.rpcUrl,
      from: args.from,
      chainId: args.tx.chainId,
      tx: args.tx,
    });
  }

  if (args.addressSource !== "trezor") {
    return {
      ok: false,
      error: "No signer — Browser wallet, Trezor Connect, or Practice money",
    };
  }

  if (!args.derivationPath?.trim()) {
    return { ok: false, error: "Get the Trezor account address again before signing." };
  }
  /** Connect legacy path — only when desk source is explicitly trezor (never lab). */
  logBroadcastPath("trezor", { from: args.from, chainId: args.tx.chainId });
  return signAndBroadcastLegacy({
    rpcUrl: args.rpcUrl,
    from: args.from,
    derivationPath: args.derivationPath,
    tx: args.tx,
  });
}
