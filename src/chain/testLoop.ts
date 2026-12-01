/**
 * Continuation of the testnet market: pull half the pool, trade a taxed coin,
 * exact-out the clean pool, mint one badge, then revoke approvals.
 * Same PulseX v2 router. Not a new AMM.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  erc20Abi,
  getAddress,
  parseAbi,
  parseEther,
  type Address,
  type Hex,
} from "viem";
import type { ClearSignPlan } from "../lab/clearSignFlow";
import { rpcCall } from "../lib/rpcCall";
import { BADGE_CREATION } from "./sandboxBadge";
import { taxCoinInitCode } from "./taxCoin";
import {
  PULSE_TEST_CHAIN_ID,
  TEST_FACTORY,
  TEST_ROUTER,
  TEST_WPLS,
  quoteMinOut,
} from "./testMarket";

export const TAX_SUPPLY = parseEther("1000000");
export const TAX_LIQ = parseEther("50000");
export const WPLS_LIQ = parseEther("0.2");
export const WRAP_PLS = parseEther("0.25");
export const TAX_BUY = parseEther("0.05");
export const TAX_SELL = parseEther("1000");
export const EXACT_SAND = parseEther("100");
/** Padded exact-out above this is a bad quote. Do not attach it. */
const EXACT_VALUE_CAP = parseEther("0.05");
export const BADGE_ID = 0n;

const ZERO = "0x0000000000000000000000000000000000000000" as Address;

const routerAbi = parseAbi([
  "function addLiquidity(address tokenA, address tokenB, uint256 amountADesired, uint256 amountBDesired, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline)",
  "function removeLiquidityETH(address token, uint256 liquidity, uint256 amountTokenMin, uint256 amountETHMin, address to, uint256 deadline)",
  "function swapExactETHForTokensSupportingFeeOnTransferTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable",
  "function swapExactTokensForETHSupportingFeeOnTransferTokens(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline)",
  "function swapETHForExactTokens(uint256 amountOut, address[] path, address to, uint256 deadline) payable",
  "function getAmountsIn(uint256 amountOut, address[] path) view returns (uint256[] amounts)",
]);

const factoryAbi = parseAbi([
  "function getPair(address tokenA, address tokenB) view returns (address pair)",
]);

const reservesAbi = parseAbi([
  "function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
]);

const wplsAbi = parseAbi(["function deposit() payable"]);

const badgeAbi = parseAbi([
  "function mint() returns (uint256)",
  "function transfer(address to, uint256 id)",
  "function burn(uint256 id)",
  "function ownerOf(uint256 id) view returns (address)",
  "function minted() view returns (uint256)",
  "function balanceOf(address owner) view returns (uint256)",
]);

export type LoopStep =
  | "wait"
  | "approve-lp"
  | "remove"
  | "deploy-tax"
  | "wrap"
  | "approve-tax"
  | "approve-wpls"
  | "add-tax"
  | "buy-tax"
  | "approve-tax-sell"
  | "sell-tax"
  | "exact-sand"
  | "deploy-badge"
  | "mint"
  | "transfer-badge"
  | "burn"
  | "revoke-sand"
  | "revoke-tax"
  | "revoke-wpls"
  | "revoke-lp"
  | "shipped";

export type LoopSaved = {
  lpStart: string | null;
  tax: string | null;
  badge: string | null;
  bought: boolean;
  sold: boolean;
  exact: boolean;
  sent: boolean;
};

/** Browser record of the long testnet loop. Keyed by owner address. */
export const TEST_LOOP_STORE = "pulse-sandbox.testLoop.v1";

export const EMPTY_LOOP: LoopSaved = {
  lpStart: null,
  tax: null,
  badge: null,
  bought: false,
  sold: false,
  exact: false,
  sent: false,
};

export type LoopBag = {
  pls: bigint;
  pair: Address | null;
  lp: bigint;
  lpSupply: bigint;
  lpAllowance: bigint;
  sandReserve: bigint;
  wplsReserve: bigint;
  sandBal: bigint;
  sandAllowance: bigint;
  wpls: bigint;
  wplsAllowance: bigint;
  taxCode: boolean;
  taxBal: bigint;
  taxAllowance: bigint;
  taxInPair: bigint;
  badgeCode: boolean;
  minted: bigint;
  badgeBal: bigint;
};

function deadline(): bigint {
  return BigInt(Math.floor(Date.now() / 1000) + 20 * 60);
}

function min90(amount: bigint): bigint {
  return (amount * 90n) / 100n;
}

/** null means the call failed. A real zero balance is 0n, never null. */
async function readUint(
  rpcUrl: string,
  to: Address,
  data: Hex,
): Promise<bigint | null> {
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [{ to, data }, "latest"], {
    user: true,
    bypassCache: true,
  });
  if (!call.ok || !call.result || call.result === "0x") return null;
  try {
    return BigInt(call.result);
  } catch {
    return null;
  }
}

function readFail(detail: string): { ok: false; error: string } {
  return { ok: false, error: `Chain read failed. ${detail}` };
}

async function readPair(
  rpcUrl: string,
  a: Address,
  b: Address,
): Promise<{ ok: true; pair: Address | null } | { ok: false; error: string }> {
  const data = encodeFunctionData({
    abi: factoryAbi,
    functionName: "getPair",
    args: [a, b],
  });
  const call = await rpcCall<Hex>(
    rpcUrl,
    "eth_call",
    [{ to: TEST_FACTORY, data }, "latest"],
    { user: true, bypassCache: true },
  );
  if (!call.ok) return readFail(call.error || "Pair lookup failed");
  if (!call.result || call.result === "0x") return readFail("Pair lookup returned nothing");
  const pair = getAddress(`0x${call.result.slice(-40)}`);
  return { ok: true, pair: pair === ZERO ? null : pair };
}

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

export async function supportingMin(
  rpcUrl: string,
  amountIn: bigint,
  path: Address[],
): Promise<{ ok: true; minOut: bigint } | { ok: false; error: string }> {
  const quoted = await quoteMinOut(rpcUrl, amountIn, path);
  if (!quoted.ok) return quoted;
  return { ok: true, minOut: (quoted.minOut * 90n) / 95n };
}

export async function exactValue(
  rpcUrl: string,
  sand: Address,
): Promise<{ ok: true; value: bigint } | { ok: false; error: string }> {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "getAmountsIn",
    args: [EXACT_SAND, [TEST_WPLS, sand]],
  });
  const call = await rpcCall<Hex>(
    rpcUrl,
    "eth_call",
    [{ to: TEST_ROUTER, data }, "latest"],
    { user: true, bypassCache: true },
  );
  if (!call.ok) return call;
  try {
    const amounts = decodeFunctionResult({
      abi: routerAbi,
      functionName: "getAmountsIn",
      data: call.result,
    });
    const amountIn = amounts[0] ?? 0n;
    if (amountIn <= 0n) return { ok: false, error: "Exact quote was zero" };
    const value = (amountIn * 12n) / 10n;
    if (value > EXACT_VALUE_CAP) {
      return { ok: false, error: "Exact SAND quote is too expensive" };
    }
    return { ok: true, value };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "exact quote failed" };
  }
}

export async function readLoop(
  rpcUrl: string,
  owner: Address,
  sand: Address,
  saved: LoopSaved,
): Promise<{ ok: true; bag: LoopBag } | { ok: false; error: string }> {
  const plsCall = await rpcCall<Hex>(rpcUrl, "eth_getBalance", [owner, "latest"], {
    user: true,
    bypassCache: true,
  });
  if (!plsCall.ok) return plsCall;
  let pls = 0n;
  try {
    pls = BigInt(plsCall.result);
  } catch {
    return { ok: false, error: "bad PLS balance" };
  }
  const sandPair = await readPair(rpcUrl, sand, TEST_WPLS);
  if (!sandPair.ok) return sandPair;
  const pair = sandPair.pair;
  const empty: LoopBag = {
    pls,
    pair,
    lp: 0n,
    lpSupply: 0n,
    lpAllowance: 0n,
    sandReserve: 0n,
    wplsReserve: 0n,
    sandBal: 0n,
    sandAllowance: 0n,
    wpls: 0n,
    wplsAllowance: 0n,
    taxCode: false,
    taxBal: 0n,
    taxAllowance: 0n,
    taxInPair: 0n,
    badgeCode: false,
    minted: 0n,
    badgeBal: 0n,
  };
  const sandBalData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [owner],
  });
  const sandAllowData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "allowance",
    args: [owner, TEST_ROUTER],
  });
  const wplsBalData = sandBalData;
  const wplsAllowData = sandAllowData;
  const [sandBal, sandAllowance, wpls, wplsAllowance] = await Promise.all([
    readUint(rpcUrl, sand, sandBalData),
    readUint(rpcUrl, sand, sandAllowData),
    readUint(rpcUrl, TEST_WPLS, wplsBalData),
    readUint(rpcUrl, TEST_WPLS, wplsAllowData),
  ]);
  if (sandBal == null || sandAllowance == null || wpls == null || wplsAllowance == null) {
    return readFail("Wallet balances did not come back. Nothing was sent.");
  }
  let lp = 0n;
  let lpSupply = 0n;
  let lpAllowance = 0n;
  let sandReserve = 0n;
  let wplsReserve = 0n;
  if (pair) {
    const supplyData = encodeFunctionData({ abi: erc20Abi, functionName: "totalSupply" });
    const reservesData = encodeFunctionData({ abi: reservesAbi, functionName: "getReserves" });
    const [lpBal, supply, allowance, reserveCall, sandOnPair, wplsOnPair] = await Promise.all([
      readUint(rpcUrl, pair, sandBalData),
      readUint(rpcUrl, pair, supplyData),
      readUint(rpcUrl, pair, sandAllowData),
      rpcCall<Hex>(rpcUrl, "eth_call", [{ to: pair, data: reservesData }, "latest"], {
        user: true,
        bypassCache: true,
      }),
      readUint(rpcUrl, sand, encodeFunctionData({
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [pair],
      })),
      readUint(rpcUrl, TEST_WPLS, encodeFunctionData({
        abi: erc20Abi,
        functionName: "balanceOf",
        args: [pair],
      })),
    ]);
    if (
      lpBal == null ||
      supply == null ||
      allowance == null ||
      sandOnPair == null ||
      wplsOnPair == null
    ) {
      return readFail("Pool balances did not come back. Nothing was sent.");
    }
    lp = lpBal;
    lpSupply = supply;
    lpAllowance = allowance;
    sandReserve = sandOnPair;
    wplsReserve = wplsOnPair;
    if (reserveCall.ok && reserveCall.result && reserveCall.result !== "0x") {
      try {
        const reserves = decodeFunctionResult({
          abi: reservesAbi,
          functionName: "getReserves",
          data: reserveCall.result,
        });
        const sandIs0 = sand.toLowerCase() < TEST_WPLS.toLowerCase();
        sandReserve = sandIs0 ? reserves[0] : reserves[1];
        wplsReserve = sandIs0 ? reserves[1] : reserves[0];
      } catch {
        /* balances already stored */
      }
    }
  }
  const tax = saved.tax && saved.tax.startsWith("0x") ? getAddress(saved.tax) : null;
  let taxCode = false;
  let taxBal = 0n;
  let taxAllowance = 0n;
  let taxInPair = 0n;
  if (tax) {
    const code = await rpcCall<Hex>(rpcUrl, "eth_getCode", [tax, "latest"], {
      user: true,
      bypassCache: true,
    });
    taxCode = Boolean(code.ok && code.result && code.result !== "0x");
    if (taxCode) {
      const [bal, allowance] = await Promise.all([
        readUint(rpcUrl, tax, sandBalData),
        readUint(rpcUrl, tax, sandAllowData),
      ]);
      if (bal == null || allowance == null) {
        return readFail("Tax coin balances did not come back. Nothing was sent.");
      }
      taxBal = bal;
      taxAllowance = allowance;
      const taxPair = await readPair(rpcUrl, tax, TEST_WPLS);
      if (!taxPair.ok) return taxPair;
      if (taxPair.pair) {
        const inPair = await readUint(
          rpcUrl,
          tax,
          encodeFunctionData({
            abi: erc20Abi,
            functionName: "balanceOf",
            args: [taxPair.pair],
          }),
        );
        if (inPair == null) {
          return readFail("Tax pool balance did not come back. Nothing was sent.");
        }
        taxInPair = inPair;
      }
    }
  }
  const badge = saved.badge && saved.badge.startsWith("0x") ? getAddress(saved.badge) : null;
  let badgeCode = false;
  let minted = 0n;
  let badgeBal = 0n;
  if (badge) {
    const code = await rpcCall<Hex>(rpcUrl, "eth_getCode", [badge, "latest"], {
      user: true,
      bypassCache: true,
    });
    badgeCode = Boolean(code.ok && code.result && code.result !== "0x");
    if (badgeCode) {
      const [count, held] = await Promise.all([
        readUint(
          rpcUrl,
          badge,
          encodeFunctionData({ abi: badgeAbi, functionName: "minted" }),
        ),
        readUint(
          rpcUrl,
          badge,
          encodeFunctionData({ abi: badgeAbi, functionName: "balanceOf", args: [owner] }),
        ),
      ]);
      if (count == null || held == null) {
        return readFail("Badge balances did not come back. Nothing was sent.");
      }
      minted = count;
      badgeBal = held;
    }
  }
  return {
    ok: true,
    bag: {
      ...empty,
      sandBal,
      sandAllowance,
      wpls,
      wplsAllowance,
      lp,
      lpSupply,
      lpAllowance,
      sandReserve,
      wplsReserve,
      taxCode,
      taxBal,
      taxAllowance,
      taxInPair,
      badgeCode,
      minted,
      badgeBal,
    },
  };
}

export function pullAmount(bag: LoopBag, saved: LoopSaved): bigint {
  const start = saved.lpStart ? BigInt(saved.lpStart) : bag.lp;
  const half = start / 2n;
  if (half <= 0n || bag.lp < half) return bag.lp;
  return half;
}

export function nextLoopStep(bag: LoopBag, saved: LoopSaved): LoopStep {
  if (!saved.lpStart) return "wait";
  const start = BigInt(saved.lpStart);
  const stillIn = bag.lp > (start * 60n) / 100n;
  if (stillIn) {
    const half = pullAmount(bag, saved);
    if (half <= 0n) return "wait";
    if (bag.lpAllowance < half) return "approve-lp";
    return "remove";
  }
  if (!saved.tax || !bag.taxCode) return "deploy-tax";
  if (bag.taxInPair === 0n) {
    if (bag.wpls < WPLS_LIQ) return "wrap";
    if (bag.taxAllowance < TAX_LIQ) return "approve-tax";
    if (bag.wplsAllowance < WPLS_LIQ) return "approve-wpls";
    return "add-tax";
  }
  if (!saved.bought) return "buy-tax";
  if (!saved.sold) {
    if (bag.taxAllowance < TAX_SELL) return "approve-tax-sell";
    return "sell-tax";
  }
  if (!saved.exact) return "exact-sand";
  if (!saved.badge || !bag.badgeCode) return "deploy-badge";
  if (bag.minted === 0n) return "mint";
  if (!saved.sent) return "transfer-badge";
  if (bag.badgeBal > 0n) return "burn";
  if (bag.sandAllowance > 0n) return "revoke-sand";
  if (bag.taxAllowance > 0n) return "revoke-tax";
  if (bag.wplsAllowance > 0n) return "revoke-wpls";
  if (bag.lpAllowance > 0n) return "revoke-lp";
  return "shipped";
}

export function loopLabel(step: LoopStep): string {
  switch (step) {
    case "wait":
      return "Reading wallet…";
    case "approve-lp":
      return "Approve the pool receipt";
    case "remove":
      return "Pull half the pool";
    case "deploy-tax":
      return "Deploy tax coin";
    case "wrap":
      return "Wrap 0.25 PLS";
    case "approve-tax":
      return "Approve tax coin";
    case "approve-wpls":
      return "Approve wrapped PLS";
    case "add-tax":
      return "Open the tax pool";
    case "buy-tax":
      return "Buy the taxed coin";
    case "approve-tax-sell":
      return "Approve the tax sell";
    case "sell-tax":
      return "Sell the taxed coin";
    case "exact-sand":
      return "Buy exact SAND";
    case "deploy-badge":
      return "Deploy the badge";
    case "mint":
      return "Mint the badge";
    case "transfer-badge":
      return "Send the badge";
    case "burn":
      return "Burn the badge";
    case "revoke-sand":
      return "Revoke SAND";
    case "revoke-tax":
      return "Revoke tax coin";
    case "revoke-wpls":
      return "Revoke wrapped PLS";
    case "revoke-lp":
      return "Revoke the receipt";
    default:
      return "Loop shipped";
  }
}

/** Native PLS this step still has to attach. */
export function loopValue(step: LoopStep, exactIn: bigint | null): bigint {
  if (step === "wrap") return WRAP_PLS;
  if (step === "buy-tax") return TAX_BUY;
  if (step === "exact-sand") return exactIn ?? parseEther("0.02");
  return 0n;
}

export function removalMins(bag: LoopBag, liquidity: bigint): { sandMin: bigint; plsMin: bigint } {
  if (bag.lpSupply <= 0n) return { sandMin: 0n, plsMin: 0n };
  const sandOut = (liquidity * bag.sandReserve) / bag.lpSupply;
  const plsOut = (liquidity * bag.wplsReserve) / bag.lpSupply;
  return { sandMin: min90(sandOut), plsMin: min90(plsOut) };
}
