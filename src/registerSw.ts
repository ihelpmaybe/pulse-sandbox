/**
 * Register PWA service worker (prod / portable). Skip in Vite HMR.
 * No silent upgrades — waiting worker stays until user clicks Reload.
 * See lab/UPDATES.md
 */

export const UPDATE_EVENT = "pulse-sandbox-update-available";

type WaitingHandler = (worker: ServiceWorker) => void;

let waitingWorker: ServiceWorker | null = null;
let onWaiting: WaitingHandler | null = null;
let cancelPendingReload: (() => void) | null = null;

export function getWaitingWorker(): ServiceWorker | null {
  return waitingWorker;
}

export function onUpdateAvailable(handler: WaitingHandler): () => void {
  onWaiting = handler;
  if (waitingWorker) handler(waitingWorker);
  return () => {
    if (onWaiting === handler) onWaiting = null;
  };
}

/** User opted in — activate waiting SW then reload. */
export function applyWaitingUpdate(): void {
  const w = waitingWorker;
  if (w?.state !== "installed") return;
  cancelPendingReload?.();
  const workers = navigator.serviceWorker;
  const cleanup = () => {
    workers.removeEventListener("controllerchange", onController);
    w.removeEventListener("statechange", onState);
    cancelPendingReload = null;
  };
  const onController = () => {
    cleanup();
    if (workers.controller === w) window.location.reload();
  };
  const onState = () => {
    if (w.state === "redundant") cleanup();
  };
  cancelPendingReload = cleanup;
  workers.addEventListener("controllerchange", onController);
  w.addEventListener("statechange", onState);
  try {
    w.postMessage({ type: "SKIP_WAITING" });
  } catch {
    cleanup();
  }
}

function noteWaiting(worker: ServiceWorker) {
  waitingWorker = worker;
  onWaiting?.(worker);
  window.dispatchEvent(new Event(UPDATE_EVENT));
}

/** Lab smoke — bind waiting worker without a real install/update cycle. */
export function bindWaitingWorkerForSmoke(worker: ServiceWorker): void {
  noteWaiting(worker);
}

export function registerSw() {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;
  if (import.meta.env.DEV) return;
  const swUrl = new URL("sw.js", window.location.href).pathname;
  void navigator.serviceWorker
    .register(swUrl)
    .then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) {
        noteWaiting(reg.waiting);
      }
      reg.addEventListener("updatefound", () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (
            installing.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            noteWaiting(installing);
          }
        });
      });
      /* gentle check — does not force apply */
      void reg.update().catch(() => undefined);
    })
    .catch(() => {
      /* install still works without SW on some hosts */
    });
}
