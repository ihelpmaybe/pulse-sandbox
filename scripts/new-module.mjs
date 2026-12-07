import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { SHELF_GROUP_LABELS, SHELF_SUBGROUP_LABELS, SHELF_SUBGROUP_ORDER } from "../src/modules/shelf.ts";

const args = process.argv.slice(2);
const clearSign = args[0] === "--clear-sign";
const [slug, group, subgroup, ...words] = clearSign ? args.slice(1) : args;
const label = words.join(" ").trim();

if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? "") || !label) {
  console.error('Usage: npm run module:new -- [--clear-sign] slug group subgroup "Module label"');
  process.exitCode = 1;
} else if (!Object.hasOwn(SHELF_SUBGROUP_ORDER, group) || !SHELF_SUBGROUP_ORDER[group].includes(subgroup)) {
  console.error("Choose a shelf group and one of its subgroups:");
  for (const [name, subgroups] of Object.entries(SHELF_SUBGROUP_ORDER)) {
    console.error(`  ${name}: ${subgroups.join(", ")}`);
  }
  process.exitCode = 1;
} else {
  const directory = new URL("../src/modules/dev-local/", import.meta.url);
  const file = new URL(`local-${slug}.desk.ts`, directory);
  const id = clearSign ? `local-send-${slug}` : `entry-local-${slug}`;
  const source = clearSign ? [
    'import type { ShelfModuleRow } from "../registryTypes";',
    'import { TREZOR_FROM_ID, TREZOR_TO_ID } from "../trezor-hop";',
    'import { defaultWalletSendNodeData } from "../wallet-send";',
    "",
    `const id = ${JSON.stringify(id)};`,
    `const label = ${JSON.stringify(label)};`,
    "",
    "export default {",
    "  id, label,",
    '  kind: "wallet-send",',
    "  locked: false,",
    "  canSign: true,",
    `  group: ${JSON.stringify(group)},`,
    `  subgroup: ${JSON.stringify(subgroup)},`,
    '  notes: "One transfer through desk clear-sign",',
    "  requires: [TREZOR_FROM_ID, TREZOR_TO_ID],",
    '  make: (position) => ({ id, type: "wallet-send", position, data: { ...defaultWalletSendNodeData(), label } }),',
    "} satisfies ShelfModuleRow;",
    "",
  ].join("\n") : [
    'import { exampleDoor } from "../exampleDoor";',
    "",
    `export default exampleDoor(${JSON.stringify(id)}, ${JSON.stringify(label)}, ${JSON.stringify(group)}, ${JSON.stringify(subgroup)});`,
    "",
  ].join("\n");

  await mkdir(directory, { recursive: true });
  try {
    await writeFile(file, source, { flag: "wx" });
    console.log(`Created ${fileURLToPath(file)}. In the development desk, open Modules > ${SHELF_GROUP_LABELS[group]} > ${SHELF_SUBGROUP_LABELS[subgroup]} > ${label}.`);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    console.error(`Module file already exists: ${fileURLToPath(file)}`);
    process.exitCode = 1;
  }
}
