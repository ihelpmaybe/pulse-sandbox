import type { EcoGroup, EcosystemItem } from "./ecosystemCatalogTypes";

type PlstartGroup = Extract<EcoGroup, "tool" | "dex" | "bridge">;

const DEFAULT_FEE_NOTE: Record<PlstartGroup, string> = {
  tool: "On-chain face from the public directory. Fees not checked.",
  dex: "DEX face from the public directory. Fees not checked.",
  bridge: "Bridge face from the public directory. Fees not checked.",
};

const DEFAULT_KILL_IF =
  "Unreviewed directory row. Do not treat the fee as known.";

type PlstartSpec = {
  id: string;
  label: string;
  group: PlstartGroup;
  url: string;
  feeNote?: string;
  killIf?: string;
};

/** Build an unverified public-directory row with consistent atlas defaults. */
export function plstartItem(spec: PlstartSpec): EcosystemItem {
  return {
    id: spec.id,
    label: spec.label,
    group: spec.group,
    url: spec.url,
    feeNote: spec.feeNote ?? DEFAULT_FEE_NOTE[spec.group],
    status: "unverified",
    inApp: "link",
    wired: "atlas",
    killIf: spec.killIf ?? DEFAULT_KILL_IF,
  };
}
