/**
 * Desk RPC — top corner. Up or down, plus which endpoint.
 * Not a card on the map.
 */
import { useEffect, useMemo, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import { pingHttpRpcWithFailover } from "../lib/rpcPing";
import { rpcProxyAllowed } from "../lib/rpcUrlPolicy";
import { deskChainProfile } from "../modules/desk-chains";
import {
  isPublicRpcReachDown,
  subscribeReality,
} from "../modules/reality";
import {
  isLocalRpc,
  isLiteHostedRpc,
  LAB_ANVIL_SCRIPT,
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

function optionLabel(url: string, label?: string): string {
  if (isLocalRpc(url)) return label ?? "Anvil lab :8545";
  if (isLiteHostedRpc(url)) return `Lite · ${label ?? shortHost(url)}`;
  return label ?? shortHost(url);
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
      if (seen.has(u)) continue;
      seen.add(u);
      out.push(u);
      if (out.length >= CUSTOM_CAP) break;
    }
    return out;
  } catch {
    return [];
  }
}

/** hours-090 — keep pasted RPCs, cap, no duplicate row */
function rememberCustom(url: string): string[] {
  const next = [url, ...readCustom().filter((u) => u !== url)].slice(
    0,
    CUSTOM_CAP,
  );
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
  return next;
}

type Ping =
  | { kind: "up"; height: number; failover?: boolean; from?: string }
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
  const catalogHosts = useMemo(
    () =>
      options
        .map((o) => {
          try {
            return new URL(o.url).host;
          } catch {
            return "";
          }
        })
        .filter(Boolean),
    [options],
  );
  const [customs, setCustoms] = useState<string[]>(() => readCustom());
  const [draft, setDraft] = useState("");
  const [draftErr, setDraftErr] = useState<string | null>(null);
  const [ping, setPing] = useState<Ping | null>(null);
  const [reachPipeDown, setReachPipeDown] = useState(false);
  const customsKey = customs.join("|");

  useEffect(() => {
    const sync = () => setReachPipeDown(isPublicRpcReachDown());
    sync();
    return subscribeReality(sync);
  }, []);

  useEffect(() => {
    if (!selected) return;
    let cancel = false;
    setPing(null);
    void (async () => {
      const candidates = [...optionUrls, ...customs].filter(
        (u) => u && u !== selected,
      );
      const result = await pingHttpRpcWithFailover(
        selected,
        chainId,
        candidates,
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
        setRpcUrl(result.url);
        setPing({
          kind: "up",
          height: result.height ?? 0,
          failover: true,
          from: shortHost(selected),
        });
        return;
      }
      setPing({
        kind: "up",
        height: result.height ?? 0,
        failover: false,
      });
    })();
    return () => {
      cancel = true;
    };
    // customsKey stands in for customs[]
    // eslint-disable-next-line react-hooks/exhaustive-deps -- customs via key
  }, [chainId, selected, optionUrls, customsKey, setRpcUrl]);

  const state =
    !ping ? "checking" : ping.kind === "up" ? "up" : "down";
  const label =
    state === "up"
      ? ping?.kind === "up" && ping.failover
        ? "RPC failover"
        : "RPC up"
      : ping?.kind === "mismatch"
        ? "RPC mismatch"
        : state === "down"
          ? "RPC down"
          : "RPC …";
  const detail = !ping
    ? "Checking…"
    : ping.kind === "up"
      ? ping.failover && ping.from
        ? `block ${ping.height.toLocaleString()} · was ${ping.from}`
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
    const gate = rpcProxyAllowed(url.toString(), catalogHosts);
    if (!gate.ok) {
      setDraftErr(gate.error);
      return;
    }
    const href = url.toString();
    if (href === selected) {
      setDraft("");
      setDraftErr(null);
      return;
    }
    setCustoms(rememberCustom(href));
    setRpcUrl(href);
    setDraft("");
    setDraftErr(null);
  };

  const known = new Set(options.map((o) => o.url));
  const extra = customs.filter((u) => !known.has(u));

  return (
    <div className="rpc-corner nodrag" title={`${selected}\n${detail}`}>
      <span className={`rpc-corner-state rpc-corner-${state}`}>{label}</span>
      <span
        className={`rpc-corner-detail${ping?.kind === "mismatch" ? " rpc-corner-mismatch" : ""}${ping?.kind === "up" && ping.failover ? " rpc-corner-failover" : ""}`}
      >
        {detail}
      </span>
      <select
        className="rpc-corner-select"
        aria-label="Desk RPC"
        value={known.has(selected) || extra.includes(selected) ? selected : ""}
        onChange={(e) => {
          if (!e.target.value) return;
          setDraftErr(null);
          setRpcUrl(e.target.value);
        }}
      >
        {!known.has(selected) && !extra.includes(selected) ? (
          <option value="">{shortHost(selected)}</option>
        ) : null}
        {options.map((o) => (
          <option key={o.url} value={o.url}>
            {optionLabel(o.url, o.label)}
          </option>
        ))}
        {extra.map((u) => (
          <option key={u} value={u}>
            {optionLabel(u)}
          </option>
        ))}
      </select>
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
            const gate = rpcProxyAllowed(u.toString(), catalogHosts);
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
      {ping?.kind === "down" && isLocalRpc(selected) ? (
        <span
          className="rpc-corner-draft-err"
          title={`:8545 = Lite compose or ${LAB_ANVIL_SCRIPT} -KeepAnvil · npm run smoke:anvil-clearsign`}
        >
          :8545 down · Lite or Anvil · smoke:anvil-clearsign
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
