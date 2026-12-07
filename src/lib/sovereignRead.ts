/**
 * Optional “sovereign read” — local mini JSON-RPC on Pulse when probe is up.
 * Public / shared / cache endpoints never earn the badge; desk never requires it.
 */
import {
  PULSE_DESK_CHAIN_ID,
  isCacheProxyRpc,
  isLiteHostedRpc,
  isLocalRpc,
} from "../modules/rpc-endpoints";
import type { RpcHealthLine } from "./useRpcHealth";

export const SOVEREIGN_READ_BADGE = "Sovereign read" as const;

export function sovereignReadActive(
  rpcUrl: string,
  chainId: number,
  health: RpcHealthLine,
): boolean {
  if (chainId !== PULSE_DESK_CHAIN_ID) return false;
  if (!isLocalRpc(rpcUrl) || isCacheProxyRpc(rpcUrl) || isLiteHostedRpc(rpcUrl)) {
    return false;
  }
  return health.kind === "up";
}

/** Map RpcCorner ping to the shared health shape (for badge only). */
export function sovereignReadFromCornerPing(
  rpcUrl: string,
  chainId: number,
  ping:
    | null
    | { kind: "up"; height: number }
    | { kind: "mismatch"; got: number }
    | { kind: "down"; error: string },
): boolean {
  if (!ping) return false;
  if (ping.kind === "up") {
    return sovereignReadActive(rpcUrl, chainId, {
      kind: "up",
      height: ping.height,
    });
  }
  return false;
}