/**
 * Register PWA service worker (prod / portable). Skip in Vite HMR.
 * No silent upgrades — waiting worker stays until user clicks Reload.
 * See lab/UPDATES.md
 */

export const UPDATE_EVENT = "pulse-sandbox-update-available";

type WaitingHandler = (worker: ServiceWorker) => void;

let waitingWorker: ServiceWorker | null = null;
let onWaiting: WaitingHandler | null = null;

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
  if (!w) return;
  w.postMessage({ type: "SKIP_WAITING" });
  const onController = () => {
    navigator.serviceWorker.removeEventListener(
      "controllerchange",
      onController,
    );
    window.location.reload();
  };
  navigator.serviceWorker.addEventListener("controllerchange", onController);
}

function noteWaiting(worker: ServiceWorker) {
  waitingWorker = worker;
  onWaiting?.(worker);
  window.dispatchEvent(new Event(UPDATE_EVENT));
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
