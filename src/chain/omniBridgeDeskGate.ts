import type { OmniDirection } from "./omnibridgeTx";
import { ETH_MAINNET_CHAIN_ID } from "../modules/ethereum-rpc-endpoints";
import { PULSECHAIN } from "../modules/pulsechain";

export function omniBroadcastChainId(direction: OmniDirection): number {
  return direction === "eth-to-pulse" ? ETH_MAINNET_CHAIN_ID : PULSECHAIN.chainId;
}

export function omniBroadcastChainLabel(direction: OmniDirection): string {
  return direction === "eth-to-pulse" ? "Ethereum" : "PulseChain";
}

export function omniWrongChainBlock(
  direction: OmniDirection,
  deskChainId: number,
): string | null {
  const need = omniBroadcastChainId(direction);
  if (deskChainId === need) return null;
  const dirLabel = direction === "eth-to-pulse" ? "ETH→Pulse relay" : "Pulse→ETH burn";
  return `Wrong chain — desk chainId ${deskChainId} · ${dirLabel} needs ${omniBroadcastChainLabel(direction)} (${need})`;
}

export function omniEthToPulseDeskLine(
  feeFace: string | null | undefined,
  deskChainId: number,
): string {
  const fee =
    feeFace && feeFace !== "fee unknown"
      ? `Fee before send · ${feeFace}`
      : "Fee unknown — not zero. Recheck on-chain getFee before send.";
  const wrong = omniWrongChainBlock("eth-to-pulse", deskChainId);
  if (wrong) return `${wrong} · Confirm blocked until you arm Ethereum.`;
  return `ETH→Pulse message path · ${fee} · desk on Ethereum`;
}