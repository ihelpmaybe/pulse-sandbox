/**
 * Hedron desk smoke — shelf ids, eco catalog moduleId, hive read encoders, clear-sign encode.
 * Live Pulse RPC for currentDay + token symbols (read-only).
 */
import {
  createPublicClient,
  decodeFunctionResult,
  http,
  type Address,
  type Hex,
} from "viem";
import { pulsechain } from "viem/chains";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { HEDRON_MODULE } from "../src/modules/hedron.ts";
import { ICOSA_MODULE } from "../src/modules/icosa.ts";
import { MAXIMUS_MODULE } from "../src/modules/maximus.ts";
import { ecoById } from "../src/modules/ecosystemCatalog.ts";
import { DEFAULT_RPC_URL } from "../src/modules/rpc-endpoints.ts";
import {
  HDRN_TOKEN,
  ICSA_TOKEN,
  encodeErc20Symbol,
  encodeHedronCurrentDay,
  encodeHsimHsiCount,
} from "../src/chain/hedronReads.ts";
import {
  HEDRON_CONTRACTS,
  prepareHedronClaimNative,
  prepareHedronLoanInstanced,
  prepareHedronMintNative,
} from "../src/chain/hedron.ts";
import { prepareHsimHexStakeStart } from "../src/chain/actions/hedronHsimPlans.ts";
import { runEntryCatalogSmoke } from "./smoke-entry-catalog.mts";
import {
  prepareIcosaHdrnStakeAddCapital,
  prepareIcosaHdrnStakeEnd,
  prepareIcosaHdrnStakeStart,
  prepareIcosaStakeAddCapital,
  prepareIcosaStakeEnd,
  prepareIcosaStakeStart,
} from "../src/chain/icosa.ts";

const BURN = "0x000000000000000000000000000000000000dEaD" as Address;

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SHELF_SRC = readFileSync(
  join(ROOT, "src/modules/registryShelf.ts"),
  "utf8",
);

function catalogModule(id: string, wantModuleId: string): void {
  const row = ecoById(id);
  if (!row) {
    bad(`catalog · ${id}`, "missing");
    return;
  }
  if (row.moduleId !== wantModuleId) {
    bad(`catalog · ${id}`, `moduleId ${row.moduleId} ≠ ${wantModuleId}`);
    return;
  }
  ok(`catalog · ${id} → ${wantModuleId}`);
}

function mainCatalog(): void {
  if (HDRN_TOKEN === HEDRON_CONTRACTS.hedron) {
    ok("catalog · HDRN_TOKEN = hedron core");
  } else {
    bad("catalog · HDRN_TOKEN", `≠ ${HEDRON_CONTRACTS.hedron}`);
  }
  if (SHELF_SRC.includes("HEDRON_MODULE") && SHELF_SRC.includes("makeHedronNode")) {
    ok(`shelf · ${HEDRON_MODULE.id}`);
  } else bad("shelf", `missing ${HEDRON_MODULE.id}`);
  if (SHELF_SRC.includes("ICOSA_MODULE") && SHELF_SRC.includes("makeIcosaNode")) {
    ok(`shelf · ${ICOSA_MODULE.id}`);
  } else bad("shelf", `missing ${ICOSA_MODULE.id}`);
  if (
    SHELF_SRC.includes("MAXIMUS_MODULE") &&
    SHELF_SRC.includes("makeMaximusNode")
  ) {
    ok(`shelf · ${MAXIMUS_MODULE.id}`);
  } else bad("shelf", `missing ${MAXIMUS_MODULE.id}`);

  catalogModule("earn-hedron", "hex-hedron");
  catalogModule("earn-icosa", "hex-icosa");
  catalogModule("earn-maximus", "stake-maximus");
}

function mainEncode(): void {
  const hsim = prepareHsimHexStakeStart({
    amountHex: "10000",
    lengthDays: "365",
  });
  if ("error" in hsim) bad("encode · hsimStart", hsim.error);
  else ok(`encode · hsimStart · ${hsim.steps.length} step(s)`);

  const hedronOps = [
    {
      name: "mintNative",
      plan: prepareHedronMintNative({ stakeIndex: "0", stakeId: "1" }),
    },
    {
      name: "claimNative",
      plan: prepareHedronClaimNative({ stakeIndex: "0", stakeId: "1" }),
    },
    {
      name: "loanInstanced",
      plan: prepareHedronLoanInstanced({
        hsiIndex: "0",
        hsiAddress: BURN,
      }),
    },
  ] as const;
  for (const { name, plan } of hedronOps) {
    if ("error" in plan) bad(`encode · ${name}`, plan.error);
    else ok(`encode · ${name} · ${plan.steps.length} step(s)`);
  }

  const icosaOps: { name: string; plan: ReturnType<typeof prepareIcosaStakeStart> }[] = [
    { name: "icsaStart", plan: prepareIcosaStakeStart({ amountHuman: "1000" }) },
    {
      name: "icsaAddCapital",
      plan: prepareIcosaStakeAddCapital({ amountHuman: "500" }),
    },
    { name: "icsaEnd", plan: prepareIcosaStakeEnd() },
    { name: "hdrnStakeStart", plan: prepareIcosaHdrnStakeStart({ amountHuman: "100" }) },
    {
      name: "hdrnStakeAddCapital",
      plan: prepareIcosaHdrnStakeAddCapital({ amountHuman: "50" }),
    },
    { name: "hdrnStakeEnd", plan: prepareIcosaHdrnStakeEnd() },
  ];
  for (const { name, plan } of icosaOps) {
    if ("error" in plan) bad(`encode · ${name}`, plan.error);
    else {
      const want = name.startsWith("hdrn") && name !== "hdrnStakeEnd" ? 2 : 1;
      if (plan.steps.length !== want) {
        bad(`encode · ${name}`, `${plan.steps.length} steps · want ${want}`);
      } else ok(`encode · ${name} · ${plan.steps.length} step(s)`);
    }
  }

  for (const [name, enc] of [
    ["hedron.currentDay", encodeHedronCurrentDay()],
    ["hsim.hsiCount", encodeHsimHsiCount(BURN)],
    ["hdrn.symbol", encodeErc20Symbol(HDRN_TOKEN)],
    ["icsa.symbol", encodeErc20Symbol(ICSA_TOKEN)],
  ] as const) {
    const d = enc.data.trim();
    if (!d.startsWith("0x") || d.length < 10) bad(`encode · ${name}`, "bad calldata");
    else ok(`encode · ${name}`);
  }
}

const symbolAbi = [
  {
    type: "function",
    name: "symbol",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "string" }],
  },
] as const;

const dayAbi = [
  {
    type: "function",
    name: "currentDay",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
] as const;

async function ethCall(to: Address, data: Hex): Promise<Hex | null> {
  const client = createPublicClient({
    chain: pulsechain,
    transport: http(DEFAULT_RPC_URL),
  });
  try {
    const res = await client.call({ to, data });
    return res.data ?? null;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    bad("rpc", msg.slice(0, 160));
    return null;
  }
}

async function mainLive(): Promise<void> {
  const dayEnc = encodeHedronCurrentDay();
  const dayData = await ethCall(dayEnc.to, dayEnc.data);
  if (!dayData) return;
  try {
    const day = decodeFunctionResult({
      abi: dayAbi,
      functionName: "currentDay",
      data: dayData,
    }) as bigint;
    if (day > 0n) ok(`live · hedron.currentDay = ${day}`);
    else bad("live · hedron.currentDay", String(day));
  } catch (e) {
    bad("live · hedron.currentDay", e instanceof Error ? e.message : String(e));
  }

  for (const [label, token] of [
    ["HDRN", HDRN_TOKEN],
    ["ICSA", ICSA_TOKEN],
  ] as const) {
    const enc = encodeErc20Symbol(token);
    const data = await ethCall(enc.to, enc.data);
    if (!data) continue;
    try {
      const sym = decodeFunctionResult({
        abi: symbolAbi,
        functionName: "symbol",
        data,
      }) as string;
      if (sym.toUpperCase().includes(label)) ok(`live · ${label}.symbol = ${sym}`);
      else bad(`live · ${label}.symbol`, sym);
    } catch (e) {
      bad(`live · ${label}.symbol`, e instanceof Error ? e.message : String(e));
    }
  }
}

async function main(): Promise<void> {
  fail += runEntryCatalogSmoke();
  mainCatalog();
  mainEncode();
  await mainLive();
  if (fail > 0) {
    console.error(`hedron smoke: ${fail} fail`);
    process.exitCode = 1;
    return;
  }
  console.log("hedron smoke: ok");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});