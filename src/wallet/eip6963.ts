/**
 * Multi-injected wallet discovery (browser extensions).
 * Falls back to window.ethereum when no announce (old injectors).
 */
import {
  getInjectedProvider,
  type Eip1193Provider,
} from "./eip1193";

export type DiscoveredWallet = {
  rdns: string;
  name: string;
  icon?: string;
  provider: Eip1193Provider;
};

type AnnounceDetail = {
  info: { uuid: string; name: string; icon: string; rdns: string };
  provider: Eip1193Provider;
};

export function discoverEip6963Wallets(timeoutMs = 400): Promise<DiscoveredWallet[]> {
  if (typeof window === "undefined") return Promise.resolve([]);

  return new Promise((resolve) => {
    const byRdns = new Map<string, DiscoveredWallet>();

    const onAnnounce = (event: Event) => {
      const detail = (event as CustomEvent<AnnounceDetail>).detail;
      if (!detail?.provider || !detail.info?.rdns) return;
      byRdns.set(detail.info.rdns, {
        rdns: detail.info.rdns,
        name: detail.info.name || detail.info.rdns,
        icon: detail.info.icon,
        provider: detail.provider,
      });
    };

    window.addEventListener(
      "eip6963:announceProvider",
      onAnnounce as EventListener,
    );
    window.dispatchEvent(new Event("eip6963:requestProvider"));

    window.setTimeout(() => {
      window.removeEventListener(
        "eip6963:announceProvider",
        onAnnounce as EventListener,
      );
      if (byRdns.size === 0) {
        const fallback = getInjectedProvider();
        if (fallback) {
          resolve([
            {
              rdns: "legacy.injected",
              name: "Browser wallet",
              provider: fallback,
            },
          ]);
          return;
        }
      }
      resolve([...byRdns.values()]);
    }, timeoutMs);
  });
}
