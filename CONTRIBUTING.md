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

## Add your protocol

Third-party protocols ship as **desk modules** on the same shelf, RPC budget, and clear-sign flow — not a parallel site or wallet stack.

### Gate before you open a PR

```bash
npm run check    # typecheck + lint (includes hygiene on src/)
```

`npm run typecheck` alone is the minimum before merge; **`check`** is the full local gate contributors should run after touching module code.

### Author path (in-desk)

1. **Scaffold locally:** `npm run module:new -- <slug> <group> <subgroup> "Label"` — creates `src/modules/dev-local/local-<slug>.desk.ts` (gitignored). For a send stub: `npm run module:new -- --clear-sign <slug> wallet move "Label"`.
2. **Follow the seam:** `lab/desk/MODULE-SCAFFOLD.md` — `src/modules/<slug>.ts` constants · `*Node.tsx` · `src/ui/*Panel.tsx` · optional `src/chain/*` · registry row in `registryShelf.ts` + `registryTypes.ts` + `nodeTypes.ts`.
3. **Ecosystem door only (external URL):** reuse or add a catalog item in `src/modules/ecosystemCatalogShelf.ts` and the matching row in `src/modules/shelfProductDoors.ts` (see `watch-hsi`). Registry uses `eco-door`, `canSign: false`. PR shows shelf path and that the link opens the declared URL.

### Protocol kit (ABI-first · clear-sign)

Use this when the module talks to **your** contracts on PulseChain (or another declared chain).

| Step | Do | Do not |
| --- | --- | --- |
| Addresses | Copy from explorer / deployment record into `src/chain/` or the module `contracts[]` row. | Invent or shorten addresses in UI copy without full checks in clear-sign. |
| ABI | Import verified ABI fragments (viem `Abi`) used by the panel encoder. Declare `protocol` + `contracts` on the shelf row when you ship writes — `moduleManifest()` hashes ABIs for audit. | Paste unknown ABI from aggregators without matching explorer source. |
| Reads | `rpcCall` / `fetchCoinBalance` with the desk-selected RPC URL. | Hard-code a production RPC host in the module. |
| Writes | Build calldata in the panel or `src/chain/` helper; arm **prepare-only**; route confirmation through `useClearSignFlow` and `ClearSignTxSummary` like `LiquidLoansPanel.tsx`. | Call wallet broadcast or `eth_sendRawTransaction` directly from module code. |

**G8 checklist (every `canSign: true` module)** — record in the PR and in `reports/` when reviewing others:

| # | Check |
| --- | --- |
| 1 | Clear-sign shows correct **chain**; desk blocks confirm on chain mismatch. |
| 2 | **To** / router / vault address: full 40 hex digits visible in preview (middle characters included). |
| 3 | **Amount** / token / decimals match the prepared calldata. |
| 4 | **Spender** or allowance target matches manifest when the write approves. |
| 5 | `canSign: false` modules have no hidden sign path (wallet APIs unreachable from that panel). |
| 6 | Reality badge claim (`door` / `local` / `live`) matches what you proved (RPC read or external link). |
| 7 | No undeclared external URLs or hosts beyond `moduleManifest` / shelf `notes`. |
| 8 | Lab HD / injected wallet labeled honestly — not Trezor or hardware (`lab/HARDWARE-HONEST.md`). |

Human audit template: `lab/desk/MODULE-AUDIT.md`. Diff two review files: `npm run module:audit-diff -- reports/previous.md reports/proposed.md`.

### PR evidence

Identify contract addresses, chain ID, RPC methods, and any third-party APIs. Describe shelf path → open module → reproduce one read at a named block. For a write, attach a screenshot or copy of the **clear-sign preview** before confirm (not a mainnet broadcast requirement). Use the community review table below for structured audits.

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
