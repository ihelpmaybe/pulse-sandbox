# PAIR — Official Pulse Bridge (`pulse-bridge`)

**Verdict:** **live fee read** — desk `eth_call` on `OmnibridgeFeeManager` stamps inbound/outbound bps; site probe still door HTTP.

**When:** 2026-11-28 (UTC-7)

## SIM — module + fee pack

| Item | Value |
|------|--------|
| Shelf id | `pulse-bridge` (`MODULE_REGISTRY`, group **doors**) |
| Node type | `bridge` |
| Origin | https://bridge.pulsechain.com |
| Fee source | `lab/fees/ramps-INDEX.md` row Pulse Bridge (official) — **claim_grade: inferred** |
| Defaults | `src/fees/bridgePacks.ts` → `OFFICIAL_BRIDGE_FEE_PACKS` |

### Direction packs exercised

| Direction | Protocol | Gas legs | Desk control |
|-----------|----------|----------|--------------|
| **ETH → Pulse** | **0 bps** (`official-in-protocol`) | Ethereum approve+bridge · PLS post-receive | Default corridor (onramp → bridge) |
| **Pulse → ETH** | **30 bps** (`official-out-protocol`) | PLS burn · ETH claim | Direction pill on Bridge node |

### Dev probe

```text
GET /bridge-probe?venue=official  →  upstream https://bridge.pulsechain.com/
```

Expect HTTP **200** when dev server + network allow; node shows `reachable · bridge.pulsechain.com`.

### On-chain fee manager (fixed ABI)

`OmnibridgeFeeManager` `0xba86ca0aeca30247f9e2fd8736879997bcd01dc4` — `getFee(bytes32 _feeType, address _token)` with fee type **`keccak256("foreignToHomeFee")`** / **`keccak256("homeToForeignFee")`** (not `FOREIGN_TO_HOME_FEE` string labels). `token=0` default slot.

Desk `src/chain/omnibridgeFees.ts` + `BridgeOnChainFeePanel` via `rpcCall` → **0 bps in · 30 bps out** @ 2026-11-28. Shelf `pulse-bridge` promotes **live** when read succeeds (`reality.ts` override).

## BUILD breaks fixed (this pass)

| Break | Fix |
|-------|-----|
| Single-venue **venue picker** (Liberty/ProveX moved to shelf doors) | Removed picker; official OmniBridge only on Bridge node |
| Default pack **gas-only** — Fee Map missed 0.30% exit | Split `OFFICIAL_BRIDGE_FEE_PACKS` + **direction** toggle |

## USDC per-token getFee (WAVE 100)

`OmnibridgeFeeManager.getFee(homeToForeignFee, 0x15D385…)` → **0.3%** (same as default slot, 2026-11-28 smoke). Inbound USDC slot **0%**. Shown on Bridge node on-chain strip · shelf **live** only after successful eth_call (not HTTP `bridge-probe`).
| Inline fee UI duplicated ProveX pattern | `BridgeFeePanel` + `bridgeDirection` / `officialFeePacks` persistence |
| No **claim_grade** on modeled legs | `claimGrade: "inferred"` on official packs + UI hint |

## Persisted desks — migration

Old snapshots with only `feePack` + `feePacks` (venue map) still resolve via `resolveOfficialBridgeFeePack` fallback. Missing `bridgeDirection` defaults **eth-to-pulse**. Re-add Bridge from shelf for clean `officialFeePacks` both directions.

## Corridor pull

`pullCorridorHopsFromDesk` → `bridgeFeeHopFromData` uses **active direction** hop id `hop-bridge-official-in|out`.

## Related

- `lab/fees/ramps-INDEX.md` · `lab/fees/bridges.md`
- `src/BridgeNode.tsx` · `src/ui/BridgeFeePanel.tsx`
- Liberty / ProveX / Coast / Kraken → separate shelf doors (not Bridge picker)