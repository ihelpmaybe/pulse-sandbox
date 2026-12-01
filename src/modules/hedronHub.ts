/**
 * Hedron lane · honest product doors (watch board Live · mint HQ deep-link).
 * Merge `HEDRON_HSI_HUB_TILE` into ihelpmaybe `hubTiles.ts` workTiles when hub source is open.
 */
export const HEDRON_HUB = {
  watchLive: "https://ihelpmaybe.github.io/HSI-watch/",
  mintHq: "https://hedron.pro",
  watchGithub: "https://github.com/ihelpmaybe/HSI-watch",
} as const;

export const HEDRON_HSI_HUB_TILE = {
  id: "hsi-watch",
  name: "HSI Watch",
  desc: "Watch owned HSIs and loan auctions on Pulse and Ethereum — read-only before you mint or sign.",
  href: HEDRON_HUB.watchLive,
  icon: "/hub-icons/hex-watch.svg",
  links: [
    { kind: "live" as const, label: "Live", href: HEDRON_HUB.watchLive },
    { kind: "live" as const, label: "Mint", href: HEDRON_HUB.mintHq },
    { kind: "github" as const, label: "GitHub", href: HEDRON_HUB.watchGithub },
  ],
} as const;