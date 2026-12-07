/** Loopback research worker probe — drives shelf reality (local when down, live when /health OK). */
import { RESEARCH_MODULE } from "../modules/research";
import { publishLocalServiceReality } from "../modules/reality";
import { fetchWorkerHealth, fetchWorkerTableIds } from "./workerClient";
import { publishResearchWorkerGate } from "./researchWorkerGate";

export type ResearchWorkerProbe = { up: boolean; version?: string };

/** Health + table list must match worker JSON contract before shelf promotes to live. */
export async function probeResearchWorkerReality(): Promise<ResearchWorkerProbe> {
  const health = await fetchWorkerHealth();
  if (!health) {
    publishLocalServiceReality(RESEARCH_MODULE.id, false);
    publishResearchWorkerGate(false);
    return { up: false };
  }
  const tables = await fetchWorkerTableIds();
  if (!tables || tables.length === 0) {
    publishLocalServiceReality(RESEARCH_MODULE.id, false);
    publishResearchWorkerGate(false);
    return { up: false, version: health.version };
  }
  const up = true;
  publishLocalServiceReality(RESEARCH_MODULE.id, up);
  publishResearchWorkerGate(up);
  return { up, version: health.version };
}