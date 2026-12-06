RpcCorner validates and selects a pasted endpoint, labels probe chain mismatches and identifies fallback hosts. Desk consumers use the selected rpcUrl and useDeskCanvasPersistEffects restores snap.desk.rpcUrl. Verified by source inspection and typecheck.

Window verification: RpcCorner probes the selected endpoint and labels failover or chain mismatch, and useDeskCanvasPersistEffects restores the stored URL. Typecheck passed.

2026-12-04 source check. RpcCorner.tsx:212 selects the entered URL, lines 169-172 label fallback and mismatch, and useDeskCanvasPersistEffects.ts:122 restores the saved URL.
Desk recheck: the entered URL becomes the selected probe target, failover identifies the prior host, and the snapshot restore reapplies desk.rpcUrl. Typecheck passed.
Current desk window verified custom URL selection, labeled failover, wrong-chain feedback and saved URL restoration. Typecheck passed.

Desk verification (2026-12-04). A mocked custom endpoint on chain 1 followed by a chain-369 backup produced failover=true, activeChainId=1 and backup height 2. RpcCorner includes the previous chain in its fallback detail.
Checked custom URL selection, the shared failover probe, the previous-chain detail and snapshot URL restoration. Final desk typecheck passed.

src/ui/RpcCorner.tsx:122,169-172,212 probes the selected endpoint and labels failover or mismatch, and src/desk/useDeskCanvasPersistEffects.ts:122 restores the saved selection.
Desk acceptance recheck passed. The pasted URL becomes the selected probe target, failover names the prior host, wrong-chain replies display both chain IDs, and snapshot restore reapplies desk.rpcUrl.

2026-12-04 desk source verification (typecheck passed). RpcCorner selects the validated pasted URL, displays the previous host on failover and both chain IDs on mismatch, and useDeskCanvasPersistEffects restores the saved RPC URL.
Desk pass: attaching the URL selects it for the shared probe, RpcCorner labels fallback and mismatch, and snapshot import restores the saved URL. Typecheck passed.

In an isolated probe, a chain-1 endpoint fell back to a custom chain-369 endpoint at block 42. The result retained the previous chain ID and indicated failover. Source inspection confirmed the attach and snapshot restore paths set the desk RPC URL.
Desk window recheck traced the pasted URL into desk state, the selected endpoint probe, labeled failover and chain mismatch, and snapshot restoration. Typecheck passed.
Desk source check (2026-12-04), typecheck passed. Applying a valid custom URL selects it for the probe, failover identifies the previous host, and snapshot restore selects the saved RPC URL.
Desk source verification traced the custom URL through setRpcUrl, labeled probe failover and snapshot restore. The desk typecheck passed.
RpcCorner validates and selects the pasted URL, probes it first, and identifies the previous host on failover. A failed chain match shows both chain IDs. Typecheck passed.

The selected custom endpoint received the first chain probe. On chain 1, the probe recorded the mismatch and returned block 42 from the chain-369 backup with failover set. Snapshot restore reapplies the selected URL. Typecheck passed.
Verified the selected URL is probed, the corner labels failover and wrong-chain results, and snapshot restore reapplies the URL. Desk typecheck passed.
The custom endpoint received eth_chainId first. The mock fallback returned block 20 on chain 369 and retained the original chain ID of 1 for the corner label. Snapshot restore reapplies desk.rpcUrl. Desk typecheck passed.
An isolated custom endpoint returned chain 1. The shared probe selected its chain-369 backup at block 37 and retained activeChainId 1 for the failover label. Typecheck passed.

Desk source check, 2026-12-04. The corner selects the pasted URL, probes the selection, labels failover and chain mismatch, and the desk restores snap.desk.rpcUrl. Typecheck passed.
Verified the pasted URL feeds the selected endpoint probe, fallback identifies the previous host, and snapshot restore reapplies desk.rpcUrl. Typecheck passed.
Desk source verification (2026-12-04). RpcCorner selects the pasted URL, labels failover and wrong-chain responses, and desk snapshot restore reapplies the saved RPC URL. Typecheck passed.
Verified the custom URL selection, labeled failover, expected and actual chain IDs, and restore from snap.desk.rpcUrl. Desk typecheck passed.
Desk source check: the corner selects the entered URL and identifies failover or a wrong chain. Snapshot restore reapplies desk.rpcUrl. Typecheck passed.

Desk source check, typecheck passed. The desk probes the pasted URL first, identifies the previous host and chain on mismatch-driven failover, and restores the saved URL from the desk snapshot.
Desk window source verification, typecheck passed. Applying a valid draft selects its URL for the first probe. RpcCorner names the prior host on failover, reports mismatches, and desk snapshot restore reapplies rpcUrl.
Desk source check with passing typecheck. Applying a custom URL selects it for the first probe, and the corner labels failover and wrong-chain results.
Verified a pasted URL becomes the desk endpoint, the corner names failover and wrong-chain results, and snapshot restoration reapplies the saved RPC URL. Typecheck passed.
RpcCorner selects the entered URL, labels failover and shows the expected chain on mismatch. Snapshot restore reapplies the saved URL. Source review and typecheck passed.
Desk source verification: a pasted URL becomes the probe target, the corner labels failover and mismatch, and snapshot restore reapplies the saved URL. Typecheck passed.
Desk verification (typecheck passed). RpcCorner selects the accepted pasted URL. The isolated probe tried the selected URL first, recorded its chain 1 mismatch, and returned labeled failover data for chain 369 at block 42.
Desk source recheck, typecheck passed. RpcCorner selects the accepted pasted URL with setRpcUrl and displays RPC failover or the returned and expected chain IDs according to the probe result.
Desk source check with passing typecheck. Applying a URL selects it for the probe. Successful failover shows the previous host, and a mismatch identifies both chain IDs.
Desk source verification passed with typecheck. RpcCorner selects the attached URL, the probe tries it first and labels fallback or mismatch, and snapshot import restores snap.desk.rpcUrl.

The selected mock endpoint returned chain 1. The backup returned block 42 on chain 369 with failover set and the previous chain retained for display. Snapshot restore reapplies the saved RPC URL. Desk typecheck passed.
Desk verification passed typecheck. The custom endpoint received the first probe. Its chain-1 mismatch was retained when the backup returned block 42. The corner labels failover and snapshot restore reapplies the saved URL.
The selected mock endpoint received the first request. Its HTTP 503 triggered labeled failover to a chain-369 backup at block 49. Snapshot restore reapplies the saved desk URL. Typecheck passed.
Verified that RpcCorner selects and probes the pasted URL, labels failover and chain mismatch, and the desk snapshot restores rpcUrl. Typecheck passed.
The selected custom endpoint received the first request. Its chain-1 mismatch was retained when the backup returned block 46 on chain 369. The corner identifies failover and the snapshot restores the selected URL. Typecheck passed.

Offline desk check: both the chain and height reads used the selected custom URL, returning block 37 with zero fallback requests. The wrong-chain probe returned chain 1 for a chain-369 desk. Desk typecheck passed.
Verified custom URL selection in RpcCorner, explicit failover and mismatch labels, and restoration via setRpcUrl(snap.desk.rpcUrl). Typecheck passed.
Confirmed RpcCorner selects the pasted URL, probes it first and labels failover or chain mismatch. The desk snapshot restores snap.desk.rpcUrl. Typecheck passed.
Source and typecheck confirm the pasted URL becomes the selected RPC, failover and mismatch have visible labels, and snapshot restore reapplies desk.rpcUrl.
The shared probe tried the selected custom URL first, retained its chain 1 mismatch and returned block 41 from the chain-369 fallback. RpcCorner labels the switch and snapshot restore reapplies the saved URL. Typecheck passed.
The selected mock RPC received the first eth_chainId request. Its chain 1 mismatch was retained when the chain 369 backup returned block 53, and snapshot restore reapplies the saved RPC URL. Typecheck passed.
