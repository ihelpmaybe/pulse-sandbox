/**
 * Lite RPC node face — own mini box, not Network dropdown chrome.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { useDesk } from "../desk/DeskContext";
import { armDeskChain } from "../desk/armDeskChain";
import { pingHttpRpc } from "../lib/rpcPing";
import { allowNow } from "../lib/polite";
import {
  LAB_ANVIL_SCRIPT,
  LOCAL_RPC_PORT_COLLISION_NOTE,
  LITE_RPC_COMPOSE_HINT,
  LITE_RPC_GITLAB,
  LITE_RPC_HOSTED,
  LOCAL_RPC_URL,
  isLiteHostedRpc,
  isLocalRpc,
} from "../modules/rpc-endpoints";
import { SOVEREIGN_READ_BADGE } from "../lib/sovereignRead";
import { rpcHealthLabel, useRpcHealth } from "../lib/useRpcHealth";
import {
  LITE_RPC_PIN_IMAGES_CMD,
  LITE_RPC_START_PINNED_CMD,
} from "../modules/lite-rpc";
import { isLiteHostedReachUp, subscribeReality } from "../modules/reality";
import { PULSECHAIN } from "../modules/pulsechain";

const NETWORK_ID = "network-pulsechain";
const pinImagesCommand = LITE_RPC_PIN_IMAGES_CMD;
const startPinnedCommand = LITE_RPC_START_PINNED_CMD;

type Props = {
  nodeId: string;
  mode: "local" | "hosted" | null;
};

function shortRpcHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url.slice(0, 48);
  }
}

export function LiteRpcPanel({ nodeId, mode }: Props) {
  const { updateNodeData } = useReactFlow();
  const { rpcUrl, setRpcUrl, setDeskChain, addressSource, chainId } = useDesk();
  const [probing, setProbing] = useState(false);
  const [line, setLine] = useState<string>("");
  const [localHint, setLocalHint] = useState<string | null>(null);
  const [armErr, setArmErr] = useState<string | null>(null);
  const [copyHint, setCopyHint] = useState<string | null>(null);
  const [hostedReachUp, setHostedReachUp] = useState(false);
  const mountedRef = useRef(true);
  const opSeqRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const sync = () => setHostedReachUp(isLiteHostedReachUp());
    sync();
    return subscribeReality(sync);
  }, []);

  /** Single desk endpoint from Network / corner paste; this card does not keep a separate URL. */
  const deskEndpoint = (rpcUrl && rpcUrl.trim()) || LOCAL_RPC_URL;
  const activeLocal = chainId === PULSECHAIN.chainId && isLocalRpc(deskEndpoint);
  const activeHosted = chainId === PULSECHAIN.chainId && isLiteHostedRpc(deskEndpoint);
  const localHealth = useRpcHealth(
    activeLocal ? LOCAL_RPC_URL : null,
    PULSECHAIN.chainId,
    "lite-rpc-sovereign",
  );
  const sovereignOn =
    activeLocal && localHealth.kind === "up";

  const armDesk = useCallback(
    async (url: string, nextMode: "local" | "hosted") => {
      const seq = ++opSeqRef.current;
      setArmErr(null);
      setProbing(true);
      try {
        const r = await pingHttpRpc(url, PULSECHAIN.chainId);
        if (!mountedRef.current || opSeqRef.current !== seq) return;
        if (r.chainId != null && r.chainId !== PULSECHAIN.chainId) {
          setLocalHint(null);
          setArmErr(`wrong chain ${r.chainId} · need ${PULSECHAIN.chainId}`);
          setLine(`wrong chain · got ${r.chainId}`);
          return;
        }
        if (!r.ok) {
          if (isLocalRpc(url)) {
            setLocalHint(
              ":8545 = Anvil or your Lite box — desk never auto-starts. Start one, then arm.",
            );
          }
          setArmErr(r.error ?? "unreachable");
          setLine(`unreachable · ${r.error ?? "fail"}`);
          return;
        }
        if (r.chainId == null) {
          setArmErr("RPC did not report its chain ID.");
          return;
        }
        setLocalHint(null);
        const result = await armDeskChain({
          chainId: PULSECHAIN.chainId, rpcUrl: url, setDeskChain, setRpcUrl, addressSource,
        });
        if (!mountedRef.current || opSeqRef.current !== seq) return;
        updateNodeData(nodeId, { mode: nextMode });
        updateNodeData(NETWORK_ID, { selectedUrl: url });
        setLine(
          `${r.latencyMs}ms · #${r.height?.toLocaleString() ?? "?"} · ${nextMode} · ${result.hint ?? "PulseChain"}`,
        );
      } catch (e) {
        if (!mountedRef.current || opSeqRef.current !== seq) return;
        const msg = e instanceof Error ? e.message : "arm failed";
        setArmErr(msg);
        setLine(`arm failed · ${msg}`);
      } finally {
        if (mountedRef.current && opSeqRef.current === seq) {
          setProbing(false);
        }
      }
    },
    [addressSource, nodeId, setDeskChain, setRpcUrl, updateNodeData],
  );

  const scheduleClearCopyHint = useCallback(() => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      if (mountedRef.current) setCopyHint(null);
    }, 2000);
  }, []);

  const copy = useCallback(async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      if (!mountedRef.current) return;
      setCopyHint(ok);
      scheduleClearCopyHint();
    } catch {
      if (!mountedRef.current) return;
      setCopyHint("copy failed");
      scheduleClearCopyHint();
    }
  }, [scheduleClearCopyHint]);

  const probe = useCallback(async (url: string, force = false) => {
    if (!force && !allowNow(`lite-rpc-ping:${url}`, 12_000)) return;
    const seq = ++opSeqRef.current;
    setProbing(true);
    try {
      const r = await pingHttpRpc(url, PULSECHAIN.chainId);
      if (!mountedRef.current || opSeqRef.current !== seq) return;
      const kind = isLocalRpc(url)
        ? "local"
        : isLiteHostedRpc(url)
          ? "hosted"
          : "desk";
      if (!r.ok && isLocalRpc(url)) {
        setLocalHint(
          ":8545 = Anvil or your Lite box — desk never auto-starts. Start one, then probe.",
        );
      } else if (r.ok && isLocalRpc(url)) {
        setLocalHint(null);
      }
      setLine(
        r.ok
          ? `${r.latencyMs}ms · #${r.height?.toLocaleString() ?? "?"} · ${kind}`
          : r.chainId != null && r.chainId !== PULSECHAIN.chainId
            ? `wrong chain · got ${r.chainId}`
            : `unreachable · ${r.error ?? "fail"}`,
      );
    } catch (e) {
      if (!mountedRef.current || opSeqRef.current !== seq) return;
      setLine(`unreachable · ${e instanceof Error ? e.message : "fail"}`);
    } finally {
      if (mountedRef.current && opSeqRef.current === seq) {
        setProbing(false);
      }
    }
  }, []);

  useEffect(() => {
    void probe(deskEndpoint);
  }, [deskEndpoint, probe]);

  return (
    <div className="lite-rpc-panel nodrag">
      <p className="hint">
        Optional — the desk works on public RPC without your mini box. To read
        through your own PulseChain node, start the Lite RPC compose on this
        computer. Choose Probe local to check its chain and block height, then
        Use local :8545 to switch the desk.
      </p>
      <p className="hint law" title={LOCAL_RPC_PORT_COLLISION_NOTE}>
        {LOCAL_RPC_PORT_COLLISION_NOTE}
      </p>
      {sovereignOn ? (
        <div
          className="hint lite-rpc-sovereign-badge"
          title="Local mini probe up on Pulse 369 — not required for the rest of the desk"
        >
          {SOVEREIGN_READ_BADGE} · {rpcHealthLabel(localHealth, PULSECHAIN.chainId)}
        </div>
      ) : null}
      <div className="hint law" title={deskEndpoint}>
        Desk RPC · {shortRpcHost(deskEndpoint)}
        {mode && !activeLocal && !activeHosted ? ` · card mode ${mode}` : ""}
      </div>
      <button
        type="button"
        disabled={probing}
        onClick={() => void probe(deskEndpoint, true)}
      >
        {probing ? "…" : "Probe desk RPC"}
      </button>

      <div className="lite-rpc-grid">
        <div className="lite-rpc-card">
          <div className="title">Your box · :8545</div>
          <div className="hint">Compose file in the linked Lite RPC repository · {LITE_RPC_COMPOSE_HINT}</div>
          <p className="hint">
            Before setup, check the node configuration for disk requirements and
            expected sync time. Reads at older blocks depend on how much history
            the endpoint retains.
          </p>
          <button
            type="button"
            className={activeLocal ? "primary" : undefined}
            disabled={probing}
            onClick={() => void armDesk(LOCAL_RPC_URL, "local")}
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
          <details>
            <summary>Private reads with an AI tool</summary>
            <p className="hint">
              For a private balance or contract lookup, use a fully synced node
              you run on this computer. Check that the tool sends its RPC
              request to that node at {LOCAL_RPC_URL}. A tool with its own RPC
              setting needs that endpoint selected there too.
            </p>
            <p className="hint">
              A local proxy or fork can forward lookups to its upstream
              provider. Any addresses or results you share in a hosted AI
              conversation are also visible to that service.
            </p>
          </details>
          <details>
            <summary>Pin the local node version</summary>
            <p className="hint">
              From the Lite RPC repository root, run the first command once to
              record the image digests. After it succeeds, use the second
              command for each start. Regenerate the lock when you choose to upgrade.
            </p>
            <code>{pinImagesCommand}</code>
            <button type="button" onClick={() => void copy(pinImagesCommand, "pin command copied")}>
              Copy pin command
            </button>
            <code>{startPinnedCommand}</code>
            <button type="button" onClick={() => void copy(startPinnedCommand, "start command copied")}>
              Copy pinned start command
            </button>
          </details>
          <button
            type="button"
            onClick={() => void copy(LAB_ANVIL_SCRIPT, "Anvil script path copied")}
            title={`${LAB_ANVIL_SCRIPT} · -KeepAnvil`}
          >
            Copy Anvil script
          </button>
          <a
            className="hint"
            href={LITE_RPC_GITLAB}
            target="_blank"
            rel="noreferrer"
          >
            open pulsechain-lite-rpc
          </a>
          <div className="hint" title="Lab fork script · keeps Anvil on :8545">
            Lab: {LAB_ANVIL_SCRIPT} · -KeepAnvil
          </div>
          {localHint ? (
            <div className="hint lite-rpc-local-warn" title={localHint}>
              {localHint}
            </div>
          ) : null}
        </div>

        <div className="lite-rpc-card">
          <div className="title">Shared spare</div>
          <div className="hint">
            Project Pi · not private · IP still visible
            {hostedReachUp ? " · Reach: up" : ""}
          </div>
          <button
            type="button"
            className={activeHosted ? "primary" : undefined}
            disabled={probing}
            onClick={() => void armDesk(LITE_RPC_HOSTED, "hosted")}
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
      {armErr ? (
        <div className="hint lite-rpc-arm-err" title={armErr}>
          Arm blocked · {armErr}
        </div>
      ) : null}
      {copyHint ? <div className="hint">{copyHint}</div> : null}
    </div>
  );
}
