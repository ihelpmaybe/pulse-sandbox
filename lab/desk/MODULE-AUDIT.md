# Community module audit

Copy this sheet for each module version. Record the module ID, manifest version or commit, reviewer and review date: ___

| Check | Expected (include source) | Observed | Pass / fail / unverified |
| --- | --- | --- | --- |
| Chain ID | Manifest chain: ___ | Desk-selected RPC, `eth_chainId` result in hex and decimal: ___ | ___ |
| Contract address | Full address from an independent deployment record for that chain: ___ | Full manifest address: ___ · full panel target: ___ | ___ |
| Read result | ABI method, arguments and expected decoded value or invariant: ___ | Block number, raw return and decoded value: ___ | ___ |
| Encoder ABI | Manifest SHA-256 digest and source: ___ | Panel encoder import and observed digest: ___ | ___ |

1. Compare the RPC chain ID with the manifest before checking the contract.
2. Expand shortened addresses. Check the middle characters explicitly and compare all 40 hex digits, ignoring letter case. Repeat the address row for each target under review.
3. Use the desk's selected read RPC and a fixed block. For a declared ERC-20 token, this example reads `decimals()`. Replace both placeholders. For another contract, use a read method from its verified ABI and record its calldata.

```json
{"jsonrpc":"2.0","id":1,"method":"eth_call","params":[{"to":"<full audited contract address>","data":"0x313ce567"},"<hex block number>"]}
```

Decode the return using the declared ABI. For example, a 32-byte word ending in `12` with all preceding digits zero represents 18 decimals.

4. Trace the panel's encoder to its ABI. Pipe that exact array as JSON to the checker and supply the independently declared manifest digest. The checker hashes compact UTF-8 JSON with recursively sorted object keys and original array order. For example, to audit the ABI used by the PulseX swap preparer, set `$manifestDigest` to the expected 64-digit hex value and run from the repository root in PowerShell.

```powershell
node --input-type=module -e "import { routerAbi } from './src/chain/pulsexRouterAbi.ts'; console.log(JSON.stringify(routerAbi))" | node scripts/check-panel-abi.mjs $manifestDigest
```

Record a mismatch as **fail**. Record missing evidence, an incompatible manifest hash format or an unavailable RPC as **unverified**. Mark the review **pass** only when all four checks pass.

Overall result and evidence links: ___
