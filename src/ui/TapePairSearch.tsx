import { useEffect, useState } from "react";
import { politeFetch } from "../lib/polite";
import { dexScreenerPairUrl } from "../modules/tapePairs";

type Pair = {
  chainId: string;
  pairAddress: string;
  baseToken: { symbol: string };
  quoteToken: { symbol: string };
  dexId: string;
};

export function TapePairSearch() {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<Pair[]>([]);
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!query) return;
    const abort = new AbortController();
    async function search() {
      try {
        const res = await politeFetch(`/tape-dex/latest/dex/search?q=${encodeURIComponent(query)}`, { signal: abort.signal });
        if (!res.ok) throw new Error();
        const data: { pairs?: Pair[] } = await res.json();
        const found = (data.pairs ?? []).filter((p) => p.chainId === "pulsechain" &&
          /^0x[0-9a-f]{40}$/i.test(p.pairAddress) && p.baseToken?.symbol && p.quoteToken?.symbol).slice(0, 20);
        if (!abort.signal.aborted) {
          setRows(found);
          setStatus(found.length ? `${found.length} matching pairs` : "No matching PulseChain pairs returned.");
        }
      } catch {
        if (!abort.signal.aborted) setStatus("Pair search is unavailable.");
      }
    }
    void search();
    return () => abort.abort();
  }, [query]);
  return <details className="ph-block">
    <summary>Explore more PulseChain pairs</summary>
    <p><a href="https://dexscreener.com/pulsechain" target="_blank" rel="noreferrer">Full trending rankings on DexScreener ↗</a></p>
    <form onSubmit={(e) => {
      e.preventDefault();
      const next = input.trim();
      if (!next || next === query) return;
      setRows([]);
      setStatus("Searching…");
      setQuery(next);
    }}>
      <input className="ph-filter" aria-label="Search DexScreener pairs" placeholder="Symbol or address" value={input} onChange={(e) => setInput(e.target.value)} />
      <button type="submit" className="ph-copy">Search</button>
    </form>
    <p role="status">{status}</p>
    <ul>{rows.map((pair) => <li key={pair.pairAddress}>
      <a href={dexScreenerPairUrl(pair.pairAddress)} target="_blank" rel="noreferrer">{pair.baseToken.symbol}/{pair.quoteToken.symbol} · {pair.dexId}</a>
    </li>)}</ul>
  </details>;
}
