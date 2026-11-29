# ABI-first (sovereign tooling)

**Law:** Don’t invent a protocol’s jobs. Pull **verified** Blockscout `getabi`, list **writes**, then encode ClearSignPlans for those functions.

## Tools

| Piece | Path |
|-------|------|
| Desk dig | Desk Reach → **ABI face (scan writes)** |
| Lib | `src/chain/abiFace.ts` (`fetchContractFace`) |
| CLI | `node scripts/abi-face.mjs 0x…` |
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

