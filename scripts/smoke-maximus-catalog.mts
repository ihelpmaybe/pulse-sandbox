/**
 * Maximus desk smoke — shelf id, eco catalog, TEAM + pool clear-sign encoders.
 * Live Pulse RPC for TEAM code + first pool code (read-only).
 */
import { createPublicClient, http, type Hex } from "viem";
import { pulsechain } from "viem/chains";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { MAXIMUS_MODULE } from "../src/modules/maximus.ts";
import { ecoById } from "../src/modules/ecosystemCatalog.ts";
import { DEFAULT_RPC_URL } from "../src/modules/rpc-endpoints.ts";
import {
  MAXIMUS_POOLS,
  MAXIMUS_TEAM,
  prepareMaximusPoolEndStake,
  prepareMaximusPoolPledge,
  prepareMaximusPoolRedeem,
  prepareMaximusPoolStakeHex,
  prepareMaximusTeamClaim,
  prepareMaximusTeamEnd,
  prepareMaximusTeamStake,
} from "../src/chain/maximus.ts";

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

function assertPlan(
  label: string,
  plan: { steps?: { to?: string; data?: Hex }[] } | { error: string },
  minSteps = 1,
): void {
  if ("error" in plan) {
    bad(label, plan.error);
    return;
  }
  if (!plan.steps || plan.steps.length < minSteps) {
    bad(label, `steps ${plan.steps?.length ?? 0} < ${minSteps}`);
    return;
  }
  for (const step of plan.steps) {
    if (!step.to?.startsWith("0x") || !step.data || step.data.length < 10) {
      bad(label, "bad step to/data");
      return;
    }
  }
  ok(`${label} · ${plan.steps.length} step(s)`);
}

function mainCatalog(): void {
  if (!SHELF_SRC.includes("MAXIMUS_MODULE")) {
    bad("shelf", "MAXIMUS_MODULE missing from registryShelf");
  } else {
    ok("shelf · MAXIMUS_MODULE wired");
  }
  if (MAXIMUS_MODULE.id !== "stake-maximus") {
    bad("module id", MAXIMUS_MODULE.id);
  } else {
    ok(`module · ${MAXIMUS_MODULE.id}`);
  }
  const row = ecoById("earn-maximus");
  if (!row) {
    bad("catalog · earn-maximus", "missing");
  } else if (row.moduleId !== MAXIMUS_MODULE.id) {
    bad("catalog · earn-maximus", `moduleId ${row.moduleId}`);
  } else {
    ok(`catalog · earn-maximus → ${row.moduleId}`);
  }
  if (MAXIMUS_POOLS.length < 1) {
    bad("pools", "empty");
  } else {
    ok(`pools · ${MAXIMUS_POOLS.length} (${MAXIMUS_POOLS[0]!.id}…)`);
  }
}

function mainEncode(): void {
  assertPlan(
    "team · stake",
    prepareMaximusTeamStake({ amountHuman: "1" }),
    2,
  );
  assertPlan(
    "team · end",
    prepareMaximusTeamEnd({ stakeId: "1", amountHuman: "1" }),
  );
  assertPlan(
    "team · claim",
    prepareMaximusTeamClaim({ ticker: "MAXI" }),
  );
  const poolId = MAXIMUS_POOLS[0]!.id;
  assertPlan(
    "pool · pledge",
    prepareMaximusPoolPledge({ pool: poolId, amountHuman: "1" }),
    2,
  );
  assertPlan("pool · stakeHEX", prepareMaximusPoolStakeHex({ pool: poolId }));
  assertPlan(
    "pool · redeem",
    prepareMaximusPoolRedeem({ pool: poolId, amountHuman: "1" }),
  );
  assertPlan(
    "pool · endStake",
    prepareMaximusPoolEndStake({
      pool: poolId,
      stakeIndex: "0",
      stakeId: "1",
    }),
  );
}

async function mainLive(): Promise<void> {
  const client = createPublicClient({
    chain: pulsechain,
    transport: http(DEFAULT_RPC_URL),
  });
  const teamCode = await client.getBytecode({ address: MAXIMUS_TEAM });
  if (!teamCode || teamCode === "0x") {
    bad("live · TEAM", "no code");
  } else {
    ok(`live · TEAM ${MAXIMUS_TEAM.slice(0, 10)}…`);
  }
  const pool = MAXIMUS_POOLS[0]!;
  const poolCode = await client.getBytecode({ address: pool.address });
  if (!poolCode || poolCode === "0x") {
    bad(`live · ${pool.id}`, "no code");
  } else {
    ok(`live · ${pool.id} ${pool.address.slice(0, 10)}…`);
  }
}

async function main(): Promise<void> {
  mainCatalog();
  mainEncode();
  try {
    await mainLive();
  } catch (e) {
    bad("live RPC", e instanceof Error ? e.message : String(e));
  }
  if (fail) {
    console.error(`smoke:maximus · ${fail} fail(s)`);
    process.exit(1);
  }
  console.log("smoke:maximus · ok");
}

void main();
