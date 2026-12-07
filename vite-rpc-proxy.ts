import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import {
  createHyperlaneReadCache,
  decodeHyperlaneQuoteResult,
  encodeHyperlaneQuoteCall,
  HYPERLANE_ETH_USDC_WARP,
  HYPERLANE_PULSE_DOMAIN,
  HYPERLANE_QUOTE_FALLBACK_RECIPIENT,
} from "./src/chain/hyperlane";
import { DESK_REACH_TARGETS } from "./src/lib/deskReachTargets";
import { portfolioVenueById } from "./src/modules/portfolio";
import { PULSE_BLOCKSCOUT_API } from "./src/lib/blockscout";
import { POLITE, RPC_HOST_MAX_PER_WINDOW, RPC_HOST_WINDOW_MS } from "./src/lib/polite";
import { isLanOrLocal, rpcProxyAllowed } from "./src/lib/rpcUrlPolicy";
import { deskChainRpcHosts } from "./src/modules/desk-chains";
import { RPC_ALLOW_HOSTS as PULSE_ETH_RPC_HOSTS } from "./src/modules/rpc-endpoints";

/** Pulse pack + every viem/chains public HTTP host — multi-chain desk. */
const RPC_ALLOW_HOSTS = [
  ...new Set([...PULSE_ETH_RPC_HOSTS, ...deskChainRpcHosts()]),
];

const PULSE_BLOCKSCOUT_API_HOST = new URL(PULSE_BLOCKSCOUT_API).hostname
  .toLowerCase()
  .replace(/\.$/, "");

/** JSON-RPC budget host — scan REST API (getabi, balance, …) is not rpcCall. */
function rpcProxyBudgetHost(target: string): string {
  try {
    return new URL(target).host;
  } catch {
    return target;
  }
}

function isPulseBlockscoutRestTarget(target: string): boolean {
  try {
    const host = new URL(target).hostname.toLowerCase().replace(/\.$/, "");
    return host === PULSE_BLOCKSCOUT_API_HOST;
  } catch {
    return false;
  }
}

const ETH_PUBLIC_RPC = "https://ethereum-rpc.publicnode.com";

const DESK_PROXY_UA = "PulseSandbox/0.1 (dev-desk; polite-rpc)";

function upstreamHeaders(
  extra: Record<string, string> = {},
): Record<string, string> {
  return { "user-agent": DESK_PROXY_UA, ...extra };
}

const DESK_REACH_RAW = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "lab",
  "desk-reach-raw.json",
);

/** Soft cache so remount / double-open doesn’t stampede origins. */
let deskReachCache: { at: number; body: object } | null = null;

async function persistDeskReachRaw(body: object): Promise<void> {
  try {
    await fs.writeFile(
      DESK_REACH_RAW,
      `${JSON.stringify(body, null, 2)}\n`,
      "utf8",
    );
  } catch (e) {
    console.warn("[desk-reach] lab write failed:", e);
  }
}

async function proxyLocalGetFirst(
  bases: string[],
  res: import("http").ServerResponse,
) {
  for (const targetBase of bases) {
    try {
      const upstream = await fetch(targetBase, {
        method: "GET",
        headers: upstreamHeaders(),
        signal: AbortSignal.timeout(1500),
      });
      const text = await upstream.text();
      const up =
        upstream.ok ||
        (upstream.status === 404 && targetBase.includes("21335"));
      if (up) {
        res.statusCode = upstream.ok ? upstream.status : 200;
        res.setHeader(
          "content-type",
          upstream.headers.get("content-type") || "text/plain",
        );
        res.end(
          upstream.ok
            ? text
            : JSON.stringify({ ok: true, status: upstream.status, path: targetBase }),
        );
        return;
      }
    } catch {
      /* try next */
    }
  }
  res.statusCode = 502;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ error: "unreachable" }));
}

async function readReqBody(req: import("http").IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

/** Dev CORS bypass — forward GET/POST to upstream with desk request body/query. */
async function proxyHttpPassthrough(
  req: import("http").IncomingMessage,
  res: import("http").ServerResponse,
  upstreamUrl: string,
  method: "GET" | "POST",
) {
  try {
    const headers: Record<string, string> = upstreamHeaders({
      accept: req.headers.accept?.toString() ?? "application/json",
    });
    const ct = req.headers["content-type"];
    if (ct) headers["content-type"] = Array.isArray(ct) ? ct[0]! : ct;
    const body = method === "POST" ? await readReqBody(req) : undefined;
    const upstream = await fetch(upstreamUrl, {
      method,
      headers,
      body: body && body.length > 0 ? body : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    const text = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader(
      "content-type",
      upstream.headers.get("content-type") || "application/json",
    );
    res.end(text);
  } catch (e) {
    res.statusCode = 502;
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        error: e instanceof Error ? e.message : "quote proxy fail",
      }),
    );
  }
}

async function proxyLocalGet(
  targetBase: string,
  res: import("http").ServerResponse,
) {
  try {
    const upstream = await fetch(targetBase, {
      method: "GET",
      headers: upstreamHeaders(),
      signal: AbortSignal.timeout(1500),
    });
    const text = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader("content-type", upstream.headers.get("content-type") || "text/plain");
    res.end(text);
  } catch (e) {
    res.statusCode = 502;
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        error: e instanceof Error ? e.message : "unreachable",
      }),
    );
  }
}

async function probeOne(target: (typeof DESK_REACH_TARGETS)[number]) {
  const t0 = Date.now();
  try {
    if (target.kind === "rpc") {
      const body = JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_blockNumber",
        params: [],
      });
      const upstream = await fetch(target.url, {
        method: "POST",
        headers: upstreamHeaders({ "content-type": "application/json" }),
        body,
        signal: AbortSignal.timeout(8000),
      });
      const text = await upstream.text();
      let ok =
        upstream.ok &&
        (text.includes('"result"') || text.includes('"jsonrpc"'));
      let note: string | undefined = text.slice(0, 120);
      if (ok && target.expectChainId != null) {
        try {
          const chainBody = JSON.stringify({
            jsonrpc: "2.0",
            id: 2,
            method: "eth_chainId",
            params: [],
          });
          const chainRes = await fetch(target.url, {
            method: "POST",
            headers: upstreamHeaders({ "content-type": "application/json" }),
            body: chainBody,
            signal: AbortSignal.timeout(8000),
          });
          const chainJ = (await chainRes.json()) as {
            result?: string;
            error?: { message?: string };
          };
          const parsed = chainJ.result
            ? Number.parseInt(chainJ.result, 16)
            : NaN;
          if (parsed !== target.expectChainId) {
            ok = false;
            note = `chainId ${Number.isNaN(parsed) ? "?" : parsed} ≠ ${target.expectChainId}`;
          }
        } catch (e) {
          ok = false;
          note = e instanceof Error ? e.message : "chainId probe fail";
        }
      }
      return {
        id: target.id,
        label: target.label,
        claim: target.claim,
        ok,
        status: upstream.status,
        ms: Date.now() - t0,
        note,
      };
    }
    const upstream = await fetch(target.url, {
      method: "GET",
      headers: upstreamHeaders(),
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });
    let ok = upstream.ok;
    let note: string | undefined;
    if (target.id === "tokensex") {
      ok = upstream.status === 200;
      if (upstream.status === 403) note = "403 blocked from desk";
    }
    if (target.id === "suite") {
      ok = upstream.status === 200;
      if (!ok && upstream.status === 404) {
        note = "Suite Desktop missing — /status not up";
      } else if (ok) {
        note = "Suite /status";
      }
    }
    if (target.id === "simpleswap-api") {
      ok = false;
      if (upstream.status === 401) note = "x-api-key required";
    }
    const text = await upstream.text();
    if (target.id === "api-scan" || target.id === "api-scan-getabi") {
      ok = upstream.ok;
      try {
        const j = JSON.parse(text) as {
          status?: string;
          message?: string;
          result?: unknown;
        };
        if (j.status !== "1") {
          ok = false;
          note = (j.message ?? "status≠1").slice(0, 80);
        } else if (target.id === "api-scan-getabi") {
          const abi =
            typeof j.result === "string" ? j.result.trim() : "";
          if (
            !abi ||
            abi === "Contract source code not verified" ||
            !abi.startsWith("[")
          ) {
            ok = false;
            note = "no verified ABI envelope";
          }
        }
      } catch {
        ok = false;
        note = "bad Blockscout JSON";
      }
    }
    return {
      id: target.id,
      label: target.label,
      claim: target.claim,
      ok,
      status: upstream.status,
      ms: Date.now() - t0,
      note,
    };
  } catch (e) {
    return {
      id: target.id,
      label: target.label,
      claim: target.claim,
      ok: false,
      status: null as number | null,
      ms: Date.now() - t0,
      note: e instanceof Error ? e.message : "fail",
    };
  }
}

/**
 * Dev middlewares:
 * - POST /rpc-proxy?url=<https-rpc> — rpcUrlPolicy (+ mini-RPC loopback ports)
 * - GET /desk-reach — parallel origin probes (live ≠ HTTP 200) · writes lab/desk-reach-raw.json
 * - GET /kraken-ticker?pair=XETHZUSD — Kraken public ticker (planning only)
 * - GET /trezor-suite — Suite Desktop (:21335) — tries /status then /
 * - GET /trezor-bridge — classic Bridge (:21325) then node-bridge (:21328)
 * - GET /hyperlane-igp-quote — Ethereum warp quoteTransferRemote (read-only)
 * - GET /changenow-quote — vip-api estimate (CORS)
 * - POST /rubic-quote — Rubic quoteBest (CORS)
 * - GET /liberty-quote — Liberty swap quote (CORS)
 * - GET /defillama-pulse-tvl — DefiLlama Pulse chain TVL (CORS)
 */
export function pulseRpcProxy(): Plugin {
  return {
    name: "pulse-rpc-proxy",
    configureServer(server) {
      let selectedPulseRpc: string | undefined;
      const publicCallTimesByHost = new Map<string, number[]>();
      const quoteCache = process.env.DESK_QUOTE_READ_CACHE === "1"
        ? createHyperlaneReadCache()
        : null;
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?")[0] ?? "";
        if (path === "/__sandbox/mcp-rpc") {
          const host = req.headers.host ?? "";
          res.setHeader("cache-control", "no-store");
          if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host) ||
              !["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "") ||
              req.headers["x-desk-selection"] !== "1") {
            res.statusCode = 403;
          } else if (req.method === "POST" && req.headers.origin === `http://${host}`) {
            const url = (await readReqBody(req)).toString("utf8");
            if (rpcProxyAllowed(url, RPC_ALLOW_HOSTS).ok) selectedPulseRpc = url;
            else res.statusCode = 400;
          } else if (req.method === "GET" && !req.headers.origin && !req.headers["sec-fetch-site"]) {
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify({ url: selectedPulseRpc ?? null }));
            return;
          } else {
            res.statusCode = 403;
          }
          res.end();
          return;
        }

        if (path === "/desk-reach" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          const force = full.searchParams.get("force") === "1";
          const now = Date.now();
          /* Shared with polite.ts — portable pack should match these numbers */
          const REACH_TTL_MS = POLITE.reachTtlMs;
          const REACH_CONCURRENCY = POLITE.reachConcurrency;
          if (
            !force &&
            deskReachCache &&
            now - deskReachCache.at < REACH_TTL_MS
          ) {
            res.statusCode = 200;
            res.setHeader("content-type", "application/json");
            res.setHeader("x-desk-reach-cache", "hit");
            res.end(
              JSON.stringify({ ...deskReachCache.body, cached: true }),
            );
            return;
          }
          const rows: Awaited<ReturnType<typeof probeOne>>[] = [];
          for (let i = 0; i < DESK_REACH_TARGETS.length; i += REACH_CONCURRENCY) {
            const chunk = DESK_REACH_TARGETS.slice(i, i + REACH_CONCURRENCY);
            const part = await Promise.all(chunk.map(probeOne));
            rows.push(...part);
          }
          const body = {
            when: new Date().toISOString(),
            rows,
            cached: false,
          };
          deskReachCache = { at: now, body };
          void persistDeskReachRaw(body);
          res.statusCode = 200;
          res.setHeader("content-type", "application/json");
          res.setHeader("x-desk-reach-cache", force ? "force" : "miss");
          res.end(JSON.stringify(body));
          return;
        }

        if (path === "/kraken-ticker" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          const pair = full.searchParams.get("pair") || "XETHZUSD";
          await proxyLocalGet(
            `https://api.kraken.com/0/public/Ticker?pair=${encodeURIComponent(pair)}`,
            res,
          );
          return;
        }

        if (path === "/trezor-suite" && req.method === "GET") {
          await proxyLocalGetFirst(
            [
              "http://127.0.0.1:21335/status",
              "http://127.0.0.1:21335/",
            ],
            res,
          );
          return;
        }
        if (path === "/trezor-bridge" && req.method === "GET") {
          /* Classic Bridge first; Suite Desktop / Docker emu often use node-bridge :21328. */
          try {
            const classic = await fetch("http://127.0.0.1:21325/", {
              method: "GET",
              headers: upstreamHeaders(),
              signal: AbortSignal.timeout(1500),
            });
            if (classic.ok) {
              const text = await classic.text();
              res.statusCode = 200;
              res.setHeader("content-type", "application/json");
              res.end(
                JSON.stringify({
                  ok: true,
                  flavor: "classic",
                  port: 21325,
                  body: text.slice(0, 200),
                }),
              );
              return;
            }
          } catch {
            /* try node-bridge */
          }
          try {
            const node = await fetch("http://127.0.0.1:21328/", {
              method: "POST",
              headers: upstreamHeaders({
                "content-type": "application/json",
              }),
              body: JSON.stringify({
                jsonrpc: "2.0",
                method: "getInfo",
                params: {},
                id: 1,
              }),
              signal: AbortSignal.timeout(1500),
            });
            if (node.ok) {
              let info: unknown = null;
              try {
                info = await node.json();
              } catch {
                info = null;
              }
              res.statusCode = 200;
              res.setHeader("content-type", "application/json");
              res.end(
                JSON.stringify({
                  ok: true,
                  flavor: "node-bridge",
                  port: 21328,
                  info,
                }),
              );
              return;
            }
          } catch {
            /* both down */
          }
          res.statusCode = 502;
          res.setHeader("content-type", "application/json");
          res.end(
            JSON.stringify({
              error: "unreachable",
              tried: [21325, 21328],
            }),
          );
          return;
        }
        if (path === "/hyperlane-igp-quote" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          const amountUsdc = full.searchParams.get("amountUsdc") ?? "100";
          const recipient =
            full.searchParams.get("recipient") ??
            HYPERLANE_QUOTE_FALLBACK_RECIPIENT;
          const enc = encodeHyperlaneQuoteCall({
            destination: HYPERLANE_PULSE_DOMAIN,
            recipient: recipient as `0x${string}`,
            amountUsdc,
          });
          if (!enc.ok) {
            res.statusCode = 400;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify(enc));
            return;
          }
          try {
            const rpcBody = JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              method: "eth_call",
              params: [
                { to: HYPERLANE_ETH_USDC_WARP, data: enc.data },
                "latest",
              ],
            });
            const readQuote = async () => {
              const upstream = await fetch(ETH_PUBLIC_RPC, {
                method: "POST",
                headers: upstreamHeaders({ "content-type": "application/json" }),
                body: rpcBody,
                signal: AbortSignal.timeout(12000),
              });
              const j = (await upstream.json()) as {
                result?: `0x${string}`;
                error?: { message?: string };
              };
              if (!upstream.ok || j.error || !j.result) {
                throw new Error(j.error?.message ?? "eth_call failed");
              }
              return decodeHyperlaneQuoteResult(
                j.result,
                amountUsdc,
                recipient as `0x${string}`,
              );
            };
            const decoded = quoteCache
              ? await quoteCache(JSON.stringify([amountUsdc, recipient]), readQuote)
              : await readQuote();
            res.statusCode = 200;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify(decoded));
          } catch (e) {
            res.statusCode = 502;
            res.setHeader("content-type", "application/json");
            res.end(
              JSON.stringify({
                ok: false,
                error: e instanceof Error ? e.message : "quote fail",
              }),
            );
          }
          return;
        }
        if (path === "/perch-probe" && req.method === "GET") {
          await proxyLocalGet("http://127.0.0.1:5174/", res);
          return;
        }
        if (path === "/portfolio-probe" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          const venue = full.searchParams.get("venue") || "ours";
          const target = portfolioVenueById(venue).origin;
          await proxyLocalGet(target, res);
          return;
        }
        /* Ours bag — wrap pulse-portfolio agent contract (long timeout: discovery scan). */
        if (path === "/portfolio-bag" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          const address = (full.searchParams.get("address") || "").trim();
          if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
            res.statusCode = 400;
            res.setHeader("content-type", "application/json");
            res.end(JSON.stringify({ error: "need 0x address" }));
            return;
          }
          try {
            const upstream = await fetch(
              `http://127.0.0.1:3131/api/agent/bag?address=${encodeURIComponent(address)}`,
              {
                method: "GET",
                headers: upstreamHeaders(),
                signal: AbortSignal.timeout(60_000),
              },
            );
            const text = await upstream.text();
            res.statusCode = upstream.status;
            res.setHeader(
              "content-type",
              upstream.headers.get("content-type") || "application/json",
            );
            res.end(text);
          } catch (e) {
            res.statusCode = 502;
            res.setHeader("content-type", "application/json");
            res.end(
              JSON.stringify({
                error:
                  e instanceof Error
                    ? e.message
                    : "Ours bag unreachable (:3131)",
              }),
            );
          }
          return;
        }
        if (path === "/explorer-probe" && req.method === "GET") {
          await proxyLocalGet("https://scan.pulsechain.com/", res);
          return;
        }
        if (path === "/trade-probe" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          const venue = full.searchParams.get("venue") || "pulsex";
          const target =
            venue === "9mm"
              ? "https://9mm.pro/"
              : venue === "piteas"
                ? "https://app.piteas.io/"
                : "https://app.pulsex.com/";
          await proxyLocalGet(target, res);
          return;
        }
        if (path === "/nft-probe" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          const venue = full.searchParams.get("venue") || "mintra";
          const target =
            venue === "hextoys"
              ? "https://marketplace.hex.toys/"
              : "https://app.mintra.ai/";
          await proxyLocalGet(target, res);
          return;
        }
        if (path === "/bridge-probe" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          const venue = full.searchParams.get("venue") || "official";
          const target =
            venue === "liberty"
              ? "https://libertyswap.finance/"
              : venue === "provex"
                ? "https://provex.com/"
                : venue === "coast"
                  ? "https://app.0xcoast.com/"
                  : venue === "kraken"
                    ? "https://www.kraken.com/"
                    : "https://bridge.pulsechain.com/";
          await proxyLocalGet(target, res);
          return;
        }

        if (path === "/changenow-quote" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          await proxyHttpPassthrough(
            req,
            res,
            `https://vip-api.changenow.io/v3/exchange/estimate${full.search}`,
            "GET",
          );
          return;
        }
        if (path === "/rubic-quote" && req.method === "POST") {
          await proxyHttpPassthrough(
            req,
            res,
            "https://api-v2.rubic.exchange/api/routes/quoteBest",
            "POST",
          );
          return;
        }
        if (path === "/liberty-quote" && req.method === "GET") {
          const full = new URL(req.url || "/", "http://127.0.0.1");
          await proxyHttpPassthrough(
            req,
            res,
            `https://apis.libertyswap.finance/v3/swap/quote${full.search}`,
            "GET",
          );
          return;
        }
        if (path === "/defillama-pulse-tvl" && req.method === "GET") {
          try {
            const upstream = await fetch("https://api.llama.fi/v2/chains", {
              method: "GET",
              headers: upstreamHeaders(),
              signal: AbortSignal.timeout(12000),
            });
            const text = await upstream.text();
            if (!upstream.ok) {
              res.statusCode = upstream.status;
              res.setHeader("content-type", "application/json");
              res.end(JSON.stringify({ error: `llama ${upstream.status}` }));
              return;
            }
            const chains = JSON.parse(text) as Array<{
              name?: string;
              tvl?: number;
              tokenSymbol?: string;
            }>;
            const pulse = chains.find(
              (c) =>
                String(c.name ?? "").toLowerCase() === "pulse" ||
                String(c.name ?? "").toLowerCase() === "pulsechain",
            );
            res.statusCode = 200;
            res.setHeader("content-type", "application/json");
            res.end(
              JSON.stringify(
                pulse
                  ? {
                      tvl: pulse.tvl ?? null,
                      tokenSymbol: pulse.tokenSymbol ?? "PLS",
                      name: pulse.name,
                      source: "defillama",
                    }
                  : { error: "Pulse chain not in llama v2/chains" },
              ),
            );
          } catch (e) {
            res.statusCode = 502;
            res.setHeader("content-type", "application/json");
            res.end(
              JSON.stringify({
                error: e instanceof Error ? e.message : "unreachable",
              }),
            );
          }
          return;
        }

        if (!req.url?.startsWith("/rpc-proxy")) return next();
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end("POST only");
          return;
        }

        try {
          const full = new URL(req.url, "http://127.0.0.1");
          const target = full.searchParams.get("url");
          if (!target) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: "missing url" }));
            return;
          }
          const allowed = rpcProxyAllowed(target, RPC_ALLOW_HOSTS);
          if (!allowed.ok) {
            res.statusCode = 403;
            res.end(JSON.stringify({ error: allowed.error }));
            return;
          }
          if (isPulseBlockscoutRestTarget(target)) {
            res.statusCode = 403;
            res.end(
              JSON.stringify({
                error:
                  "Blockscout scan API is not JSON-RPC — use desk Blockscout fetch, not /rpc-proxy",
              }),
            );
            return;
          }

          const body = await readReqBody(req);

          if (!isLanOrLocal(new URL(target).hostname.replace(/\.$/, ""))) {
            let payload: unknown;
            try {
              payload = JSON.parse(body.toString("utf8"));
            } catch {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: "invalid RPC JSON" }));
              return;
            }
            const cost = Array.isArray(payload) ? Math.max(1, payload.length) : 1;
            if (cost > RPC_HOST_MAX_PER_WINDOW) {
              res.statusCode = 413;
              res.end(JSON.stringify({ error: `RPC batch exceeds ${RPC_HOST_MAX_PER_WINDOW} calls` }));
              return;
            }
            const budgetHost = rpcProxyBudgetHost(target);
            const now = Date.now();
            let hostTimes = publicCallTimesByHost.get(budgetHost) ?? [];
            hostTimes = hostTimes.filter((t) => now - t < RPC_HOST_WINDOW_MS);
            const excess = hostTimes.length + cost - RPC_HOST_MAX_PER_WINDOW;
            if (excess > 0) {
              const waitMs = hostTimes[excess - 1]! + RPC_HOST_WINDOW_MS - now;
              res.statusCode = 429;
              res.setHeader("retry-after", Math.ceil(waitMs / 1000));
              res.end(JSON.stringify({ error: "Desk public RPC budget exhausted" }));
              return;
            }
            for (let i = 0; i < cost; i++) hostTimes.push(now);
            publicCallTimesByHost.set(budgetHost, hostTimes);
          }

          const upstream = await fetch(target, {
            method: "POST",
            redirect: "error",
            headers: upstreamHeaders({ "content-type": "application/json" }),
            body,
          });
          const text = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader("content-type", "application/json");
          res.end(text);
        } catch (e) {
          res.statusCode = 502;
          res.end(
            JSON.stringify({
              error: e instanceof Error ? e.message : "proxy fail",
            }),
          );
        }
      });
    },
  };
}
