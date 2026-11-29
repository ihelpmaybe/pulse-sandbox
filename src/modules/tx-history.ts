/** Transaction history map module — Blockscout reads + personal desk notes. */

export const TX_HISTORY_ID = "tx-history" as const;

export const TX_HISTORY_MODULE = {
  id: TX_HISTORY_ID,
  type: "tx-history" as const,
  label: "History",
  law: "scan txs · personal desk notes (not on-chain) · Pulse",
} as const;

export type TxHistoryNodeData = {
  label: string;
  law: string;
  /** Override address; empty = Trezor-from / desk signer */
  address: string;
};

export function defaultTxHistoryNodeData(): TxHistoryNodeData {
  return {
    label: TX_HISTORY_MODULE.label,
    law: TX_HISTORY_MODULE.law,
    address: "",
  };
}
