/**
 * Assert stripHugeLastQuote 8KB boundary — kept in sync with src/desk/deskPersist.ts
 * Run: node scripts/smoke-strip-last-quote.mjs
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

export const LAST_QUOTE_MAX_BYTES = 8 * 1024;

const LAST_QUOTE_KEEP_KEYS = [
  "amountInWei",
  "amountOutWei",
  "destAmountWei",
  "at",
  "venue",
  "venueId",
];

function slimLastQuote(lq) {
  const slim = {};
  for (const key of LAST_QUOTE_KEEP_KEYS) {
    if (key in lq) slim[key] = lq[key];
  }
  return slim;
}

/** @param {Record<string, unknown>} lq */
export function stripHugeLastQuote(lq, maxBytes = LAST_QUOTE_MAX_BYTES) {
  try {
    if (JSON.stringify(lq).length <= maxBytes) return lq;
  } catch {
    return slimLastQuote(lq);
  }
  return slimLastQuote(lq);
}

export function stripPersistLastQuote(lq) {
  let next = stripHugeLastQuote(lq);
  if (!("compareProviders" in next)) return next;
  const { compareProviders: _, ...rest } = next;
  return rest;
}

function assert(cond, msg) {
  if (!cond) {
    console.error(`smoke-strip-last-quote: FAIL ${msg}`);
    process.exit(1);
  }
}

export function runStripLastQuoteAsserts() {
  const small = {
    amountInWei: "1000000000000000000",
    at: 1_700_000_000_000,
    venue: "pulsex",
  };
  const same = stripHugeLastQuote(small);
  assert(same === small, "small quote must pass through unchanged");
  assert(
    JSON.stringify(same).length <= LAST_QUOTE_MAX_BYTES,
    "small quote within budget",
  );

  const huge = {
    ...small,
    blob: "x".repeat(9_000),
    nested: { junk: "y".repeat(4_000) },
  };
  assert(
    JSON.stringify(huge).length > LAST_QUOTE_MAX_BYTES,
    "fixture must exceed 8KB",
  );
  const slim = stripHugeLastQuote(huge);
  assert(!("blob" in slim), "bloated keys stripped");
  assert(!("nested" in slim), "nested junk stripped");
  assert(slim.amountInWei === small.amountInWei, "wei preserved");
  assert(
    JSON.stringify(slim).length <= LAST_QUOTE_MAX_BYTES,
    "slim payload within budget",
  );

  const atBoundary = {
    amountInWei: "1",
    padding: "z".repeat(LAST_QUOTE_MAX_BYTES - 30),
  };
  const boundaryLen = JSON.stringify(atBoundary).length;
  if (boundaryLen > LAST_QUOTE_MAX_BYTES) {
    const slimB = stripHugeLastQuote(atBoundary);
    assert(!("padding" in slimB), "over-boundary padding stripped");
  }

  const withCompare = {
    amountInWei: "1",
    at: 2,
    compareProviders: [{ provider: "x", amountOut: "1" }],
  };
  const noCompare = stripPersistLastQuote(withCompare);
  assert(!("compareProviders" in noCompare), "compareProviders stripped on persist");
  assert(noCompare.amountInWei === "1", "wei kept after compare strip");

  console.log("smoke-strip-last-quote: ok");
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(fileURLToPath(import.meta.url));

if (isMain) runStripLastQuoteAsserts();