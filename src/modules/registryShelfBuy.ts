/**
 * Buy / CEX / fiat shelf rows — extracted so registryShelf stays under LOC warn.
 */
import { makeOnrampNode } from "../OnrampNode";
import { makeCoastNode } from "../CoastNode";
import { makeKrakenNode } from "../KrakenNode";
import { makeLibertyNode } from "../LibertyNode";
import { COAST_MODULE } from "./coast";
import { KRAKEN_MODULE } from "./kraken";
import { LIBERTY_MODULE } from "./liberty";
import type { ModuleDef } from "./registryTypes";

export const MODULE_REGISTRY_BUY: ModuleDef[] = [
  {
    id: "onramp-coinbase",
    kind: "onramp",
    label: "Coinbase",
    locked: false,
    canSign: false,
    group: "buy",
    subgroup: "cex",
    notes: "CEX class · fiat → ETH → Omni → Pulse · fee pack manual",
    make: (p) => makeOnrampNode(p),
  },
  {
    id: LIBERTY_MODULE.id,
    kind: "liberty",
    label: LIBERTY_MODULE.label,
    locked: false,
    canSign: false,
    group: "bridge",
    subgroup: "bridge",
    notes: "live V3 quote API · fee pack · open site",
    make: (p) => makeLibertyNode(p),
  },
  {
    id: COAST_MODULE.id,
    kind: "coast",
    label: COAST_MODULE.label,
    locked: false,
    canSign: false,
    group: "buy",
    subgroup: "fiat",
    notes: "Pulse-native · US bank Buy · ~1% · no ETH hop",
    make: (p) => makeCoastNode(p),
  },
  {
    id: KRAKEN_MODULE.id,
    kind: "kraken",
    label: KRAKEN_MODULE.label,
    locked: false,
    canSign: false,
    group: "buy",
    subgroup: "cex",
    notes: "CEX · ETH RPC → Omni → Pulse · guessed fees",
    make: (p) => makeKrakenNode(p),
  },
];
