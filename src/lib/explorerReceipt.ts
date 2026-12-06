import { rpcCall } from "./rpcCall";

function quantity(value: unknown): string | null {
  return typeof value === "string" && /^0x(?:0|[1-9a-f][0-9a-f]*)$/i.test(value)
    ? BigInt(value).toLocaleString()
    : null;
}

export async function readExplorerReceipt(rpcUrl: string, hash: string): Promise<string> {
  const response = await rpcCall<Record<string, unknown> | null>(
    rpcUrl, "eth_getTransactionReceipt", [hash],
  );
  if (!response.ok) return `Receipt read failed: ${response.error}`;
  const receipt = response.result;
  if (receipt === null) return "Receipt unavailable on this RPC.";
  if (typeof receipt.transactionHash !== "string" ||
      receipt.transactionHash.toLowerCase() !== hash.toLowerCase()) {
    return "RPC returned a receipt without a matching transaction hash.";
  }
  const status = receipt.status === "0x1" ? "Succeeded"
    : receipt.status === "0x0" ? "Reverted" : "Unknown status";
  const block = quantity(receipt.blockNumber);
  const gas = quantity(receipt.gasUsed);
  return [
    status,
    block === null ? "block unknown" : `block ${block}`,
    gas === null ? "gas unknown" : `${gas} gas used`,
    Array.isArray(receipt.logs) ? `logs: ${receipt.logs.length}` : "log count unknown",
  ].join(" · ");
}
