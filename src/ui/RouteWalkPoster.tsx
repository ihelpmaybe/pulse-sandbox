/** Compact average-walk face — lives inside Coinbase door, not a map module. */
import { ROUTE_WALK_STEPS, type RouteWalkStep } from "../modules/route-walk";
import { useState } from "react";
import { builtinCexWalkPack, validateWalkPack, walkPackChainRejectReason, type WalkPackV1 } from "../modules/walkPack";
import { downloadJson } from "../desk/deskPersist";
import { walkPackDigest } from "../lib/packHash";
import { WalkPackPoster, WalkPackPosterFromV1 } from "./WalkPackPoster";

type Props = {
  /** Collapsed by default inside the door card. */
  defaultOpen?: boolean;
  /** Optional pack — defaults to built-in CEX steps. */
  pack?: WalkPackV1;
  steps?: readonly RouteWalkStep[];
};

export function RouteWalkPoster({
  defaultOpen = false,
  pack,
  steps = pack?.walk.steps ?? ROUTE_WALK_STEPS,
}: Props) {
  const [preview, setPreview] = useState<WalkPackV1 | null>(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  async function previewFile(file: File) {
    setReading(true);
    setPreview(null);
    setError("");
    try {
      const parsed = validateWalkPack(JSON.parse(await file.text()));
      if (!parsed) throw new Error("Choose a valid walk pack JSON file.");
      const reason = walkPackChainRejectReason(parsed);
      if (reason) throw new Error(reason);
      if (parsed.provenance.sha256 !== undefined &&
          parsed.provenance.sha256.toLowerCase() !== await walkPackDigest(parsed)) {
        throw new Error("Walk pack checksum mismatch.");
      }
      setPreview(parsed);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read walk pack.");
    } finally {
      setReading(false);
    }
  }
  async function exportPack() {
    try {
      const current = pack ?? builtinCexWalkPack();
      const sha256 = await walkPackDigest(current);
      downloadJson({ ...current, provenance: { ...current.provenance, sha256 } }, "walk-pack.json");
      setError("");
    } catch {
      setError("Could not create the walk pack checksum.");
    }
  }
  return (
    <WalkPackPoster
      steps={steps}
      title={pack?.walk.title ?? pack?.walk.id ?? (steps === ROUTE_WALK_STEPS ? "Coinbase walk" : "Walk")}
      packHash={pack?.provenance.sha256}
      defaultOpen={defaultOpen}
    >
      {(pack ? steps === pack.walk.steps : steps === ROUTE_WALK_STEPS) && (
        <button type="button" onClick={() => void exportPack()}>
          Export walk JSON
        </button>
      )}
      <label>
        Preview walk JSON
        <input type="file" accept=".json,application/json" disabled={reading} onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void previewFile(file);
        }} />
      </label>
      {error && <p role="alert">{error}</p>}
      {preview && <WalkPackPosterFromV1 pack={preview} defaultOpen />}
    </WalkPackPoster>
  );
}
