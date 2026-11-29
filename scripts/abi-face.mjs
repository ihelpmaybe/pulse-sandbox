/**
 * CLI: dump write/view face for a Pulse contract via Blockscout getabi.
 * Usage: node scripts/abi-face.mjs 0x…
 */
const addr = process.argv[2];
if (!/^0x[a-fA-F0-9]{40}$/.test(addr || "")) {
  console.error("usage: node scripts/abi-face.mjs 0x…");
  process.exit(1);
}
const url = `https://api.scan.pulsechain.com/api?module=contract&action=getabi&address=${addr}`;
const res = await fetch(url);
const j = await res.json();
if (j.status === "0" || typeof j.result === "string") {
  console.error("fail:", j.result || j.message);
  process.exit(2);
}
const abi = j.result;
const writes = [];
const views = [];
for (const item of abi) {
  if (item.type !== "function" || !item.name) continue;
  const mut = item.stateMutability || "nonpayable";
  if (mut === "view" || mut === "pure") views.push(item.name);
  else {
    const inputs = (item.inputs || [])
      .map((i) => `${i.type} ${i.name || ""}`.trim())
      .join(", ");
    writes.push(`${item.name}(${inputs}) [${mut}]`);
  }
}
writes.sort();
views.sort();
console.log(`address ${addr}`);
console.log(`writes ${writes.length}`);
for (const w of writes) console.log("W", w);
console.log(`views ${views.length}`);
console.log("V", views.join(", "));
