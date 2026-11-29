/** Ecosystem Stats — DefiLlama TVL + DexScreener core pairs (read-only). */

export const ECOSYSTEM_STATS_MODULE = {
  id: "ecosystem-stats",
  type: "ecosystem-stats" as const,
  label: "Stats",
  law: "Pulse TVL · core Dex pairs · advisory · not settlement",
} as const;

export type EcosystemStatsNodeData = {
  label: string;
  law: string;
};

export function defaultEcosystemStatsNodeData(): EcosystemStatsNodeData {
  return {
    label: ECOSYSTEM_STATS_MODULE.label,
    law: ECOSYSTEM_STATS_MODULE.law,
  };
}
