#!/usr/bin/env node
/**
 * Optional local JSON-RPC cache in front of an upstream Pulse endpoint.
 * Honest label: cache proxy — not a sovereign full node. Desk picker: :8546.
 *
 *   node scripts/rpc-cache-proxy.mjs
 *   RPC_CACHE_UPSTREAM=https://pulsechain-rpc.publicnode.com node scripts/rpc-cache-proxy.mjs
 */
import { createHash } from "node:crypto";
import { createServer } from "node:http";

const LISTEN_HOST = process.env.RPC_CACHE_LISTEN_HOST ?? "127.0.0.1";
const LISTEN_PORT = Number(process.env.RPC_CACHE_LISTEN_PORT ?? "8546");
const UPSTREAM =
  process.env.RPC_CACHE_UPSTREAM?.trim() ||
  "https://pulsechain-rpc.publicnode.com";
const TTL_MS = Number(process.env.RPC_CACHE_TTL_MS ?? "12_000");
const MAX_ENTRIES = 512;

/** Read-mostly methods — never cache sends or filters that move fast. */
const CACHEABLE = new Set([
  "eth_chainId",
  "eth_blockNumber",
  "eth_getBlockByNumber",
  "eth_call",
  "eth_getBalance",
  "eth_getCode",
  "eth_getStorageAt",
]);

const cache = new Map();

function cacheKey(body) {
  return createHash("sha256").update(body).digest("hex");
}

function prune() {
  if (cache.size <= MAX_ENTRIES) return;
  const drop = cache.size - MAX_ENTRIES;
  const keys = [...cache.keys()];
  for (let i = 0; i < drop; i++) cache.delete(keys[i]);
}

async function forward(body) {
  const res = await fetch(UPSTREAM, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
  const text = await res.text();
  return { status: res.status, text };
}

const server = createServer(async (req, res) => {
  if (req.method !== "POST") {
    res.writeHead(405, { "content-type": "text/plain" });
    res.end("POST JSON-RPC only");
    return;
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 256 * 1024) {
      res.writeHead(413, { "content-type": "text/plain" });
      res.end("body too large");
      return;
    }
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks).toString("utf8");
  let method = "";
  try {
    const parsed = JSON.parse(body);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      method = typeof parsed.method === "string" ? parsed.method : "";
    }
  } catch {
    /* non-json — pass through without cache */
  }

  const headers = {
    "content-type": "application/json",
    "x-desk-rpc-role": "cache-proxy",
    "x-desk-rpc-cache": "miss",
    "x-desk-rpc-upstream": new URL(UPSTREAM).host,
  };

  if (method && CACHEABLE.has(method)) {
    const key = cacheKey(body);
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL_MS) {
      headers["x-desk-rpc-cache"] = "hit";
      res.writeHead(200, headers);
      res.end(hit.text);
      return;
    }
    try {
      const up = await forward(body);
      if (up.status >= 200 && up.status < 300) {
        cache.set(key, { at: Date.now(), text: up.text });
        prune();
      }
      res.writeHead(up.status, headers);
      res.end(up.text);
      return;
    } catch (err) {
      res.writeHead(502, { "content-type": "text/plain" });
      res.end(err instanceof Error ? err.message : "upstream failed");
      return;
    }
  }

  try {
    const up = await forward(body);
    res.writeHead(up.status, headers);
    res.end(up.text);
  } catch (err) {
    res.writeHead(502, { "content-type": "text/plain" });
    res.end(err instanceof Error ? err.message : "upstream failed");
  }
});

server.listen(LISTEN_PORT, LISTEN_HOST, () => {
  process.stderr.write(
    `rpc-cache-proxy listening on http://${LISTEN_HOST}:${LISTEN_PORT} → ${UPSTREAM} (TTL ${TTL_MS}ms; not sovereign full)\n`,
  );
});