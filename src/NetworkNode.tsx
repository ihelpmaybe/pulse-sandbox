import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import { useDesk } from "./desk/DeskContext";
import {
  pingHttpRpc,
  pingHttpRpcWithFailover,
  type PingResolved,
} from "./lib/rpcPing";
import { allowNow, politeStats } from "./lib/polite";
import {
  DESK_CHAINS,
  deskChainProfile,
  filterDeskChains,
} from "./modules/desk-chains";
import { PULSECHAIN } from "./modules/pulsechain";
import {
  LAB_ANVIL_SCRIPT,
  isLiteHostedRpc,
  isLocalRpc,
} from "./modules/rpc-endpoints";
import { ValidatorDepositFold } from "./ui/ValidatorDepositFold";
import { ensureInjectedChain, getInjectedProvider } from "./wallet/eip1193";

export type NetworkNodeData = {
  label: string;
  chainId: number;
  currency: string;
  explorer: string;
  selectedUrl: string;
};

export type NetworkFlowNode = Node<NetworkNodeData, "network">;

function shortUrl(url: string) {
  try {
    const u = new URL(url);
    return u.host + (u.pathname === "/" ? "" : u.pathname);
  } catch {
    return url;
  }
}

export function NetworkNode({ id }: NodeProps<NetworkFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const {
    chainId,
    rpcUrl,
    setRpcUrl,
    setDeskChain,
    isPulseHome,
    addressSource,
  } = useDesk();
  const profile = deskChainProfile(chainId);
  const selected = rpcUrl || profile.defaultRpcUrl;
  const [chainQuery, setChainQuery] = useState("");
  const [showTestnets, setShowTestnets] = useState(false);
  const [ping, setPing] = useState<PingResolved | null>(null);
  const [homeHint, setHomeHint] = useState<string | null>(null);
  const [lastGood, setLastGood] = useState<PingResolved | null>(null);
  const [probing, setProbing] = useState(false);
  const [failoverHint, setFailoverHint] = useState<string | null>(null);
  const [copyHint, setCopyHint] = useState<string | null>(null);
  const labAnvil = isPulseHome && isLocalRpc(selected);

  const chainChoices = useMemo(
    () =>
      filterDeskChains(chainQuery, {
        includeTestnets: showTestnets,
        limit: 100,
      }),
    [chainQuery, showTestnets],
  );

  const httpRpcs = profile.httpRpcs.filter((e) => e.kind === "http");

  const copyLabScript = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(LAB_ANVIL_SCRIPT);
      setCopyHint("path copied");
      window.setTimeout(() => setCopyHint(null), 2000);
    } catch {
      setCopyHint("copy failed");
    }
  }, []);

  useEffect(() => {
    updateNodeData(id, {
      label: profile.label,
      chainId: profile.chainId,
      currency: profile.currency,
      explorer: profile.explorer,
      selectedUrl: selected,
    });
  }, [
    id,
    profile.chainId,
    profile.currency,
    profile.explorer,
    profile.label,
    selected,
    updateNodeData,
  ]);

  const selectRpc = useCallback(
    (url: string) => {
      setRpcUrl(url);
      setFailoverHint(null);
      setPing(null);
      setLastGood(null);
    },
    [setRpcUrl],
  );

  const selectChain = useCallback(
    (next: number) => {
      if (next === chainId) return;
      setDeskChain(next);
      setFailoverHint(null);
      setPing(null);
      setLastGood(null);
      setHomeHint(null);
      if (addressSource === "injected") {
        const provider = getInjectedProvider();
        const nextRpc = deskChainProfile(next).defaultRpcUrl || selected;
        if (provider) {
          void ensureInjectedChain(next, nextRpc, provider)
            .then(() => {
              setHomeHint(
                `Browser wallet switched to ${deskChainProfile(next).label}`,
              );
            })
            .catch((e) => {
              setHomeHint(
                e instanceof Error
                  ? e.message
                  : "Wallet did not switch chains — approve the prompt",
              );
            });
        }
      }
    },
    [addressSource, chainId, selected, setDeskChain],
  );

  const probeActive = useCallback(
    async (opts?: { failover?: boolean; force?: boolean }) => {
      if (!opts?.force && !allowNow(`net-ping:${selected}:${chainId}`, 15_000)) {
        return;
      }
      setProbing(true);
      const useFailover = opts?.failover ?? !labAnvil;
      const packUrls = httpRpcs.map((e) => e.url);
      let result: PingResolved;
      if (useFailover) {
        result = await pingHttpRpcWithFailover(
          selected,
          chainId,
          isPulseHome ? undefined : packUrls,
        );
        if (result.ok && result.failover && result.url !== selected) {
          selectRpc(result.url);
          setFailoverHint(
            `failover · ${shortUrl(selected)} down → ${shortUrl(result.url)} (${result.tried} tried)`,
          );
        } else if (!result.ok) {
          setFailoverHint(
            result.tried && result.tried > 1
              ? `all ${result.tried} endpoints down · last: ${result.error ?? "fail"}`
              : null,
          );
        } else {
          setFailoverHint(null);
        }
      } else {
        const one = await pingHttpRpc(selected, chainId);
        result = { ...one, url: selected, tried: 1 };
        if (!one.ok) {
          setFailoverHint(
            `lab-only · offline — run .\\${LAB_ANVIL_SCRIPT} -KeepAnvil (no auto-start)`,
          );
        } else {
          setFailoverHint(null);
        }
      }
      setPing(result);
      if (result.ok) setLastGood(result);
      setProbing(false);
    },
    [chainId, httpRpcs, isPulseHome, labAnvil, selectRpc, selected],
  );

  useEffect(() => {
    void probeActive();
  }, [probeActive]);

  const options = useMemo(
    () =>
      httpRpcs.map((ep) => ({
        url: ep.url,
        label: ep.label ?? shortUrl(ep.url),
      })),
    [httpRpcs],
  );

  const goodFace = lastGood?.ok ? lastGood : ping?.ok ? ping : null;
  const devHint = import.meta.env.DEV ? ` · ${politeStats().hint}` : "";
  const pingLine =
    probing && goodFace
      ? `${goodFace.latencyMs}ms · #${goodFace.height?.toLocaleString()}${
          goodFace.failover ? " · failover" : ""
        } · recheck…${devHint}`
      : probing
        ? `probing…${devHint}`
        : ping?.ok
          ? `${ping.latencyMs}ms · #${ping.height?.toLocaleString()}${
              ping.failover ? " · failover" : ""
            }${devHint}`
          : ping?.error && lastGood?.ok
            ? `${lastGood.latencyMs}ms · #${lastGood.height?.toLocaleString()} · last-good · probe failed${devHint}`
            : ping?.error
              ? `unreachable · ${ping.error}${devHint}`
              : "probing…";

  const selectValue =
    chainChoices.some((c) => c.chainId === chainId) ||
    DESK_CHAINS.some((c) => c.chainId === chainId)
      ? chainId
      : chainId;

  return (
    <div className="react-flow__node-network">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{profile.label}</div>
        {profile.explorer ? (
          <a
            className="hint nodrag net-explorer"
            href={profile.explorer}
            target="_blank"
            rel="noreferrer"
          >
            explorer
          </a>
        ) : null}
      </div>

      <label className="net-rpc nodrag">
        <span className="net-rpc-label">
          Networks · {DESK_CHAINS.length} EVM catalogs
        </span>
        <input
          type="text"
          className="nodrag nowheel"
          value={chainQuery}
          onChange={(e) => setChainQuery(e.target.value)}
          placeholder="Filter name / id / symbol"
          aria-label="Filter chains"
        />
        <select
          className="nodrag nowheel"
          value={selectValue}
          onChange={(e) => selectChain(Number(e.target.value))}
          aria-label="Desk chain"
        >
          {!chainChoices.some((c) => c.chainId === chainId) ? (
            <option value={chainId}>
              {profile.label} · {chainId}
            </option>
          ) : null}
          {chainChoices.map((c) => (
            <option key={c.chainId} value={c.chainId}>
              {c.label} · {c.chainId}
              {c.testnet ? " (test)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="hint nodrag" style={{ display: "flex", gap: 6 }}>
        <input
          type="checkbox"
          checked={showTestnets}
          onChange={(e) => setShowTestnets(e.target.checked)}
        />
        Show testnets
      </label>

      <div className="meta">
        chainId <strong>{chainId}</strong> · {profile.currency}
        {labAnvil ? (
          <span className="hint" title="Foundry fork — Pulse lab">
            {" "}
            · lab Anvil
          </span>
        ) : null}
        {!isPulseHome ? (
          <span className="hint"> · not Pulse home</span>
        ) : null}
      </div>
      {!isPulseHome ? (
        <div className="hint warn">
          Desk is on another chain — Pulse DEX / lend / HEX need PulseChain.
          One click below returns home (Ethereum card stays for CEX/Omni).
        </div>
      ) : null}
      {!isPulseHome ? (
        <button
          type="button"
          className="nodrag primary"
          onClick={() => {
            const pulseRpc =
              deskChainProfile(PULSECHAIN.chainId).defaultRpcUrl || selected;
            setDeskChain(PULSECHAIN.chainId);
            setHomeHint(null);
            if (addressSource === "injected") {
              const provider = getInjectedProvider();
              if (provider) {
                void ensureInjectedChain(
                  PULSECHAIN.chainId,
                  pulseRpc,
                  provider,
                )
                  .then(() => {
                    setHomeHint(
                      "Browser wallet switched to PulseChain · desk home",
                    );
                  })
                  .catch((e) => {
                    setHomeHint(
                      e instanceof Error
                        ? e.message
                        : "Wallet did not switch to PulseChain — approve the chain switch",
                    );
                  });
              } else {
                setHomeHint(
                  "Desk on PulseChain · Connect wallet to sync the extension",
                );
              }
            } else {
              setHomeHint("Desk on PulseChain · product home");
            }
          }}
          title="Switch desk back to PulseChain (369) — browser wallet switches too when connected"
        >
          Back to PulseChain
        </button>
      ) : null}
      {homeHint ? <div className="hint">{homeHint}</div> : null}

      <label className="net-rpc nodrag">
        <span className="net-rpc-label">Endpoint</span>
        <select
          className="nodrag nowheel"
          value={selected}
          onChange={(e) => selectRpc(e.target.value)}
          aria-label="Desk network endpoint"
          disabled={options.length === 0 && !selected}
        >
          {options.length === 0 && !selected ? (
            <option value="">No public endpoint in catalog</option>
          ) : null}
          {selected && !options.some((o) => o.url === selected) ? (
            <option value={selected}>{shortUrl(selected)}</option>
          ) : null}
          {isLiteHostedRpc(selected) && isPulseHome ? (
            <option value={selected}>
              Lite shared (armed from Lite network node)
            </option>
          ) : null}
          {options.map((o) => (
            <option key={o.url} value={o.url}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="nodrag"
          disabled={probing || !selected}
          onClick={() => void probeActive({ force: true })}
          title={labAnvil ? "Probe lab Anvil" : "Probe selected endpoint"}
        >
          {probing ? "…" : "Probe"}
        </button>
      </label>
      {!options.some((o) => o.url === selected) && selected ? (
        <div className="hint truncate" title={selected}>
          Active · {shortUrl(selected)}
        </div>
      ) : null}
      <div className="hint truncate" title={selected}>
        {pingLine}
      </div>
      {failoverHint ? (
        <div className="hint truncate" title={failoverHint}>
          {failoverHint}
        </div>
      ) : null}
      {labAnvil ? (
        <div className="net-lab nodrag">
          <button
            type="button"
            className="nodrag"
            onClick={() => void copyLabScript()}
            title={`Copy ${LAB_ANVIL_SCRIPT}`}
          >
            Copy lab script
          </button>
          <span className="hint" title={LAB_ANVIL_SCRIPT}>
            {LAB_ANVIL_SCRIPT}
            {copyHint ? ` · ${copyHint}` : ""}
          </span>
        </div>
      ) : null}
      {!labAnvil && ping && !ping.ok && options.length > 1 ? (
        <button
          type="button"
          className="nodrag"
          disabled={probing}
          onClick={() => void probeActive({ failover: true, force: true })}
        >
          Try next endpoint
        </button>
      ) : null}
      {isPulseHome ? <ValidatorDepositFold /> : null}
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makePulseNetworkNode(
  position = { x: 80, y: 160 },
): NetworkFlowNode {
  const pulse = deskChainProfile(PULSECHAIN.chainId);
  return {
    id: "network-pulsechain",
    type: "network",
    position,
    data: {
      label: pulse.label,
      chainId: pulse.chainId,
      currency: pulse.currency,
      explorer: pulse.explorer,
      selectedUrl: pulse.defaultRpcUrl,
    },
    deletable: false,
  };
}

export function makePulseRpcNode(position = { x: 320, y: 80 }) {
  return makePulseNetworkNode(position);
}
