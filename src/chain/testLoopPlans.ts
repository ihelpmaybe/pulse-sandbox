/**
 * Clear-sign transaction plan builders for the extended testnet loop.
 */
import { encodeFunctionData, erc20Abi, type Address } from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { BADGE_CREATION } from "./sandboxBadge";
import { taxCoinInitCode } from "./taxCoin";
import {
  PULSE_TEST_CHAIN_ID,
  TEST_ROUTER,
  TEST_WPLS,
} from "./testMarket";
import {
  BADGE_ID,
  EXACT_SAND,
  TAX_BUY,
  TAX_LIQ,
  TAX_SELL,
  TAX_SUPPLY,
  WPLS_LIQ,
  WRAP_PLS,
  badgeAbi,
  deadline,
  min90,
  routerAbi,
  wplsAbi,
} from "./testLoopTypes";

function approvePlan(token: Address, amount: bigint, label: string, title: string): ClearSignPlan {
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [TEST_ROUTER, amount],
  });
  return {
    id: "testloop.approve",
    title,
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [{ label, to: token, data, value: 0n }],
  };
}

export function planDeployTax(): ClearSignPlan {
  return {
    id: "testloop.deploy-tax",
    title: "Deploy tax coin",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Deploy Tax Coin (TAXX). It burns 1% of every transfer",
        data: taxCoinInitCode(TAX_SUPPLY),
        value: 0n,
      },
    ],
  };
}

export function planWrap(): ClearSignPlan {
  const data = encodeFunctionData({ abi: wplsAbi, functionName: "deposit" });
  return {
    id: "testloop.wrap",
    title: "Wrap PLS",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Wrap 0.25 PLS into WPLS",
        to: TEST_WPLS,
        data,
        value: WRAP_PLS,
      },
    ],
  };
}

export function planApproveTaxFor(token: Address): ClearSignPlan {
  return approvePlan(token, TAX_LIQ, "Approve 50,000 TAXX for the new pool", "Approve tax coin");
}

export function planApproveTaxSell(token: Address): ClearSignPlan {
  return approvePlan(token, TAX_SELL, "Approve 1,000 TAXX for the sell", "Approve the tax sell");
}

export function planApproveWpls(): ClearSignPlan {
  return approvePlan(
    TEST_WPLS,
    WPLS_LIQ,
    "Approve 0.2 WPLS for the tax pool",
    "Approve wrapped PLS",
  );
}

export function planApproveLp(pair: Address, amount: bigint): ClearSignPlan {
  return approvePlan(pair, amount, "Approve half the pool receipt", "Approve the pool receipt");
}

export function planAddTax(token: Address, receiver: Address): ClearSignPlan {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "addLiquidity",
    args: [
      token,
      TEST_WPLS,
      TAX_LIQ,
      WPLS_LIQ,
      min90(TAX_LIQ),
      min90(WPLS_LIQ),
      receiver,
      deadline(),
    ],
  });
  return {
    id: "testloop.add-tax",
    title: "Open TAXX / WPLS pool",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Add 50,000 TAXX and 0.2 WPLS",
        to: TEST_ROUTER,
        data,
        value: 0n,
        payTo: receiver,
      },
    ],
  };
}

export function planBuyTax(token: Address, receiver: Address, amountOutMin: bigint): ClearSignPlan {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "swapExactETHForTokensSupportingFeeOnTransferTokens",
    args: [amountOutMin, [TEST_WPLS, token], receiver, deadline()],
  });
  return {
    id: "testloop.buy-tax",
    title: "Buy the taxed coin",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Buy TAXX with 0.05 PLS. The 1% burn is allowed",
        to: TEST_ROUTER,
        data,
        value: TAX_BUY,
        payTo: receiver,
      },
    ],
  };
}

export function planSellTax(token: Address, receiver: Address, amountOutMin: bigint): ClearSignPlan {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "swapExactTokensForETHSupportingFeeOnTransferTokens",
    args: [TAX_SELL, amountOutMin, [token, TEST_WPLS], receiver, deadline()],
  });
  return {
    id: "testloop.sell-tax",
    title: "Sell the taxed coin",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Sell 1,000 TAXX for PLS. The 1% burn is allowed",
        to: TEST_ROUTER,
        data,
        value: 0n,
        payTo: receiver,
      },
    ],
  };
}

export function planRemove(
  sand: Address,
  liquidity: bigint,
  sandMin: bigint,
  plsMin: bigint,
  receiver: Address,
): ClearSignPlan {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "removeLiquidityETH",
    args: [sand, liquidity, sandMin, plsMin, receiver, deadline()],
  });
  return {
    id: "testloop.remove",
    title: "Pull half the SAND pool",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Remove half the SAND liquidity. PLS comes back",
        to: TEST_ROUTER,
        data,
        value: 0n,
        payTo: receiver,
      },
    ],
  };
}

export function planExact(
  sand: Address,
  receiver: Address,
  value: bigint,
): ClearSignPlan {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "swapETHForExactTokens",
    args: [EXACT_SAND, [TEST_WPLS, sand], receiver, deadline()],
  });
  return {
    id: "testloop.exact",
    title: "Buy an exact 100 SAND",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Buy exactly 100 SAND. Spare PLS is returned",
        to: TEST_ROUTER,
        data,
        value,
        payTo: receiver,
      },
    ],
  };
}

export function planDeployBadge(): ClearSignPlan {
  return {
    id: "testloop.deploy-badge",
    title: "Deploy the badge",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Deploy Sandbox Badge. This is not the pool receipt",
        data: BADGE_CREATION,
        value: 0n,
      },
    ],
  };
}

export function planMint(badge: Address): ClearSignPlan {
  const data = encodeFunctionData({ abi: badgeAbi, functionName: "mint" });
  return {
    id: "testloop.mint",
    title: "Mint badge 0",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [{ label: "Mint badge 0 to this address", to: badge, data, value: 0n }],
  };
}

export function planTransferBadge(badge: Address, to: Address): ClearSignPlan {
  const data = encodeFunctionData({
    abi: badgeAbi,
    functionName: "transfer",
    args: [to, BADGE_ID],
  });
  return {
    id: "testloop.transfer",
    title: "Send the badge",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [{ label: "Send badge 0 to this same address", to: badge, data, value: 0n, payTo: to }],
  };
}

export function planBurn(badge: Address): ClearSignPlan {
  const data = encodeFunctionData({
    abi: badgeAbi,
    functionName: "burn",
    args: [BADGE_ID],
  });
  return {
    id: "testloop.burn",
    title: "Burn the badge",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [{ label: "Burn badge 0", to: badge, data, value: 0n }],
  };
}

export function planRevoke(token: Address, label: string): ClearSignPlan {
  return approvePlan(token, 0n, label, "Revoke an approval");
}
