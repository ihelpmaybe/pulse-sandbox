/**
 * Project tip-jar fallback when hosted donate.json is unreachable / bad sig.
 * Keep in sync with memory/crypto/donation-addresses.json → project-tip-jar.
 */
export const FOOTER_DONATION = {
  label: "Tip jar (PLS / PulseChain)",
  address: "0x64fB4919D9336a059cbD5F4428E319d0F232F64d",
} as const;
