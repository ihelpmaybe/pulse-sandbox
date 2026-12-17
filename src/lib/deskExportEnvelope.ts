import { contentHashSha256, walkPackDigest } from "./packHash";
import { EXPORT_NOTICE } from "./exportNotice";
import {
  validateWalkPack,
  type WalkPackProvenance,
  type WalkPackV1,
} from "../modules/walkPack";
/** PulseChain home desk default — keep in sync with `deskPersist.EXPECT_DESK_CHAIN_ID`. */
const DEFAULT_EXPORT_CHAIN_ID = 369;

const GENERATOR = "pulse-sandbox@0.1.0";

export type DeskExportProvenance = {
  generator: string;
  generatedAt: string;
  chainId: number;
  sources: string[];
  sha256: string;
  packHash?: string;
  notice: string;
};

export type DeskExportEnvelopeOptions = {
  chainId?: number;
  sources: string[];
  packHash?: string;
};

/** Legacy field kept on exports; full trust metadata lives in `provenance`. */
export function deskExportInfo() {
  return {
    source: "Pulse Sandbox desk",
    exportedAt: new Date().toISOString(),
    notice: EXPORT_NOTICE,
    generator: GENERATOR,
  };
}

export async function buildDeskExportEnvelope<T extends Record<string, unknown>>(
  body: T,
  options: DeskExportEnvelopeOptions,
): Promise<T & { exportInfo: ReturnType<typeof deskExportInfo>; provenance: DeskExportProvenance }> {
  const walkPack = validateWalkPack(body);
  if (walkPack) {
    const existing = walkPack.provenance;
    const sources = [...new Set([...options.sources, ...existing.sources])];
    const baseProvenance: WalkPackProvenance = {
      ...existing,
      generator: GENERATOR,
      generatedAt: new Date().toISOString(),
      chainId: options.chainId ?? existing.chainId ?? DEFAULT_EXPORT_CHAIN_ID,
      sources,
    };
    delete baseProvenance.sha256;
    const canonicalPack: WalkPackV1 = { ...walkPack, provenance: baseProvenance };
    const sha256 = await walkPackDigest(canonicalPack);
    const provenance: DeskExportProvenance & WalkPackProvenance = {
      ...baseProvenance,
      sha256,
      notice: EXPORT_NOTICE,
    };
    if (options.packHash) provenance.packHash = options.packHash;
    return {
      ...body,
      v: canonicalPack.v,
      exportInfo: deskExportInfo(),
      provenance,
    };
  }
  const sha256 = await contentHashSha256(body);
  const provenance: DeskExportProvenance = {
    generator: GENERATOR,
    generatedAt: new Date().toISOString(),
    chainId: options.chainId ?? DEFAULT_EXPORT_CHAIN_ID,
    sources: options.sources,
    sha256,
    notice: EXPORT_NOTICE,
  };
  if (options.packHash) provenance.packHash = options.packHash;
  return {
    ...body,
    exportInfo: deskExportInfo(),
    provenance,
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}