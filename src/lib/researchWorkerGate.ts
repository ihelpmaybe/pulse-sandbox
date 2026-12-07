/**
 * G1 soft gate — research worker up/down drives banner + shelf research extras.
 */
export const RESEARCH_EXTRA_MODULE_IDS = new Set<string>(["research"]);

const gateListeners = new Set<() => void>();
let workerUp = false;
let probed = false;

export function isResearchWorkerUp(): boolean {
  return workerUp;
}

export function researchWorkerGateProbed(): boolean {
  return probed;
}

export function subscribeResearchWorkerGate(listener: () => void): () => void {
  gateListeners.add(listener);
  return () => {
    gateListeners.delete(listener);
  };
}

export function publishResearchWorkerGate(up: boolean): void {
  if (probed && workerUp === up) return;
  probed = true;
  workerUp = up;
  for (const fn of gateListeners) fn();
}

/** Shelf hides research extras when worker is down — desk core unchanged. */
export function researchExtraVisibleOnShelf(moduleId: string): boolean {
  if (!RESEARCH_EXTRA_MODULE_IDS.has(moduleId)) return true;
  return workerUp;
}