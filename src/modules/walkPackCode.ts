import { validateWalkPack, walkPackChainRejectReason, WALK_KIND_ALLOWLIST, type WalkPackV1 } from "./walkPack";
import { sha256Hex, walkPackDigest } from "../lib/packHash";
import { buildDeskExportEnvelope } from "../lib/deskExportEnvelope";

const PREFIX = "walk1.";
const MAX_BYTES = 1024 * 1024;
const PACK_LIMIT_MESSAGE = "This walk pack exceeds the preview size limit.";
const CODE_LIMIT_MESSAGE = "This walk code exceeds the preview size limit.";

function encodeBase64Url(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  }
  return btoa(chunks.join("")).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export async function previewPastedWalk(source: string, packHost = import.meta.env?.VITE_WALK_PACK_HOST): Promise<WalkPackV1> {
  const code = source.trim();
  const pinned = code.startsWith("hotwalk:");
  if (!pinned && !code.startsWith("walk:")) return readWalkPreview(source);
  const slug = code.slice(pinned ? 8 : 5);
  const validSlug = pinned ? /^[a-f0-9]{64}$/ : /^[a-z0-9][a-z0-9-]{0,63}$/;
  if (!validSlug.test(slug)) throw new Error("Invalid desk walk code.");
  let url = `./walk-packs/${slug}.json`;
  const trimmedHost = packHost?.trim();
  if (pinned && trimmedHost) {
    let host: URL;
    try {
      host = new URL(trimmedHost);
    } catch {
      throw new Error("Configure an HTTPS walk pack directory.");
    }
    if (host.protocol !== "https:" || host.username || host.password || host.search || host.hash)
      throw new Error("Configure an HTTPS walk pack directory.");
    url = `${host.href.replace(/\/+$/, "")}/${slug}.json`;
  }
  const response = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  const contentType = response.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
  if (!response.ok || !response.body || contentType !== "application/json") {
    throw new Error(`Walk pack "${slug}" is unavailable on this desk.`);
  }
  const json = await readLimitedText(response.body, PACK_LIMIT_MESSAGE, pinned);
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
  if (pack.provenance?.sha256 !== undefined &&
      pack.provenance.sha256.toLowerCase() !== await walkPackDigest(pack)) {
    throw new Error("Walk pack checksum mismatch.");
  }
  const validPack = validateWalkPack(pack);
  if (!validPack) throw new Error("Enter a valid walk pack.");
  const reason = walkPackChainRejectReason(validPack);
  if (reason) throw new Error(reason);
  const wrapped = await buildDeskExportEnvelope(validPack, {
    chainId: validPack.provenance.chainId,
    sources: ["walk-share-code", ...(validPack.provenance.sources ?? [])],
    packHash: validPack.provenance.sha256,
  });
  const json = new Blob([JSON.stringify(wrapped)]);
  if (json.size > MAX_BYTES) throw new Error("This walk is too large for a share code.");
  const compressed = json.stream().pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(compressed).arrayBuffer());
  return PREFIX + encodeBase64Url(bytes);
}

export async function parseWalkText(source: string): Promise<unknown> {
  const text = source.trim();
  if (!text) throw new Error("Enter a valid walk pack.");
  if (!text.startsWith(PREFIX)) {
    if (text.length > MAX_BYTES || new TextEncoder().encode(text).byteLength > MAX_BYTES) {
      throw new Error(PACK_LIMIT_MESSAGE);
    }
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("Enter a valid walk pack.");
    }
  }
  const code = text.slice(PREFIX.length);
  if (!code || code.length > MAX_BYTES * 2 || code.length % 4 === 1 || !/^[A-Za-z0-9_-]+$/.test(code)) {
    throw new Error("Invalid walk code.");
  }
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    const binary = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
    bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  } catch {
    throw new Error("Invalid walk code.");
  }
  if (bytes.length > MAX_BYTES) {
    throw new Error(CODE_LIMIT_MESSAGE);
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  let decoded: string;
  try {
    decoded = await readLimitedText(stream, CODE_LIMIT_MESSAGE);
  } catch (error) {
    if (error instanceof Error && error.message === CODE_LIMIT_MESSAGE) throw error;
    throw new Error("Invalid walk code.", { cause: error });
  }
  try {
    return JSON.parse(decoded);
  } catch {
    throw new Error("Invalid walk code.");
  }
}

async function readLimitedText(stream: ReadableStream<Uint8Array>, limitMessage: string, preserveBom = false): Promise<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: preserveBom });
  let json = "";
  let size = 0;
  let done = false;
  try {
    for (;;) {
      const { value, done: chunkDone } = await reader.read();
      done = chunkDone;
      if (chunkDone) break;
      size += value.length;
      if (size > MAX_BYTES) {
        await reader.cancel();
        done = true;
        throw new Error(limitMessage);
      }
      json += decoder.decode(value, { stream: true });
    }
    return json + decoder.decode();
  } catch (error) {
    if (!done) await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}
