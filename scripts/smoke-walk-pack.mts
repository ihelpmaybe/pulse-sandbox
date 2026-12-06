/**
 * Walk pack allowlist + hash stability smoke.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WalkPackPosterFromV1 } from "../src/ui/WalkPackPoster.tsx";
import {
  validateWalkPack,
  rejectUnknownWalkKinds,
  builtinCexWalkPack,
} from "../src/modules/walkPack.ts";
import { stableJsonStringify, walkPackDigest } from "../src/lib/packHash.ts";
import { ROUTE_WALK_STEPS } from "../src/modules/route-walk.ts";
import { encodeFunctionResult, multicall3Abi, toHex } from "viem";
import { checkWalkBag } from "../src/lib/walkPackAudit.ts";
import { PULSE_COINS } from "../src/modules/coins.ts";
import { portfolioReport } from "../src/desk/portfolioReport.ts";
import { encodeWalkCode, readWalkPreview } from "../src/modules/walkPackCode.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const fixtures = path.join(root, "lab/walks/fixtures");

let fail = 0;
function assert(cond: boolean, msg: string): void {
  if (!cond) {
    fail += 1;
    console.error(`smoke-walk-pack: FAIL ${msg}`);
  }
}

async function main(): Promise<void> {
  const cexPath = path.join(fixtures, "walk-pack-cex-v1.json");
  const badPath = path.join(fixtures, "walk-pack-malicious-kinds.json");
  const cexRaw = JSON.parse(fs.readFileSync(cexPath, "utf8"));
  const badRaw = JSON.parse(fs.readFileSync(badPath, "utf8"));

  const cex = validateWalkPack(cexRaw);
  assert(cex !== null, "cex fixture validates");
  assert(cex?.walk.steps.length === ROUTE_WALK_STEPS.length, "cex step count");

  const h1 = stableJsonStringify(cexRaw);
  const h2 = stableJsonStringify(JSON.parse(fs.readFileSync(cexPath, "utf8")));
  assert(h1 === h2, "cex hash stable on re-read");

  assert(rejectUnknownWalkKinds(badRaw.walk.steps) !== null, "malicious kind rejected");
  assert(validateWalkPack(badRaw) === null, "malicious pack invalid");
  const mislabeled = fs.readFileSync(path.join(fixtures, "walk-pack-mislabeled-desk.json"), "utf8");
  assert(validateWalkPack(JSON.parse(mislabeled)) === null, "desk snapshot rejected as walk pack");

  const built = builtinCexWalkPack();
  const table = { title: "Research observations", columns: ["Asset", "Value", "Verified", "Note"], rows: [["PLS", 0, false, null]] };
  const tablePack = { ...built, data: { table } };
  tablePack.provenance = { ...built.provenance, sha256: await walkPackDigest(tablePack) };
  const imported = await readWalkPreview(await encodeWalkCode(tablePack));
  const markup = renderToStaticMarkup(createElement(WalkPackPosterFromV1, { pack: imported }));
  assert(markup.includes('scope="col">Verified</th>') && markup.includes("<td>PLS</td><td>0</td><td>false</td><td>—</td>"),
    "checksummed table attachment renders its headers and typed cells");
  assert(!validateWalkPack({ ...built, data: { table: { ...table, rows: [["PLS"]] } } }), "uneven table rejected");
  assert(!validateWalkPack({ ...built, data: { table: { ...table, rows: [["PLS", {}, true, null]] } } }), "nested cell rejected");
  const bar = { time: 60, open: 1, high: 3, low: 1, close: 2, volume: 4 };
  const chart = { symbol: "TEST", interval: "1m", bars: [bar] };
  const chartPack = {
    ...built, data: { chart },
    walk: { ...built.walk, steps: [{ ...built.walk.steps[0], kind: "chart" as const }] },
  };
  chartPack.provenance = { ...built.provenance, sha256: await walkPackDigest(chartPack) };
  const decoded = await readWalkPreview(await encodeWalkCode(chartPack));
  assert(stableJsonStringify(decoded.data?.chart) === stableJsonStringify(chart), "signed-off checksum round trip preserves pack bars");
  const renderChart = (input: typeof decoded) => renderToStaticMarkup(createElement(WalkPackPosterFromV1, { pack: input }));
  assert(renderChart(decoded).includes("Pack chart · TEST · 1m · 1 bars"), "chart step shows packaged series");
  const failedChart = renderChart({ ...decoded, audit: { status: "fail" } });
  assert(failedChart.includes("Chart withheld") && !failedChart.includes("Pack chart · TEST"), "audit failure withholds chart");
  assert(renderChart({ ...decoded, data: undefined }).includes("No chart bars supplied"), "missing bars reported");
  assert(!validateWalkPack({ ...chartPack, data: { chart: { ...chart, bars: [bar, bar] } } }), "unordered bars rejected");
  const poster = renderToStaticMarkup(createElement(WalkPackPosterFromV1, { pack: built }));
  assert((poster.match(/<li\b/g) ?? []).length === built.walk.steps.length, "all steps shown");
  const stepsMarkup = poster.match(/<ol\b[^>]*>[\s\S]*?<\/ol>/)?.[0];
  assert(!!stepsMarkup && !/<(?:button|form|a|input)\b/i.test(stepsMarkup), "imported steps are view-only");
  assert(built.walk.id === "route-walk-cex", "builtin id");

  const pack = { ...built, data: { bag: {
    v: 1 as const, address: "0x" + "1".repeat(40), at: "", pricedUsd: 0, unpricedCount: 4,
    holdings: PULSE_COINS.slice(0, 4).map(coin => ({
      symbol: coin.symbol, kind: coin.id === "pls" ? "native" : "token",
      tokenAddress: coin.id === "pls" ? null : coin.address,
      amount: 1, usd: null, priced: false,
    })),
  } } };
  const originalFetch = globalThis.fetch;
  let reads = 0;
  globalThis.fetch = async (_url, init) => {
    reads++;
    const method = JSON.parse(String(init?.body)).method;
    if (method === "eth_chainId") return Response.json({ result: "0x171" });
    assert(method === "eth_call", "read-only multicall");
    const result = encodeFunctionResult({ abi: multicall3Abi, functionName: "aggregate3",
      result: [
        { success: true, returnData: toHex(10n ** 18n, { size: 32 }) },
        { success: true, returnData: toHex(0n, { size: 32 }) },
        { success: false, returnData: "0x" },
      ],
    });
    return Response.json({ result });
  };
  try {
    const snapshot = { ...pack.data.bag, source: "ours" as const, at: "2026-12-01T10:00:00Z" };
    const report = portfolioReport(snapshot);
    const shared = await readWalkPreview(report.files["walk-pack.json"]!);
    const renderBag = (input: typeof shared) => renderToStaticMarkup(createElement(WalkPackPosterFromV1, { pack: input }));
    const holdings = renderBag(await readWalkPreview(await encodeWalkCode(shared)));
    assert(holdings.includes('<option value="pack" selected="">Saved pack</option>')
      && holdings.includes("Public PulseChain RPC") && holdings.includes("My mini RPC"),
      "shared holdings default to saved bytes and offer recipient-selected live sources");
    assert(holdings.includes('aria-label="Holdings from pack"') && holdings.includes(">PLSX</th>")
      && !holdings.includes("Check up to 3 balances") && reads === 0, "standalone shared holdings render from bytes without RPC");
    const failedBag = renderBag({ ...shared, audit: { status: "fail" } });
    assert(failedBag.includes("Saved holdings withheld") && !failedBag.includes(">PLSX</th>"), "failed shared holdings stay hidden");
    assert(shared.walk.steps[0]?.kind === "data" && shared.provenance.sources.includes("pulse-portfolio")
      && JSON.stringify(shared.data?.bag) === JSON.stringify(snapshot) && reads === 0,
      "scanner report round-trips walk, holdings and provenance without RPC");
    assert(!("walk-pack.json" in portfolioReport({ ...snapshot, source: "degraded" }).files),
      "fallback snapshots without chain metadata retain the ordinary report");
    const { status, notes: sampled } = await checkWalkBag(pack);
    assert(status === "fail" && reads === 2 && sampled.includes("PLS matches") && sampled.includes("WPLS differs") &&
      sampled.includes("HEX unavailable") && !sampled.includes("PLSX"), "bounded sample and per-row outcomes");
    let expectedRows = 4;
    globalThis.fetch = async (_url, init) => {
      reads++;
      const request = JSON.parse(String(init?.body));
      if (request.method === "eth_chainId") return Response.json({ result: "0x171" });
      assert(request.method === "eth_call", "refresh uses read-only RPC");
      return Response.json({ result: encodeFunctionResult({ abi: multicall3Abi, functionName: "aggregate3",
        result: PULSE_COINS.slice(0, expectedRows).map(coin => ({
          success: true, returnData: toHex(10n ** BigInt(coin.decimals), { size: 32 }),
        })),
      }) });
    };
    const refreshed = await checkWalkBag(pack, "https://refresh.invalid", true);
    assert(reads === 4 && refreshed.notes.includes("PLSX 1"), "explicit refresh reaches fourth registered holding");
    expectedRows = 3;
    assert((await checkWalkBag(pack, "https://pass.invalid")).status === "pass" && reads === 6, "matching sample avoids full refresh");
  } finally {
    globalThis.fetch = originalFetch;
  }

  if (fail) process.exit(1);
  console.log("smoke-walk-pack: ok");
}

await main();
