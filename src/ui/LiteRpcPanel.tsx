/**
 * Lite RPC node face — own mini box, not Network dropdown chrome.
 */
import { useCallback, useEffect, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { useDesk } from "../desk/DeskContext";
import { pingHttpRpc } from "../lib/rpcPing";
import { allowNow } from "../lib/polite";
import {
  LITE_RPC_COMPOSE_HINT,
  LITE_RPC_GITLAB,
  LITE_RPC_HOSTED,
  LOCAL_RPC_URL,
  isLiteHostedRpc,
  isLocalRpc,
} from "../modules/rpc-endpoints";
import { PULSECHAIN } from "../modules/pulsechain";

const NETWORK_ID = "network-pulsechain";

type Props = {
  nodeId: string;
  mode: "local" | "hosted" | null;
};

export function LiteRpcPanel({ nodeId, mode }: Props) {
  const { updateNodeData } = useReactFlow();
  const { rpcUrl, setRpcUrl } = useDesk();
  const [probing, setProbing] = useState(false);
  const [line, setLine] = useState<string>("");
  const [copyHint, setCopyHint] = useState<string | null>(null);

  const activeLocal = isLocalRpc(rpcUrl);
  const activeHosted = isLiteHostedRpc(rpcUrl);

  const armDesk = useCallback(
    (url: string, nextMode: "local" | "hosted") => {
      setRpcUrl(url);
      updateNodeData(nodeId, { mode: nextMode });
      updateNodeData(NETWORK_ID, { selectedUrl: url });
    },
    [nodeId, setRpcUrl, updateNodeData],
  );

  const copy = useCallback(async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyHint(ok);
      window.setTimeout(() => setCopyHint(null), 2000);
    } catch {
      setCopyHint("copy failed");
    }
  }, []);

  const probe = useCallback(
    async (url: string, force = false) => {
      if (!force && !allowNow(`lite-rpc-ping:${url}`, 12_000)) return;
      setProbing(true);
      const r = await pingHttpRpc(url, PULSECHAIN.chainId);
      setLine(
        r.ok
          ? `${r.latencyMs}ms · #${r.height?.toLocaleString() ?? "?"} · ${
              isLocalRpc(url) ? "local" : "hosted"
            }`
          : `unreachable · ${r.error ?? "fail"}`,
      );
      setProbing(false);
    },
    [],
  );

  useEffect(() => {
    const url = activeLocal
      ? LOCAL_RPC_URL
      : activeHosted
        ? LITE_RPC_HOSTED
        : mode === "hosted"
          ? LITE_RPC_HOSTED
          : LOCAL_RPC_URL;
    void probe(url);
  }, [activeHosted, activeLocal, mode, probe]);

  return (
    <div className="lite-rpc-panel nodrag">
      <p className="hint">
        Mini personal RPC — not a public endpoint peer. Run the compose, then
        point the desk here. Never auto-starts.
      </p>

      <div className="lite-rpc-grid">
        <div className="lite-rpc-card">
          <div className="title">Your box · :8545</div>
          <div className="hint">DevJuyoung Lite · ~GB · Apache-2.0</div>
          <button
            type="button"
            className={activeLocal ? "primary" : undefined}
            onClick={() => armDesk(LOCAL_RPC_URL, "local")}
          >
            {activeLocal ? "Desk on local" : "Use local :8545"}
          </button>
          <button
            type="button"
            disabled={probing}
            onClick={() => void probe(LOCAL_RPC_URL, true)}
          >
            {probing ? "…" : "Probe local"}
          </button>
          <button
            type="button"
            onClick={() => void copy(LITE_RPC_GITLAB, "GitLab copied")}
            title={LITE_RPC_GITLAB}
          >
            Copy GitLab
          </button>
          <button
            type="button"
            onClick={() => void copy(LITE_RPC_COMPOSE_HINT, "compose path copied")}
            title={LITE_RPC_COMPOSE_HINT}
          >
            Copy compose path
          </button>
          <a
            className="hint"
            href={LITE_RPC_GITLAB}
            target="_blank"
            rel="noreferrer"
          >
            open pulsechain-lite-rpc
          </a>
        </div>

        <div className="lite-rpc-card">
          <div className="title">Shared spare</div>
          <div className="hint">
            Project Pi · not private · IP still visible
          </div>
          <button
            type="button"
            className={activeHosted ? "primary" : undefined}
            onClick={() => armDesk(LITE_RPC_HOSTED, "hosted")}
          >
            {activeHosted ? "Desk on shared" : "Use shared lite"}
          </button>
          <button
            type="button"
            disabled={probing}
            onClick={() => void probe(LITE_RPC_HOSTED, true)}
          >
            {probing ? "…" : "Probe shared"}
          </button>
        </div>
      </div>

      {line ? (
        <div className="hint truncate" title={line}>
          {line}
        </div>
      ) : null}
      {copyHint ? <div className="hint">{copyHint}</div> : null}
    </div>
  );
}
