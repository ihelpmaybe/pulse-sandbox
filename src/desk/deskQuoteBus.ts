/**
 * Desk stamp-all — panels register their existing Quote runners.
 * No new aggregator: Promise.allSettled over PulseX / Piteas / 9mm paths.
 */

export type DeskQuoteRunner = () => void | Promise<void>;

const STAMP_MODULE_IDS = [
  "trade-pulsex",
  "trade-piteas",
  "trade-9mm",
] as const;

export type StampTradeModuleId = (typeof STAMP_MODULE_IDS)[number];

export type DeskStampVenueStatus = "ok" | "fail" | "timeout";

export type DeskStampVenueResult = {
  moduleId: StampTradeModuleId;
  status: DeskStampVenueStatus;
  /** Short error face (timeout / reject message). */
  detail?: string;
};

const runners = new Map<string, DeskQuoteRunner>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const fn of listeners) fn();
}

export function isStampTradeModule(id: string): id is StampTradeModuleId {
  return (STAMP_MODULE_IDS as readonly string[]).includes(id);
}

/** Panel mounts → register; unmount → unregister. */
export function registerDeskQuote(
  moduleId: string,
  run: DeskQuoteRunner,
): () => void {
  if (!isStampTradeModule(moduleId)) {
    return () => {};
  }
  runners.set(moduleId, run);
  notify();
  return () => {
    if (runners.get(moduleId) === run) {
      runners.delete(moduleId);
    }
    notify();
  };
}

export function listRegisteredDeskQuotes(): StampTradeModuleId[] {
  return STAMP_MODULE_IDS.filter((id) => runners.has(id));
}

export function subscribeDeskQuoteBus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const STAMP_TIMEOUT_MS = 25_000;

function withTimeout(run: DeskQuoteRunner, label: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const t = window.setTimeout(() => {
      reject(new Error(`${label} quote timed out`));
    }, STAMP_TIMEOUT_MS);
    Promise.resolve()
      .then(() => run())
      .then(
        () => {
          window.clearTimeout(t);
          resolve();
        },
        (err) => {
          window.clearTimeout(t);
          reject(err);
        },
      );
  });
}

const SHORT_VENUE: Record<StampTradeModuleId, string> = {
  "trade-pulsex": "PulseX",
  "trade-piteas": "Piteas",
  "trade-9mm": "9mm",
};

export function stampVenueShortLabel(id: StampTradeModuleId): string {
  return SHORT_VENUE[id] ?? id.replace(/^trade-/, "");
}

function classifyStampError(err: unknown): DeskStampVenueStatus {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  if (/timed?\s*out/i.test(msg)) return "timeout";
  return "fail";
}

/**
 * Fire Quote on registered DEX/agg modules in parallel.
 * Optional filter = shelf/module ids still on the map.
 * Per-venue timeout so one hung RPC cannot leave Stamp-all stuck.
 * Returns per-venue ok / fail / timeout for strip face.
 */
export async function stampAllDeskQuotes(
  moduleIds?: string[],
): Promise<DeskStampVenueResult[]> {
  const want = moduleIds?.length
    ? moduleIds.filter(isStampTradeModule)
    : [...STAMP_MODULE_IDS];
  const jobs: { id: StampTradeModuleId; promise: Promise<void> }[] = [];
  for (const id of want) {
    const run = runners.get(id);
    if (!run) continue;
    jobs.push({ id, promise: withTimeout(run, id) });
  }
  const settled = await Promise.allSettled(jobs.map((j) => j.promise));
  return settled.map((r, i) => {
    const moduleId = jobs[i]!.id;
    if (r.status === "fulfilled") {
      return { moduleId, status: "ok" as const };
    }
    const status = classifyStampError(r.reason);
    const detail =
      r.reason instanceof Error
        ? r.reason.message
        : status === "timeout"
          ? "timed out"
          : "failed";
    return { moduleId, status, detail };
  });
}

/** Compact strip face: `PulseX ok · 9mm timeout`. */
export function formatStampStripFace(
  results: DeskStampVenueResult[],
): string {
  if (results.length === 0) return "stamp · none registered";
  return results
    .map((r) => `${stampVenueShortLabel(r.moduleId)} ${r.status}`)
    .join(" · ");
}
