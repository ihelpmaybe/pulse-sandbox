/**
 * Desk RPC — top corner. Up or down, plus which endpoint.
 * Not a card on the map.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import { pingHttpRpcWithFailover } from "../lib/rpcPing";
import { customRpcPasteAllowed } from "../lib/rpcUrlPolicy";
import {
  SOVEREIGN_READ_BADGE,
  sovereignReadFromCornerPing,
} from "../lib/sovereignRead";
import { deskChainProfile } from "../modules/desk-chains";
import {
  isPublicRpcReachDown,
  subscribeReality,
} from "../modules/reality";
import {
  isCacheProxyRpc,
  isLocalRpc,
  isLiteHostedRpc,
  LAB_ANVIL_SCRIPT,
  LOCAL_RPC_URL,
} from "../modules/rpc-endpoints";

const CUSTOM_KEY = "pulse-sandbox-custom-rpcs";
const CUSTOM_CAP = 8;

function shortHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

function optionLabel(url: string, source: "Public" | "Custom", label?: string): string {
  if (isLocalRpc(url)) return "Local :8545 · your mini RPC or Anvil lab fork";
  if (isCacheProxyRpc(url)) {
    return "Cache proxy :8546 · upstream cache, not sovereign full node";
  }
  if (isLiteHostedRpc(url)) return `Shared Lite RPC · ${shortHost(url)}`;
  return `${source} RPC · ${label ?? shortHost(url)}`;
}

function readCustom(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    const urls = parsed.filter((x): x is string => typeof x === "string");
    const seen = new Set<string>();
    const out: string[] = [];
    for (const u of urls) {
      if (seen.has(u) || !customRpcPasteAllowed(u).ok) continue;
      seen.add(u);
      out.push(u);
      if (out.length >= CUSTOM_CAP) break;
    }
    return out;
  } catch {
    return [];
  }
}

/** Keep pasted RPC URLs deduplicated up to the cap. */
function rememberCustom(url: string, customs: string[]) {
  if (!customRpcPasteAllowed(url).ok) {
    return { urls: customs, saved: false };
  }
  const next = [...new Set([url, ...customs, ...readCustom()])].slice(0, CUSTOM_CAP);
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
    return { urls: next, saved: true };
  } catch {
    return { urls: next, saved: false };
  }
}

type Ping =
  | { kind: "up"; height: number; chainId?: number; failover?: boolean; from?: string }
  | { kind: "mismatch"; got: number }
  | { kind: "down"; error: string };

export function RpcCorner() {
  const { chainId, rpcUrl, setRpcUrl } = useDesk();
  const profile = deskChainProfile(chainId);
  const selected = rpcUrl || profile.defaultRpcUrl;
  /* Corner = Network face — Lite hosted stays on the Lite node */
  const options = useMemo(
    () =>
      profile.httpRpcs.filter((e) => e.kind === "http" && e.face !== "lite"),
    [profile.httpRpcs],
  );
  const optionUrls = useMemo(() => options.map((o) => o.url), [options]);
  const [customs, setCustoms] = useState<string[]>(() => readCustom());
  const [draft, setDraft] = useState("");
  const [draftErr, setDraftErr] = useState<string | null>(null);
  const [sessionOnly, setSessionOnly] = useState(false);
  const [ping, setPing] = useState<Ping | null>(null);
  const [retry, setRetry] = useState(0);
  const [failover, setFailover] = useState<{ url: string; from: string; chainId: number } | null>(null);
  const [reachPipeDown, setReachPipeDown] = useState(false);
  const [anvilCopyHint, setAnvilCopyHint] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const customsRef = useRef(customs);
  customsRef.current = customs;
  const customsKey = customs.join("|");

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const sync = () => setReachPipeDown(isPublicRpcReachDown());
    sync();
    return subscribeReality(sync);
  }, []);

  useEffect(() => {
    if (!selected) {
      setPing(null);
      return;
    }
    let cancel = false;
    setPing(null);
    void (async () => {
      const candidates = [...optionUrls, ...customsRef.current].filter(
        (u) => u && u !== selected && !isLocalRpc(u) && !isLiteHostedRpc(u),
      );
      const result = await pingHttpRpcWithFailover(
        selected,
        chainId,
        isLocalRpc(selected) ? [] : candidates,
      );
      if (cancel) return;
      if (!result.ok) {
        if (result.chainId != null && result.chainId !== chainId) {
          setPing({ kind: "mismatch", got: result.chainId });
          return;
        }
        setPing({ kind: "down", error: result.error ?? "down" });
        return;
      }
      if (result.failover && result.url && result.url !== selected) {
        const from = shortHost(selected) + (result.activeChainId == null ? "" : ` (chain ${result.activeChainId})`);
        setFailover({ url: result.url, from, chainId });
        setRpcUrl(result.url);
        setPing({
          kind: "up",
          height: result.height ?? 0,
          failover: true,
          from,
        });
        return;
      }
      setPing({
        kind: "up",
        height: result.height ?? 0,
        chainId: result.chainId,
        failover: false,
      });
    })();
    return () => {
      cancel = true;
    };
  }, [chainId, selected, optionUrls, customsKey, setRpcUrl, retry]);

  const from = failover?.chainId === chainId && failover.url === selected ? failover.from : undefined;

  const state =
    !ping ? "checking" : ping.kind === "up" ? "up" : "down";
  const label =
    state === "up"
      ? ping?.kind === "up" && (ping.failover || from)
        ? "RPC failover"
        : "RPC up"
      : ping?.kind === "mismatch"
        ? `Wrong RPC chain ${ping.got} · expected ${chainId}`
        : state === "down"
          ? "RPC down"
          : "RPC …";
  const detail = !ping
    ? "Checking…"
    : ping.kind === "up"
      ? ping.from || from
        ? `block ${ping.height.toLocaleString()} · was ${ping.from ?? from}`
        : isLocalRpc(selected) && ping.chainId != null
          ? `local chain ${ping.chainId} · block ${ping.height.toLocaleString()}`
          : `block ${ping.height.toLocaleString()}${import.meta.env.DEV ? " · user ping" : ""}`
      : ping.kind === "mismatch"
        ? `got ${ping.got} · desk ${chainId}`
        : ping.error;

  const applyDraft = () => {
    const next = draft.trim();
    if (!next) return;
    let url: URL;
    try {
      url = new URL(next);
    } catch {
      setDraftErr("bad url");
      return;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      setDraftErr("http or https only");
      return;
    }
    const gate = customRpcPasteAllowed(url.toString());
    if (!gate.ok) {
      setDraftErr(gate.error);
      return;
    }
    const href = url.toString();
    const result = rememberCustom(href, customs);
    setCustoms(result.urls);
    setSessionOnly(!result.saved);
    setFailover(null);
    setRpcUrl(href);
    setDraft("");
    setDraftErr(null);
  };

  const known = new Set(options.map((o) => o.url));
  const extra = customs.filter((u) => !known.has(u));
  const sovereignRead =
  profile.home &&
  sovereignReadFromCornerPing(selected, chainId, ping);

  return (
    <div className="rpc-corner nodrag" title={`${selected}\n${detail}`}>
      {profile.testnet && (
        <span className="rpc-corner-detail">Lab · desk set to {profile.label}</span>
      )}
      {sovereignRead ? (
        <span
          className="rpc-corner-detail rpc-corner-sovereign"
          title="Optional — desk runs fine on public RPC without your mini box"
        >
          {SOVEREIGN_READ_BADGE}
        </span>
      ) : null}
      <span role="status" className={`rpc-corner-state rpc-corner-${state}`}>{label}</span>
      <span
        className={`rpc-corner-detail${ping?.kind === "mismatch" ? " rpc-corner-mismatch" : ""}${ping?.kind === "up" && (ping.failover || from) ? " rpc-corner-failover" : ""}`}
      >
        {detail}
      </span>
      {ping && ping.kind !== "up" && (
        <button type="button" onClick={() => { setPing(null); setRetry(n => n + 1); }}>
          Retry RPC
        </button>
      )}
      {profile.home && ping && ping.kind !== "up" && isLocalRpc(selected) && (
        <button
          type="button"
          title={profile.defaultRpcUrl}
          onClick={() => {
            setFailover(null);
            setPing(null);
            setRpcUrl(profile.defaultRpcUrl);
          }}
        >
          Use public PulseChain RPC
        </button>
      )}
      <select
        className="rpc-corner-select"
        aria-label="Desk RPC"
        value={known.has(selected) || extra.includes(selected) ? selected : ""}
        onChange={(e) => {
          if (!e.target.value) return;
          setDraftErr(null);
          setFailover(null);
          setRpcUrl(e.target.value);
        }}
      >
        {!known.has(selected) && !extra.includes(selected) ? (
          <option value="">{selected ? optionLabel(selected, "Custom") : "Choose RPC"}</option>
        ) : null}
        {options.map((o) => (
          <option key={o.url} value={o.url}>
            {optionLabel(o.url, "Public", o.label)}
          </option>
        ))}
        {extra.map((u) => (
          <option key={u} value={u}>
            {optionLabel(u, "Custom")}
          </option>
        ))}
      </select>
      {known.has(LOCAL_RPC_URL) && !isLocalRpc(selected) && (
        <button
          type="button"
          title={LOCAL_RPC_URL}
          onClick={() => {
            setDraftErr(null);
            setFailover(null);
            setRpcUrl(LOCAL_RPC_URL);
          }}
        >
          Use local :8545
        </button>
      )}
      <input
        className="rpc-corner-custom"
        aria-label="Custom RPC URL"
        placeholder="Paste your RPC"
        value={draft}
        spellCheck={false}
        onChange={(e) => {
          setDraft(e.target.value);
          if (!e.target.value.trim()) {
            setDraftErr(null);
            return;
          }
          try {
            const u = new URL(e.target.value.trim());
            if (u.protocol !== "https:" && u.protocol !== "http:") {
              setDraftErr("http or https only");
              return;
            }
            const gate = customRpcPasteAllowed(u.toString());
            setDraftErr(gate.ok ? null : gate.error);
          } catch {
            setDraftErr("bad url");
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") applyDraft();
        }}
        onBlur={applyDraft}
      />
      {draftErr ? (
        <span className="rpc-corner-draft-err" title={draftErr}>
          {draftErr}
        </span>
      ) : null}
      {sessionOnly && (
        <span role="status" className="rpc-corner-detail">
          Custom RPC list is available for this session. Browser storage could not save it.
        </span>
      )}
      {ping?.kind === "down" && isLocalRpc(selected) ? (
        <span className="rpc-corner-anvil-down nodrag">
          <span
            className="rpc-corner-draft-err"
            title={`:8545 = Lite compose or ${LAB_ANVIL_SCRIPT} -KeepAnvil · npm run smoke:anvil-clearsign`}
          >
            :8545 down · start Lite or Anvil lab
          </span>
          <button
            type="button"
            title={`Copy ${LAB_ANVIL_SCRIPT} · run with -KeepAnvil from repo root`}
            onClick={() => {
              const showHint = (text: string) => {
                setAnvilCopyHint(text);
                if (copyTimerRef.current !== null) {
                  window.clearTimeout(copyTimerRef.current);
                }
                copyTimerRef.current = window.setTimeout(() => {
                  copyTimerRef.current = null;
                  setAnvilCopyHint(null);
                }, 2500);
              };
              const clipboard = navigator.clipboard;
              if (!clipboard?.writeText) {
                showHint("Copy failed — select manually");
                return;
              }
              void clipboard.writeText(LAB_ANVIL_SCRIPT).then(
                () => showHint("Anvil script path copied"),
                () => showHint("Copy failed — select manually"),
              );
            }}
          >
            Copy Anvil script
          </button>
          {anvilCopyHint ? (
            <span className="rpc-corner-detail" role="status">
              {anvilCopyHint}
            </span>
          ) : null}
        </span>
      ) : null}
      {reachPipeDown && ping?.kind === "up" ? (
        <span
          className="rpc-corner-failover"
          title="Desk Reach: publicnode probe down — your corner RPC may still work; public pipe looks dead"
        >
          reach · public RPC pipe down
        </span>
      ) : null}
    </div>
  );
}
