# HEX / HSI — watch vs act map

Watch = Pages RO. Act = this desk (Connect clear-sign). See vault starter `HEX-HSI-ACT-MIRROR`.

## Own where

| Concern | Watch twins | Sandbox today | Next |
|---|---|---|---|
| Stake list / status | HEX Overview + Mining | `HexFrontPanel` / `HexStakePanel` | Action lane RO strip |
| stakeStart / stakeEnd | deep-link go.HEX | `hexStakeTx` + clear-sign | Keep; polish UX |
| HSI owned + auctions RO | HSI Alpha / Deals / My HSIs | Hedron hub deep-link + partial reads | Port dealLanes RO |
| HDRN mint / loan / liq bid | deep-link Hedron | `hedron*Plans` + `HedronPanel` | Keep; surface from strip |
| Icosa exit / stake | deep-link | `icosa` module | Keep |
| Quotes / hex day / addresses | duplicated | `chain/hex*`, `hedron*` | **Extract shared RO kit** |
| Wallet | none | Connect / Trezor | Only act path |

## Kit extract candidates (RO only)

From twins → one Sandbox-local folder first (`src/lib/hex-read/`):

- contract addresses (HEX, HSIM, Hedron, Icosa, …)
- hex day / maturity helpers
- share / T-share math already mirrored
- `actionLane` / `dealLanes` scoring (numbers only)
- rpc URL normalize/merge (desk already has RpcCorner — don’t fork prefs UI)

Act calldata stays in `src/chain/actions/` + `hexStakeTx.ts`.
