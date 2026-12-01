/**
 * Heartbeat + quit for portable zip serve-desk.ps1.
 * No-ops when Vite/dev or remote host (no /__sandbox/local).
 */
import { useEffect, useState } from "react";

async function probeLocal(): Promise<boolean> {
  try {
    const r = await fetch("/__sandbox/local", { method: "GET" });
    if (!r.ok) return false;
    const j = (await r.json()) as { local?: boolean };
    return !!j.local;
  } catch {
    return false;
  }
}

export function LocalServeBeat() {
  const [local, setLocal] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer: number | undefined;

    const onUnload = () => {
      try {
        void navigator.sendBeacon?.("/__sandbox/bye");
      } catch {
        /* ignore */
      }
    };

    void (async () => {
      const ok = await probeLocal();
      if (!alive || !ok) return;
      setLocal(true);
      const ping = () => {
        void fetch("/__sandbox/ping", { method: "POST" }).catch(() => {});
      };
      ping();
      timer = window.setInterval(ping, 12_000);
      window.addEventListener("pagehide", onUnload);
      window.addEventListener("beforeunload", onUnload);
    })();

    return () => {
      alive = false;
      if (timer) window.clearInterval(timer);
      window.removeEventListener("pagehide", onUnload);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, []);

  if (!local) return null;

  return (
    <button
      type="button"
      title="Stop the local zip server (unlocks the folder)"
      onClick={() => {
        void fetch("/__sandbox/quit", { method: "POST" }).finally(() => {
          window.close();
        });
      }}
    >
      Quit
    </button>
  );
}
