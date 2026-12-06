import { useState } from "react";
import { formatUnits, isAddress, zeroAddress } from "viem";
import { useDesk } from "../desk/DeskContext";
import { fetchTokenBalance } from "../lib/tokenBalances";

export type WatchedToken = { address: string; symbol: string; decimals: number; chainId: 369 };

function validToken(value: unknown): value is WatchedToken {
  if (!value || typeof value !== "object") return false;
  const t = value as Partial<WatchedToken>;
  return t.chainId === 369 && typeof t.address === "string" && isAddress(t.address)
    && t.address !== zeroAddress && typeof t.symbol === "string" && /^\S{1,24}$/.test(t.symbol)
    && typeof t.decimals === "number" && Number.isInteger(t.decimals) && t.decimals >= 0 && t.decimals <= 255;
}

function TokenBalance({ token, owner, rpc }: { token: WatchedToken; owner: string; rpc: string }) {
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  async function read() {
    setBusy(true);
    const r = await fetchTokenBalance(rpc, token.address, owner);
    setResult(r.ok ? formatUnits(r.raw, token.decimals) + " " + token.symbol : r.error);
    setBusy(false);
  }
  return <><button type="button" disabled={busy} onClick={() => void read()}>Read balance</button> <output>{result}</output></>;
}

export function CustomCoinWatch({ saved, save }: { saved: unknown; save: (tokens: WatchedToken[]) => void }) {
  const { address, rpcUrl } = useDesk();
  const tokens = Array.isArray(saved) ? saved.filter(validToken) : [];
  const [error, setError] = useState("");
  return <details className="nodrag nowheel">
    <summary>Custom PulseChain tokens ({tokens.length})</summary>
    <form onSubmit={e => {
      e.preventDefault();
      const fields = new FormData(e.currentTarget);
      const token = { chainId: 369, address: String(fields.get("contract")).trim(), symbol: String(fields.get("symbol")).trim(), decimals: Number(fields.get("decimals")) };
      if (!validToken(token)) { setError("Enter a valid nonzero contract address, symbol and decimals (0–255)."); return; }
      if (tokens.some(t => t.address.toLowerCase() === token.address.toLowerCase())) { setError("This address is already watched."); return; }
      save([...tokens, token]);
      setError("");
      e.currentTarget.reset();
    }}>
      <label>Contract address<input name="contract" required /></label>
      <label>Symbol<input name="symbol" maxLength={24} required /></label>
      <label>Decimals<input name="decimals" type="number" min="0" max="255" required /></label>
      <button>Add to watch</button>
      {error && <div role="alert">{error}</div>}
    </form>
    {tokens.map(t => <div key={t.address}>
      <strong>{t.symbol}</strong> <code title={t.address}>{t.address.slice(0, 8)}…{t.address.slice(-4)}</code>
      {address && <TokenBalance key={address + rpcUrl} owner={address} rpc={rpcUrl} token={t} />}
      <button type="button" onClick={() => save(tokens.filter(other => other !== t))}>Remove</button>
    </div>)}
  </details>;
}
