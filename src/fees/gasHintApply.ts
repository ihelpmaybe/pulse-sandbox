/**
 * Apply Gas hint snapshot onto corridor meta + gas legs (flatWei / flatUsd when possible).
 */
import { WPLS } from "../chain/pulsex";
import type { GasLiveSnapshot } from "../lib/gasLive";
import { enrichTokenUsdQuotes } from "../lib/tokenPrices";
import type { Corridor, FeeLeg } from "./types";

const NON_PULSE_GAS_RE = /\beth(ereum)?\b|\borigin-chain\b/i;

function isNonPulseGasLeg(leg: FeeLeg): boolean {
  return leg.id.includes("eth-gas") || NON_PULSE_GAS_RE.test(leg.label);
}

function isGeneratedGasHintLeg(leg: FeeLeg): boolean {
  return (
    leg.id.startsWith("gas-hint-") ||
    (leg.source === "estimate" && Boolean(leg.note?.startsWith("gas @ ")))
  );
}

function formatGasUsdNote(usd: number): string {
  if (usd > 0 && usd < 0.0001) return "<$0.0001";
  if (usd > 0 && usd < 0.01) {
    return `$${usd.toFixed(4).replace(/0+$/, "").replace(/\.$/, "")}`;
  }
  return `$${usd.toFixed(2)}`;
}

function patchGasLeg(
  leg: FeeLeg,
  snap: Extract<GasLiveSnapshot, { ok: true }>,
  flatUsd: number | undefined,
): FeeLeg {
  return {
    ...leg,
    flatWei: snap.simpleCostWei.toString(),
    flatUsd: flatUsd !== undefined ? flatUsd : leg.flatUsd,
    source: "estimate",
    note: `gas @ ${snap.gasPriceLabel}${
      flatUsd !== undefined ? ` · ~${formatGasUsdNote(flatUsd)}` : ""
    }`,
  };
}

function weiToPlsApprox(wei: bigint): number {
  if (wei <= 0n) return 0;
  const base = 10n ** 18n;
  const whole = wei / base;
  const frac = wei % base;
  return Number(whole) + Number(frac) / 1e18;
}

export type PlsUsdHint = {
  priceUsd: number;
  source: string;
};

/** Try WPLS USD via polite price enrich; null if unavailable. */
export async function fetchPlsUsdHint(): Promise<PlsUsdHint | null> {
  try {
    const pack = await enrichTokenUsdQuotes([WPLS], "auto");
    const q = pack.map[WPLS.toLowerCase()];
    if (q?.priced && q.priceUsd != null && Number.isFinite(q.priceUsd) && q.priceUsd > 0) {
      const src =
        q.source === "9mm"
          ? "9mm quote"
          : q.source === "dex"
            ? "DEX quote"
            : "price enrich";
      return { priceUsd: q.priceUsd, source: src };
    }
  } catch {
    /* ignore — flatUsd optional */
  }
  return null;
}

export function applyGasHintToCorridor(
  corridor: Corridor,
  snap: Extract<GasLiveSnapshot, { ok: true }>,
  plsUsd: PlsUsdHint | null,
): Corridor {
  const simpleCostWei = snap.simpleCostWei > 0n ? snap.simpleCostWei : 0n;
  const plsHuman = weiToPlsApprox(simpleCostWei);
  const price =
    plsUsd?.priceUsd != null && Number.isFinite(plsUsd.priceUsd) && plsUsd.priceUsd > 0
      ? plsUsd.priceUsd
      : null;
  const rawFlatUsd =
    price != null && Number.isFinite(plsHuman) && plsHuman >= 0
      ? plsHuman * price
      : undefined;
  const flatUsd =
    rawFlatUsd !== undefined && Number.isFinite(rawFlatUsd) ? rawFlatUsd : undefined;

  let handledPulseGas = false;
  const hops = corridor.hops.map((h) => ({
    ...h,
    legs: h.legs.map((leg) => {
      if (leg.kind !== "gas") return leg;
      if (isNonPulseGasLeg(leg)) return leg;
      const hasManualUsd =
        !isGeneratedGasHintLeg(leg) &&
        leg.flatUsd != null &&
        Number.isFinite(leg.flatUsd) &&
        leg.flatUsd > 0;
      handledPulseGas = true;
      if (hasManualUsd) {
        return leg;
      }
      return patchGasLeg(leg, { ...snap, simpleCostWei }, flatUsd);
    }),
  }));

  // No Pulse-applicable gas leg yet — attach one to dex/gas hop when present, else first hop.
  if (!handledPulseGas && hops.length > 0) {
    const found = hops.findIndex((h) => h.role === "gas" || h.role === "dex");
    const i = found >= 0 ? found : 0;
    const hop = hops[i]!;
    hops[i] = {
      ...hop,
      legs: [
        ...hop.legs,
        patchGasLeg(
          {
            id: `gas-hint-${Date.now().toString(36)}`,
            label: "Gas (hint)",
            kind: "gas",
            source: "estimate",
          },
          { ...snap, simpleCostWei },
          flatUsd,
        ),
      ],
    };
  }

  return {
    ...corridor,
    hops,
    gasPlanningWei: simpleCostWei.toString(),
    gasPlanningLabel: snap.gasPriceLabel,
    gasPlanningAt: Date.now(),
  };
}
