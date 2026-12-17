import type { EcosystemItem } from "./ecosystemCatalogTypes";
import { plstartItem } from "./ecosystemCatalogPlstartItem";

/** Unverified directory rows — HEX tools, LP farms, vaults, and marketplaces. */
export const PLSTART_B_HEX_FARMS: EcosystemItem[] = [
  plstartItem({
    id: "plstart-hexity-jolt-build",
    label: "Hexity",
    group: "tool",
    url: "https://hexity.jolt.build/",
  }),
  plstartItem({
    id: "plstart-shard-work",
    label: "Shard",
    group: "tool",
    url: "https://shard.work/pulsechain",
  }),
  plstartItem({
    id: "plstart-myhex-app",
    label: "Myhex.app",
    group: "tool",
    url: "https://myhex.app/",
  }),
  plstartItem({
    id: "plstart-hexcavator-app",
    label: "Hexcavator",
    group: "tool",
    url: "https://www.hexcavator.app/",
  }),
  plstartItem({
    id: "plstart-hexfire-io",
    label: "Hexfire.io",
    group: "tool",
    url: "https://www.hexfire.io/",
  }),
  plstartItem({
    id: "plstart-omegadao-finance",
    label: "Omega DAO",
    group: "tool",
    url: "https://omegadao.finance/",
  }),
  plstartItem({
    id: "plstart-0xstakehouse-io",
    label: "0xStakehouse",
    group: "tool",
    url: "https://0xstakehouse.io/",
  }),
  plstartItem({
    id: "plstart-hexcombinator-com",
    label: "Hex Combinator",
    group: "tool",
    url: "https://hexcombinator.com/",
  }),
  plstartItem({
    id: "plstart-app-hexpool-party",
    label: "App.hexpool.party",
    group: "tool",
    url: "https://app.hexpool.party/",
  }),
  plstartItem({
    id: "plstart-hedron-today",
    label: "Hedron.today",
    group: "tool",
    url: "https://hedron.today/",
  }),
  plstartItem({
    id: "plstart-hexofthedragon-xyz",
    label: "$DRAGON",
    group: "tool",
    url: "https://hexofthedragon.xyz/",
  }),
  plstartItem({
    id: "plstart-emit-farm",
    label: "$EMIT Farm",
    group: "dex",
    url: "https://emit.farm/",
  }),
  plstartItem({
    id: "plstart-app-2phux-io",
    label: "$2PHUX Farms",
    group: "dex",
    url: "https://app.2phux.io/",
    feeNote:
      "PulseStart directory · unverified · farm site · ≠ shelf phux-vault (Balancer PHUX)",
    killIf:
      "Directory link only — not the live PHUX Vault desk module. Do not treat the fee as known.",
  }),
  plstartItem({
    id: "plstart-trufarms-io",
    label: "TruFarms.io",
    group: "dex",
    url: "https://trufarms.io/farms",
  }),
  plstartItem({
    id: "plstart-rhinofi-win",
    label: "Rhino LP farms",
    group: "dex",
    url: "https://www.rhinofi.win/dapp",
  }),
  plstartItem({
    id: "plstart-0xtide-com",
    label: "$TIDE Pools",
    group: "dex",
    url: "https://0xtide.com/pools",
  }),
  plstartItem({
    id: "plstart-ethosfarming-com",
    label: "Ethos Farms",
    group: "dex",
    url: "https://ethosfarming.com/",
  }),
  plstartItem({
    id: "plstart-pulsechain-thegrayscurrency-com",
    label: "UFO LP farms",
    group: "dex",
    url: "https://pulsechain.thegrayscurrency.com/ufo-reward",
  }),
  plstartItem({
    id: "plstart-vox-finance",
    label: "Vox.finance",
    group: "dex",
    url: "https://vox.finance/",
  }),
  plstartItem({
    id: "plstart-kilobyte-farm",
    label: "Kilobyte.farm",
    group: "dex",
    url: "https://kilobyte.farm/",
  }),
  plstartItem({
    id: "plstart-pulseium-com",
    label: "Pulseium Farms",
    group: "dex",
    url: "https://pulseium.com/farms",
  }),
  plstartItem({
    id: "plstart-x-usd-net",
    label: "$XUSD Vaults",
    group: "dex",
    url: "https://www.x-usd.net/Vault",
  }),
  plstartItem({
    id: "plstart-pulsemarket-app",
    label: "PulseMarket",
    group: "tool",
    url: "https://pulsemarket.app/",
  }),
  plstartItem({
    id: "plstart-pulsepepes-fun",
    label: "Pulse Pepes",
    group: "tool",
    url: "https://pulsepepes.fun/",
  }),
  plstartItem({
    id: "plstart-hellboxcomix-com",
    label: "Hellbox Comix",
    group: "tool",
    url: "https://hellboxcomix.com/",
  }),
  plstartItem({
    id: "plstart-pstonks-xyz",
    label: "Pstonks.xyz",
    group: "tool",
    url: "https://pstonks.xyz/",
  }),
  plstartItem({
    id: "plstart-pulsechain-gg",
    label: "Pulsechain.gg",
    group: "tool",
    url: "https://pulsechain.gg/",
  }),
  plstartItem({
    id: "plstart-pulpmarket-app",
    label: "Pulp Marketplace",
    group: "tool",
    url: "https://pulpmarket.app/",
  }),
  plstartItem({
    id: "plstart-thestakerclass-com",
    label: "TheStakerClass",
    group: "tool",
    url: "https://thestakerclass.com/market",
  }),
  plstartItem({
    id: "plstart-404-monster",
    label: "404.monster",
    group: "tool",
    url: "https://www.404.monster/",
  }),
];
