# EVM-native desk (doctrine)

**What we do:** The desk is an **EVM machine**. PulseChain is the *product focus* (shelf, DEX, HEX, Coast). Ethereum is a **first-class peer home**, not a costume hop.

**What we don’t do:** Smoke every L2. “Fully compatible” means same signer/RPC/clear-sign stack for any chainId we arm — not a full app fork per network.

## Homes
| Role | Chain | Notes |
|------|--------|--------|
| Product home | Pulse 369 | Default cold start · Pulse modules expect this |
| Peer home | Ethereum 1 | CEX land · Omni ETH side · arm like Pulse |
| Catalog | viem `desk-chains` | Any EVM selectable; no promise of deep smoke |

## Rules
1. Arm Ethereum → desk `chainId`/`rpcUrl` + inject `wallet_switchEthereumChain` when Browser wallet is live.
2. Never pretend Pulse RPC is fine for ETH→Pulse Omni.
3. Other EVMs: pick from catalog / paste RPC — ship deep modules only when money path needs them.
4. Auditor domain **`evm-corridor`** hunts this; not a third forever wake.

## Ship order
1. Ethereum peer-home honesty (arm + inject + Omni cues) — now
2. Clear-sign / bag / explorer respect active chainId
3. Extra L2s only when a real corridor demands them
