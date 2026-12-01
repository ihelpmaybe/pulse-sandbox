/**
 * Small RPC face probe — Eth Network / Lite / corner share the same ping shape.
 */
import { useEffect, useState } from "react";
import { pingHttpRpc } from "./rpcPing";
import { allowNow } from "./polite";

export type RpcHealthLine =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "up"; height: number; ms?: number }
  | { kind: "down"; error: string }
  | { kind: "mismatch"; got: number };

export function useRpcHealth(
  rpcUrl: string | null | undefined,
  expectChainId: number,
  gateKey = "rpc-health",
): RpcHealthLine {
  const [line, setLine] = useState<RpcHealthLine>({ kind: "idle" });

  useEffect(() => {
    const url = rpcUrl?.trim();
    if (!url) {
      setLine({ kind: "idle" });
      return;
    }
    if (!allowNow(`${gateKey}:${url}`, 12_000)) {
      return;
    }
    let cancel = false;
    setLine({ kind: "checking" });
    void pingHttpRpc(url, expectChainId).then((r) => {
      if (cancel) return;
      if (!r.ok) {
        if (r.chainId != null && r.chainId !== expectChainId) {
          setLine({ kind: "mismatch", got: r.chainId });
          return;
        }
        setLine({ kind: "down", error: r.error ?? "down" });
        return;
      }
      setLine({
        kind: "up",
        height: r.height ?? 0,
        ms: r.latencyMs,
      });
    });
    return () => {
      cancel = true;
    };
  }, [rpcUrl, expectChainId, gateKey]);

  return line;
}

export function rpcHealthLabel(line: RpcHealthLine, expectChainId: number): string {
  if (line.kind === "idle") return "RPC —";
  if (line.kind === "checking") return "RPC …";
  if (line.kind === "up") {
    return `RPC up · block ${line.height.toLocaleString()}${line.ms != null ? ` · ${line.ms}ms` : ""}`;
  }
  if (line.kind === "mismatch") {
    return `RPC mismatch · got ${line.got} · want ${expectChainId}`;
  }
  return `RPC down · ${line.error}`;
}
