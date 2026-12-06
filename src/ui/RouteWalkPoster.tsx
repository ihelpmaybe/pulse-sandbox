/** Compact average-walk face — lives inside Coinbase door, not a map module. */
import { ROUTE_WALK_STEPS, type RouteWalkStep } from "../modules/route-walk";
import { useState } from "react";
import { builtinCexWalkPack, type WalkPackV1 } from "../modules/walkPack";
import { downloadJson } from "../desk/deskPersist";
import { walkPackDigest } from "../lib/packHash";
import { encodeWalkCode, previewPastedWalk, readWalkPreview } from "../modules/walkPackCode";
import { WalkPackPoster, WalkPackPosterFromV1 } from "./WalkPackPoster";

type Props = {
  /** Collapsed by default inside the door card. */
  defaultOpen?: boolean;
  /** Optional pack — defaults to built-in CEX steps. */
  pack?: WalkPackV1;
  onImport?: (pack: WalkPackV1) => void;
  steps?: readonly RouteWalkStep[];
};

export function RouteWalkPoster({
  defaultOpen = false,
  pack,
  onImport,
  steps = pack?.walk.steps ?? ROUTE_WALK_STEPS,
}: Props) {
  const [preview, setPreview] = useState<WalkPackV1 | null>(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [walkText, setWalkText] = useState("");
  async function previewSource(source: File | string) {
    setReading(true);
    setPreview(null);
    setError("");
    try {
      setPreview(typeof source === "string"
        ? await previewPastedWalk(source)
        : await readWalkPreview(await source.text()));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read walk pack.");
    } finally {
      setReading(false);
    }
  }
  async function exportPack(format: "file" | "code") {
    setReading(true);
    try {
      const current = pack ?? builtinCexWalkPack();
      const sha256 = await walkPackDigest(current);
      const checkedPack = { ...current, provenance: { ...current.provenance, sha256 } };
      if (format === "code") setWalkText(await encodeWalkCode(checkedPack));
      else downloadJson(checkedPack, "walk-pack.json");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not export the walk pack.");
    } finally {
      setReading(false);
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
        <>
          <button type="button" disabled={reading} onClick={() => void exportPack("file")}>Export walk JSON</button>
          <button type="button" disabled={reading} onClick={() => void exportPack("code")}>Generate walk code</button>
        </>
      )}
      <label>
        Preview walk JSON
        <input type="file" accept=".json,application/json" disabled={reading} onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void previewSource(file);
        }} />
      </label>
      <label>
        Walk code or JSON
        <textarea placeholder="Try walk:cex" value={walkText} disabled={reading} onChange={event => setWalkText(event.target.value)} />
      </label>
      <button type="button" disabled={reading || !walkText.trim()} onClick={() => void previewSource(walkText)}>
        Preview pasted walk
      </button>
      {error && <p role="alert">{error}</p>}
      {/^walk1\.[A-Za-z0-9_-]+$/.test(walkText) && (
        <a href={`?view=walk#${walkText}`} target="_blank" rel="noreferrer">Shareable walk preview</a>
      )}
      {preview && <WalkPackPosterFromV1 pack={preview} defaultOpen />}
      {preview && onImport && <button type="button" onClick={() => {
        onImport(preview);
        setPreview(null);
      }}>Use this walk on desk</button>}
      {pack && onImport && <button type="button" onClick={() => {
        setPreview(null);
        setWalkText(JSON.stringify({ ...pack, provenance: { ...pack.provenance, sha256: undefined } }, null, 2));
      }}>Edit walk JSON</button>}
    </WalkPackPoster>
  );
}
