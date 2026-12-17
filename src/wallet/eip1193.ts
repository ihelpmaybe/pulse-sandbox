/**
 * Browser EIP-1193 attach — MetaMask, Rabby, Frame, Brave, Ledger Live inject, etc.
 * Desk reads still use polite RPC; broadcast goes through the wallet’s own provider.
 */
import { deskChainProfile } from "../modules/desk-chains";

export type Eip1193Provider = {
  request: (args: {
    method: string;
    params?: unknown[] | object;
  }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (
    event: string,
    handler: (...args: unknown[]) => void,
  ) => void;
};

declare global {
  interface Window {
    ethereum?: Eip1193Provider & {
      providers?: Eip1193Provider[];
      isMetaMask?: boolean;
      isRabby?: boolean;
    };
  }
}

/** Last EIP-6963 / manual pick — so broadcast uses the same injector as connect. */
let preferredInjected: Eip1193Provider | null = null;

export function setPreferredInjectedProvider(
  provider: Eip1193Provider | null,
): void {
  preferredInjected = provider;
}

export function getInjectedProvider(): Eip1193Provider | null {
  if (preferredInjected) return preferredInjected;
  if (typeof window === "undefined") return null;
  const eth = window.ethereum;
  if (!eth) return null;
  const multi = eth.providers;
  if (Array.isArray(multi) && multi.length > 0) {
    const preferred =
      multi.find((p) => (p as { isRabby?: boolean }).isRabby) ||
      multi.find((p) => (p as { isMetaMask?: boolean }).isMetaMask) ||
      multi[0];
    return preferred ?? eth;
  }
  return eth;
}

export function injectedProviderHint(): string {
  if (!getInjectedProvider()) {
    return "Install MetaMask / Rabby / Frame (or any EIP-1193 wallet)";
  }
  return "Browser wallet · signs in extension / device popup";
}

function toHexChainId(chainId: number): `0x${string}` {
  if (!Number.isSafeInteger(chainId) || chainId <= 0) {
    throw new Error(`Invalid chainId: ${String(chainId)}`);
  }
  return `0x${chainId.toString(16)}`;
}

function readProviderErrorCode(e: unknown): number {
  if (!e || typeof e !== "object") return NaN;
  const bag = e as {
    code?: unknown;
    data?: { originalError?: { code?: unknown } };
    cause?: { code?: unknown };
  };
  const nested = bag.data?.originalError?.code ?? bag.cause?.code;
  if (nested !== undefined && nested !== null) {
    const n = Number(nested);
    if (Number.isFinite(n)) return n;
  }
  if (bag.code !== undefined && bag.code !== null) {
    const n = Number(bag.code);
    if (Number.isFinite(n)) return n;
  }
  return NaN;
}

function isUserRejection(e: unknown, code: number): boolean {
  if (code === 4001) return true;
  const msg =
    e instanceof Error
      ? e.message
      : e && typeof e === "object" && "message" in e
        ? String((e as { message?: unknown }).message ?? "")
        : typeof e === "string"
          ? e
          : "";
  return /reject|denied|cancel|dismiss|user refused/i.test(msg);
}

function httpRpcOrFallback(rpcUrl: string, fallback: string): string {
  const trimmed = rpcUrl.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : fallback;
}

/** Pulse home — used when wallet needs wallet_addEthereumChain. */
export const PULSE_WALLET_ADD = {
  chainId: "0x171",
  chainName: "PulseChain",
  nativeCurrency: { name: "Pulse", symbol: "PLS", decimals: 18 },
  rpcUrls: ["https://rpc.pulsechain.com"],
  blockExplorerUrls: ["https://scan.pulsechain.com"],
} as const;

export const ANVIL_WALLET_ADD = {
  chainId: "0x171",
  chainName: "Pulse Sandbox Anvil",
  nativeCurrency: { name: "Pulse", symbol: "PLS", decimals: 18 },
  rpcUrls: ["http://127.0.0.1:8545"],
  blockExplorerUrls: ["https://scan.pulsechain.com"],
} as const;

export async function requestInjectedAccounts(
  provider: Eip1193Provider | null = getInjectedProvider(),
): Promise<string[]> {
  if (!provider) {
    throw new Error("No browser wallet — install MetaMask / Rabby / Frame");
  }
  const raw = await provider.request({ method: "eth_requestAccounts" });
  if (!Array.isArray(raw)) return [];
  return raw.filter((a): a is string => typeof a === "string");
}

export async function ensureInjectedChain(
  chainId: number,
  rpcUrl: string,
  provider: Eip1193Provider | null = getInjectedProvider(),
): Promise<void> {
  if (!provider) {
    throw new Error("No browser wallet — install MetaMask / Rabby / Frame");
  }
  const hexId = toHexChainId(chainId);
  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: hexId }],
    });
    return;
  } catch (e) {
    const code = readProviderErrorCode(e);
    if (isUserRejection(e, code)) throw e;
    if (code !== 4902 && code !== -32603) throw e;
  }

  const local =
    /127\.0\.0\.1|localhost/i.test(rpcUrl) || rpcUrl.includes(":8545");
  if (chainId === 369) {
    await provider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          ...(local ? ANVIL_WALLET_ADD : PULSE_WALLET_ADD),
          chainId: hexId,
          rpcUrls: [
            httpRpcOrFallback(
              rpcUrl,
              local ? "http://127.0.0.1:8545" : PULSE_WALLET_ADD.rpcUrls[0]!,
            ),
          ],
        },
      ],
    });
    return;
  }

  /* Any other EVM — use desk-chains profile (Ethereum peer home + catalog). */
  const profile = deskChainProfile(chainId);
  await provider.request({
    method: "wallet_addEthereumChain",
    params: [
      {
        chainId: hexId,
        chainName: profile.label || `Chain ${chainId}`,
        nativeCurrency: {
          name: profile.currency || "ETH",
          symbol: profile.currency || "ETH",
          decimals: 18,
        },
        rpcUrls: [
          httpRpcOrFallback(
            rpcUrl,
            profile.defaultRpcUrl || "https://ethereum-rpc.publicnode.com",
          ),
        ],
        ...(profile.explorer ? { blockExplorerUrls: [profile.explorer] } : {}),
      },
    ],
  });
}
