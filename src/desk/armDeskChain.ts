import { cacheClear } from "../lib/polite";
import { deskChainProfile } from "../modules/desk-chains";
import {
  ensureInjectedChain,
  getInjectedProvider,
} from "../wallet/eip1193";
import type { AddressSource } from "./DeskContext";

export type ArmDeskWallet = "skipped" | "switched" | "failed" | "no-provider";

export type ArmDeskResult = {
  chainId: number;
  wallet: ArmDeskWallet;
  /** Face line for the caller — null when nothing to say. */
  hint: string | null;
};

type ArmDeskOpts = {
  chainId: number;
  setDeskChain: (chainId: number) => void;
  /** Optional RPC pin after arm (Omni ETH default, Eth-node selected URL). */
  setRpcUrl?: (url: string) => void;
  rpcUrl?: string;
  addressSource: AddressSource;
  label?: string;
};

/**
 * Arm desk chain (+ optional RPC pin). When signer is injected, also ask the
 * wallet to switch — never silent: callers get a hint on dismiss/fail.
 */
export async function armDeskChain(
  opts: ArmDeskOpts,
): Promise<ArmDeskResult> {
  const profile = deskChainProfile(opts.chainId);
  const label = opts.label ?? profile.label ?? `chain ${opts.chainId}`;
  const rpc =
    opts.rpcUrl?.trim() ||
    profile.defaultRpcUrl ||
    "";

  opts.setDeskChain(opts.chainId);
  if (opts.setRpcUrl && rpc) opts.setRpcUrl(rpc);
  /* Drop stale eth_call / gas coalesces from the previous host */
  cacheClear("rpc:");

  if (opts.addressSource !== "injected") {
    return {
      chainId: opts.chainId,
      wallet: "skipped",
      hint: `Desk · RPC = ${label} (${opts.chainId})`,
    };
  }

  const provider = getInjectedProvider();
  if (!provider) {
    return {
      chainId: opts.chainId,
      wallet: "no-provider",
      hint: `Desk on ${label} · Connect wallet to sync the extension`,
    };
  }
  if (!rpc) {
    return {
      chainId: opts.chainId,
      wallet: "failed",
      hint: `Desk on ${label} · no RPC URL to hand the wallet`,
    };
  }

  try {
    await ensureInjectedChain(opts.chainId, rpc, provider);
    return {
      chainId: opts.chainId,
      wallet: "switched",
      hint: `Browser wallet switched to ${label}`,
    };
  } catch (e) {
    const raw = e instanceof Error ? e.message : String(e);
    const dismissed =
      /reject|denied|cancel|dismiss|user refused|user rejected/i.test(raw);
    return {
      chainId: opts.chainId,
      wallet: "failed",
      /** hours-025 — dismissed wallet prompt is shown, never ignored */
      hint: dismissed
        ? `Wallet prompt dismissed — desk is on ${label}; extension still on the old chain until you approve`
        : raw || `Wallet did not switch to ${label} — approve the prompt`,
    };
  }
}
