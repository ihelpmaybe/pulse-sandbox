import { useEffect, useRef, useState } from "react";
import type { TapeFrame, TapeQuoteUnit } from "../lib/tapeFeed";
import { PULSE_COINS } from "../modules/coins";
import { PulseMark } from "./PulseMark";
import { TapePairSearch } from "./TapePairSearch";
import { PulseNetBg } from "./PulseNetBg";
import { PulseType } from "./PulseType";
import { TapeBoard, type TapeSort } from "./TapeBoard";
import type { TapeDraw } from "./TapeChart";
import { deskEntryHref, deskNavLinkProps } from "../lib/deskNav";
import { tapeHotkeyBlocked } from "../lib/pulseHomeHotkeys";

const LAUNCH = Date.UTC(2023, 4, 13);

const FRAMES: { id: TapeFrame; label: string }[] = [
  { id: "hour", label: "1D" },
  { id: "month", label: "7D" },
  { id: "day", label: "30d" },
  { id: "quarter", label: "3m" },
  { id: "half", label: "6m" },
  { id: "year", label: "1y" },
  { id: "atl", label: "ATL" },
];

const TOOLS = [
  { name: "Desk", line: "Bridge, trade, and HEX with the transaction shown before you sign.", href: deskEntryHref() },
  { name: "ProveX", line: "Bank apps to PLS — Venmo, Zelle, Wise, Cash App.", href: "https://provex.com" },
  { name: "0xCoast", line: "Buy PLS, PLSX, INC, or HEX from a bank.", href: "https://app.0xcoast.com" },
  { name: "Rampnow", line: "Card or bank into Pulse.", href: "https://rampnow.io" },
  { name: "Official bridge", line: "Ethereum to Pulse.", href: "https://bridge.pulsechain.com" },
  { name: "Liberty", line: "Base, Ethereum, BSC, Arbitrum into Pulse.", href: "https://libertyswap.finance" },
  { name: "Gibs", line: "Multi-chain bridge and on-ramp.", href: "https://gibs.finance/" },
  { name: "PulseX", line: "Deepest on-chain exchange.", href: "https://app.pulsex.com" },
] as const;

const CONTRACTS = ["wpls", "plsx", "hex", "inc", "prvx"] as const;

const NOOP = () => {};

function dayCount() {
  return Math.max(0, Math.floor((Date.now() - LAUNCH) / 86_400_000));
}

const SORT_OPTS: { id: TapeSort; label: string }[] = [
  { id: "board", label: "Board" },
  { id: "gainers", label: "Gainers" },
  { id: "losers", label: "Losers" },
  { id: "volume", label: "Vol" },
];

function MarketSortControls({
  sort,
  onSort,
  layout,
}: {
  sort: TapeSort;
  onSort: (s: TapeSort) => void;
  layout: "inline" | "phone";
}) {
  if (layout === "phone") {
    return (
      <div className="ph-sort-row">
        <div className="tape-controls" aria-label="Sort">
          {SORT_OPTS.map((o) => (
            <button
              key={o.id}
              type="button"
              className={sort === o.id ? "on" : ""}
              onClick={() => onSort(o.id)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="tape-controls ph-sort-inline" aria-label="Sort">
        {SORT_OPTS.map((o) => (
          <button
            key={o.id}
            type="button"
            className={sort === o.id ? "on" : ""}
            onClick={() => onSort(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
      <select
        className="ph-sort-select"
        aria-label="Sort"
        value={sort}
        onChange={(e) => onSort(e.target.value as TapeSort)}
      >
        {SORT_OPTS.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </>
  );
}

export function PulseHome() {
  const [initial] = useState(() => new URLSearchParams(window.location.search));
  const [draw, setDraw] = useState<TapeDraw>(initial.get("draw") === "candle" ? "candle" : "line");
  const [frame, setFrame] = useState<TapeFrame>(FRAMES.find((f) => f.id === initial.get("frame"))?.id ?? "day");
  const [quote, setQuote] = useState<TapeQuoteUnit>(initial.get("quote") === "pls" ? "pls" : "usd");
  const [sort, setSort] = useState<TapeSort>(() =>
    (["board", "gainers", "losers", "volume"] as const).find((s) => s === initial.get("sort")) ?? "board");
  const [filter, setFilter] = useState(initial.get("q") ?? "");
  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [key, value, fallback] of [
      ["frame", frame, "day"], ["draw", draw, "line"], ["quote", quote, "usd"],
      ["sort", sort, "board"], ["q", filter, ""],
    ]) {
      if (value === fallback) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    }
    if (url.href !== window.location.href) history.replaceState(history.state, "", url);
  }, [frame, draw, quote, sort, filter]);
  const [block, setBlock] = useState("");
  const [deadPlsx, setDeadPlsx] = useState<number | null>(null);
  const [copied, setCopied] = useState("");
  const [copyError, setCopyError] = useState("");
  const copyTimerRef = useRef<number | null>(null);
  const [oled, setOled] = useState(() => {
    try { return localStorage.getItem("tape-oled") === "1"; } catch { return false; }
  });

  useEffect(() => {
    let stop = false;
    let timer: number | undefined;
    const tick = async () => {
      try {
        const { loadPulseHomeChain } = await import("../lib/pulseHomeChain");
        const live = await loadPulseHomeChain();
        if (stop) return;
        if (live.block) setBlock(live.block);
        if (live.deadPlsx != null && Number.isFinite(live.deadPlsx)) {
          setDeadPlsx(live.deadPlsx);
        }
      } catch {
        /* strip stays quiet */
      } finally {
        if (!stop) timer = window.setTimeout(() => void tick(), 12_000);
      }
    };
    void tick();
    return () => {
      stop = true;
      if (timer != null) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => () => {
    if (copyTimerRef.current != null) window.clearTimeout(copyTimerRef.current);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (tapeHotkeyBlocked(e)) return;
      if (e.key === "l" || e.key === "L") setDraw("line");
      if (e.key === "c" || e.key === "C") setDraw("candle");
      if (e.key === "$") setQuote("usd");
      if (e.key === "p" || e.key === "P") setQuote("pls");
      const map: Record<string, TapeFrame> = {
        "1": "hour",
        "7": "month",
        "3": "day",
        "4": "quarter",
        "6": "half",
        "y": "year",
        "Y": "year",
        "a": "atl",
        "A": "atl",
      };
      const next = map[e.key];
      if (next) setFrame(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const copyAddr = async (addr: string) => {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(addr);
      setCopied(addr);
      if (copyTimerRef.current != null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopied((c) => (c === addr ? "" : c));
      }, 1600);
    } catch {
      setCopied("");
      setCopyError(addr);
    }
  };

  return (
    <main className={`tape-page${oled ? " tape-oled" : ""}`} id="top">
      <header className="ph-nav">
        <a className="ph-brand" href="#top">
          <PulseMark size={34} />
          PulseChain
        </a>
        <nav className="ph-links" aria-label="Page">
          <a href="#markets">Stats</a>
          <a href="./bubbles.html">Bubbles</a>
          <a href="#start">Developers</a>
          <a {...deskNavLinkProps()}>Desk</a>
        </nav>
        <div className="ph-live">
          <span>Day {dayCount().toLocaleString()}</span>
          {block ? <span>Block {block}</span> : null}
        </div>
        <a className="ph-go" href="#start">Get Started</a>
      </header>

      <section className="ph-hero">
        <PulseNetBg />
        <div className="ph-hero-inner">
          <PulseMark size={108} />
          <h1>PulseChain</h1>
          <p>
            The faster, smarter, energy-efficient crypto network.
            <br />
            Decentralized, censorship-resistant, <strong>primed for growth.</strong>
          </p>
          <PulseType />
          <a className="ph-go" href="#start">Get Started ↗</a>
        </div>
      </section>

      <section id="markets" className="ph-stage">
        <div className="ph-stage-head">
          <div className="ph-stage-title">
            <PulseMark size={22} />
            <div>
              Unofficial markets board
              <span>Day {dayCount().toLocaleString()} · PulseChain</span>
            </div>
          </div>
          <div className="ph-tools">
            <div className="tape-controls" aria-label="Range">
              {FRAMES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={frame === f.id ? "on" : ""}
                  onClick={() => setFrame(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="tape-controls" aria-label="Chart style">
              <button type="button" className={quote === "pls" || draw === "line" ? "on" : ""} onClick={() => setDraw("line")}>Line</button>
              <button type="button" disabled={quote === "pls"} title={quote === "pls" ? "PLS ratios use synchronized samples" : undefined} className={quote === "usd" && draw === "candle" ? "on" : ""} onClick={() => setDraw("candle")}>Candles</button>
            </div>
            <div className="tape-controls" aria-label="Quote">
              <button type="button" className={quote === "usd" ? "on" : ""} onClick={() => setQuote("usd")}>$</button>
              <button type="button" className={quote === "pls" ? "on" : ""} onClick={() => setQuote("pls")}>PLS</button>
            </div>
            <MarketSortControls sort={sort} onSort={setSort} layout="inline" />
            <input
              className="ph-filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter coins"
              aria-label="Filter coins"
            />
          </div>
          <MarketSortControls sort={sort} onSort={setSort} layout="phone" />
        </div>
        <TapeBoard
          draw={draw}
          frame={frame}
          openId={null}
          onOpen={NOOP}
          expand={false}
          quote={quote}
          deadPlsx={deadPlsx}
          filter={filter}
          sort={sort}
        />
      </section>

      <TapePairSearch />
      <section id="start" className="ph-block">
        <h2>Get started</h2>
        <div className="ph-grid">
          <article className="ph-card">
            <h3>Prepare your wallet</h3>
            <p>
              Wallets such as{" "}
              <a href="https://internetmoney.io" rel="noreferrer" target="_blank">Internet Money</a>,{" "}
              <a href="https://metamask.io" rel="noreferrer" target="_blank">MetaMask</a>, and{" "}
              <a href="https://brave.com/wallet" rel="noreferrer" target="_blank">Brave Wallet</a>{" "}
              talk to PulseChain.
            </p>
            <details><summary>Manual network setup</summary>
            <ol>
              <li>Install a wallet.</li>
              <li>Add PulseChain as a custom network, or press the button.</li>
              <li>Open the desk to explore markets and balances.</li>
            </ol>
            <dl>
              <div><dt>Name</dt><dd>PulseChain</dd></div>
              <div><dt>RPC</dt><dd>https://rpc.pulsechain.com</dd></div>
              <div><dt>Chain</dt><dd>369</dd></div>
              <div><dt>Symbol</dt><dd>PLS</dd></div>
              <div><dt>Explorer</dt><dd>https://scan.pulsechain.com</dd></div>
            </dl>
            </details>
            <button
              type="button"
              className="ph-go"
              onClick={() =>
                void import("../lib/pulseHomeChain")
                  .then(({ addPulseChain }) => addPulseChain())
                  .catch(() => {})
              }
            >
              Add PulseChain
            </button>
          </article>
          <article className="ph-card">
            <h3>Buy PLS</h3>
            <p>PulseChain uses PLS for transaction fees. You can explore the board and desk without a balance.</p>
            <details><summary>Bank and bridge options</summary>
              <p>For card or bank funding, visit <a href="https://app.0xcoast.com" rel="noreferrer" target="_blank">0xCoast</a> or <a href="https://rampnow.io" rel="noreferrer" target="_blank">Rampnow</a>.</p>
              <p>From Ethereum, open the <a href="https://bridge.pulsechain.com" rel="noreferrer" target="_blank">PulseChain bridge</a>. For other networks, check routes on <a href="https://libertyswap.finance" rel="noreferrer" target="_blank">LibertySwap</a> or <a href="https://gibs.finance/" rel="noreferrer" target="_blank">Gibs</a>.</p>
            </details>
            <a className="ph-go" href="https://provex.com" rel="noreferrer" target="_blank">Visit ProveX</a>
          </article>
          <article className="ph-card">
            <h3>Trade on PulseX</h3>
            <p>Each chart’s Trade link opens its pair on DexScreener. Open the desk to compare swap quotes.</p>
            <p>The desk quotes PulseX, Piteas, and 9mm and shows the transaction before you sign.</p>
            <a className="ph-go ghost" href={deskEntryHref()} data-desk-entry>Open the desk</a>
            <a href="https://app.pulsex.com" rel="noreferrer" target="_blank">Visit PulseX ↗</a>
          </article>
          <article className="ph-card">
            <h3>Bridge · Swap · Mine</h3>
            <p>
              <a href="https://bridge.pulsechain.com" rel="noreferrer" target="_blank">Bridge</a>
              {" · "}
              <a href="https://app.pulsex.com" rel="noreferrer" target="_blank">Swap</a>
              {" · "}
              <a href="https://launchpad.pulsechain.com" rel="noreferrer" target="_blank">Launch</a>
              {" · "}
              <a href="https://go.hex.com" rel="noreferrer" target="_blank">HEX mine</a>
            </p>
            <p>
              These links open external apps. The desk stays available for checking balances and reviewing a transaction before signing.
            </p>
          </article>
        </div>
      </section>

      <section id="paths" className="ph-block">
        <h2>Helpful community tools</h2>
        <div className="ph-tools-row">
          {TOOLS.map((p) => (
            <a
              key={p.name}
              className="ph-tool"
              href={p.href}
              rel={p.href.startsWith("http") ? "noreferrer" : undefined}
              target={p.href.startsWith("http") ? "_blank" : undefined}
            >
              <strong>{p.name}</strong>
              <span>{p.line}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="ph-block">
        <h2>Contracts</h2>
        <ul className="ph-contracts">
          {CONTRACTS.map((id) => {
            const coin = PULSE_COINS.find((c) => c.id === id);
            if (!coin || coin.address === "0x0000000000000000000000000000000000000000") return null;
            return (
              <li key={coin.id}>
                <span>{coin.symbol}</span>
                <a href={`https://scan.pulsechain.com/address/${coin.address}`} rel="noreferrer" target="_blank">
                  <code>{coin.address}</code>
                </a>
                <button type="button" className="ph-copy" aria-label={`Copy ${coin.symbol} contract address`} onClick={() => void copyAddr(coin.address)}>
                  {copied === coin.address ? "Copied" : "Copy"}
                </button>
                {copyError === coin.address && <span role="status">Select the address to copy it manually.</span>}
              </li>
            );
          })}
        </ul>
      </section>

      <p className="ph-foot">
        Unofficial board. Spot prices come from DexScreener. Charts use PulseX subgraph samples or GeckoTerminal OHLC.
        Range % measures the change from the first loaded open to the last loaded close in the selected window. It is not annualized (APY).
        ATL shows the low in the loaded history, up to 1,000 daily bars. Each tile shows the span of those bars.
        Dead PLSX is the PLSX balance at the dead address.
        Not pulsechain.com. Not financial advice.
      </p>
      <details className="ph-foot ph-shortcuts">
        <summary>Keyboard shortcuts</summary>
        <p>L for line, C for candles. $ for USD, P for PLS.</p>
        <p>1 for one day, 7 for one week, 3 for 30 days, 4 for three months,
          6 for six months, Y for one year, A for ATL.</p>
      </details>
      <div className="ph-foot">
        <label><input type="checkbox" checked={oled} onChange={(event) => {
          const checked = event.target.checked;
          setOled(checked);
          try { localStorage.setItem("tape-oled", checked ? "1" : "0"); } catch { /* session only */ }
        }} /> Pure black market background</label>
      </div>
    </main>
  );
}
