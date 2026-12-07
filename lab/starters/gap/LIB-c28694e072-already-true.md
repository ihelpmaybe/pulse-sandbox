PulseX farm and pool reads already call readPairCalls in src/chain/pairReads.ts, which batches fields with Multicall3 aggregate3 through rpcCall and falls back to direct reads.
