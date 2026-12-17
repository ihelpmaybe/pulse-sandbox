/**
 * Walk pack allowlist + hash stability smoke.
 */
import fs from "node:fs";
import { createHash } from "node:crypto";
import { rejects } from "node:assert/strict";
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
import { checkWalkBag, spotCheckPackContractRead } from "../src/lib/walkPackAudit.ts";
import { toFunctionSelector } from "viem";
import { HEX_TOKEN } from "../src/chain/hexGlobal.ts";
import { PULSE_COINS } from "../src/modules/coins.ts";
import { portfolioReport } from "../src/desk/portfolioReport.ts";
import { encodeWalkCode, parseWalkText, previewPastedWalk, readWalkPreview } from "../src/modules/walkPackCode.ts";
import { buildDeskExportEnvelope } from "../src/lib/deskExportEnvelope.ts";
import { expandWalk } from "../src/desk/expandWalk.ts";
import {
  MODULE_PACK_SIGNER_ALLOWLIST,
  walkPackTrust,
} from "../src/modules/signedPackAllowlist.ts";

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
  const file = "\uFEFF" + JSON.stringify(built);
  const digest = createHash("sha256").update(file).digest("hex");
  const previousFetch = globalThis.fetch;
  const directory = "https://packs.invalid/ipfs/example";
  let served = file;
  try {
    globalThis.fetch = async (url, init) => {
      assert(String(url) === `${directory}/${digest}.json` && init?.credentials === "omit", "pinned static GET");
      return new Response(served, { headers: { "content-type": "application/json" } });
    };
    const preview = () => previewPastedWalk(`hotwalk:${digest}`, directory);
    assert((await preview()).walk.id === built.walk.id, "pinned UTF-8 walk previews");
    served += "\n";
    await rejects(preview, /checksum mismatch/);
  } finally {
    globalThis.fetch = previousFetch;
  }
  const table = { title: "Research observations", columns: ["Asset", "Value", "Verified", "Note"], rows: [["PLS", 0, false, null]] };
  const tablePack = { ...built, data: { table } };
  tablePack.provenance = { ...built.provenance, sha256: await walkPackDigest(tablePack) };
  const imported = await readWalkPreview(await encodeWalkCode(tablePack));
  const moduleIds = [...new Set(imported.walk.steps.flatMap(step => step.moduleId ? [step.moduleId] : []))];
  const registry = moduleIds.map(id => ({ id, make: (position: { x: number; y: number }) => ({ id, position, data: {} }) }));
  const existing = registry[0]!.make({ x: 10, y: 20 });
  const expanded = expandWalk(imported.walk.steps, [existing], [], registry);
  const nodes = [existing, ...expanded.addedNodes];
  assert(nodes.length === moduleIds.length && expanded.unmapped === 0, "code expansion places each referenced module once");
  for (const [i, step] of imported.walk.steps.entries()) {
    const source = imported.walk.steps[i - 1]?.moduleId;
    if (source && source !== step.moduleId) assert(expanded.addedEdges.some(edge =>
      edge.source === source && edge.target === step.moduleId && edge.markerEnd), "adjacent modules get a directional arrow");
  }
  const retry = expandWalk(imported.walk.steps, nodes, expanded.addedEdges, registry);
  assert(!retry.addedNodes.length && !retry.addedEdges.length, "repeat expansion reuses modules and arrows");
  const first = imported.walk.steps[0]!;
  const gap = expandWalk([first, { ...first, moduleId: undefined }, { ...first, moduleId: moduleIds[1] }], [], [], registry);
  assert(gap.unmapped === 1 && !gap.addedEdges.length, "an unmapped step breaks adjacency");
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
    assert(holdings.includes('<option value="pack" selected="">Saved pack (no live RPC)</option>')
      && !holdings.includes("Public PulseChain RPC")
      && holdings.includes("My mini / pasted RPC"),
      "shared holdings default to saved bytes and avoid baked public RPC");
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

  assert(cex !== null, "trust fixture present");
  const unsigned = walkPackTrust(cex!);
  assert(unsigned.level === "unsigned", "builtin cex pack is unsigned");
  const fauxSigner = MODULE_PACK_SIGNER_ALLOWLIST[0]!;
  const signed = walkPackTrust({
    ...cex!,
    provenance: { ...cex!.provenance, signer: fauxSigner, signature: "stub" },
  });
  assert(signed.level === "first-party", "allowlisted signer recognized");
  const rogue = walkPackTrust({
    ...cex!,
    provenance: { ...cex!.provenance, signer: "rogue.example", signature: "stub" },
  });
  assert(rogue.level === "unknown-signer", "off-list signer flagged");

  const stakePack = {
    ...built,
    walk: {
      ...built.walk,
      steps: [{ ...built.walk.steps[0], kind: "stake" as const }],
    },
  };
  const readFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    if (body.method === "eth_chainId") return Response.json({ result: "0x171" });
    assert(body.method === "eth_call", "declared read uses eth_call");
    assert(body.params[0].to === HEX_TOKEN, "HEX token address");
    assert(body.params[0].data === toFunctionSelector("currentDay()"), "currentDay selector");
    return Response.json({ result: "0x" + (900n).toString(16).padStart(64, "0") });
  };
  try {
    const readAudit = await spotCheckPackContractRead(stakePack, "https://read.invalid");
    assert(readAudit.status === "pass" && readAudit.notes.includes("900"), "pack provenance contract read spot-check");
  } finally {
    globalThis.fetch = readFetch;
  }

  // Provenance preservation, export envelope round-trip, and re-share deduplication
  const richPack = {
    ...built,
    provenance: {
      ...built.provenance,
      author: "desk-publisher",
      preferAttachedMiniRpc: true,
      packAuditRpc: "http://127.0.0.1:8545",
    },
  };
  richPack.provenance = { ...richPack.provenance, sha256: await walkPackDigest(richPack) };
  const code1 = await encodeWalkCode(richPack);
  const rawEnvelope = (await parseWalkText(code1)) as Record<string, unknown>;
  assert(
    typeof rawEnvelope.exportInfo === "object" &&
      rawEnvelope.exportInfo !== null &&
      typeof (rawEnvelope.provenance as Record<string, unknown>)?.notice === "string" &&
      (rawEnvelope.provenance as Record<string, unknown>)?.packHash === richPack.provenance.sha256,
    "walk share code carries export envelope metadata and original packHash",
  );
  const reimported = await readWalkPreview(code1);
  assert(
    reimported.provenance.author === "desk-publisher" &&
      reimported.provenance.preferAttachedMiniRpc === true &&
      reimported.provenance.packAuditRpc === "http://127.0.0.1:8545",
    "walk share code preserves walk provenance fields",
  );
  const reencoded = await readWalkPreview(await encodeWalkCode(reimported));
  assert(
    reencoded.provenance.sources.filter((s) => s === "walk-share-code").length === 1,
    "re-encoding a walk share code deduplicates sources",
  );

  const jsonExport = await buildDeskExportEnvelope(richPack, {
    chainId: richPack.provenance.chainId,
    sources: ["walk-pack"],
    packHash: richPack.provenance.sha256,
  });
  const fromExportedJson = await readWalkPreview(JSON.stringify(jsonExport));
  assert(fromExportedJson.walk.id === richPack.walk.id, "buildDeskExportEnvelope walk JSON round-trips through readWalkPreview");
  const tamperedExport = { ...jsonExport, walk: { ...jsonExport.walk, title: "Tampered" } };
  await rejects(() => readWalkPreview(JSON.stringify(tamperedExport)), /checksum mismatch/);

  // Tampered input checksum refused on encodeWalkCode
  await rejects(
    () => encodeWalkCode({ ...built, provenance: { ...built.provenance, sha256: "0".repeat(64) } }),
    /checksum mismatch/,
  );

  // Prototype pollution, non-plain objects, NaN, audit-strip, and checksum-strip rejections
  const protoStepJson = JSON.stringify(built).replace(
    '"service":"bank deposit"',
    '"__proto__":{"polluted":true},"service":"bank deposit"',
  );
  assert(validateWalkPack(JSON.parse(protoStepJson)) === null, "__proto__ in step params rejected");
  const protoBagJson = JSON.stringify({
    ...built,
    data: { bag: { v: 1, address: "0x" + "1".repeat(40), holdings: [] } },
  }).replace('"v":1,"address"', '"__proto__":{"polluted":true},"v":1,"address"');
  assert(validateWalkPack(JSON.parse(protoBagJson)) === null, "__proto__ in bag data rejected");
  assert(validateWalkPack(new Date()) === null, "non-plain object rejected");
  assert(
    validateWalkPack({ ...built, provenance: { ...built.provenance, chainId: Number.NaN } }) === null,
    "NaN chainId rejected",
  );
  assert(
    validateWalkPack({ ...built, provenance: { ...built.provenance, sha256: null as unknown as string } }) === null,
    "non-string sha256 cannot strip checksum check",
  );
  assert(
    validateWalkPack({ ...built, audit: { status: "error" as "fail" } }) === null,
    "invalid audit status rejected instead of silently dropped",
  );

  // Empty/malformed/huge inputs and BOM handling
  await rejects(() => readWalkPreview(""), /valid walk pack/i);
  await rejects(() => readWalkPreview("\uFEFF"), /valid walk pack/i);
  await rejects(() => readWalkPreview("{not-json"), /valid walk pack/i);
  await rejects(() => readWalkPreview("walk1.not!valid"), /Invalid walk code/i);
  await rejects(() => readWalkPreview("walk1.AAAA"), /Invalid walk code/i);
  await rejects(() => readWalkPreview("{" + " ".repeat(1024 * 1024 + 32) + "}"), /size limit/i);
  await rejects(() => previewPastedWalk(`hotwalk:${"a".repeat(64)}`, "not a url"), /HTTPS walk pack directory/i);
  assert((await readWalkPreview("\uFEFF" + JSON.stringify(built))).walk.id === built.walk.id, "raw JSON with UTF-8 BOM parses");

  // Canonical JSON stability edge cases
  assert(
    stableJsonStringify({ b: 1, a: { d: 2, c: 3 } }) === stableJsonStringify({ a: { c: 3, d: 2 }, b: 1 }),
    "stableJsonStringify sorts nested keys",
  );
  assert(
    stableJsonStringify({ t: new Date("2026-01-01T00:00:00.000Z") }) === '{"t":"2026-01-01T00:00:00.000Z"}',
    "stableJsonStringify honors toJSON on Date",
  );
  assert(stableJsonStringify(undefined) === "null", "stableJsonStringify(undefined) returns string");
  const cyclic: Record<string, unknown> = {};
  cyclic.self = cyclic;
  let circularCaught = false;
  try {
    stableJsonStringify(cyclic);
  } catch (e) {
    circularCaught = e instanceof TypeError;
  }
  assert(circularCaught, "stableJsonStringify throws TypeError on circular structures");

  // Audit RPC error & wrong-chain fallback paths
  const errFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error("network down");
  };
  try {
    const bagErr = await checkWalkBag(pack, "https://err.invalid");
    assert(bagErr.status === "warn", "checkWalkBag degrades to warn on RPC error");
    const hexErr = await spotCheckPackContractRead(stakePack, "https://err.invalid");
    assert(hexErr.status === "warn", "spotCheckPackContractRead degrades to warn on RPC error");
  } finally {
    globalThis.fetch = errFetch;
  }

  if (fail) process.exit(1);
  console.log("smoke-walk-pack: ok");
}

await main();
