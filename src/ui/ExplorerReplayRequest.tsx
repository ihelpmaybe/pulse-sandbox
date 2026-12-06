export function ExplorerReplayRequest({ chainId, hash }: { chainId: number; hash: string }) {
  if (!Number.isSafeInteger(chainId) || chainId <= 0 || !/^0x[0-9a-f]{64}$/i.test(hash)) {
    return null;
  }

  const request = { version: 1, kind: "transaction-replay", chainId, transactionHash: hash };
  return (
    <a
      className="nodrag"
      href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(request, null, 2))}`}
      download={`replay-${chainId}-${hash}.json`}
      title="Download the transaction reference for later simulation"
    >
      Export replay request
    </a>
  );
}
