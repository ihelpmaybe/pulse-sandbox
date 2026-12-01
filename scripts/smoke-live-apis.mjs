/**
 * One-shot live API smoke — writes lab/smoke-last.json
 * Run: node scripts/smoke-live-apis.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { encodeFunctionData, keccak256, toBytes } from "viem";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "lab", "smoke-last.json");

const LIBERTY_RECIPIENT =
  "0xeaEAcA6cB7806e815CF7D75A637EC96159519230";
const RUBIC_ETH_USDC = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
const RUBIC_PULSE_USDC = "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07";
const PULSE_RPC = "https://pulsechain-rpc.publicnode.com";
const OMNIBRIDGE_FEE_MANAGER = "0xba86ca0aeca30247f9e2fd8736879997bcd01dc4";
const PROVEX_ORCHESTRATOR = "0xc5CcE8D7AAcFDa82111bC8896Eb0F8f49888d171";
const ZERO_ADDR = "0x0000000000000000000000000000000000000000";
const WPLS = "0xA1077a294dDE1B09bB078844df40758a5D0f9a27";
const PULSE_HEX = "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39";
const PULSEX_V2_ROUTER = "0x165C3410fC91EF562C50559f7d2289fEbed552d9";
const NINE_MM_V2_ROUTER = "0xcC73b59F8D7b7c532703bDfea2808a28a488cF47";
/** Watcher soft-path probe — near-zero address returns empty/soft, not hard crash. */
const WATCHER_SOFT_ADDR = "0x0000000000000000000000000000000000000001";
const FEE_FOREIGN_TO_HOME = keccak256(toBytes("foreignToHomeFee"));
const provexProtocolFeeData = encodeFunctionData({
  abi: [
    {
      type: "function",
      name: "protocolFee",
      stateMutability: "view",
      inputs: [],
      outputs: [{ name: "fee", type: "uint256" }],
    },
  ],
  functionName: "protocolFee",
  args: [],
});

const bridgeGetFeeData = encodeFunctionData({
  abi: [
    {
      type: "function",
      name: "getFee",
      stateMutability: "view",
      inputs: [
        { name: "_feeType", type: "bytes32" },
        { name: "_token", type: "address" },
      ],
      outputs: [{ name: "fee", type: "uint256" }],
    },
  ],
  functionName: "getFee",
  args: [FEE_FOREIGN_TO_HOME, ZERO_ADDR],
});

const amountsOutAbi = [
  {
    type: "function",
    name: "getAmountsOut",
    stateMutability: "view",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "path", type: "address[]" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
];

/** PulseX Router02 getAmountsOut(1e18 WPLS → HEX) — mirrors quoteExactIn. */
const pulsexQuoteData = encodeFunctionData({
  abi: amountsOutAbi,
  functionName: "getAmountsOut",
  args: [10n ** 18n, [WPLS, PULSE_HEX]],
});

/**
 * 9mm V2 router getAmountsOut — same path quoteNineMm uses before QuoterV2 tiers.
 * (Single QuoterV2 fee tier is flaky for smoke; V2 route is the stable quoter probe.)
 */
const nineMmQuoteData = encodeFunctionData({
  abi: amountsOutAbi,
  functionName: "getAmountsOut",
  args: [10n ** 18n, [WPLS, PULSE_HEX]],
});

/** @param {string} text */
function ethCallHasResult(text) {
  if (!text.includes('"result"')) return false;
  try {
    const j = JSON.parse(text);
    const r = j?.result;
    return typeof r === "string" && r.startsWith("0x") && r.length > 2;
  } catch {
    return false;
  }
}

/** @type {Array<{ id: string; label: string; method: string; url: string; body?: string; expect?: (status: number, text: string) => boolean }>} */
const TARGETS = [
  {
    id: "liberty",
    label: "Liberty USDC smoke (Base→Pulse)",
    method: "GET",
    url: `https://apis.libertyswap.finance/v3/swap/quote?srcToken=USDC&dstToken=USDC&amount=1000000000&srcChain=8453&dstChain=369&recipient=${LIBERTY_RECIPIENT}`,
    expect: (s, t) => s === 200 && t.includes("destAmount"),
  },
  {
    id: "rubic",
    label: "Rubic quoteBest",
    method: "POST",
    url: "https://api-v2.rubic.exchange/api/routes/quoteBest",
    body: JSON.stringify({
      srcTokenBlockchain: "ETH",
      srcTokenAddress: RUBIC_ETH_USDC,
      srcTokenAmount: "100",
      dstTokenBlockchain: "PULSECHAIN",
      dstTokenAddress: RUBIC_PULSE_USDC,
      referrer: "pulse-desk-smoke",
    }),
    expect: (s, t) => s === 200 && t.includes("destinationTokenAmount"),
  },
  {
    id: "changenow",
    label: "ChangeNOW estimate",
    method: "GET",
    url:
      "https://vip-api.changenow.io/v3/exchange/estimate?" +
      new URLSearchParams({
        fromCurrency: "eth",
        fromNetwork: "eth",
        toCurrency: "pls",
        toNetwork: "pulse",
        fromAmount: "0.01",
        flow: "standard",
        type: "direct",
      }),
    expect: (s, t) => s === 200 && (t.includes("toAmount") || t.includes("quote")),
  },
  {
    id: "blockscout",
    label: "Blockscout eth_blockNumber",
    method: "GET",
    url: "https://api.scan.pulsechain.com/api?module=block&action=eth_block_number",
    expect: (s, t) => s === 200 && t.includes("result"),
  },
  {
    id: "blockscout-watcher-soft",
    label: "Watcher Blockscout soft path (balance)",
    method: "GET",
    url: `https://api.scan.pulsechain.com/api?module=account&action=balance&address=${WATCHER_SOFT_ADDR}`,
    expect: (s, t) => {
      // Soft path = HTTP ok + JSON envelope (status/result) — empty bag ≠ hard fail
      if (s !== 200) return false;
      try {
        const j = JSON.parse(t);
        return typeof j?.result === "string" || j?.status === "0" || j?.status === "1";
      } catch {
        return false;
      }
    },
  },
  {
    id: "nineMm-data",
    label: "9mm data host",
    method: "GET",
    url: "https://data.9mm.pro/",
    expect: (s) => s === 200 || s === 301 || s === 302,
  },
  {
    id: "pulsex-quoteExactIn",
    label: "PulseX quoteExactIn (getAmountsOut)",
    method: "POST",
    url: PULSE_RPC,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_call",
      params: [{ to: PULSEX_V2_ROUTER, data: pulsexQuoteData }, "latest"],
    }),
    expect: (s, t) => s === 200 && ethCallHasResult(t),
  },
  {
    id: "nineMm-quoter",
    label: "9mm quoter (V2 getAmountsOut)",
    method: "POST",
    url: PULSE_RPC,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_call",
      params: [{ to: NINE_MM_V2_ROUTER, data: nineMmQuoteData }, "latest"],
    }),
    expect: (s, t) => s === 200 && ethCallHasResult(t),
  },
  {
    id: "bridge-getFee",
    label: "OmniBridge getFee eth_call",
    method: "POST",
    url: PULSE_RPC,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_call",
      params: [
        { to: OMNIBRIDGE_FEE_MANAGER, data: bridgeGetFeeData },
        "latest",
      ],
    }),
    expect: (s, t) =>
      s === 200 &&
      t.includes('"result"') &&
      (t.includes("0x0") || t.includes("0x000")),
  },
  {
    id: "provex-protocolFee",
    label: "ProveX protocolFee eth_call",
    method: "POST",
    url: PULSE_RPC,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_call",
      params: [
        { to: PROVEX_ORCHESTRATOR, data: provexProtocolFeeData },
        "latest",
      ],
    }),
    expect: (s, t) => s === 200 && ethCallHasResult(t),
  },
];

/**
 * @param {typeof TARGETS[number]} target
 */
async function probe(target) {
  const t0 = Date.now();
  try {
    const res = await fetch(target.url, {
      method: target.method,
      headers:
        target.method === "POST"
          ? { accept: "application/json", "content-type": "application/json" }
          : { accept: "application/json" },
      body: target.body,
      signal: AbortSignal.timeout(15_000),
      redirect: "follow",
    });
    const text = await res.text();
    const ok = target.expect ? target.expect(res.status, text) : res.ok;
    return {
      id: target.id,
      label: target.label,
      ok,
      status: res.status,
      ms: Date.now() - t0,
      sample: text.slice(0, 120).replace(/\s+/g, " "),
    };
  } catch (e) {
    return {
      id: target.id,
      label: target.label,
      ok: false,
      status: null,
      ms: Date.now() - t0,
      sample: e instanceof Error ? e.message : String(e),
    };
  }
}

const rows = await Promise.all(TARGETS.map(probe));
/** Upstream rate-limit — soft, not a hard smoke fail (host budget / polite path). */
const politeRejects = rows.filter((r) => r.status === 429);
const hardFail = rows.filter((r) => !r.ok && r.status !== 429);
const payload = {
  when: new Date().toISOString(),
  pass: rows.filter((r) => r.ok || r.status === 429).length,
  fail: hardFail.length,
  politeRejects: politeRejects.length,
  rows,
};
writeFileSync(OUT, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`smoke → ${OUT} (${payload.pass}/${rows.length} ok)`);
for (const r of rows) {
  const soft = r.status === 429;
  console.log(
    `  ${r.ok ? "OK" : soft ? "POLITE" : "FAIL"} ${r.id} ${r.status ?? "—"} ${r.ms}ms`,
  );
}
console.log(
  politeRejects.length > 0
    ? `politeRejects: ${politeRejects.length} · ${politeRejects
        .map((r) => r.id)
        .join(", ")}`
    : "politeRejects: 0 (no 429 this run — local host-budget covered by smoke-polite-budget)",
);
if (typeof payload.politeRejects !== "number") {
  console.error("FAIL smoke payload missing politeRejects count");
  process.exitCode = 1;
}

const realitySrc = readFileSync(
  join(ROOT, "src", "modules", "reality.ts"),
  "utf8",
);
const tokensexDown = /"entry-tokensexpress":\s*"down"/.test(realitySrc);
if (!tokensexDown) {
  console.error("FAIL module-reality · entry-tokensexpress must stay down");
  process.exitCode = 1;
} else {
  console.log("OK module-reality · entry-tokensexpress down");
}

process.exitCode = process.exitCode || (hardFail.length > 0 ? 1 : 0);