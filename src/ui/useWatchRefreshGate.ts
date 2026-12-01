import { useEffect, useState } from "react";
import { msUntilAllowed, POLITE } from "../lib/polite";

export const WATCH_MANUAL_REFRESH_KEY = "watch:manual-refresh";

/** Seconds until manual Refresh is allowed (polite min gap). */
export function useWatchRefreshGate(): number {
  const [waitSec, setWaitSec] = useState(() =>
    Math.ceil(msUntilAllowed(WATCH_MANUAL_REFRESH_KEY, POLITE.quoteMinMs) / 1000),
  );

  useEffect(() => {
    const tick = () =>
      setWaitSec(
        Math.ceil(
          msUntilAllowed(WATCH_MANUAL_REFRESH_KEY, POLITE.quoteMinMs) / 1000,
        ),
      );
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, []);

  return waitSec;
}