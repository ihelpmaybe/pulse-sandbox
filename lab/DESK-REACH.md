# Desk reach — what’s real from this PC

**When:** 2026-11-28 · host probes from `pulse-sandbox`  
**Raw:** `lab/desk-reach-raw.json` · live board: shelf **Desk Reach** → `GET /desk-reach` (dev middleware rewrites raw on every probe / **Reprobe**)

## Reality grades

| Grade | Meaning |
| --- | --- |
| **live** | Desk reads/writes real chain or API (not just HTTP 200) |
| **door** | Origin reachable; node is deep-link + fee pack / bookmark |
| **local** | Needs a process on this PC (Suite, Anvil, ours portfolio) |
| **down** | Probe failed from this desk |

HTTP 200 ≠ product path. **live** is the bar for “secure the node.”

## Live now (keep / harden)

| Module | Evidence |
| --- | --- |
| Network + RPC | `eth_blockNumber` via allowlisted RPC proxy |
| PulseX | Router02 quote (+ lab Anvil swap path) |
| Piteas | `sdk.piteas.io` quote |
| **Liberty Swap** | `apis.libertyswap.finance/v3/swap/quote` |
| **Rubic** | `api-v2.rubic.exchange/api/routes/quoteBest` |
| Wallet Watcher | RPC balances + Blockscout txs |
| Explorer | Blockscout balance/tx when desk address set |
| Fee Map | Local corridor math (planning price; not a venue API) |
| Desk Reach | Server-side probe board |

## Door (reachable, not in-module yet)

Most shelf doors probed **HTTP 200** from this desk: Bridge, ProveX, 0xCoast, PulseX app, BluBox, PulseStats, PulseCoinList, **SimpleSwap site**, **PulseSwap bridge**.

| Target | Probe note |
| --- | --- |
| **SimpleSwap API** | `api.simpleswap.io/v3/*` → **401** without partner `x-api-key` — stay **door** |
| **ChangeNOW API** | `vip-api.changenow.io/v3/exchange/estimate?help` — help/estimate path; shelf may promote quote separately |

## Down / blocked

| Target | Probe |
| --- | --- |
| **TokensExpress** (`tokensex.link`, `www`) | **403** from this desk — no working alternate front found · `entry-tokensexpress` → **down** |

## Local (this session)

| Target | Probe URL | Result |
| --- | --- | --- |
| Ours portfolio `:3131` | `http://127.0.0.1:3131/` | up when dev stack running |
| Anvil `:8545` | RPC | down unless started |
| Trezor Suite `:21335` | **`/status`** (not `/`) | **up** when Suite Desktop running · root `/` often **404** |
| Trezor Bridge `:21325` | `/` | **down** unless classic Bridge running |
| Dev probe | `GET /trezor-suite` | tries `/status` then `/` |

## Hyperlane (PulseSwap door)

- Thin **IGP quote**: dev `GET /hyperlane-igp-quote` → Ethereum warp `quoteTransferRemote(369, …)` on `0x7E5d…b539` (Hyperlane registry USDC route).
- Still **door** for transfer UX; quote is planning-only on `entry-pulseswap`.

## Secure-next order

1. ~~Stamp reality on shelf + Reach board~~ done
2. Harden live set (Watcher / Explorer / PulseX / Piteas / Liberty / Rubic)
3. Promote ChangeNOW v3 estimate if stable on shelf
4. TokensExpress — kill or wait until non-403 front
5. ~~Suite local probe — `/status`~~ done

## Kill_if

- Calling HTTP 200 “secured” or promoting shelf **live** from Reach alone.
- **Door ≠ live** — HTTP up only adjusts door/local/down overlays (`publishDeskReachOverlay`).
- **Reprobe ≠ persist** — badge overlay is in-memory until you **Save desk** (or autosave).
- Treating TokensExpress **403** as a working door.
- Stale **lastQuote** stamps treated as current venue pricing without re-quote.

## Shelf UI (module rail)

**Filter:** compact strip **All | live | door | local** — narrows the accordion list by `realityForModule(id)` badge (not “on map”).

**Reach overlay:** when **Desk Reach → Reprobe** (or its first load probe) finishes, rows merge into `publishDeskReachOverlay` → shelf badges for mapped modules only (`DESK_REACH_PROBE_TO_MODULE` in `src/modules/reality.ts`).

| Rule | Behavior |
| --- | --- |
| **live** modules | unchanged by HTTP probe |
| **door** / inferred `entry-*` | probe fail → **down**; probe ok → stay **door** (never HTTP → **live**) |
| **local** (or probe `claim: local`) | probe ok → **local**; fail → **down** |
| **down** + probe ok | may show **door** again (reachable origin, not product path) |

New shelf ids without a `MODULE_REALITY` row: `inferStaticReality` (`entry-*` / `onramp-*` → door, `trezor-*` → local) until a bot adds an explicit row. TokensExpress **403** ≠ “reachable door.”