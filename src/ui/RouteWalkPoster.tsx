/** Compact average-walk face — lives inside Coinbase door, not a map module. */
import { ROUTE_WALK_STEPS, type RouteWalkStep } from "../modules/route-walk";
import { useState } from "react";
import type { Edge, Node } from "@xyflow/react";
import { buildWalkPackFromDesk } from "../desk/deskWalkAuthor";
import { builtinCexWalkPack, type WalkPackV1 } from "../modules/walkPack";
import { downloadJson } from "../lib/downloadJsonExport";
import { useOptionalDesk } from "../desk/DeskContext";
import { isAttachedMiniRpc } from "../modules/rpc-endpoints";
import { walkPackDigest } from "../lib/packHash";
import { encodeWalkCode, previewPastedWalk, readWalkPreview } from "../modules/walkPackCode";
import { WalkPackPoster, WalkPackPosterFromV1 } from "./WalkPackPoster";

// Editorial order. Remove an entry here to withdraw it from the gallery.
const galleryWalks: readonly { code: string; title: string; featured?: boolean }[] = [
  { code: "walk:cex", title: "Average CEX roundtrip", featured: true },
];

type Props = {
  /** Collapsed by default inside the door card. */
  defaultOpen?: boolean;
  /** Optional pack — defaults to built-in CEX steps. */
  pack?: WalkPackV1;
  onImport?: (pack: WalkPackV1) => void | Promise<void>;
  steps?: readonly RouteWalkStep[];
  /** When set, enables “save current desk path as walk”. */
  getDeskNodes?: () => readonly Node[];
  getDeskEdges?: () => readonly Edge[];
};

export function RouteWalkPoster({
  defaultOpen = false,
  pack,
  onImport,
  steps = pack?.walk.steps ?? ROUTE_WALK_STEPS,
  getDeskNodes,
  getDeskEdges,
}: Props) {
  const deskRpc = useOptionalDesk()?.pulseRpcUrl;
  const preferMiniAudit = !!deskRpc && isAttachedMiniRpc(deskRpc);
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
  async function saveDeskPath() {
    if (!getDeskNodes) return;
    setReading(true);
    setError("");
    try {
      const authored = buildWalkPackFromDesk([...getDeskNodes()], {
        edges: getDeskEdges ? [...getDeskEdges()] : undefined,
        deskRpcUrl: deskRpc,
        preferMiniRpcForPackAudit: preferMiniAudit,
      });
      if (!authored.walk.steps.length) {
        setError("No modules on the desk to capture — add cards from the shelf first.");
        return;
      }
      const sha256 = await walkPackDigest(authored);
      const withHash = { ...authored, provenance: { ...authored.provenance, sha256 } };
      setPreview(withHash);
      setWalkText(JSON.stringify({ ...withHash, provenance: { ...withHash.provenance, sha256: undefined } }, null, 2));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not build walk from desk.");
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
      else await downloadJson(checkedPack, "walk-pack.json", {
        sources: ["walk-pack"],
        packHash: sha256,
      });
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
      <p className="hint">
        Broad share = one desk + walk codes/files — not a forest of separate websites.
      </p>
      <p className="hint">
        Packs place modules only — never signing authority. You still clear-sign each write.
      </p>
      {getDeskNodes && (
        <button type="button" disabled={reading} onClick={() => void saveDeskPath()}>
          Save current desk path as walk
        </button>
      )}
      {(pack ? steps === pack.walk.steps : steps === ROUTE_WALK_STEPS) && (
        <>
          <button type="button" disabled={reading} onClick={() => void exportPack("file")}>Export walk JSON</button>
          <button type="button" disabled={reading} onClick={() => void exportPack("code")}>Generate walk code</button>
        </>
      )}
      {galleryWalks.length > 0 && (
        <section aria-label="Walk gallery">
          <h3>Walk gallery</h3>
          <ol>
            {galleryWalks.map(walk => (
              <li key={walk.code}>
                <button type="button" disabled={reading} onClick={() => void previewSource(walk.code)}>
                  Preview {walk.title}
                </button>
                {walk.featured && <span> · Featured</span>}
              </li>
            ))}
          </ol>
        </section>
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
      {preview && (
        <WalkPackPosterFromV1
          pack={preview}
          defaultOpen
          onExpandOnDesk={onImport ? async () => {
            setReading(true);
            setError("");
            try {
              await onImport(preview);
              setPreview(null);
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : "Could not place walk modules.");
            } finally {
              setReading(false);
            }
          } : undefined}
        />
      )}
      {pack && onImport && <button type="button" onClick={() => {
        setPreview(null);
        setWalkText(JSON.stringify({ ...pack, provenance: { ...pack.provenance, sha256: undefined } }, null, 2));
      }}>Edit walk JSON</button>}
    </WalkPackPoster>
  );
}
