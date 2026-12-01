import fs from "fs";

const files = [
  "src/modules/registryShelf.ts",
  "src/modules/registryShelfExtras.ts",
  "src/modules/entries.ts",
];

const pairs = [
  [
    /group: "exchanges",\s*\n\s*subgroup: "cex"/g,
    'group: "buy",\n    subgroup: "cex"',
  ],
  [
    /group: "exchanges",\s*\n\s*subgroup: "dex"/g,
    'group: "trade",\n    subgroup: "dex"',
  ],
  [
    /group: "bridges",\s*\n\s*subgroup: "fiat"/g,
    'group: "buy",\n    subgroup: "fiat"',
  ],
  [
    /group: "bridges",\s*\n\s*subgroup: "bridge"/g,
    'group: "bridge",\n    subgroup: "bridge"',
  ],
  [
    /group: "bridges",\s*\n\s*subgroup: "instant"/g,
    'group: "bridge",\n    subgroup: "instant"',
  ],
  [
    /group: "wallets",\s*\n\s*subgroup: "wallet"/g,
    'group: "wallet",\n    subgroup: "wallet"',
  ],
  [
    /group: "wallets",\s*\n\s*subgroup: "watch"/g,
    'group: "wallet",\n    subgroup: "watch"',
  ],
  [
    /group: "tools",\s*\n\s*subgroup: "fees"/g,
    'group: "plan",\n    subgroup: "fees"',
  ],
  [
    /group: "tools",\s*\n\s*subgroup: "reference"/g,
    'group: "plan",\n    subgroup: "reference"',
  ],
  [
    /shelfGroup: "exchanges",\s*\n\s*shelfSubgroup: "cex"/g,
    'shelfGroup: "buy",\n  shelfSubgroup: "cex"',
  ],
  [
    /shelfGroup: "bridges",\s*\n\s*shelfSubgroup: "fiat"/g,
    'shelfGroup: "buy",\n  shelfSubgroup: "fiat"',
  ],
  [
    /shelfGroup: "bridges",\s*\n\s*shelfSubgroup: "bridge"/g,
    'shelfGroup: "bridge",\n  shelfSubgroup: "bridge"',
  ],
  [
    /shelfGroup: "bridges",\s*\n\s*shelfSubgroup: "instant"/g,
    'shelfGroup: "bridge",\n  shelfSubgroup: "instant"',
  ],
  [
    /group: "wallets" as const,\s*\n\s*subgroup: "wallet" as const/g,
    'group: "wallet" as const,\n    subgroup: "wallet" as const',
  ],
];

for (const f of files) {
  let s = fs.readFileSync(f, "utf8");
  for (const [re, rep] of pairs) s = s.replace(re, rep);
  fs.writeFileSync(f, s);
  console.log("updated", f);
}
