import { validateWalkPack, walkPackChainRejectReason, WALK_KIND_ALLOWLIST, type WalkPackV1 } from "./walkPack";
import { sha256Hex, walkPackDigest } from "../lib/packHash";
import { buildDeskExportEnvelope } from "../lib/deskExportEnvelope";

const PREFIX = "walk1.";
const MAX_BYTES = 1024 * 1024;

export async function previewPastedWalk(source: string, packHost = import.meta.env?.VITE_WALK_PACK_HOST): Promise<WalkPackV1> {
  const code = source.trim();
  const pinned = code.startsWith("hotwalk:");
  if (!pinned && !code.startsWith("walk:")) return readWalkPreview(source);
  const slug = code.slice(pinned ? 8 : 5);
  const validSlug = pinned ? /^[a-f0-9]{64}$/ : /^[a-z0-9][a-z0-9-]{0,63}$/;
  if (!validSlug.test(slug)) throw new Error("Invalid desk walk code.");
  let url = `./walk-packs/${slug}.json`;
  if (pinned && packHost) {
    const host = new URL(packHost);
    if (host.protocol !== "https:" || host.username || host.password || host.search || host.hash)
      throw new Error("Configure an HTTPS walk pack directory.");
    url = `${host.href.replace(/\/$/, "")}/${slug}.json`;
  }
  const response = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("application/json")) {
    throw new Error(`Walk pack "${slug}" is unavailable on this desk.`);
  }
  const json = await readLimitedText(response.body, "This walk pack exceeds the preview size limit.", pinned);
  if (pinned && await sha256Hex(json) !== slug) throw new Error("Hosted walk file checksum mismatch.");
  return readWalkPreview(json);
}

export async function readWalkPreview(text: string): Promise<WalkPackV1> {
  const raw = await parseWalkText(text);
  if (raw && typeof raw === "object" && "walk" in raw && raw.walk && typeof raw.walk === "object"
    && "steps" in raw.walk && Array.isArray(raw.walk.steps)) {
    for (const step of raw.walk.steps) {
      if (typeof step?.kind === "string" && !WALK_KIND_ALLOWLIST.some(kind => kind === step.kind))
        throw new Error(`Unknown walk step kind "${step.kind}" — import cancelled.`);
    }
  }
  const pack = validateWalkPack(raw);
  if (!pack) throw new Error("Enter a valid walk pack.");
  const reason = walkPackChainRejectReason(pack);
  if (reason) throw new Error(reason);
  if (pack.provenance.sha256 !== undefined &&
      pack.provenance.sha256.toLowerCase() !== await walkPackDigest(pack)) {
    throw new Error("Walk pack checksum mismatch.");
  }
  return pack;
}

export async function encodeWalkCode(pack: WalkPackV1): Promise<string> {
  const body = { ...pack };
  const wrapped = await buildDeskExportEnvelope(body, {
    chainId: pack.provenance.chainId,
    sources: ["walk-share-code", ...(pack.provenance.sources ?? [])],
    packHash: pack.provenance.sha256,
  });
  const json = new Blob([JSON.stringify(wrapped)]);
  if (json.size > MAX_BYTES) throw new Error("This walk is too large for a share code.");
  const compressed = json.stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(compressed).arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return PREFIX + btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export async function parseWalkText(source: string): Promise<unknown> {
  const text = source.trim();
  if (!text.startsWith(PREFIX)) return JSON.parse(text);
  const code = text.slice(PREFIX.length);
  if (code.length > MAX_BYTES * 2 || !/^[A-Za-z0-9_-]+$/.test(code)) {
    throw new Error("Invalid walk code.");
  }
  const binary = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return JSON.parse(await readLimitedText(stream, "This walk code exceeds the preview size limit."));
}

async function readLimitedText(stream: ReadableStream<Uint8Array>, limitMessage: string, preserveBom = false): Promise<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: preserveBom });
  let json = "";
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error(limitMessage);
    }
    json += decoder.decode(value, { stream: true });
  }
  return json + decoder.decode();
}
