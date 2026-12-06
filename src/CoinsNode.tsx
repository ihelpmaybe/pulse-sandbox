/**
 * Compact core-coin picker for the desk — pick symbol, see bag, copy addr.
 * Not a Dex dashboard (that lived here as slop).
 */
import { useCallback, useEffect, useState } from "react";
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  PULSE_COINS,
  PULSE_COINS_MODULE,
  readLastCoinId,
  writeLastCoinId,
  type CoinDef,
} from "./modules/coins";
import { useDesk } from "./desk/DeskContext";
import { CustomCoinWatch, type WatchedToken } from "./ui/CustomCoinWatch";
import { formatPls } from "./lib/ethBalance";
import { fetchCoinBalance, formatUnits } from "./lib/tokenBalances";
import { openDexScreenerToken } from "./lib/dexscreener";

export type CoinsNodeData = {
  label: string;
  law: string;
  selectedId: string;
  watchedTokens?: WatchedToken[];
};

export type CoinsFlowNode = Node<CoinsNodeData, "coins">;

function shortAddr(a: string) {
  if (!a || /^0x0+$/i.test(a.replace(/0x/i, "0x"))) return "native";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function CoinsNode({ data, id }: NodeProps<CoinsFlowNode>) {
  const { updateNodeData } = useReactFlow();
  const { setCoinId, setTradeIntent, address, rpcUrl, isPulseHome } = useDesk();
  const selectedId = data.selectedId || readLastCoinId();
  const selected =
    PULSE_COINS.find((c) => c.id === selectedId) ?? PULSE_COINS[0];
  const [copied, setCopied] = useState(false);
  const [bal, setBal] = useState<string | null>(null);
  const [balanceError, setBalanceError] = useState<string | null>(null);

  useEffect(() => {
    const remembered = readLastCoinId();
    if (remembered !== data.selectedId) {
      updateNodeData(id, { selectedId: remembered });
    }
  }, [data.selectedId, id, updateNodeData]);

  useEffect(() => {
    if (isPulseHome && selected) setCoinId(selected.id);
  }, [isPulseHome, selected, setCoinId]);

  useEffect(() => {
    let cancelled = false;
    setBalanceError(null);
    if (!isPulseHome || !address || !selected) {
      setBal(null);
      return;
    }
    setBal(null);
    void fetchCoinBalance(rpcUrl, selected, address).then((r) => {
      if (cancelled) return;
      if (!r.ok) {
        setBalanceError(r.error);
        return;
      }
      const amt =
        selected.id === "pls"
          ? formatPls(r.raw)
          : formatUnits(r.raw, selected.decimals);
      setBal(`${amt} ${selected.symbol}`);
    });
    return () => {
      cancelled = true;
    };
  }, [address, isPulseHome, rpcUrl, selected]);

  const select = useCallback(
    (coin: CoinDef) => {
      updateNodeData(id, { selectedId: coin.id });
      writeLastCoinId(coin.id);
      setCoinId(coin.id);
      setTradeIntent(null);
    },
    [id, setCoinId, setTradeIntent, updateNodeData],
  );

  const copyAddr = useCallback(async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      /* ignore */
    }
  }, [selected]);

  if (!selected) return null;

  return (
    <div className="react-flow__node-coins">
      <Handle type="target" position={Position.Left} id="in" />
      <div className="title-row">
        <div className="title">{data.label}</div>
        <span className="meta">desk pick</span>
      </div>
      <div className="hint">Tap a coin — PulseX / DEX follow this pick</div>
      {!isPulseHome ? (
        <div className="hint law">
          This catalog shows coins on PulseChain.
        </div>
      ) : null}
      <div className="coin-grid nodrag nowheel">
        {(isPulseHome ? PULSE_COINS : []).map((c) => (
          <button
            key={c.id}
            type="button"
            className={`coin-chip${c.id === selected.id ? " selected" : ""}`}
            aria-pressed={c.id === selected.id}
            title={c.name}
            onClick={() => select(c)}
          >
            <img src={c.logo} alt="" width={22} height={22} />
            <span>{c.symbol}</span>
          </button>
        ))}
      </div>
      {isPulseHome ? (
      <div className="coin-detail">
        <img src={selected.logo} alt="" width={28} height={28} />
        <div>
          <div
            className="coin-name"
            title={`${selected.symbol} · ${selected.name}`}
          >
            {selected.symbol} · {selected.name}
          </div>
          {selected.id === "usdc-bridged" ? (
            <div className="hint">bridged on Pulse · not Circle native</div>
          ) : selected.tags?.includes("bridged") ? (
            <div className="hint">bridged on Pulse</div>
          ) : null}
          {selected.id === "hex" ? (
            <button
              type="button"
              className="nodrag coin-dex-link"
              title="Top liquid HEX pair on DexScreener"
              onClick={() => openDexScreenerToken(selected.address)}
            >
              HEX pair
            </button>
          ) : null}
          {selected.id === "pls" ? <span className="addr">Native PLS</span> : <button
            type="button"
            className="nodrag addr"
            onClick={() => void copyAddr()}
            title={selected.address}
            aria-label={`Copy ${selected.symbol} contract address`}
          >
            {copied ? "copied" : shortAddr(selected.address)}
          </button>}
          {bal ? <div className="hint live-bal">{bal}</div> : null}
          {balanceError ? <div className="hint warn">Balance read failed · {balanceError}</div> : null}
          {!address ? (
            <div className="hint">Connect a desk address to see bag</div>
          ) : null}
        </div>
      </div>
      ) : null}
      {isPulseHome && <CustomCoinWatch saved={data.watchedTokens} save={watchedTokens => updateNodeData(id, { watchedTokens })} />}
      <div className="hint">{data.law}</div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

export function makeCoinsNode(position = { x: 520, y: -140 }): CoinsFlowNode {
  return {
    id: "pulse-coins",
    type: "coins",
    position,
    data: {
      label: PULSE_COINS_MODULE.label,
      law: PULSE_COINS_MODULE.law,
      selectedId: readLastCoinId(),
    },
    deletable: true,
  };
}
