/**
 * Pulse bubbles feed — GeckoTerminal via /tape-gecko (PCS Pulse Top 50 shaped).
 */
import { fillMissingLogos } from "./bubbleLogos";
import { allowNow, msUntilAllowed, POLITE } from "./polite";
import type { BubblesMetric } from "../modules/bubbles";

const PAGES = 5;
const GATE = "pulse-bubbles";
const TTL_MS = 60_000;

const STABLES = new Set([
  "USDC",
  "USDT",
  "DAI",
  "USDL",
  "USD",
  "USDC.E",
  "USDT.E",
  "FROMAGE",
  "PDAI",
  "PUSDC",
  "PUSDT",
]);

const LOCAL_LOGO: Record<string, string> = {
  PLS: "./tokens/pls.png",
  WPLS: "./tokens/pls.png",
  HEX: "./tokens/hex.png",
  PLSX: "./tokens/plsx.png",
  INC: "./tokens/inc.png",
  PRVX: "./tokens/prvx.png",
  WETH: "./tokens/weth.png",
  WBTC: "./tokens/wbtc.png",
  USDC: "./tokens/usdc.png",
  USDT: "./tokens/usdt.png",
  DAI: "./tokens/dai.png",
};

export type BubbleCoin = {
  id: string;
  symbol: string;
  name: string;
  pair: string;
  pairAddress: string;
  tokenAddress: string | null;
  priceUsd: number | null;
  changePct: number | null;
  marketCapUsd: number | null;
  volumeUsd: number;
  liquidityUsd: number;
  sizeValue: number;
  imageUrl: string | null;
  dexUrl: string;
};

export type BubbleBoard = {
  coins: BubbleCoin[];
  asOf: string;
  note: string;
  upCount: number;
  downCount: number;
  error?: string;
};

type PctTable = Partial<Record<string, string>>;
type VolTable = Partial<Record<string, string>>;

type GeckoToken = {
  id?: string;
  type?: string;
  attributes?: {
    address?: string;
    name?: string;
    symbol?: string;
    image_url?: string | null;
  };
};

type GeckoPool = {
  attributes?: {
    name?: string;
    address?: string;
    base_token_price_usd?: string;
    fdv_usd?: string | null;
    market_cap_usd?: string | null;
    reserve_in_usd?: string;
    volume_usd?: VolTable;
    price_change_percentage?: PctTable;
  };
  relationships?: {
    base_token?: { data?: { id?: string } };
  };
};

type CacheEntry = {
  at: number;
  raw: GeckoPool[];
  tokens: Map<string, GeckoToken>;
};

let cache: CacheEntry | null = null;
let flight: Promise<CacheEntry> | null = null;

function num(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function tokenAddrFromRel(id: string | undefined): string | null {
  if (!id) return null;
  const bare = id.includes("_") ? id.slice(id.indexOf("_") + 1) : id;
  return /^0x[a-fA-F0-9]{40}$/.test(bare) ? bare.toLowerCase() : null;
}

function metricValue(
  metric: BubblesMetric,
  changePct: number | null,
  mcap: number | null,
  fdv: number | null,
  vol: number,
  liq: number,
): number {
  if (metric === "change_24h") return Math.abs(changePct ?? 0);
  if (metric === "volume") return vol;
  if (mcap != null && mcap > 0) return mcap;
  if (fdv != null && fdv > 0) return fdv;
  if (liq > 0) return liq;
  return vol;
}

function resolveLogo(
  symbol: string,
  token: GeckoToken | undefined,
): string | null {
  const local = LOCAL_LOGO[symbol.toUpperCase()];
  if (local) return local;
  const remote = token?.attributes?.image_url;
  if (remote && /^https?:\/\//i.test(remote)) return remote;
  return null;
}

async function fetchPoolBundle(): Promise<CacheEntry> {
  const now = Date.now();
  if (cache && now - cache.at < TTL_MS) return cache;
  if (flight) return flight;

  flight = (async () => {
    const pages = await Promise.all(
      Array.from({ length: PAGES }, async (_, i) => {
        const page = i + 1;
        const url =
          `/tape-gecko/api/v2/networks/pulsechain/pools` +
          `?page=${page}&include=base_token&sort=h24_volume_usd_desc`;
        let res = await fetch(url, { headers: { accept: "application/json" } });
        if (res.status === 429) {
          await new Promise((r) => setTimeout(r, 700));
          res = await fetch(url, { headers: { accept: "application/json" } });
        }
        if (!res.ok) throw new Error(`pool feed ${res.status}`);
        return (await res.json()) as {
          data?: GeckoPool[];
          included?: GeckoToken[];
        };
      }),
    );

    const raw: GeckoPool[] = [];
    const tokens = new Map<string, GeckoToken>();
    for (const body of pages) {
      for (const row of body.data ?? []) raw.push(row);
      for (const tok of body.included ?? []) {
        if (tok.type === "token" && tok.id) tokens.set(tok.id, tok);
      }
    }
    cache = { at: Date.now(), raw, tokens };
    return cache;
  })().finally(() => {
    flight = null;
  });

  return flight;
}

export function bubblesWaitSec(): number {
  return Math.ceil(msUntilAllowed(GATE, POLITE.quoteMinMs) / 1000);
}

export async function loadBubbleBoard(opts: {
  metric: BubblesMetric;
  max?: number;
  dropStables?: boolean;
  force?: boolean;
}): Promise<BubbleBoard> {
  const max = opts.max ?? 50;
  const dropStables = opts.dropStables !== false;

  if (!opts.force && !allowNow(GATE, POLITE.quoteMinMs) && cache) {
    return finalizeBoard(buildBoard(cache, opts.metric, max, dropStables));
  }

  try {
    const bundle = await fetchPoolBundle();
    allowNow(GATE, 0);
    return finalizeBoard(buildBoard(bundle, opts.metric, max, dropStables));
  } catch (e) {
    if (cache) {
      const board = await finalizeBoard(
        buildBoard(cache, opts.metric, max, dropStables),
      );
      board.error = e instanceof Error ? e.message : String(e);
      return board;
    }
    return {
      coins: [],
      asOf: new Date().toISOString(),
      note: "PulseChain Top 50",
      upCount: 0,
      downCount: 0,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

async function finalizeBoard(board: BubbleBoard): Promise<BubbleBoard> {
  const coins = await fillMissingLogos(board.coins);
  return { ...board, coins };
}

function buildBoard(
  bundle: CacheEntry,
  metric: BubblesMetric,
  max: number,
  dropStables: boolean,
): BubbleBoard {
  const best = new Map<string, BubbleCoin>();

  for (const row of bundle.raw) {
    const a = row.attributes ?? {};
    const pair = String(a.name || "").trim();
    const relId = row.relationships?.base_token?.data?.id;
    const token = relId ? bundle.tokens.get(relId) : undefined;
    let symbol = (
      token?.attributes?.symbol ||
      pair.split("/")[0] ||
      "?"
    )
      .trim()
      .slice(0, 12);
    if (!symbol || !/^[A-Za-z0-9.$+-]+$/.test(symbol)) continue;
    if (symbol.toUpperCase() === "WPLS") symbol = "PLS";
    const key = symbol.toUpperCase();
    if (dropStables && STABLES.has(key)) continue;

    const vol = num((a.volume_usd ?? {}).h24) ?? 0;
    const liq = num(a.reserve_in_usd) ?? 0;
    const mcap = num(a.market_cap_usd);
    const fdv = num(a.fdv_usd);
    const changePct = num((a.price_change_percentage ?? {}).h24);
    const sizeValue = metricValue(metric, changePct, mcap, fdv, Math.max(vol, 0), liq);
    if (!(sizeValue > 0) && metric !== "change_24h") continue;
    if (metric !== "change_24h" && !(vol > 50 || liq > 500)) continue;

    const pairAddress = String(a.address || "").toLowerCase();
    const tokenAddress = tokenAddrFromRel(relId);
    const coin: BubbleCoin = {
      id: tokenAddress || pairAddress || key,
      symbol,
      name: token?.attributes?.name || symbol,
      pair: pair || symbol,
      pairAddress,
      tokenAddress,
      priceUsd: num(a.base_token_price_usd),
      changePct,
      marketCapUsd: mcap ?? fdv,
      volumeUsd: Math.max(vol, 0),
      liquidityUsd: liq,
      sizeValue: Math.max(sizeValue, 0.01),
      imageUrl: resolveLogo(symbol, token),
      dexUrl: pairAddress
        ? `https://dexscreener.com/pulsechain/${pairAddress}`
        : "https://dexscreener.com/pulsechain",
    };

    const prev = best.get(key);
    if (!prev || coin.volumeUsd > prev.volumeUsd) best.set(key, coin);
  }

  const coins = [...best.values()]
    .sort((a, b) => {
      if (metric === "market_cap") {
        return (b.marketCapUsd ?? 0) - (a.marketCapUsd ?? 0);
      }
      return b.sizeValue - a.sizeValue;
    })
    .slice(0, max);

  let upCount = 0;
  let downCount = 0;
  for (const c of coins) {
    if (c.changePct == null) continue;
    if (c.changePct >= 0) upCount += 1;
    else downCount += 1;
  }

  return {
    coins,
    asOf: new Date().toISOString(),
    note: "Drag bubbles to explore, or double-click to pop them.",
    upCount,
    downCount,
  };
}

export function fmtCompactUsd(n: number | null): string {
  if (n == null || !Number.isFinite(n) || n <= 0) return "$0";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${Math.round(n)}`;
}

export function fmtChange(n: number | null): string {
  const v = Number(n) || 0;
  return `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;
}

export function bubblesWaitHint(): string {
  const s = bubblesWaitSec();
  return s > 0 ? `${s}s` : "Refresh";
}

/** Neon PCS palette helpers for optional rails. */
export function bubblePaint(changePct: number | null): {
  fill: string;
  rim: string;
  glow: string;
  text: string;
} {
  const up = (changePct ?? 0) >= 0;
  return {
    fill: up ? "#00ff88" : "#ff4444",
    rim: up ? "#00ff88" : "#ff4444",
    glow: up ? "rgba(0,255,136,0.35)" : "rgba(255,68,68,0.35)",
    text: "#ffffff",
  };
}
