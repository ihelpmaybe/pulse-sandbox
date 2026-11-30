/**
 * Desk RPC — top corner. Up or down, plus which endpoint.
 * Not a card on the map.
 */
import { useEffect, useState } from "react";
import { useDesk } from "../desk/DeskContext";
import { rpcCall } from "../lib/rpcCall";
import { deskChainProfile } from "../modules/desk-chains";

const CUSTOM_KEY = "pulse-sandbox-custom-rpcs";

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
    return parsed.filter((x): x is string => typeof x === "string");
  } catch {
    return [];
  }
}

function rememberCustom(url: string): void {
  const next = [url, ...readCustom().filter((u) => u !== url)].slice(0, 8);
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
}

export function RpcCorner() {
  const { chainId, rpcUrl, setRpcUrl } = useDesk();
  const profile = deskChainProfile(chainId);
  const selected = rpcUrl || profile.defaultRpcUrl;
  const options = profile.httpRpcs.filter((e) => e.kind === "http");
  const [customs, setCustoms] = useState<string[]>(() => readCustom());
  const [draft, setDraft] = useState("");
  const [ping, setPing] = useState<
    | { ok: true; height: number }
    | { ok: false; error: string }
    | null
  >(null);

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
        setPing({ ok: false, error: chain.error });
        return;
      }
      const got = Number.parseInt(chain.result, 16);
      if (got !== chainId) {
        setPing({ ok: false, error: `endpoint is chain ${got}` });
        return;
      }
      const block = await rpcCall<string>(selected, "eth_blockNumber", [], {
        user: true,
      });
      if (cancel) return;
      if (!block.ok) {
        setPing({ ok: false, error: block.error });
        return;
      }
      setPing({ ok: true, height: Number.parseInt(block.result, 16) });
    })();
    return () => {
      cancel = true;
    };
  }, [chainId, selected]);

  const state = !ping ? "checking" : ping.ok ? "up" : "down";
  const label =
    state === "up" ? "RPC up" : state === "down" ? "RPC down" : "RPC …";
  const detail = !ping
    ? "Checking the endpoint"
    : ping.ok
      ? `block ${ping.height.toLocaleString()}`
      : ping.error;

  const applyDraft = () => {
    const next = draft.trim();
    if (!next) return;
    let url: URL;
    try {
      url = new URL(next);
    } catch {
      return;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return;
    const href = url.toString();
    if (href === selected) return;
    rememberCustom(href);
    setCustoms(readCustom());
    setRpcUrl(href);
    setDraft("");
  };

  const known = new Set(options.map((o) => o.url));
  const extra = customs.filter((u) => !known.has(u));

  return (
    <div className="rpc-corner nodrag" title={`${selected}\n${detail}`}>
      <span className={`rpc-corner-state rpc-corner-${state}`}>{label}</span>
      <select
        className="rpc-corner-select"
        aria-label="Desk RPC"
        value={known.has(selected) || extra.includes(selected) ? selected : ""}
        onChange={(e) => {
          if (!e.target.value) return;
          setDraft(e.target.value);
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
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") applyDraft();
        }}
        onBlur={applyDraft}
      />
    </div>
  );
}
