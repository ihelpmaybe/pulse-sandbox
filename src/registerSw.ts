/** Register PWA service worker (prod / portable). Skip in Vite HMR. */
export function registerSw() {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;
  if (import.meta.env.DEV) return;
  const swUrl = new URL("sw.js", window.location.href).pathname;
  void navigator.serviceWorker.register(swUrl).catch(() => {
    /* install still works without SW on some hosts */
  });
}
