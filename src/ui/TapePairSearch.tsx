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
  const [request, setRequest] = useState({ q: "", seq: 0 });
  const [rows, setRows] = useState<Pair[]>([]);
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!request.q) return;
    const abort = new AbortController();
    async function search() {
      try {
        const res = await politeFetch(`/tape-dex/latest/dex/search?q=${encodeURIComponent(request.q)}`, { signal: abort.signal });
        if (!res.ok) throw new Error();
        const data: { pairs?: Pair[] } = await res.json();
        const seen = new Set<string>();
        const found: Pair[] = [];
        for (const p of data.pairs ?? []) {
          if (
            p.chainId !== "pulsechain" ||
            !/^0x[0-9a-f]{40}$/i.test(p.pairAddress) ||
            !p.baseToken?.symbol ||
            !p.quoteToken?.symbol
          ) {
            continue;
          }
          const key = p.pairAddress.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          found.push(p);
          if (found.length >= 20) break;
        }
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
  }, [request]);
  return <details className="ph-block">
    <summary>Explore more PulseChain pairs</summary>
    <p><a href="https://dexscreener.com/pulsechain" target="_blank" rel="noreferrer">Full trending rankings on DexScreener ↗</a></p>
    <form onSubmit={(e) => {
      e.preventDefault();
      const next = input.trim();
      if (!next) return;
      setRows([]);
      setStatus("Searching…");
      setRequest((prev) => ({ q: next, seq: prev.seq + 1 }));
    }}>
      <input className="ph-filter" aria-label="Search DexScreener pairs" placeholder="Symbol or address" value={input} onChange={(e) => setInput(e.target.value)} />
      <button type="submit" className="ph-copy">Search</button>
    </form>
    <p role="status">{status}</p>
    <ul>{rows.map((pair) => <li key={pair.pairAddress.toLowerCase()}>
      <a href={dexScreenerPairUrl(pair.pairAddress)} target="_blank" rel="noreferrer">{pair.baseToken.symbol}/{pair.quoteToken.symbol} · {pair.dexId}</a>
    </li>)}</ul>
  </details>;
}
