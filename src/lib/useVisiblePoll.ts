import { useEffect, useRef, useState } from "react";

/** Tab visible — skip background polls (GasStrip, Watcher, …). */
export function useDocumentVisible(): boolean {
  const [visible, setVisible] = useState(
    () => typeof document === "undefined" || !document.hidden,
  );
  useEffect(() => {
    const onVis = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  return visible;
}

/**
 * Run `tick` on an interval only while the tab is visible.
 * When the tab returns visible, runs once immediately.
 */
export function useVisibleInterval(tick: () => void, ms: number): void {
  const visible = useDocumentVisible();
  const tickRef = useRef(tick);
  tickRef.current = tick;

  useEffect(() => {
    if (!visible) return;
    const run = () => tickRef.current();
    void run();
    const id = window.setInterval(() => {
      if (!document.hidden) void tickRef.current();
    }, ms);
    return () => window.clearInterval(id);
  }, [visible, ms]);
}