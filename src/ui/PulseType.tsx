import { useEffect, useState } from "react";

const LINES = [
  "Take control of your finances and your future.",
  "Cheaper blocks. Faster settlement. Fees that burn.",
  "Every liquid coin on one board — lines or candles.",
] as const;

/** Rotating line under the hero, same beat as pulsechain.com’s type strip. */
export function PulseType() {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState("");
  const [erase, setErase] = useState(false);

  useEffect(() => {
    const full = LINES[i];
    if (!erase && shown.length < full.length) {
      const t = window.setTimeout(() => setShown(full.slice(0, shown.length + 1)), 28);
      return () => window.clearTimeout(t);
    }
    if (!erase && shown.length === full.length) {
      const t = window.setTimeout(() => setErase(true), 2200);
      return () => window.clearTimeout(t);
    }
    if (erase && shown.length > 0) {
      const t = window.setTimeout(() => setShown(shown.slice(0, -1)), 16);
      return () => window.clearTimeout(t);
    }
    if (erase && shown.length === 0) {
      setErase(false);
      setI((n) => (n + 1) % LINES.length);
    }
  }, [erase, i, shown]);

  return (
    <p className="ph-type" aria-live="polite">
      {shown}
      <span className="ph-caret">|</span>
    </p>
  );
}
