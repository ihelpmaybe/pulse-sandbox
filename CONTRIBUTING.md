# Contributing — Pulse Sandbox

Local desk only. No telemetry, no mainnet homework from CI.

## Before you ship a slice

```bash
npm run check      # typecheck + lint (local gate — not cloud CI)
npm run typecheck
npm run lint
npm run build      # optional but catches bundler issues
npm run smoke      # live API probes — needs network
```

- **check** = `typecheck && lint` (lint runs hygiene + `smoke-strip-last-quote` 8KB assert)
- **lint** = ESLint on `src/` + `scripts/hygiene-check.mjs`
- **hygiene** = sludge scan only (operator nicknames, naked `@ts-ignore` / `eslint-disable`, oversized `src/` files warn at 500+ lines; `src/styles/*.css` theme segments allowlisted)
- **smoke** = live API probes → writes `lab/smoke-last.json` (gitignored; needs network)

Theme CSS is `src/styles/*.css` only — `src/styles/cascade/` was removed (WAVE-400); do not recreate cascade splits.

Desk ship backlog: `lab/WAVE-600.md` (current wave · one bot per pass — no parallel siblings unless pump says · prior: `lab/WAVE-550.md`).

**pulsechain.com clone (multi-hour):** zoomed-out map [`lab/clone/BACKLOG.md`](./lab/clone/BACKLOG.md) · live tickets [`lab/clone/queue.json`](./lab/clone/queue.json) · scout [`lab/clone/SCOUT.md`](./lab/clone/SCOUT.md) · fixer [`lab/clone/FIXER.md`](./lab/clone/FIXER.md). Board: `npm run dev` → [tape.html](http://127.0.0.1:5179/tape.html).

Pre-commit: **not** wired in this repo — run `npm run typecheck` locally before merge; optional `npm run check` is the full gate (`typecheck` + `lint`).

Canvas: fee-corridor edge bps labels render only when map zoom ≥ **0.55** (`App.tsx`).

Details: `lab/HYGIENE.md`

Polite RPC budget: ≤**4** in-flight + **10** calls / host / 60s — see `src/lib/polite.ts` header and `lab/POLITE-APIS.md`.

## Boundaries

- Do not commit `.env` or partner secrets (see `.env.example`).
- Software HD / lab wallet ≠ Trezor — label honestly (`lab/HARDWARE-HONEST.md`).
- Keep Vite on `127.0.0.1` only (`vite.config.ts`).

## Contributing a protocol module

For an external ecosystem door, reuse its catalog item or add one under `src/modules/ecosystemCatalogShelf.ts` with its destination URL and verification status. To put it on the shelf, add the same catalog ID, group, subgroup and destination notes to `src/modules/shelfProductDoors.ts`. Follow the `watch-hsi` entry in both files. The registry creates `eco-watch-hsi` with the shared door component and signing disabled. In your pull request, show how to find the door on the shelf and verify that it opens the catalog URL.

For a protocol with in-desk actions, start with a protocol definition under `src/modules/` and a node or panel that uses the existing desk context. Register its shelf entry in `src/modules/registryShelf.ts` with a stable ID, group, factory and accurate signing capability. If it introduces a new node kind, register that kind in `src/modules/registryTypes.ts` and its component in `src/desk/nodeTypes.ts`.

In the pull request, identify the contract addresses, chain, external services and methods the module uses. Describe how to open it from the shelf and reproduce a read. For a write, include the clear-sign preview produced before wallet confirmation. Review the proposed revision using the checks below.

### Reading balances in a PulseChain panel

For one coin, call `fetchCoinBalance(rpcUrl, coin, owner)` from `src/lib/tokenBalances.ts`. Pass the desk's selected PulseChain RPC URL, a registry coin with `id`, `address` and `decimals`, and the public address being viewed. The helper selects the native PLS or ERC-20 read.

For a basket, use the batch helper on refresh. It tries one Multicall3 read and falls back to concurrency-limited individual reads if the batch is unavailable. Each row carries its own result, so a panel can keep successful balances visible.

```ts
import { formatUnits } from "viem";
import { fetchCoinBalances } from "../lib/tokenBalances";

// Inside a module's refresh handler, with rpcUrl, coins and owner from the desk.
const rows = await fetchCoinBalances(rpcUrl, coins, owner);
const balances = rows.map(({ coin, r }) => ({
  id: coin.id,
  balance: r.ok ? formatUnits(r.raw, coin.decimals) : "unavailable",
}));
```

### Showing ERC-20 metadata in a panel

This example fits a module under `src/modules/`. On refresh, pass the desk's selected RPC URL and a token address from that chain's registry. Render the returned string as panel text. Each read uses the desk's existing RPC cache and host budget.

```ts
import { decodeFunctionResult, encodeFunctionData, erc20Abi, type Address, type Hex } from "viem";
import { rpcCall } from "../lib/rpcCall";

export async function tokenPanelLine(rpcUrl: string, token: Address): Promise<string> {
  const fields = ["name", "symbol", "decimals"] as const;
  const values = await Promise.all(fields.map(async (functionName) => {
    const call = { abi: erc20Abi, functionName };
    const data = encodeFunctionData(call);
    const reply = await rpcCall<Hex>(rpcUrl, "eth_call", [{ to: token, data }, "latest"]);
    if (!reply.ok) return "unavailable";
    try {
      return String(decodeFunctionResult({ ...call, data: reply.result }));
    } catch {
      return "unavailable";
    }
  }));
  const [name, symbol, decimals] = values;
  return `${name} (${symbol}) · decimals: ${decimals}`;
}
```

### Reviewing a community desk module

Record the module ID, revision, chain ID and block number in the review. Inspect the proposed source before loading it. Use this table for the audit report.

| Check | Evidence to record |
| --- | --- |
| Contracts | Compare each declared address with the deployed bytecode and verified explorer source on the specified chain. |
| Reads | Repeat one declared read at the recorded block. Include the method, arguments, raw result and panel value. |
| Writes | Compare the encoded method and arguments against the declared ABI. In clear-sign, check the full spender or router address, including its middle characters, and the amount. |
| Permissions | Trace wallet requests and external URLs to the module declaration. Check whether a read-only module can request a signature. |
| Changes | Compare contracts, permissions and external hosts with the last reviewed revision. |

Mark each check as passed, failed or unverified. Include the evidence for each pass and identify the affected action for each mismatch. Keep unverified claims visible in the review.

Save each revision's review as a separate Markdown file under `reports/`. Compare the last audited revision with the proposed revision using `npm run module:audit-diff -- reports/previous.md reports/proposed.md`. Removed lines start with `-` and additions with `+`. Git exits with code 1 when it finds differences.

Prefer new modules under `src/modules/`, `src/ui/`, `src/chain/` over growing `App.tsx` or monolith panels. Oversized panels called out in `lab/HYGIENE.md` — split when you touch them, don’t drive-by rewrite unrelated UI.
