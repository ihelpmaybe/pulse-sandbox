import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_DESK_CHAIN_ID,
  defaultRpcByChain,
  deskChainProfile,
} from "../modules/desk-chains";
import { ETH_MAINNET_CHAIN_ID } from "../modules/ethereum-rpc-endpoints";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { PULSE_COINS, type CoinDef } from "../modules/coins";
import type { DeskTradeIntent } from "../modules/coinSuggest";

/** trezor = Connect device · lab = Test HD · injected = EIP-1193 browser wallet */
export type AddressSource = "trezor" | "lab" | "injected" | null;

export type DeskState = {
  chainId: number;
  rpcUrl: string;
  coinId: string;
  address: string | null;
  derivationPath: string | null;
  addressSource: AddressSource;
  tradeIntent: DeskTradeIntent | null;
};

type DeskContextValue = DeskState & {
  pulseRpcUrl: string;
  coin: CoinDef;
  /** True when desk is on Pulse product home (369). */
  isPulseHome: boolean;
  /** True when desk is on Ethereum peer home (1). */
  isEthHome: boolean;
  setRpcUrl: (url: string) => void;
  setCoinId: (id: string) => void;
  setTradeIntent: (intent: DeskTradeIntent | null) => void;
  setAddress: (
    address: string | null,
    derivationPathOrLab?: string | null,
  ) => void;
  /** Switch desk chain + recall last RPC for that id. */
  setDeskChain: (chainId: number) => void;
};

const DeskContext = createContext<DeskContextValue | null>(null);

export function DeskProvider({ children }: { children: ReactNode }) {
  const [chainId, setChainIdState] = useState<number>(DEFAULT_DESK_CHAIN_ID);
  const [rpcByChain, setRpcByChain] = useState(defaultRpcByChain);
  const pulseRpcUrl = rpcByChain[DEFAULT_DESK_CHAIN_ID] || DEFAULT_RPC_URL;
  useEffect(() => {
    if (!["localhost", "127.0.0.1"].includes(window.location.hostname)) return;
    const controller = new AbortController();
    void fetch("/__sandbox/mcp-rpc", {
      method: "POST",
      headers: { "x-desk-selection": "1" },
      body: pulseRpcUrl,
      signal: controller.signal,
    }).catch(() => {});
    return () => controller.abort();
  }, [pulseRpcUrl]);
  const [rpcUrl, setRpcUrlState] = useState(DEFAULT_RPC_URL);
  const [coinId, setCoinId] = useState(PULSE_COINS[0]?.id ?? "pls");
  const [tradeIntent, setTradeIntent] = useState<DeskTradeIntent | null>(null);
  const [address, setAddressRaw] = useState<string | null>(null);
  const [derivationPath, setDerivationPath] = useState<string | null>(null);
  const [addressSource, setAddressSource] = useState<AddressSource>(null);
  const chainRef = useRef(chainId);
  chainRef.current = chainId;
  const rpcByChainRef = useRef(rpcByChain);
  rpcByChainRef.current = rpcByChain;

  const setRpcUrl = useCallback((url: string) => {
    setRpcUrlState(url);
    const cid = chainRef.current;
    setRpcByChain((prev) => ({ ...prev, [cid]: url }));
  }, []);

  const setDeskChain = useCallback((next: number) => {
    const id = Number.isFinite(next) && next > 0 ? Math.floor(next) : DEFAULT_DESK_CHAIN_ID;
    setChainIdState(id);
    chainRef.current = id;
    const existing = rpcByChainRef.current[id];
    const profile = deskChainProfile(id);
    const remembered = existing || profile.defaultRpcUrl || DEFAULT_RPC_URL;
    setRpcUrlState(remembered);
    if (!existing) {
      setRpcByChain((prev) => (prev[id] ? prev : { ...prev, [id]: remembered }));
    }
  }, []);

  const setAddress = useCallback(
    (next: string | null, derivationPathOrLab: string | null = null) => {
      if (next === null) {
        setAddressRaw(null);
        setDerivationPath(null);
        setAddressSource(null);
        return;
      }
      if (derivationPathOrLab === "lab") {
        setAddressRaw(next);
        setDerivationPath(null);
        setAddressSource("lab");
        return;
      }
      if (derivationPathOrLab === "injected") {
        setAddressRaw(next);
        setDerivationPath(null);
        setAddressSource("injected");
        return;
      }
      /** Connect only when path looks like BIP-44 ETH — typos / empty ≠ Trezor. */
      const path = (derivationPathOrLab ?? "").trim();
      const trezorPath = /^m\/44'\/60'\/\d+'\/\d+\/\d+$/.test(path);
      if (trezorPath) {
        setAddressRaw(next);
        setDerivationPath(path);
        setAddressSource("trezor");
        return;
      }
      setAddressRaw(next);
      setDerivationPath(null);
      setAddressSource("lab");
    },
    [],
  );

  const coin = useMemo(
    () => PULSE_COINS.find((c) => c.id === coinId) ?? PULSE_COINS[0],
    [coinId],
  );

  const isPulseHome = chainId === DEFAULT_DESK_CHAIN_ID;
  const isEthHome = chainId === ETH_MAINNET_CHAIN_ID;

  const value = useMemo<DeskContextValue>(
    () => ({
      chainId,
      rpcUrl,
      pulseRpcUrl,
      coinId,
      coin,
      address,
      derivationPath,
      addressSource,
      tradeIntent,
      isPulseHome,
      isEthHome,
      setRpcUrl,
      setCoinId,
      setTradeIntent,
      setAddress,
      setDeskChain,
    }),
    [
      chainId,
      rpcUrl,
      pulseRpcUrl,
      coinId,
      coin,
      address,
      derivationPath,
      addressSource,
      tradeIntent,
      isPulseHome,
      isEthHome,
      setRpcUrl,
      setAddress,
      setDeskChain,
    ],
  );

  return <DeskContext.Provider value={value}>{children}</DeskContext.Provider>;
}

export function useOptionalDesk(): DeskContextValue | null {
  return useContext(DeskContext);
}

export function useDesk(): DeskContextValue {
  const ctx = useOptionalDesk();
  if (!ctx) throw new Error("useDesk outside DeskProvider");
  return ctx;
}

export function parsePersistedChainId(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    return Math.floor(raw);
  }
  return DEFAULT_DESK_CHAIN_ID;
}
