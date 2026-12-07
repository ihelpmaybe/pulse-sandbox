# Pulse desk — recommended read path

Default for strangers and dev: **local JSON-RPC cache proxy** in front of a public Pulse reader. Not a sovereign full node.

## Cache proxy (pinned implementation)

| Item | Value |
| --- | --- |
| Entry | `node scripts/mini-rpc/cache-proxy.mjs` |
| Implementation | `scripts/rpc-cache-proxy.mjs` (same process; thin wrapper) |
| Listen | `http://127.0.0.1:8546` (`CACHE_PROXY_RPC_URL` in `src/modules/rpc-endpoints.ts`) |
| Upstream default | `https://pulsechain-rpc.publicnode.com` |
| Node | Same as repo (`package.json` · `engines.node` if set; else Node 20+) |

```powershell
cd pulse-sandbox
node scripts/mini-rpc/cache-proxy.mjs
```

Environment (optional):

- `RPC_CACHE_UPSTREAM` — upstream JSON-RPC URL
- `RPC_CACHE_LISTEN_HOST` / `RPC_CACHE_LISTEN_PORT`
- `RPC_CACHE_TTL_MS` — read cache TTL (default 12s)

Honest label: repeated `eth_call` / balance reads may hit cache; sends and fresh blocks are not sovereign.

## Full mini node (optional)

Sovereign read/write needs your own Lite box:

- Compose: [DevJuyoung pulsechain-lite-rpc](https://gitlab.com/DevJuyoung/pulsechain-lite-rpc) · `deploy/docker-compose.yml`
- Pin images: `src/modules/lite-rpc.ts` → `LITE_RPC_PIN_IMAGES_CMD`
- Start pinned: `LITE_RPC_START_PINNED_CMD`
- PowerShell helper: `scripts/Invoke-DeskMiniRpc.ps1` (existing compose on disk only; desk does not auto-pull)

Pick **cache proxy** for light desk reads; pick **Lite compose** when you need your own chain copy on `:8545`.