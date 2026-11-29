# PAIR 2 — Exit sim · PulseX Router02 (local Anvil fork)

**Verdict:** **settle OK** — `swapExactETHForTokens` succeeded on forked PulseChain via Router02.

**When:** 2026-11-28 (fork block ~28171637)

## Environment

| Item | Value |
|------|--------|
| Anvil | `C:\Users\punki\.foundry\bin\anvil.exe` |
| Cast | `C:\Users\punki\.foundry\bin\cast.exe` |
| Fork RPC | `https://pulsechain-rpc.publicnode.com` |
| Chain ID | `369` |
| Local RPC | `http://127.0.0.1:8545` |
| Signer | Anvil account #0 `0xf39Fd6e51aad88F6F4ce6aB6827279cffFb92266` |
| Private key | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |

### Anvil start (manual)

```powershell
anvil --fork-url https://pulsechain-rpc.publicnode.com --chain-id 369 --port 8545 --accounts 1 --balance 100000000
```

Stop: kill the Anvil process (no persistent daemon in this lab).

## Contracts

| Role | Address |
|------|---------|
| PulseX v2 Router02 | `0x165C3410fC91EF562C50559f7d2289fEbed552d9` |
| WPLS | `0xA1077a294dDE1B09bB078844df40758a5D0f9a27` |
| HEX (8 decimals) | `0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39` |
| WPLS/HEX pair (from logs) | `0x19bb45a7270177e303dee6eaa6f5ad700812ba98` |

## Swap executed

- **Function:** `swapExactETHForTokens(uint256,address[],address,uint256)`
- **Path:** WPLS → HEX
- **Value:** `1000e18` wei PLS (`1000000000000000000000`)
- **amountOutMin:** `0` (lab only; production must quote)
- **to:** `0xf39Fd6e51aad88F6F4ce6aB6827279cffFb92266`
- **Flags:** `--legacy` (required on this fork send path)

### Transaction

| Field | Value |
|-------|--------|
| **Tx hash** | `0x927f1e1541edc2227f29c76f9afba828a0c461d5d501d3a2748affcaa2a4ba34` |
| Block | `28171638` |
| Status | `1` (success) |
| Gas used | `118214` |

### HEX received (`balanceOf` post-settle)

- Raw: `469155560`
- Human (8 dp): **4691.55560 HEX** for 1000 PLS in

Pre-swap `balanceOf` / `getAmountsOut` via `cast call` **failed** in the same session (see breaks). Post-swap `balanceOf` succeeded with the same command.

## Breaks / gotchas (Build lane)

### 1. `eth_call` — “Excess blob gas not set” (-32602)

**Symptom:** Before (and sometimes around) the swap:

```text
Error: server returned an error response: error code -32602: Excess blob gas not set.
```

Affected: `cast call` for `balanceOf`, `getAmountsOut`, and other read-only RPC on the fork.

**Impact:** Automated preflight (quote + balance check) cannot rely on vanilla `eth_call` without a workaround.

**Mitigations for Build to try (in order):**

1. After any successful `eth_sendRawTransaction`, reads may work — do not assume pre-tx reads work.
2. Parse **Swap** / **Transfer** logs from the swap receipt for out-amount instead of pre-quote `getAmountsOut` when calls fail.
3. Use **viem** `readContract` against the same RPC and compare; if same error, bump **Foundry** or pin Anvil hardfork flags if Pulse blob-gas fields need alignment.
4. Fallback quote source: off-fork MCP / public `getAmountsOut` on live RPC (read-only, not settlement proof).

Settlement proof remains **`cast send` + receipt status + log decode** — not `eth_call`.

### 2. Legacy tx type on chain 369 fork

`cast send` **without** `--legacy` was not attempted; user spec requires `--legacy`. Build should default **legacy** for Router02 exit txs in fork CI until EIP-1559 path is explicitly tested on 369.

### 3. Slippage

Lab used `amountOutMin = 0`. Build must compute min from quote (when reads work) or from log-decoded expected out × slippage bps.

### 4. Anvil lifecycle

- Start as subprocess; wait until `cast block-number --rpc-url http://127.0.0.1:8545` succeeds.
- **Always** `Stop-Process` Anvil PID after run — no leftover listeners on `:8545`.

## What Build should automate

1. **Fork harness script** (PowerShell or `lab/exit-sim.ps1`):
   - Start Anvil with fixed args above
   - Wait for RPC ready
   - Optional: retry `balanceOf` with backoff; if still blob-gas error, skip pre-balance and assert on receipt only
2. **Swap step:** encode path `[WPLS, HEX]`, `deadline = latest.timestamp + 3600`, value `1000e18`, `--legacy`, fixed router address
3. **Assert settle:**
   - `receipt.status == 1`
   - HEX `Transfer` to user in logs **or** `balanceOf` after swap > 0
   - Store tx hash + block in artifact JSON for PAIR gate
4. **Teardown:** kill Anvil; fail CI if port 8545 still bound
5. **Wire to product:** same router ABI + path builder as `src/chain/pulsex.ts` (`PULSEX_V2_ROUTER`, `WPLS`, HEX from `coins.ts`) — no duplicate addresses in Build

## Reference cast (replay)

```powershell
$cast = "C:\Users\punki\.foundry\bin\cast.exe"
$rpc = "http://127.0.0.1:8545"
$router = "0x165C3410fC91EF562C50559f7d2289fEbed552d9"
$wpls = "0xA1077a294dDE1B09bB078844df40758a5D0f9a27"
$hex = "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39"
$user = "0xf39Fd6e51aad88F6F4ce6aB6827279cffFb92266"
$pk = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
$val = "1000000000000000000000"
$dl = [int](& $cast block latest --field timestamp --rpc-url $rpc) + 3600

& $cast send $router "swapExactETHForTokens(uint256,address[],address,uint256)" 0 "[$wpls,$hex]" $user $dl `
  --value $val --legacy --private-key $pk --rpc-url $rpc

& $cast call $hex "balanceOf(address)(uint256)" $user --rpc-url $rpc
```