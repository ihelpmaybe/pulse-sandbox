/**
 * Static import boundary: ecosystemCatalog must not pull the full registry graph.
 * EcosystemAtlasNode loads MODULE_REGISTRY via dynamic import only.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");

const REGISTRY_BARRIER = new Set(
  [
    "modules/registry.ts",
    "modules/registryShelf.ts",
    "modules/registryShelfBuy.ts",
    "modules/registryShelfExtras.ts",
  ].map((p) => normalize(join(SRC, p))),
);

let fail = 0;

function ok(label: string): void {
  console.log(`ok · ${label}`);
}
function bad(label: string, detail: string): void {
  fail += 1;
  console.error(`FAIL · ${label} · ${detail}`);
}

function resolveImport(fromFile: string, spec: string): string | null {
  if (!spec.startsWith(".")) return null;
  const base = join(dirname(fromFile), spec);
  for (const c of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
  ]) {
    if (existsSync(c)) return normalize(c);
  }
  return null;
}

function collectStaticImports(entry: string): Set<string> {
  const seen = new Set<string>();
  const walk = (file: string): void => {
    if (seen.has(file) || !existsSync(file)) return;
    seen.add(file);
    const text = readFileSync(file, "utf8");
    const importRe = /from\s+["'](\.[^"']+)["']/g;
    for (const m of text.matchAll(importRe)) {
      const next = resolveImport(file, m[1]!);
      if (next) walk(next);
    }
  };
  walk(entry);
  return seen;
}

function main(): void {
  const catalogEntry = normalize(join(SRC, "modules/ecosystemCatalog.ts"));
  const catalogGraph = collectStaticImports(catalogEntry);
  const hits = [...catalogGraph].filter((f) => REGISTRY_BARRIER.has(f));
  if (hits.length) {
    bad(
      "ecosystemCatalog static graph",
      hits.map((h) => relative(ROOT, h)).join(", "),
    );
  } else {
    ok("ecosystemCatalog does not statically import registry shelf");
  }

  const atlasNode = normalize(join(SRC, "EcosystemAtlasNode.tsx"));
  const atlasText = readFileSync(atlasNode, "utf8");
  if (/from\s+["'].*\/modules\/registry["']/.test(atlasText)) {
    bad("EcosystemAtlasNode", "static import from modules/registry");
  } else {
    ok("EcosystemAtlasNode has no static registry import");
  }
  if (!/import\s*\(\s*["']\.\/modules\/registry["']\s*\)/.test(atlasText)) {
    bad("EcosystemAtlasNode", "missing dynamic import(\"./modules/registry\")");
  } else {
    ok("EcosystemAtlasNode dynamic registry import");
  }

  if (fail) process.exit(1);
  console.log("smoke-ecosystem-catalog-import: ok");
}

main();