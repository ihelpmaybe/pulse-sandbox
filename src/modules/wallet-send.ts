/** Wallet→wallet send hop — sits between two Trezor hop nodes on the map. */

export const WALLET_SEND_ID = "wallet-send" as const;

export const WALLET_SEND_MODULE = {
  id: WALLET_SEND_ID,
  type: "wallet-send" as const,
  label: "Send",
  law: "Trezor → Receive · clear-sign PLS / ERC-20 · vault/contract Receive needs context note (deposit clear-sign) · Pulse home",
} as const;

export type WalletSendNodeData = {
  label: string;
  law: string;
  tokenId: string;
  amount: string;
};

export function defaultWalletSendNodeData(): WalletSendNodeData {
  return {
    label: WALLET_SEND_MODULE.label,
    law: WALLET_SEND_MODULE.law,
    tokenId: "pls",
    amount: "",
  };
}
