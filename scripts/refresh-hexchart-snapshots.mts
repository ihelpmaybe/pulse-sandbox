/**
 * Refresh public/hexchart/HEX-*-1D.json from CoinTrader UDF (hexchart.com feed).
 * Offline / cold-start fallback only — live desk uses /hexchart-api.
 *
 * Usage: npm run hexchart:refresh
 * Optional: HEXCHART_FROM=1575158400 HEXCHART_TO=<unix>
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "public", "hexchart");
const UDF = "https://charts.cointrader.pro/api/history";
const PAIRS = ["USD", "BTC", "ETH"] as const;
const FROM_FLOOR = 1_575_158_400;

type UdfHistory = {
  s?: string;
  t?: number[];
  o?: number[];
  h?: number[];
  l?: number[];
  c?: number[];
  v?: number[];
  errmsg?: string;
};

function parseBars(body: UdfHistory) {
  if (body.s !== "ok" || !Array.isArray(body.t)) {
    throw new Error(body.errmsg || `UDF status ${body.s ?? "empty"}`);
  }
  const { t, o, h, l, c, v } = body;
  if (![o, h, l, c].every((a) => Array.isArray(a) && a!.length === t.length)) {
    throw new Error("UDF OHLC length mismatch");
  }
  const bars: {
    t: number;
    o: number;
    h: number;
    l: number;
    c: number;
    v?: number;
  }[] = [];
  for (let i = 0; i < t.length; i++) {
    const ti = t[i]!;
    const oi = o![i]!;
    const hi = h![i]!;
    const li = l![i]!;
    const ci = c![i]!;
    if (![ti, oi, hi, li, ci].every((n) => Number.isFinite(n))) continue;
    bars.push({
      t: ti,
      o: oi,
      h: hi,
      l: li,
      c: ci,
      v: typeof v?.[i] === "number" ? v[i] : undefined,
    });
  }
  if (bars.length < 2) throw new Error("too few bars");
  return bars;
}

async function refreshPair(pair: (typeof PAIRS)[number]): Promise<void> {
  const from = Number(process.env.HEXCHART_FROM ?? FROM_FLOOR);
  const to = Number(process.env.HEXCHART_TO ?? Math.floor(Date.now() / 1000));
  const qs = new URLSearchParams({
    symbol: `HEX:${pair}`,
    resolution: "1D",
    from: String(from),
    to: String(to),
  });
  const res = await fetch(`${UDF}?${qs}`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = (await res.json()) as UdfHistory;
  const bars = parseBars(body);
  const last = bars[bars.length - 1]!;
  let firstTime = bars[0]!.t;
  let lastTime = firstTime;
  for (const bar of bars) {
    firstTime = Math.min(firstTime, bar.t);
    lastTime = Math.max(lastTime, bar.t);
  }
  const payload = {
    symbol: `HEX:${pair}`,
    pair,
    resolution: "1D",
    datasource: "CoinMarketCap via charts.cointrader.pro",
    provenance: {
      source: `${UDF}?${qs}`,
      timeRangeUnixSeconds: { from: firstTime, to: lastTime },
      // The provider's symbol feed does not identify a chain.
      chainId: null,
      generatorVersion: "refresh-hexchart-snapshots/1",
    },
    refreshedAt: new Date().toISOString(),
    price: last.c,
    bars,
  };
  const path = join(OUT_DIR, `HEX-${pair}-1D.json`);
  writeFileSync(path, `${JSON.stringify(payload)}\n`, "utf8");
  console.log(`ok · ${pair} · ${bars.length} bars · last ${last.c}`);
}

async function main(): Promise<void> {
  mkdirSync(OUT_DIR, { recursive: true });
  let fail = 0;
  for (const pair of PAIRS) {
    try {
      await refreshPair(pair);
    } catch (e) {
      fail += 1;
      console.error(
        `FAIL · ${pair} · ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
  if (fail) {
    console.error(`hexchart:refresh · ${fail} fail(s)`);
    process.exit(1);
  }
  console.log("hexchart:refresh · ok");
}

void main();
