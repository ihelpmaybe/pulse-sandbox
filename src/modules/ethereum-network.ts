/** Ethereum network desk module — first-class EVM peer home (also CEX→Omni→Pulse). */

import {
  DEFAULT_ETH_RPC_URL,
  ETH_MAINNET_CHAIN_ID,
  ETH_RPC_ENDPOINTS,
} from "./ethereum-rpc-endpoints";

export const ETH_NETWORK_ID = "network-ethereum" as const;

export const ETH_NETWORK_MODULE = {
  id: ETH_NETWORK_ID,
  label: "Ethereum",
  law: "Ethereum peer home · same desk stack as Pulse · CEX land + Omni ETH side",
  chainId: ETH_MAINNET_CHAIN_ID,
  currency: "ETH",
  explorer: "https://etherscan.io",
  defaultRpcUrl: DEFAULT_ETH_RPC_URL,
} as const;

export const ETH_NETWORK_HTTP_RPCS = ETH_RPC_ENDPOINTS.filter(
  (e) => e.kind === "http",
);

export type EthNetworkNodeData = {
  label: string;
  law: string;
  chainId: number;
  currency: string;
  explorer: string;
  selectedUrl: string;
  /** One-line cue after Coinbase path stamp — clear on Arm. */
  armCue?: string | null;
};

export function defaultEthNetworkNodeData(): EthNetworkNodeData {
  return {
    label: ETH_NETWORK_MODULE.label,
    law: ETH_NETWORK_MODULE.law,
    chainId: ETH_NETWORK_MODULE.chainId,
    currency: ETH_NETWORK_MODULE.currency,
    explorer: ETH_NETWORK_MODULE.explorer,
    selectedUrl: ETH_NETWORK_MODULE.defaultRpcUrl,
    armCue: null,
  };
}
