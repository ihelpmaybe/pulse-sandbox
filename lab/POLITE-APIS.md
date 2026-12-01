# Be nice to RPCs & APIs

Desk is a lab — not a scraper. Soft limits live in `src/lib/polite.ts`.

| Surface | Behavior |
| --- | --- |
| **RPC** (`rpcCall`) | ≤4 in-flight · ≤10 calls/host/min · 8s TTL coalesce on reads · shared tab cache · if `/rpc-proxy` 404/unreachable, falls back to direct `POST` to the RPC URL (portable zip without proxy still works when the browser can reach the host) |
| **429 fetch** | `politeFetch` — light Retry-After backoff (Blockscout, Dex, quotes) |
| **Hidden tab** | `useVisibleInterval` — GasStrip + Watcher pause polls |
| **Stats** | `politeStats()` · console if `localStorage POLITE_DEBUG=1` |
| **Dev proxy UA** | `PulseSandbox/0.1` on vite upstream fetches |
| **Failover ping** | Max **3** RPC hosts tried · `RpcCorner` auto-selects backup |
| **WSS rows** in `PULSE_RPC_ENDPOINTS` | Display-only · never `POST` via `/rpc-proxy` |
| **Network Probe** | Auto remount cool-down 15s |
| **Desk Reach** | `POLITE.reachTtlMs` (90s) · Vite concurrency 3 · portable `serve-desk.ps1` same target JSON · client ≥20s |
| **Wallet Watcher** | Poll **90s** · balance concurrency 3 · HEX stakes TTL = poll |
| **DexScreener** | 120s TTL · concurrency 2 |
| **Blockscout** | 45s snapshot coalesce |
| **Quotes** | ≥2.5s cool-down per venue (Liberty / Rubic / ChangeNOW) |

**Kill_if:** Removing TTL/coalesce to “feel snappier” without a measured need.

## Mount probes (nodes that fetch on add)

Any new `useEffect(() => { void probe… }, [])` on a desk node **must** call `allowNow` (or server cache) before hitting origins.

| Node / panel | Mount probe | `allowNow` / gate |
| --- | --- | --- |
| **Network** (`NetworkNode`) | RPC ping | yes · `net-ping:{url}` 15s |
| **Desk Reach** (`DeskReachPanel`) | `/desk-reach` | yes · `desk-reach-client` ≥20s |
| **Explorer** | `/explorer-probe` | no — add gate before widening |
| **Portfolio / Bridge / Liberty / Coast / Kraken / ProveX / NFT / Trade / Perch** | venue `recheck()` | no — manual Reprobe preferred |
| **Trezor Suite / Wallet** | bridge refresh | no — local only |
| **Coins** | balance when address set | uses desk RPC coalesce |
| **Wallet Watcher body** | poll loop | 90s poll (panel — not shelf wave) |

Rule: auto-mount = polite gate or static cache; user Reprobe may pass `force` to bypass where implemented.
