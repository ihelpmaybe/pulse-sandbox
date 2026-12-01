/**
 * Apply Gas hint snapshot onto corridor meta + gas legs (flatWei / flatUsd when possible).
 */
import { formatUnits, WPLS } from "../chain/pulsex";
import type { GasLiveSnapshot } from "../lib/gasLive";
import { enrichTokenUsdQuotes } from "../lib/tokenPrices";
import type { Corridor, FeeLeg } from "./types";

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
      flatUsd !== undefined ? ` · ~$${flatUsd.toPrecision(3)}` : ""
    }`,
  };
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
  const plsHuman = Number(formatUnits(snap.simpleCostWei, 18, 8));
  const price = plsUsd?.priceUsd ?? null;
  const flatUsd =
    price != null && Number.isFinite(plsHuman) && plsHuman >= 0
      ? plsHuman * price
      : undefined;

  let hit = false;
  const hops = corridor.hops.map((h) => ({
    ...h,
    legs: h.legs.map((leg) => {
      if (leg.kind !== "gas") return leg;
      if (
        leg.flatUsd != null &&
        Number.isFinite(leg.flatUsd) &&
        leg.flatUsd > 0
      ) {
        return leg;
      }
      hit = true;
      return patchGasLeg(leg, snap, flatUsd);
    }),
  }));

  // No gas leg yet — attach to dex/gas hop when present, else first hop.
  if (!hit && hops.length > 0) {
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
          snap,
          flatUsd,
        ),
      ],
    };
  }

  return {
    ...corridor,
    hops,
    gasPlanningWei: snap.simpleCostWei.toString(),
    gasPlanningLabel: snap.gasPriceLabel,
    gasPlanningAt: Date.now(),
  };
}
