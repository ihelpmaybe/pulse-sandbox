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
import { ENTRY_DOOR_MODULE, defaultOnrampNodeData, buildOnrampFeeHop } from "./onramp";
import type { ShelfModuleRow } from "./registryTypes";

export const MODULE_REGISTRY_BUY: ShelfModuleRow[] = [
  {
    id: ENTRY_DOOR_MODULE.id,
    kind: ENTRY_DOOR_MODULE.type,
    label: ENTRY_DOOR_MODULE.label,
    locked: false,
    canSign: false,
    group: "buy",
    subgroup: "cex",
    notes: "Coinbase entry door · plan fees manually and open the exchange",
    make: (position) => {
      const data = defaultOnrampNodeData();
      return {
        id: ENTRY_DOOR_MODULE.id,
        type: ENTRY_DOOR_MODULE.type,
        position,
        data: {
          ...data,
          label: ENTRY_DOOR_MODULE.label,
          law: ENTRY_DOOR_MODULE.law,
          feeHop: buildOnrampFeeHop(data.venueLabel, undefined, "hop-entry-door-shared"),
        },
      };
    },
  },
  {
    id: "onramp-coinbase",
    kind: "onramp",
    label: "Coinbase",
    locked: false,
    canSign: false,
    group: "buy",
    subgroup: "cex",
    notes: "Exchange door · buy or sell on Coinbase · fees entered manually",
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
    notes: "Request a USDC bridge quote on the desk · complete the transfer on Liberty Swap",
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
    notes: "Bank transfer door · review availability and fees on Coast",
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
    notes: "Exchange door · buy or sell on Kraken · ETH/USD ticker and manual fees for planning",
    make: (p) => makeKrakenNode(p),
  },
];
