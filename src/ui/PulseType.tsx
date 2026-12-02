import { useEffect, useState } from "react";

const LINES = [
  "Take control of your finances and your future.",
  "Explore PulseChain markets in one place.",
  "Follow a pair from its chart to the desk.",
] as const;

/** Rotating line under the hero, same beat as pulsechain.com’s type strip. */
export function PulseType() {
  const [reduceMotion, setReduceMotion] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState("");
  const [erase, setErase] = useState(false);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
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
  }, [erase, i, shown, reduceMotion]);

  return (
    <p className="ph-type">
      <span className="ph-sr-only">{LINES[i]}</span>
      <span className="ph-type-space" aria-hidden="true">{LINES[0]}|</span>
      <span aria-hidden="true">{reduceMotion ? LINES[i] : shown}<span className="ph-caret">|</span></span>
    </p>
  );
}
