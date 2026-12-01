/**
 * Desk RPC — top corner. Up or down, plus which endpoint.
 * Not a card on the map.
 */
import { useEffect, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import { rpcCall } from "../lib/rpcCall";
import { rpcProxyAllowed } from "../lib/rpcUrlPolicy";
import { deskChainProfile } from "../modules/desk-chains";

const CUSTOM_KEY = "pulse-sandbox-custom-rpcs";
const CUSTOM_CAP = 8;

function shortHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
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
  | { kind: "up"; height: number }
  | { kind: "mismatch"; got: number }
  | { kind: "down"; error: string };

export function RpcCorner() {
  const { chainId, rpcUrl, setRpcUrl } = useDesk();
  const profile = deskChainProfile(chainId);
  const selected = rpcUrl || profile.defaultRpcUrl;
  const options = profile.httpRpcs.filter((e) => e.kind === "http");
  const catalogHosts = options.map((o) => {
    try {
      return new URL(o.url).host;
    } catch {
      return "";
    }
  }).filter(Boolean);
  const [customs, setCustoms] = useState<string[]>(() => readCustom());
  const [draft, setDraft] = useState("");
  const [draftErr, setDraftErr] = useState<string | null>(null);
  const [ping, setPing] = useState<Ping | null>(null);

  useEffect(() => {
    if (!selected) return;
    let cancel = false;
    setPing(null);
    void (async () => {
      const chain = await rpcCall<string>(selected, "eth_chainId", [], {
        user: true,
        bypassCache: true,
      });
      if (cancel) return;
      if (!chain.ok) {
        setPing({ kind: "down", error: chain.error });
        return;
      }
      const got = Number.parseInt(chain.result, 16);
      if (!Number.isFinite(got)) {
        setPing({ kind: "down", error: "bad chainId" });
        return;
      }
      if (got !== chainId) {
        setPing({ kind: "mismatch", got });
        return;
      }
      const block = await rpcCall<string>(selected, "eth_blockNumber", [], {
        user: true,
      });
      if (cancel) return;
      if (!block.ok) {
        setPing({ kind: "down", error: block.error });
        return;
      }
      const height = Number.parseInt(block.result, 16);
      if (!Number.isFinite(height)) {
        setPing({ kind: "down", error: "bad block" });
        return;
      }
      setPing({ kind: "up", height });
    })();
    return () => {
      cancel = true;
    };
  }, [chainId, selected]);

  const state =
    !ping ? "checking" : ping.kind === "up" ? "up" : "down";
  const label =
    state === "up"
      ? "RPC up"
      : ping?.kind === "mismatch"
        ? "RPC mismatch"
        : state === "down"
          ? "RPC down"
          : "RPC …";
  const detail = !ping
    ? "Checking…"
    : ping.kind === "up"
      ? `block ${ping.height.toLocaleString()}`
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
        className={`rpc-corner-detail${ping?.kind === "mismatch" ? " rpc-corner-mismatch" : ""}`}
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
            {o.label ?? shortHost(o.url)}
          </option>
        ))}
        {extra.map((u) => (
          <option key={u} value={u}>
            {shortHost(u)}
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
          setDraftErr(null);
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
    </div>
  );
}
