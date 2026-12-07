import { toEventSelector } from "viem";
import { rpcCall } from "./rpcCall";

const eventLabels = new Map<string, string>([
  [toEventSelector("Transfer(address,address,uint256)"), "Transfer"],
  [toEventSelector("Swap(address,uint256,uint256,uint256,uint256,address)"), "V2 Swap"],
  [toEventSelector("Mint(address,uint256,uint256)"), "V2 LP Mint"],
  [toEventSelector("Burn(address,uint256,uint256,address)"), "V2 LP Burn"],
]);

function logSummary(logs: unknown): string {
  if (!Array.isArray(logs)) return "log count unknown";
  const counts = new Map<string, number>();
  for (const log of logs) {
    const topic = Array.isArray(log?.topics) ? log.topics[0] : null;
    const label = (typeof topic === "string" && eventLabels.get(topic.toLowerCase())) || "other";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const breakdown = Array.from(counts, ([label, count]) => `${label} ×${count}`).join(", ");
  return breakdown ? `logs: ${logs.length} (by signature: ${breakdown})` : "logs: 0";
}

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
    logSummary(receipt.logs),
  ].join(" · ");
}
