import {
  buildDeskExportEnvelope,
  isRecord,
  type DeskExportEnvelopeOptions,
} from "./deskExportEnvelope";
import { PULSE_DESK_CHAIN_ID } from "../modules/rpc-endpoints";
import { deskSnapshotField } from "../desk/deskSnapshotField";

/** Browser download for JSON exports (desk, walk pack, reports) — no desk persist import graph. */
export async function downloadJson(
  data: unknown,
  filename = "pulse-sandbox-desk.json",
  provenance?: DeskExportEnvelopeOptions,
): Promise<void> {
  const replacer = isRecord(data) && data.v === 1 && Array.isArray(data.nodes) &&
    Array.isArray(data.edges) ? deskSnapshotField : undefined;
  const body: Record<string, unknown> = isRecord(data) ? { ...data } : { export: data };
  const sources = provenance?.sources ?? ["pulse-sandbox-desk-export"];
  const deskStrip = body.desk;
  const chainId =
    provenance?.chainId ??
    (isRecord(deskStrip) && typeof deskStrip.chainId === "number"
      ? deskStrip.chainId
      : PULSE_DESK_CHAIN_ID);
  const payload = await buildDeskExportEnvelope(body, {
    chainId,
    sources,
    packHash: provenance?.packHash,
  });
  const blob = new Blob([JSON.stringify(payload, replacer, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}