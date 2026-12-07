/**
 * H3b permissions smoke — read-only shelf modules (canSign:false) must not
 * import signAndBroadcastDesk or arm clear-sign plans in their panel trees.
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

const REGISTRY_FILES = [
  "src/modules/registryShelf.ts",
  "src/modules/registryShelfBuy.ts",
  "src/modules/registryShelfExtras.ts",
];

function parseRegistryModules(): { id: string; kind: string; canSign: boolean }[] {
  const modules: { id: string; kind: string; canSign: boolean }[] = [];
  const blockRe =
    /\{\s*\n\s*id:\s*([^,\n]+),[\s\S]*?kind:\s*"([^"]+)"[\s\S]*?canSign:\s*(true|false)/g;
  for (const rel of REGISTRY_FILES) {
    const text = readFileSync(join(ROOT, rel), "utf8");
    for (const m of text.matchAll(blockRe)) {
      const idRaw = m[1]!.trim();
      const id =
        idRaw.startsWith('"') || idRaw.startsWith("'")
          ? idRaw.slice(1, -1)
          : idRaw;
      modules.push({
        id,
        kind: m[2]!,
        canSign: m[3] === "true",
      });
    }
  }
  return modules;
}

const FORBIDDEN: { id: string; re: RegExp }[] = [
  { id: "signAndBroadcastDesk", re: /\bsignAndBroadcastDesk\b/ },
  { id: "useClearSignFlow", re: /\buseClearSignFlow\b/ },
  { id: "flow.arm", re: /\.arm\s*\(/ },
];

/** Do not traverse shared infra — only the module's own panel subtree. */
const SKIP_TRAVERSE_PREFIX = /^(lab|chain|fees|modules|wallet|trezor|desk)\//;

function parseKindToNodeEntry(): Map<string, string> {
  const nodeTypesPath = join(SRC, "desk/nodeTypes.ts");
  const text = readFileSync(nodeTypesPath, "utf8");
  const importRe = /import\s+\{\s*(\w+)\s*\}\s+from\s+["']([^"']+)["']/g;
  const componentToRel = new Map<string, string>();
  for (const m of text.matchAll(importRe)) {
    componentToRel.set(m[1]!, m[2]!);
  }
  const kindRe = /(?:"([^"]+)"|(\w+))\s*:\s*face\((\w+)\)/g;
  const kindToEntry = new Map<string, string>();
  const nodeTypesDir = dirname(nodeTypesPath);
  for (const m of text.matchAll(kindRe)) {
    const kind = m[1] ?? m[2]!;
    const comp = m[3]!;
    const relImport = componentToRel.get(comp);
    if (!relImport) continue;
    let path = normalize(join(nodeTypesDir, relImport));
    if (!/\.tsx?$/.test(path)) path += ".tsx";
    kindToEntry.set(kind, path);
  }
  return kindToEntry;
}

function resolveImport(fromFile: string, spec: string): string | null {
  if (!spec.startsWith(".")) return null;
  const base = join(dirname(fromFile), spec);
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return normalize(c);
  }
  return null;
}

function collectPanelTree(entry: string): Set<string> {
  const seen = new Set<string>();
  const walk = (file: string, depth: number): void => {
    if (depth > 5 || seen.has(file) || !existsSync(file)) return;
    seen.add(file);
    const text = readFileSync(file, "utf8");
    const importRe = /from\s+["'](\.[^"']+)["']/g;
    for (const m of text.matchAll(importRe)) {
      const next = resolveImport(file, m[1]!);
      if (!next) continue;
      const rel = relative(SRC, next).replace(/\\/g, "/");
      if (SKIP_TRAVERSE_PREFIX.test(rel)) continue;
      if (rel.endsWith("Node.tsx") && normalize(next) !== normalize(entry)) {
        continue;
      }
      walk(next, depth + 1);
    }
  };
  walk(entry, 0);
  return seen;
}

function main(): void {
  const readOnly = parseRegistryModules().filter((m) => !m.canSign);
  const kindToEntry = parseKindToNodeEntry();

  ok(`registry · ${readOnly.length} read-only modules`);

  for (const mod of readOnly) {
    const entry = kindToEntry.get(mod.kind);
    if (!entry) {
      bad(`kind · ${mod.kind}`, `no nodeTypes entry (${mod.id})`);
      continue;
    }
    const tree = collectPanelTree(entry);
    const hits: string[] = [];
    for (const file of tree) {
      const text = readFileSync(file, "utf8");
      for (const rule of FORBIDDEN) {
        if (rule.re.test(text)) {
          hits.push(
            `${rule.id} in ${relative(ROOT, file).replace(/\\/g, "/")}`,
          );
        }
      }
    }
    if (hits.length) {
      bad(`panel · ${mod.id}`, hits.join("; "));
    } else {
      ok(`panel · ${mod.id}`);
    }
  }

  if (fail) process.exit(1);
  console.log(`smoke-h3b-permissions · ${readOnly.length} modules · 0 violations`);
}

main();