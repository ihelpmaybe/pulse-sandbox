import { useCallback, useEffect, useRef, useState } from "react";
import { useDesk } from "./DeskContext";
import { fetchGasLive } from "../lib/gasLive";
import {
  cacheAgeMs,
  isPoliteDebug,
  POLITE,
  politeStats,
} from "../lib/polite";
import { useVisibleInterval } from "../lib/useVisiblePoll";
import { deskChainProfile } from "../modules/desk-chains";

function rpcHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** Align with Watcher — eth_gasPrice also hits TTL coalesce in rpcCall. */
const POLL_MS = POLITE.watchPollMs;

/** ~1 PLS for a 65k-gas send — above this, warn before tiny transfers. */
const HEAVY_SEND_WEI = 10n ** 18n;

export function GasStrip() {
  const { rpcUrl, address, chainId } = useDesk();
  const chain = deskChainProfile(chainId);
  const [line, setLine] = useState<string | null>(null);
  const [heavy, setHeavy] = useState(false);
  const [copyHint, setCopyHint] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const reqIdRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);
  const didMountRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      reqIdRef.current += 1;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const pull = useCallback(async () => {
    if (!address) return;
    const req = ++reqIdRef.current;
    const snap = await fetchGasLive(rpcUrl);
    if (!mountedRef.current || req !== reqIdRef.current) return;
    if (!snap.ok) {
      setLine(`${chain.label} gas unavailable`);
      setHeavy(false);
      return;
    }
    const unit = chain.currency || "native";
    const isHeavy = snap.simpleCostWei >= HEAVY_SEND_WEI;
    setHeavy(isHeavy);
    let next = `${chain.label} gas ${snap.gasPriceLabel} · ~${snap.simpleCostLabel} ${unit} send`;
    if (isHeavy) {
      next += " · gas heavy — tiny sends get eaten";
    }
    if (isPoliteDebug()) {
      const age = cacheAgeMs(
        `rpc:${rpcUrl}:eth_gasPrice:[]`,
        POLITE.rpcTtlMs,
      );
      if (age != null) {
        next += ` · cache ${Math.round(age / 1000)}s`;
      } else {
        next += " · cache miss";
      }
      const s = politeStats();
      next += ` · ${s.hint}`;
      if (s.hostWait > 0) next += ` · hostWaits ${s.hostWait}`;
    }
    setLine(next);
  }, [address, chain.currency, chain.label, rpcUrl]);

  useVisibleInterval(() => void pull(), POLL_MS);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    if (!address) {
      reqIdRef.current += 1;
      setLine(null);
      setHeavy(false);
      return;
    }
    if (typeof document !== "undefined" && document.hidden) return;
    void pull();
  }, [address, pull]);

  const copyHost = useCallback(async () => {
    const host = rpcHost(rpcUrl);
    const showHint = (text: string) => {
      if (!mountedRef.current) return;
      setCopyHint(text);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        if (mountedRef.current) setCopyHint(null);
      }, 1500);
    };
    try {
      const clipboard = navigator.clipboard;
      if (!clipboard?.writeText) throw new Error("clipboard unavailable");
      await clipboard.writeText(host);
      showHint("rpc host copied");
    } catch {
      showHint("copy failed");
    }
  }, [rpcUrl]);

  /* Before a wallet/address, keep the strip quiet — buy path first. */
  if (!address) {
    return (
      <span
        className="gas-strip gas-strip-quiet"
        title="Network fees show after you connect a wallet or Get address"
      >
        gas · after address
      </span>
    );
  }

  if (!line) return null;

  const cacheAge = cacheAgeMs(`rpc:${rpcUrl}:eth_gasPrice:[]`, POLITE.rpcTtlMs);
  const cacheTitle =
    cacheAge != null
      ? `eth_gasPrice cache ${Math.round(cacheAge / 1000)}s`
      : "eth_gasPrice cache miss";
  const title = [
    heavy
      ? `${chain.label}: simple send costs ≥1 ${chain.currency || "native"} at this gas — don't send dust`
      : `${chain.label} fee sketch · ~65k gas token send · click to copy network host`,
    isPoliteDebug() ? null : cacheTitle,
    copyHint ?? "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <button
      type="button"
      className={`gas-strip gas-strip-btn${heavy ? " gas-strip-heavy" : ""}`}
      title={title}
      onClick={() => void copyHost()}
    >
      {copyHint ? `${line} · ${copyHint}` : line}
    </button>
  );
}
