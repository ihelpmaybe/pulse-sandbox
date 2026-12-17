import type { EcosystemItem } from "./ecosystemCatalogTypes";
import { plstartItem } from "./ecosystemCatalogPlstartItem";

/** Unverified directory tool rows — core utilities and RPC/data tools. */
export const PLSTART_A_CORE_TOOLS: EcosystemItem[] = [
  plstartItem({
    id: "plstart-pump-tires",
    label: "Pump.tires",
    group: "tool",
    url: "https://pump.tires/",
  }),
  plstartItem({
    id: "plstart-swarmpulse-xyz",
    label: "SWARM",
    group: "tool",
    url: "https://www.swarmpulse.xyz/",
  }),
  plstartItem({
    id: "plstart-lite-projectpi-xyz",
    label: "Pi Pools · Pi Lite",
    group: "tool",
    url: "https://lite.projectpi.xyz/",
  }),
  plstartItem({
    id: "plstart-dailybond-net",
    label: "The Daily Bond",
    group: "tool",
    url: "https://dailybond.net/",
  }),
  plstartItem({
    id: "plstart-pcoin-win",
    label: "pCOIN",
    group: "tool",
    url: "https://www.pcoin.win/",
  }),
  plstartItem({
    id: "plstart-corex-tools",
    label: "CoreX — PulseChain, connected.",
    group: "tool",
    url: "https://corex.tools/",
  }),
  plstartItem({
    id: "plstart-blockferret-win",
    label: "BlockFerret",
    group: "tool",
    url: "https://blockferret.win/",
  }),
  plstartItem({
    id: "plstart-dexdenom-com",
    label: "DexDenom",
    group: "tool",
    url: "https://dexdenom.com/",
  }),
  plstartItem({
    id: "plstart-sovereignblocks-io",
    label: "Sovereignblocks.io",
    group: "tool",
    url: "https://sovereignblocks.io/",
  }),
  plstartItem({
    id: "plstart-blunt-cash",
    label: "Blunt.cash",
    group: "tool",
    url: "https://blunt.cash/",
  }),
  plstartItem({
    id: "plstart-hairylabs-io",
    label: "HAIRYLABS (private RPC)",
    group: "tool",
    url: "https://hairylabs.io/labs/bytes",
  }),
];

/** Unverified directory tool rows — liquid staking, printers, and vaults. */
export const PLSTART_A_DEFI_TOOLS: EcosystemItem[] = [
  plstartItem({
    id: "plstart-pipools-xyz",
    label: "Project Pi (stPLS)",
    group: "tool",
    url: "https://www.pipools.xyz/liquid-staking/",
  }),
  plstartItem({
    id: "plstart-vx-plusx-app",
    label: "ValidatorX (uPLS)",
    group: "tool",
    url: "https://vx.plusx.app/",
  }),
  plstartItem({
    id: "plstart-pulsemachinery-xyz",
    label: "PulseMachinery",
    group: "tool",
    url: "https://pulsemachinery.xyz/",
  }),
  plstartItem({
    id: "plstart-xtime-app-netlify-app",
    label: "xTIME Dapp",
    group: "tool",
    url: "https://xtime-app.netlify.app/",
  }),
  plstartItem({
    id: "plstart-degenprotocol-io",
    label: "Degen Protocol",
    group: "tool",
    url: "https://degenprotocol.io/",
  }),
  plstartItem({
    id: "plstart-basic-defi-netlify-app",
    label: "BasicDefi",
    group: "tool",
    url: "https://basic-defi.netlify.app/",
  }),
  plstartItem({
    id: "plstart-nexionpulse-com",
    label: "Nexion",
    group: "tool",
    url: "https://nexionpulse.com/",
  }),
  plstartItem({
    id: "plstart-zeroknowledgeprinter-com",
    label: "Zero Knowledge Printer",
    group: "tool",
    url: "https://zeroknowledgeprinter.com/",
  }),
  plstartItem({
    id: "plstart-dextop-pro",
    label: "Dextop.pro",
    group: "tool",
    url: "https://dextop.pro/",
  }),
  plstartItem({
    id: "plstart-multiverse-trudefi-io",
    label: "TruDefi T2X",
    group: "tool",
    url: "https://multiverse.trudefi.io/domain/369/lobby",
  }),
  plstartItem({
    id: "plstart-opuseco-com",
    label: "Opuseco.com",
    group: "tool",
    url: "https://opuseco.com/",
  }),
  plstartItem({
    id: "plstart-tknhvn-com",
    label: "TokenHaven (CVRE)",
    group: "tool",
    url: "https://www.tknhvn.com/",
  }),
  plstartItem({
    id: "plstart-app-liquidliberty-io",
    label: "Liquid Liberty Vault",
    group: "tool",
    url: "https://app.liquidliberty.io/",
    feeNote:
      "PulseStart directory · unverified · ≠ shelf lend-liquidloans (liquidloans.io)",
    killIf:
      "Directory link only — not the live Liquid Loans desk module. Do not treat the fee as known.",
  }),
];
