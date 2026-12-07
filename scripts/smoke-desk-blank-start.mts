/**
 * takeBlankStart — one-time wipe of legacy saved desk; later visits keep persistence.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    console.error(`smoke-desk-blank-start: FAIL ${msg}`);
    process.exit(1);
  }
}

function installStorageMock(): Map<string, string> {
  const bag = new Map<string, string>();
  const ls = {
    getItem(k: string) {
      return bag.has(k) ? bag.get(k)! : null;
    },
    setItem(k: string, v: string) {
      bag.set(k, v);
    },
    removeItem(k: string) {
      bag.delete(k);
    },
    clear() {
      bag.clear();
    },
    key() {
      return null;
    },
    get length() {
      return bag.size;
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = ls as Storage;
  return bag;
}

async function main(): Promise<void> {
  const bag = installStorageMock();
  const { takeBlankStart, BLANK_START_KEY, DESK_STORAGE_KEY } = await import(
    "../src/desk/blankStart.ts"
  );

  bag.set(DESK_STORAGE_KEY, '{"v":1,"nodes":[],"edges":[]}');
  assert(takeBlankStart() === true, "first call should wipe once");
  assert(!bag.has(DESK_STORAGE_KEY), "desk key removed on first visit");
  assert(bag.get(BLANK_START_KEY) === "1", "blank-start flag stamped");

  bag.set(DESK_STORAGE_KEY, '{"v":1,"nodes":[{"id":"x"}],"edges":[]}');
  assert(takeBlankStart() === false, "second call must not wipe again");
  assert(bag.has(DESK_STORAGE_KEY), "saved desk kept on return visit");

  const persist = readFileSync(
    join(root, "src/desk/useDeskCanvasPersistEffects.ts"),
    "utf8",
  );
  assert(
    /takeBlankStart\(\)/.test(persist) && /setNodes\(\[\]\)/.test(persist),
    "hydrate uses blank start → empty canvas before loadDesk",
  );

  console.log("smoke-desk-blank-start: ok");
}

void main();