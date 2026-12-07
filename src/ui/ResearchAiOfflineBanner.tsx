/**
 * Honest local banner when loopback research worker is down — core desk unchanged.
 */
import { useEffect, useState } from "react";
import {
  isResearchWorkerUp,
  researchWorkerGateProbed,
  subscribeResearchWorkerGate,
} from "../lib/researchWorkerGate";
import { probeResearchWorkerReality } from "../lib/researchWorkerProbe";

export function ResearchAiOfflineBanner() {
  const [revision, bump] = useState(0);
  useEffect(() => subscribeResearchWorkerGate(() => bump((n) => n + 1)), []);
  useEffect(() => {
    void probeResearchWorkerReality();
  }, []);

  void revision;
  if (!researchWorkerGateProbed() || isResearchWorkerUp()) return null;

  return (
    <p className="desk-ai-offline-banner" role="status">
      AI research offline — local desk only. Optional worker on{" "}
      <code>127.0.0.1:8766</code> unlocks research tables; swap, RPC, and signing
      are unchanged.
    </p>
  );
}