/**
 * Sovereign capability backlog — tools first, then actions on the kit.
 * status:
 *   live     = clear-sign in desk today
 *   kit      = Action Kit can run it; panel thin or missing
 *   needs-tool = missing encoder/read/ABI/proxy before action
 *   door     = open-site / fee pack only
 */
export type CapStatus = "live" | "kit" | "needs-tool" | "door";

export type SovereignCap = {
  id: string;
  label: string;
  group: string;
  status: CapStatus;
  /** Tool gap — fill before action, or "" if kit-ready. */
  toolGap: string;
  note?: string;
};

export const SOVEREIGN_BACKLOG: SovereignCap[] = [
  /* —— live today —— */
  {
    id: "dex.pulsex.swapExactIn",
    label: "PulseX exact-in swap",
    group: "dex",
    status: "live",
    toolGap: "",
  },
  {
    id: "dex.pulsex.feeOnTransfer",
    label: "PulseX fee-on-transfer swap",
    group: "dex",
    status: "live",
    toolGap: "",
    note: "Router02 swapExact*SupportingFeeOnTransferTokens · PulseX trade checkbox",
  },
  {
    id: "dex.piteas.swap",
    label: "Piteas swap",
    group: "dex",
    status: "live",
    toolGap: "",
  },
  {
    id: "dex.9mm.v2.swap",
    label: "9mm V2 swap",
    group: "dex",
    status: "live",
    toolGap: "",
  },
  {
    id: "hex.stakeStart",
    label: "HEX stakeStart",
    group: "hex",
    status: "live",
    toolGap: "",
  },
  {
    id: "hex.stakeEnd",
    label: "HEX stakeEnd",
    group: "hex",
    status: "live",
    toolGap: "",
  },
  {
    id: "hex.goodAccounting",
    label: "HEX goodAccounting (own)",
    group: "hex",
    status: "live",
    toolGap: "",
  },
  {
    id: "hex.goodAccounting.other",
    label: "HEX goodAccounting (any staker)",
    group: "hex",
    status: "live",
    toolGap: "",
    note: "HEX front fold · stake index + stake id",
  },
  {
    id: "dex.pulsex.lp.addEth",
    label: "PulseX addLiquidityETH",
    group: "lp",
    status: "live",
    toolGap: "",
  },
  {
    id: "dex.pulsex.lp.addPair",
    label: "PulseX addLiquidity (token-token)",
    group: "lp",
    status: "live",
    toolGap: "",
    note: "LP panel · Token pair tab · dual approve",
  },

  /* —— kit-ready first wave (wallet basics) —— */
  {
    id: "wallet.sendPls",
    label: "Send PLS",
    group: "wallet",
    status: "live",
    toolGap: "",
    note: "Wallet Watcher · Send fold",
  },
  {
    id: "wallet.sendErc20",
    label: "Send ERC-20",
    group: "wallet",
    status: "live",
    toolGap: "",
    note: "Wallet Watcher · Send fold",
  },
  {
    id: "wallet.approve",
    label: "Approve ERC-20",
    group: "wallet",
    status: "live",
    toolGap: "",
  },
  {
    id: "wallet.revoke",
    label: "Revoke allowance",
    group: "wallet",
    status: "live",
    toolGap: "",
  },
  {
    id: "wallet.batchRevoke",
    label: "Batch revoke allowances",
    group: "wallet",
    status: "live",
    toolGap: "",
    note: "Wallet Watcher · scan desk spenders · multi-step clear-sign",
  },

  /* —— high ROI · needs tool then action —— */
  {
    id: "bridge.omni.deposit",
    label: "OmniBridge deposit ETH→Pulse",
    group: "bridge",
    status: "live",
    toolGap: "",
    note: "relayTokens on Bridge · needs Ethereum RPC for Confirm",
  },
  {
    id: "bridge.omni.burn",
    label: "OmniBridge burn Pulse→ETH",
    group: "bridge",
    status: "live",
    toolGap: "",
    note: "relayTokens home mediator · then claim on ETH AMB",
  },
  {
    id: "bridge.omni.claimEth",
    label: "OmniBridge claim on Ethereum",
    group: "bridge",
    status: "live",
    toolGap: "",
    note: "executeSignatures Foreign AMB · paste message+signatures · ETH RPC",
  },
  {
    id: "lend.liquidloans.vault",
    label: "Liquid Loans vault open/draw/repay",
    group: "lend",
    status: "live",
    toolGap: "",
    note: "shelf lend-liquidloans · SortedVaults hints on Preview",
  },
  {
    id: "dex.pulsex.lp.remove",
    label: "PulseX removeLiquidityETH",
    group: "lp",
    status: "live",
    toolGap: "",
  },
  {
    id: "dex.pulsex.farm",
    label: "PulseX farm deposit/harvest",
    group: "farm",
    status: "live",
    toolGap: "",
    note: "MasterChef on PulseX LP card · poolInfo catalog",
  },
  {
    id: "dex.9mm.v3.swap",
    label: "9mm V3 swap",
    group: "dex",
    status: "live",
    toolGap: "",
    note: "NineMmQuotePanel · SwapRouter exactInput",
  },
  {
    id: "dex.9mm.v3.lp",
    label: "9mm V3 LP mint/increase/decrease",
    group: "lp",
    status: "live",
    toolGap: "",
    note: "NineMmV3LpFold · NPM 0xCC05…07f2 · collect/decrease need tokenId",
  },
  {
    id: "wallet.wrapPls",
    label: "Wrap / unwrap PLS↔WPLS",
    group: "wallet",
    status: "live",
    toolGap: "",
  },
  {
    id: "dex.pulsex.exactOut",
    label: "PulseX exact-out swap",
    group: "dex",
    status: "live",
    toolGap: "",
  },
  {
    id: "lend.phiat",
    label: "Phiat supply/borrow/repay",
    group: "lend",
    status: "live",
    toolGap: "",
    note: "shelf lend-phiat · pool 0x2409 · past oracle incident",
  },
  {
    id: "hex.hsi.hedron",
    label: "Hedron HSI / HDRN",
    group: "hex",
    status: "live",
    toolGap: "",
    note:
      "shelf hex-hedron · HSIM start/end/tokenize/detokenize/transfer · Hedron mint/claim/loan/liquidate/benevolence",
  },
  {
    id: "nft.market.buy",
    label: "NFT buy/list (Mintra…)",
    group: "nft",
    status: "live",
    toolGap: "",
    note:
      "MintraDirectListings 0x11B8…33645 verified · NFT shelf (Mintra) bulkBuy/create/cancel · listing id + price from app",
  },
  {
    id: "bridge.liberty.settle",
    label: "Liberty settle signed hop",
    group: "bridge",
    status: "live",
    toolGap: "",
    note:
      "Liberty node · live quote → parse methodParameters · LibertySettleFold clear-sign · routers unverified on scan",
  },
  {
    id: "bridge.provex.escrow",
    label: "ProveX escrow settle",
    group: "bridge",
    status: "live",
    toolGap: "",
    note:
      "ProveX node · @provex/abis v4 · createDeposit/addFunds/release/cancelIntent + raw · scan unverified",
  },
  {
    id: "validator.deposit",
    label: "Validator 32M PLS deposit",
    group: "infra",
    status: "live",
    toolGap: "",
    note: "Network node fold · paste launchpad bytes · deposit() payable",
  },
  {
    id: "stake.vouch",
    label: "Vouch PLS→vPLS",
    group: "stake",
    status: "live",
    toolGap: "",
    note: "UserDeposit 0x2D7D…4B9e · deposit()",
  },
  {
    id: "stake.vouch.unstake",
    label: "Vouch unstake vPLS",
    group: "stake",
    status: "live",
    toolGap: "",
    note: "NetworkWithdraw 0x1f08…b060 · unstake() · Blockscout NetworkWithdraw ABI",
  },
  {
    id: "stake.vouch.claim",
    label: "Vouch claim queued PLS",
    group: "stake",
    status: "live",
    toolGap: "",
    note: "NetworkWithdraw.withdraw(indices) · getUnclaimedWithdrawalsOfUser read",
  },
  {
    id: "dex.phux",
    label: "PHUX pool swap/LP",
    group: "dex",
    status: "live",
    toolGap: "swap userData",
    note:
      "join one-click USDC/WPLS pool 0 · routeFinder + scan userData · swap raw paste",
  },
  {
    id: "stake.maximus.team",
    label: "Maximus TEAM stake/end/claim",
    group: "stake",
    status: "live",
    toolGap: "",
    note:
      "TEAM 0xB7c9…de02 verified · stakeTeam/endCompletedStake/prepareClaim · shelf Maximus node",
  },
  {
    id: "stake.maximus.pool",
    label: "Maximus perpetual pool HEX",
    group: "stake",
    status: "live",
    toolGap: "",
    note:
      "pMAXI…pBASE verified Maximus · pledgeHEX/stakeHEX/redeemHEX/endStakeHEX · shelf Maximus node",
  },
  {
    id: "stake.icosa",
    label: "Icosa ICSA/HDRN stake",
    group: "stake",
    status: "live",
    toolGap: "",
    note:
      "Icosa 0xfc49…569ed verified · Hedron shelf fold · icsa/hdrn start-add-end · NFT/WAATSA still manual",
  },
  {
    id: "perp.phame",
    label: "PHAME open/close",
    group: "perp",
    status: "live",
    toolGap: "",
    note:
      "PositionRouter 0x8B5c…7a2D verified · shelf PHAME node create/cancel increase/decrease · paste path/prices from phame.io",
  },
  {
    id: "lend.powercity.earn",
    label: "POWERCITY EARN trove",
    group: "lend",
    status: "live",
    toolGap: "",
    note:
      "BorrowerOps + SP 0x02E8…5319 + TM liquidate · PLSX→PXDC · shelf POWERCITY folds",
  },
  {
    id: "lend.powercity.flex",
    label: "POWERCITY FLEX trove",
    group: "lend",
    status: "live",
    toolGap: "",
    note:
      "BorrowerOps + SP 0x271F…7e07 + TM liquidate · pHEX→HEXDC · ≠ Liquid Loans",
  },

  /* —— doors (not chain kits yet) —— */
  {
    id: "door.earn.actuator",
    label: "Actuator site",
    group: "earn",
    status: "door",
    toolGap: "no ABI owned — stay door",
    note: "eco-earn-actuator · shelf product door · status reported",
  },
  {
    id: "door.earn.vouch",
    label: "Vouch app (fallback)",
    group: "earn",
    status: "door",
    toolGap: "LST clear-sign lives on Network node (stake.vouch live)",
    note: "eco-earn-vouch · earn-vouch atlas row · not a second live module",
  },
  {
    id: "door.earn.vault369",
    label: "Vault369 site",
    group: "earn",
    status: "door",
    toolGap: "CDP contracts unowned — stay door",
    note: "eco-earn-vault369 · inApp door · status reported",
  },
  {
    id: "door.earn.incprinter",
    label: "INC Printer site",
    group: "earn",
    status: "door",
    toolGap: "CDP contracts unowned — stay door",
    note: "eco-earn-incprinter · inApp door · status reported",
  },
  {
    id: "door.earn.impls",
    label: "IMPLS site",
    group: "earn",
    status: "door",
    toolGap: "yield contracts unowned — stay door",
    note: "eco-earn-impls · inApp door · status reported",
  },
  {
    id: "door.coinbase",
    label: "Coinbase checkout",
    group: "fiat",
    status: "door",
    toolGap: "no public checkout API — stay door",
  },
  {
    id: "door.coast",
    label: "Coast buy/sell",
    group: "fiat",
    status: "door",
    toolGap: "custodial account API — stay door unless they expose contracts",
  },
];

export function backlogByStatus(status: CapStatus): SovereignCap[] {
  return SOVEREIGN_BACKLOG.filter((c) => c.status === status);
}

export function nextToolGaps(limit = 12): SovereignCap[] {
  return SOVEREIGN_BACKLOG.filter((c) => c.status === "needs-tool").slice(
    0,
    limit,
  );
}
