/**
 * Generic atlas door — catalog row → FeeHop + deep-link.
 */
import type { FeeHop } from "../fees/types";
import {
  type EcosystemItem,
  ecoById,
} from "./ecosystemCatalog";

export const ECO_DOOR_MODULE = {
  id: "eco-door",
  type: "eco-door" as const,
  label: "Ecosystem door",
  law: "catalog door · fee pack · open site only for sign/KYC",
} as const;

export const ECOSYSTEM_ATLAS_MODULE = {
  id: "ecosystem-atlas",
  type: "ecosystem-atlas" as const,
  label: "Ecosystem atlas",
  law: "full Pulse map · fees · status · add doors without leaving desk",
} as const;

export type EcoDoorNodeData = {
  label: string;
  law: string;
  catalogId: string;
  origin: string;
  feeHop: FeeHop;
  status: string;
  feeNote: string;
};

export function feeHopFromEcoItem(item: EcosystemItem): FeeHop {
  const legs: FeeHop["legs"] = [];
  if (item.spreadBps != null && item.spreadBps > 0) {
    legs.push({
      id: `${item.id}-spread`,
      label: "spread",
      kind: "pct",
      bps: item.spreadBps,
      note: item.feeNote,
      source: "manual",
    });
  }
  if (item.fixedUsd != null && item.fixedUsd > 0) {
    legs.push({
      id: `${item.id}-fixed`,
      label: "fixed",
      kind: "flat",
      flatUsd: item.fixedUsd,
      source: "manual",
    });
  }
  if (item.withdrawalUsd != null && item.withdrawalUsd > 0) {
    legs.push({
      id: `${item.id}-wd`,
      label: "withdrawal",
      kind: "flat",
      flatUsd: item.withdrawalUsd,
      source: "manual",
    });
  }
  if (legs.length === 0) {
    legs.push({
      id: `${item.id}-note`,
      label: "fee",
      kind: "pct",
      bps: 0,
      note: item.feeNote || "see site",
      source: "manual",
    });
  }
  const role =
    item.group === "fiat" || item.group === "p2p" || item.group === "cex"
      ? ("onramp" as const)
      : item.group === "dex"
        ? ("dex" as const)
        : ("bridge" as const);
  return {
    id: `hop-eco-${item.id}`,
    label: item.label,
    role,
    legs,
  };
}

export function defaultEcoDoorData(catalogId: string): EcoDoorNodeData {
  const item = ecoById(catalogId);
  if (!item) {
    return {
      label: "Unknown door",
      law: ECO_DOOR_MODULE.law,
      catalogId,
      origin: "",
      feeHop: {
        id: `hop-eco-${catalogId}`,
        label: "Unknown",
        role: "bridge",
        legs: [
          {
            id: "x",
            label: "fee",
            kind: "pct",
            bps: 0,
            source: "manual",
          },
        ],
      },
      status: "unverified",
      feeNote: "",
    };
  }
  return {
    label: item.label,
    law: item.killIf
      ? `${ECO_DOOR_MODULE.law} · kill_if: ${item.killIf}`
      : ECO_DOOR_MODULE.law,
    catalogId: item.id,
    origin: item.url,
    feeHop: feeHopFromEcoItem(item),
    status: item.status,
    feeNote: item.feeNote,
  };
}

export type EcosystemAtlasNodeData = {
  label: string;
  law: string;
  filterGroup: string;
  filterStatus: string;
};

export function defaultAtlasNodeData(): EcosystemAtlasNodeData {
  return {
    label: ECOSYSTEM_ATLAS_MODULE.label,
    law: ECOSYSTEM_ATLAS_MODULE.law,
    filterGroup: "all",
    filterStatus: "all",
  };
}
