# ABI-first (sovereign tooling)

**Law:** Don’t invent a protocol’s jobs. Pull **verified** Blockscout `getabi`, list **writes**, then encode ClearSignPlans for those functions.

## Tools

| Piece | Path |
|-------|------|
| Desk dig | Desk Reach → **ABI face (scan writes)** |
| Lib | `src/chain/abiFace.ts` (`fetchContractFace`) |
| CLI | `node scripts/abi-face.mjs 0x…` · exit **1** bad addr · **2** unverified/no abi · **0** ok |
| MCP | `blockscout_contract_abi` |

Proxies often return only ERC1967 — dig the **implementation** write list.

Unverified (e.g. ProveX orchestrator) stays **door / partial** until Sourcify or known selectors are pinned honestly.

## Dig examples (2026-11-28)

**Hedron** `0x3819f64f…` writes: `mintNative`, `mintInstanced`, `claimNative`, `claimInstanced`, `loanInstanced`, `loanPayment`, `loanPayoff`, liquidate*, ERC-20.

**HSIM** `0x8BD3d147…` writes: `hexStakeStart`, `hexStakeEnd`, `hexStakeTokenize`, `hexStakeDetokenize`, `hsiTransfer`, NFT transfers.

**Validator deposit** `0x369369…3693` writes: `deposit(pubkey, withdrawal_credentials, signature, deposit_data_root)` payable.

**ProveX EscrowV2 / OrchestratorV2** `0xD481…99e3` + `0xc5CcE8…d171` — **unverified on Blockscout** · ABIs pinned **`@provex/abis@2.2.0` v4** (npm). Desk live: `createDeposit`, `addFunds`, `releaseFundsToPayer`, `cancelIntent` (no `dispute()` in ABI) + raw paste (`src/chain/provexEscrow.ts`).

**PHUX Vault** `0x7F51AC3df6A034273FB09BB29e383FCF655e473c` writes: `swap`, `joinPool`, `exitPool`, … **routeFinder** `0x3c999974ae1bfb72b6b333cde0d369efa8e99381` → example USDC poolId `0xf96d60…0001` · pinned joinPool calldata from scan tx `0xc69146…` · pinned swap from `0x6e3af8…` (`decodePhuxJoinCalldata` / `decodePhuxSwapCalldata` · guided join/swap in `src/chain/phux.ts`).

**Maximus TEAM** `0xB7c9E99Da8A857cE576A830A9c19312114d9dE02` writes: `stakeTeam`, `endCompletedStake`, `earlyEndStakeTeam`, `prepareClaim`, … **Perpetual pools** `pMAXI` `0x0d86…` (verified Maximus): `pledgeHEX`, `stakeHEX`, `redeemHEX`, `endStakeHEX` (`src/chain/maximus.ts`).

**Icosa** `0xfc4913214444aF5c715cc9F7b52655e788A569ed` writes: `icsaStakeStart/AddCapital/End`, `hdrnStakeStart/AddCapital/End`, `nftStake*`, `hexStakeSell`, ERC-20.

**PHAME PositionRouter** `0x8B5cCB7e0b77DbB2a1A701288Fe4351D4D067a2D` writes: `createIncreasePosition`, `createIncreasePositionETH`, `createDecreasePosition`, `cancelIncreasePosition`, `cancelDecreasePosition`, keeper `execute*`. **No index/market catalog** — paste path + prices from phame.io (`src/chain/phame.ts`).

**Mintra DirectListings** `0x11B8fa3FEa40262CF0c82e4FA36b5e18E1B33645` writes: `bulkBuyFromListing`, `createListing`, `cancelListing`, `updateListing`, admin `approve*`. Buy = bulk with single-element arrays (`src/chain/mintra.ts`).

**Liberty V3** — quote API returns `methodParameters` + `approval`; Pulse router `0x78f63…5215` **unverified** on scan → settle live from quote on Liberty node (`src/chain/libertySettle.ts`).

**POWERCITY EARN** BorrowerOps `0x9861Ad36e1FcF4AE780E438fd101CaB93e1039F1` · TroveManager `0x118b7CF595F6476a18538EAF4Fbecbf594338B39` · StabilityPool `0x02E842db8d6C78D17cF8146009Fb864094d95319` · PXDC `0xeB6b7932Da20c6D7B3a899D5887d86dfB09A6408` · collateral PLSX `0x95B303987A60C71504D99Aa1b13B4DA07b0790ab` · trove writes: `openTrove`…`closeTrove` · SP: `provideToSP` / `withdrawFromSP` / `withdrawETHGainToTrove` · TM: `liquidate` / `liquidateTroves` (`powercityCdp` · `powercitySp` · `powercityLiquidate` · folds on POWERCITY node).

**POWERCITY FLEX** BorrowerOps `0x5b8575BD870a06a88FD6a2E4C68A66b2F74628Cb` · TroveManager `0xC2D0720721d48cE85e20Dc9E01B8449D7eDd14CE` · StabilityPool `0x271F576fD6DE465231320a0F9997ACb0C8b97e07` · HEXDC `0x1FE0319440A672526916C232EAEe4808254Bdb00` · collateral pHEX · same write surface as EARN.

## Contract pin audit (2026-12-01)

Single source of truth = `src/chain/*` exports. Desk money-arrow pins in `src/desk/nodeMoneyAddress.ts` must match **BorrowerOps** / **pool** / **router** / **vault** below — no duplicate literals elsewhere.

| Protocol | Desk module | Pin file | Primary write target | Shelf / arrow address |
|----------|-------------|----------|----------------------|------------------------|
| Liquid Loans | `lend-liquidloans` | `liquidLoans.ts` → `LL_CONTRACTS` | `borrowerOperations` | `0xa09bB56B39D652988C7E7d3665aA7EC7308BbF09` |
| Phiat | `lend-phiat` | `phiat.ts` | `PHIAT_LENDING_POOL` | `0x2409aF0251DCB89EE3Dee572629291f9B087c668` |
| PHUX | `phux-vault` | `phuxAddresses.ts` + `phux.ts` | `PHUX_VAULT` | `0x7F51AC3df6A034273FB09BB29e383FCF655e473c` |
| PHAME | `perp-phame` | `phame.ts` | `PHAME_POSITION_ROUTER` | `0x8B5cCB7e0b77DbB2a1A701288Fe4351D4D067a2D` |
| POWERCITY EARN | `lend-powercity` (default product) | `powercityCdp.ts` → `PC_EARN` | `borrowerOperations` | `0x9861Ad36e1FcF4AE780E438fd101CaB93e1039F1` |

### Liquid Loans BorrowerOperations

| Role | Address (`LL_CONTRACTS`) |
|------|---------------------------|
| BorrowerOperations | `0xa09bB56B39D652988C7E7d3665aA7EC7308BbF09` |
| VaultManager | `0xD79bfb86fA06e8782b401bC0197d92563602D2Ab` |
| StabilityPool | `0x7bFD406632483ad00c6EdF655E04De91A96f84bc` |
| USDL | `0x0dEEd1486bc52aA0d3E6f8849cEC5adD6598A162` |
| SortedVaults | `0xE1246517c3eCa1e2a198fc927296d8ff87BaBD3c` |

**Desk prepares (`liquidLoans.ts`):** trove `openTrove` / `addColl` / `withdrawLUSD` / `repayLUSD` / `closeTrove` (payable PLS coll) · SP `provideToSP` / `withdrawFromSP` / `withdrawPLSGainToVault` · redeem `redeemCollateral` on VaultManager.

**Clear-sign token law:** collateral/receipt on face = **PLS** (native coll) and **USDL** (debt/SP) — matches `LiquidLoansNode` meta and step labels.

### Phiat LendingPool (+ gateway)

| Role | Address |
|------|---------|
| LendingPool | `0x2409aF0251DCB89EE3Dee572629291f9B087c668` |
| WETHGateway | `0xABaB0c99eC3FE4b5858Eb54eD18dEDCA223a77B4` |
| AddressesProvider | `0x746fE703B81EA56499C62A447d67183C850DcAcA` |

**Desk prepares (`phiat.ts`):** pool `deposit` / `withdraw` / `borrow` / `repay` / `setUserUseReserveAsCollateral` · gateway `depositETH` / `withdrawETH` / `borrowETH` / `repayETH` (PLS via WPLS).

### PHUX Vault

| Role | Address |
|------|---------|
| Vault | `0x7F51AC3df6A034273FB09BB29e383FCF655e473c` |
| routeFinder | `0x3c999974ae1bfb72b6b333cde0d369efa8e99381` |
| ETH sentinel | `0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE` |

**Pinned writes (`PHUX_VAULT_WRITES` in `phux.ts`):** `swap`, `joinPool`, `exitPool`, … — desk ships guided join + raw swap/join/exit; swap `userData` gap documented.

### PHAME PositionRouter

| Role | Address |
|------|---------|
| PositionRouter | `0x8B5cCB7e0b77DbB2a1A701288Fe4351D4D067a2D` |
| Vault (reads) | `0x3dC4033fF5c04FdE3369937434961ca47AC7cA26` |

**Trader writes (`PHAME_TRADER_WRITES` in `phame.ts`):** `createIncreasePosition`, `createIncreasePositionETH`, `createDecreasePosition`, `cancelIncreasePosition`, `cancelDecreasePosition`.

### POWERCITY EARN + FLEX

**EARN (`PC_EARN` · `powercityCdp.ts`)**

| Role | Address |
|------|---------|
| BorrowerOperations | `0x9861Ad36e1FcF4AE780E438fd101CaB93e1039F1` |
| TroveManager | `0x118b7CF595F6476a18538EAF4Fbecbf594338B39` |
| StabilityPool | `0x02E842db8d6C78D17cF8146009Fb864094d95319` |
| PXDC | `0xeB6b7932Da20c6D7B3a899D5887d86dfB09A6408` |
| collateral PLSX | `0x95B303987A60C71504D99Aa1b13B4DA07b0790ab` |

**FLEX (`PC_FLEX`)**

| Role | Address |
|------|---------|
| BorrowerOperations | `0x5b8575BD870a06a88FD6a2E4C68A66b2F74628Cb` |
| TroveManager | `0xC2D0720721d48cE85e20Dc9E01B8449D7eDd14CE` |
| StabilityPool | `0x271F576fD6DE465231320a0F9997ACb0C8b97e07` |
| HEXDC | `0x1FE0319440A672526916C232EAEe4808254Bdb00` |
| collateral pHEX (`HEX_TOKEN`) | `0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39` |

**Desk prepares:** ERC-20 trove `openTrove` / `addColl` / `withdrawLUSD` / `repayLUSD` / `closeTrove` · SP + liquidate in `powercitySp.ts` / `powercityLiquidate.ts`.

**Clear-sign token law:** EARN labels **PLSX** coll / **PXDC** stable · FLEX labels **pHEX** coll / **HEXDC** stable (`collateralSymbol` / `stableSymbol` on all `preparePc*` steps and panel venue picks).

### Re-audit trigger

Bump this section when any pinned address changes in `src/chain/*` or when `nodeMoneyAddress.ts` `CONTRACT_BY_ID` diverges.

