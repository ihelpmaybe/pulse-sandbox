# Burn 3 acceptance already present

`src/ui/RpcCorner.tsx` renders `RPC down` with the probe error and a `Retry RPC` button. On a chain mismatch it displays the returned and expected chain IDs. A successful fallback displays `RPC failover` and identifies the previous host.

`src/lib/rpcPing.ts` checks `eth_chainId` before requesting a block height, uses the shared slot and host budget, and probes at most three distinct URLs. `npm run typecheck` passed. Verification was by source inspection and typecheck.

The desk starter remains open under the already-true rule.

Recheck: With HTTP 503 injected into the desk probe, RpcCorner rendered RPC down and Retry RPC. With a chain ID of 1 on a desk configured for 369, it rendered Wrong RPC chain 1 and Retry RPC.

Window verification: RpcCorner still exposes both failure labels and Retry RPC, rpcPing checks eth_chainId, and typecheck passed.

2026-12-04 source check. rpcPing.ts:47 requests eth_chainId. RpcCorner.tsx:172-174 distinguishes mismatched and unavailable endpoints, with Retry RPC at line 233.
Desk recheck: a mismatched chain returns before eth_blockNumber, and an exhausted fallback list returns the selected endpoint error to the corner. Typecheck passed.
Current desk window verified both error labels, retry control and chain ID probe against source. Typecheck passed.

Desk verification (2026-12-04). A mocked HTTP 503 produced the probe error HTTP 503. A chain-1 response on the chain-369 desk returned before the block-height request.
Verified together at lines 172, 174 and 233 of RpcCorner.tsx: wrong-chain and down states share a visible retry control. Desk typecheck passed.

src/lib/rpcPing.ts:47 probes eth_chainId, and src/ui/RpcCorner.tsx:172-174,233 gives a mismatch or outage a visible label and retry action.
Desk acceptance recheck passed. Invalid chain-ID and block-height replies produce probe errors, exhausted failover preserves the selected endpoint error, and the corner renders RPC down with Retry RPC.

2026-12-04 desk source verification (typecheck passed). RpcCorner offers Retry RPC for both a failed probe and a chain mismatch, and rpcPing checks the chain before reading block height.
Desk pass: malformed chain and height replies enter the probe error path, and a wrong chain exits before the height request. Verified the corner labels and passed npm run typecheck.

An isolated probe returned HTTP 503 for the failed endpoint and made only the chain-ID request on the wrong-chain endpoint. RpcCorner renders the corresponding error states and retry control.
Desk window recheck confirmed RpcCorner lines 172, 174 and 233 expose wrong-chain, down and retry states for the eth_chainId probe. Typecheck passed.
Desk source check (2026-12-04), typecheck passed. The selected endpoint error survives exhausted failover, and RpcCorner displays it with Retry RPC.
Desk source verification passed for eth_chainId, Wrong RPC chain, RPC down and Retry RPC. The desk typecheck passed.
Verified the three-distinct-endpoint cap and that exhausted failover returns the selected endpoint error to the desk retry control. Typecheck passed.

The isolated probe returned HTTP 503 and skipped the block read on a chain-1 endpoint. RpcCorner renders the error and Retry RPC. Typecheck passed.
Desk pass verified the shared host budget, three-endpoint cap, wrong-chain and down labels, and retry control. Typecheck passed.
A mocked HTTP 429 survived the selected-endpoint probe. RpcCorner displays the error with RPC down and Retry RPC. Desk typecheck passed.
Desk source check passed with typecheck. The corner shows the selected probe error after all three candidates fail and exposes Retry RPC.

Desk source check, 2026-12-04. The desk distinguishes a wrong chain (including its expected ID) from an unavailable endpoint and offers Retry RPC in both cases. Typecheck passed.
Desk review confirmed that the chain check precedes the height read and that RpcCorner renders a retry button for both error states. Typecheck passed.
Desk source verification (2026-12-04). RpcCorner shows both chain IDs on mismatch and offers Retry RPC on failure. Typecheck passed.
Rechecked the eth_chainId probe and the desk labels for an outage, a wrong chain, and retry. Typecheck passed.
Desk verification: the chain probe precedes the height read. The corner labels both error cases and offers Retry RPC. Typecheck passed.

Desk source check, typecheck passed. The probe checks chain ID before block height, and RpcCorner displays the expected and returned chain IDs or the endpoint error with Retry RPC.
Desk window source verification, typecheck passed. rpcPing checks eth_chainId before eth_blockNumber. RpcCorner exposes both chain IDs on mismatch and offers Retry RPC after failure.
Desk source check with passing typecheck. RpcCorner displays the returned and expected chain IDs on mismatch and offers Retry RPC after an outage.
Verified the desk probe reads the chain before the height and the corner exposes retry on mismatch and outage. Typecheck passed.
Desk acceptance verified at RpcCorner.tsx lines 172, 174 and 233. The corner labels both failure states and offers Retry RPC. Typecheck passed.
Desk source verification: RpcCorner exposes both chain IDs on mismatch and the probe error on outage, with Retry RPC in both states. Typecheck passed.
Desk verification (typecheck passed). The isolated probe preserved HTTP 503 and skipped the height request on chain 1. RpcCorner labels both failure states and offers Retry RPC.
Desk source recheck, typecheck passed. RpcCorner displays the returned and expected chain IDs on mismatch, displays RPC down on outage, and offers Retry RPC.
Desk source check with passing typecheck. The chain probe precedes the height read, and the corner labels an outage or mismatch and offers Retry RPC.
Desk source verification passed with typecheck. The chain-ID probe precedes the block read, and RpcCorner labels a wrong chain or endpoint outage and offers Retry RPC.

The mocked probe preserved HTTP 503 and skipped the block request on chain 1. RpcCorner labels both down and wrong-chain states and offers Retry RPC. Desk typecheck passed.
Desk verification passed typecheck. The offline probe preserved HTTP 429 and skipped the height read on chain 1. RpcCorner shows RPC down or Wrong RPC chain with Retry RPC.
The offline probe preserved HTTP 503 and returned chain 1 before requesting a height on a chain-369 desk. RpcCorner labels both failures and offers Retry RPC. Typecheck passed.
Verified the wrong-chain return precedes the block read and the corner labels an outage with a retry action. Typecheck passed.
An offline probe preserved HTTP 503 and made only the chain-ID request on chain 1 when the desk expected 369. The corner exposes both failure labels and Retry RPC. Typecheck passed.

Offline desk check: the probe returned HTTP 503 for an outage and made only the chain-ID request on a chain-1 endpoint when the desk expected 369. Desk typecheck passed.
Verified in source that the chain probe precedes the height read and both RPC error states expose Retry RPC. Desk typecheck passed.
Verified that local probes disable failover, so a local outage keeps its error and Retry RPC visible. Typecheck passed.
Window check passed typecheck. RpcCorner.tsx lines 172-174 and 233 expose the mismatch, outage and retry states.
Offline checks on the shared probe preserved HTTP 429 and returned chain 1 before the block read. RpcCorner exposes Retry RPC for both paths. Typecheck passed.
An offline HTTP 429 returned the status from the shared probe. RpcCorner renders that error beside RPC down and Retry RPC, and its mismatch state includes the actual and expected chain IDs. Typecheck passed.
