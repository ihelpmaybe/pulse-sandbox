import { useEffect, useState } from "react";
import type { TapeFrame } from "../lib/tapeFeed";
import { PULSE_COINS } from "../modules/coins";
import { TapeBoard } from "./TapeBoard";
import type { TapeDraw } from "./TapeChart";

const LAUNCH = Date.UTC(2023, 4, 13);

const PATHS = [
  { name: "Desk", line: "Bridge, trade, and HEX with the transaction shown before you sign.", href: "./" },
  { name: "Markets", line: "Every liquid pair on one page. Lines or candles.", href: "#markets" },
  { name: "ProveX", line: "Bank apps to PLS.", href: "https://provex.com" },
  { name: "0xCoast", line: "Buy PLS, PLSX, INC, or HEX from a bank.", href: "https://app.0xcoast.com" },
  { name: "Rampnow", line: "Card or bank into Pulse.", href: "https://rampnow.io" },
  { name: "Official bridge", line: "Ethereum to Pulse.", href: "https://bridge.pulsechain.com" },
  { name: "Liberty", line: "Base, Ethereum, BSC, Arbitrum into Pulse.", href: "https://libertyswap.finance" },
  { name: "Gibs", line: "Another bridge and on-ramp.", href: "https://gibs.finance/" },
  { name: "PulseX", line: "Deepest on-chain exchange.", href: "https://app.pulsex.com" },
] as const;

const CONTRACTS = ["pls", "plsx", "hex", "inc", "prvx", "wpls"] as const;

function dayCount() {
  return Math.floor((Date.now() - LAUNCH) / 86_400_000);
}

export function PulseHome() {
  const [draw, setDraw] = useState<TapeDraw>("line");
  const [frame, setFrame] = useState<TapeFrame>("month");
  const [block, setBlock] = useState<string>("");

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const call = (method: string) =>
          fetch("https://pulsechain-rpc.publicnode.com", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: [] }),
          }).then((r) => r.json() as Promise<{ result?: string }>);
        const heightBody = await call("eth_blockNumber");
        if (stop) return;
        const height = heightBody.result;
        if (height) setBlock(Number.parseInt(height, 16).toLocaleString());
      } catch {
        /* strip stays quiet */
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), 12_000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, []);

  return (
    <main className="tape-page">
      <header className="tape-page-bar">
        <a className="tape-page-brand" href="#markets">Pulse</a>
        <nav className="tape-nav">
          <a href="#markets">Markets</a>
          <a href="#start">Get started</a>
          <a href="#paths">Ways in</a>
          <a href="./">Desk</a>
        </nav>
        <div className="tape-live">
          <span>Day {dayCount().toLocaleString()}</span>
          {block ? <span>Block {block}</span> : null}
        </div>
      </header>

      <section id="markets" className="tape-stage">
        <div className="tape-market-head">
          <div className="tape-controls">
            <button type="button" className={draw === "line" ? "on" : ""} onClick={() => setDraw("line")}>Line</button>
            <button type="button" className={draw === "candle" ? "on" : ""} onClick={() => setDraw("candle")}>Candles</button>
            <button type="button" className={frame === "hour" ? "on" : ""} onClick={() => setFrame("hour")}>1D</button>
            <button type="button" className={frame === "month" ? "on" : ""} onClick={() => setFrame("month")}>7D</button>
            <button type="button" className={frame === "quarter" ? "on" : ""} onClick={() => setFrame("quarter")}>90D</button>
          </div>
        </div>
        <TapeBoard draw={draw} frame={frame} openId={null} onOpen={() => {}} expand={false} />
      </section>

      <section id="start" className="tape-steps">
        <h2>Get started</h2>
        <div className="tape-step-grid">
          <article>
            <h3>Wallet</h3>
            <p>Add the network, then the desk can talk to it.</p>
            <dl>
              <div><dt>Name</dt><dd>PulseChain</dd></div>
              <div><dt>RPC</dt><dd>https://rpc.pulsechain.com</dd></div>
              <div><dt>Chain</dt><dd>369</dd></div>
              <div><dt>Symbol</dt><dd>PLS</dd></div>
              <div><dt>Explorer</dt><dd>https://scan.pulsechain.com</dd></div>
            </dl>
          </article>
          <article>
            <h3>Buy</h3>
            <p>PLS is the gas coin. Bank apps go through ProveX. Card and bank also go through 0xCoast and Rampnow.</p>
            <a href="https://provex.com">ProveX</a>
          </article>
          <article>
            <h3>Bridge</h3>
            <p>Ethereum uses the official bridge. Other networks use Liberty or Gibs, then the desk.</p>
            <a href="https://bridge.pulsechain.com">Official bridge</a>
          </article>
          <article>
            <h3>Trade</h3>
            <p>Each chart’s Trade button opens that pair. The desk quotes PulseX, Piteas, and 9mm before you sign.</p>
            <a href="./">Open the desk</a>
          </article>
        </div>
      </section>

      <section id="paths" className="tape-products">
        <h2>Ways in</h2>
        <div className="tape-product-grid">
          {PATHS.map((p) => (
            <a key={p.name} className="tape-product" href={p.href}>
              <strong>{p.name}</strong>
              <span>{p.line}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="tape-contracts">
        <h2>Contracts</h2>
        <ul>
          {CONTRACTS.map((id) => {
            const coin = PULSE_COINS.find((c) => c.id === id);
            if (!coin || coin.address === "0x0000000000000000000000000000000000000000") return null;
            return (
              <li key={coin.id}>
                <span>{coin.symbol}</span>
                <code>{coin.address}</code>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
