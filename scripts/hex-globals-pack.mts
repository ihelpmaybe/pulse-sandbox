// Share historical HEX globals from one producer. Consumers can inspect the JSON
// offline or verify one randomly selected row against their own PulseChain RPC.
// tsx scripts/hex-globals-pack.mts create RPC_URL pack.json BLOCK [BLOCK...]
// tsx scripts/hex-globals-pack.mts check RPC_URL pack.json
// tsx scripts/hex-globals-pack.mts report RPC_URL pack.json
import { readFile, writeFile } from "node:fs/promises";
import { randomInt } from "node:crypto";
import { toFunctionSelector } from "viem";
import { HEX_TOKEN } from "../src/chain/hexGlobal";
import { rpcCall } from "../src/lib/rpcCall";

const [command, rpcUrl, ...inputs] = process.argv.slice(2);
if (!rpcUrl || !["create", "check", "report"].includes(command)) {
  throw new Error("Expected create RPC_URL FILE BLOCK... or check/report RPC_URL FILE");
}
const kind = "hex-globals-v1";
const blockTag = /^0x(?:0|[1-9a-f][0-9a-f]{0,15})$/;
const globalsWords = /^0x[0-9a-f]{512}$/i;
type Row = { block: string; globals: string };

async function readGlobals(block: string) {
  const result = await rpcCall<string>(rpcUrl, "eth_call", [
    { to: HEX_TOKEN, data: toFunctionSelector("globals()") }, block,
  ]);
  if (!result.ok) throw new Error(result.error);
  if (!globalsWords.test(result.result)) throw new Error("Malformed globals response");
  return result.result.toLowerCase();
}

const chain = await rpcCall<string>(rpcUrl, "eth_chainId");
if (!chain.ok || Number(chain.result) !== 369) throw new Error("PulseChain RPC required");

if (command === "create") {
  const [file, ...tags] = inputs;
  const blocks = [...new Set(tags)];
  if (!blocks.length || blocks.length > 32 || !blocks.every(b => blockTag.test(b))) {
    throw new Error("Supply 1 to 32 historical block numbers in canonical hex");
  }
  const rows: Row[] = [];
  for (const block of blocks) rows.push({ block, globals: await readGlobals(block) });
  await writeFile(file, JSON.stringify({ kind, chainId: 369, contract: HEX_TOKEN, rows }, null, 2), { flag: "wx" });
} else {
  if (inputs.length !== 1) throw new Error("Supply one pack file");
  const pack = JSON.parse(await readFile(inputs[0], "utf8"));
  if (pack?.kind !== kind || pack.chainId !== 369 || pack.contract !== HEX_TOKEN ||
      !Array.isArray(pack.rows) || !pack.rows.length || pack.rows.length > 32 ||
      !pack.rows.every((r: Row) => r && typeof r.block === "string" && blockTag.test(r.block) &&
        typeof r.globals === "string" && globalsWords.test(r.globals)) ||
      new Set(pack.rows.map((r: Row) => r.block)).size !== pack.rows.length) {
    throw new Error("Invalid HEX globals pack");
  }
  const row: Row = pack.rows[randomInt(pack.rows.length)];
  if (await readGlobals(row.block) !== row.globals.toLowerCase()) {
    throw new Error(`Globals mismatch at block ${row.block}`);
  }
  if (command === "report") {
    const shareRate = BigInt("0x" + row.globals.slice(2 + 2 * 64, 2 + 3 * 64));
    console.log([
      "# HEX globals spot-check",
      `PulseChain (369), block ${row.block}, contract ${HEX_TOKEN}.`,
      `Raw share rate: ${shareRate}. Source: globals() at the specified block.`,
      `Audit: sampled 1 of ${pack.rows.length} rows and matched all eight words against RPC.`,
    ].join("\n\n"));
  } else {
    console.log(`Spot-check matched block ${row.block} (1 of ${pack.rows.length} rows checked).`);
  }
}
