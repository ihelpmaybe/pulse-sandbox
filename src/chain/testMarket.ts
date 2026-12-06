/**
 * Pulse testnet v4 market — deploy a plain coin, open a PulseX pool, swap it.
 * Router is the live v2 on chain 943 (factory() has code and pairs). Not a homemade AMM.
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
import { readFairGasPrice } from "./fairGasPrice";
import { sandboxCoinInitCode } from "./sandboxCoin";

export const PULSE_TEST_CHAIN_ID = 943;

/** Browser record of the SAND round trip. Keyed by owner address. */
export const TEST_MARKET_STORE = "pulse-sandbox.testMarket.v1";

/** PulseX v2 router on testnet v4. factory() → 0x3b53…be01, WPLS() → below. */
export const TEST_ROUTER = getAddress(
  "0x636f6407B90661b73b1C0F7e24F4C79f624d0738",
);

export const TEST_WPLS = getAddress(
  "0x70499adEBB11Efd915E3b69E700c331778628707",
);

export const TEST_FACTORY = getAddress(
  "0x3b53e9270d0210214b9c242eb16c252474c5be01",
);

export const COIN_SUPPLY = parseEther("1000000");
export const LIQ_TOKEN = parseEther("100000");
export const LIQ_PLS = parseEther("1");
export const BUY_PLS = parseEther("0.2");
export const SELL_TOKEN = parseEther("1000");

export type TestMarketMove =
  | "deploy"
  | "approve-liq"
  | "liquidity"
  | "buy"
  | "approve-sell"
  | "sell";

const routerAbi = parseAbi([
  "function getAmountsOut(uint256 amountIn, address[] path) view returns (uint256[] amounts)",
  "function addLiquidityETH(address token, uint256 amountTokenDesired, uint256 amountTokenMin, uint256 amountETHMin, address to, uint256 deadline) payable",
  "function swapExactETHForTokens(uint256 amountOutMin, address[] path, address to, uint256 deadline) payable",
  "function swapExactTokensForETH(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline)",
]);

const factoryAbi = parseAbi([
  "function getPair(address tokenA, address tokenB) view returns (address pair)",
]);

export async function readTestPair(
  rpcUrl: string,
  a: Address,
  b: Address,
): Promise<{ ok: true; pair: Address | null } | { ok: false; error: string }> {
  const data = encodeFunctionData({ abi: factoryAbi, functionName: "getPair", args: [a, b] });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [{ to: TEST_FACTORY, data }, "latest"], {
    user: true,
    bypassCache: true,
  });
  if (!call.ok) return call;
  if (typeof call.result !== "string" || !/^0x0{24}[0-9a-fA-F]{40}$/.test(call.result)) {
    return { ok: false, error: "Pool lookup returned an invalid address word" };
  }
  const pair = decodeFunctionResult({ abi: factoryAbi, functionName: "getPair", data: call.result });
  return { ok: true, pair: pair === "0x0000000000000000000000000000000000000000" ? null : pair };
}

function deadline(): bigint {
  return BigInt(Math.floor(Date.now() / 1000) + 20 * 60);
}

function min99(amount: bigint): bigint {
  return (amount * 99n) / 100n;
}

export function prepareSandboxDeploy(): ClearSignPlan {
  return {
    id: "testmarket.deploy",
    title: "Deploy Sandbox Coin",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Deploy Sandbox Coin (SAND) to this address",
        data: sandboxCoinInitCode(COIN_SUPPLY),
        value: 0n,
      },
    ],
  };
}

export function prepareSandboxApprove(
  token: Address,
  amount: bigint,
  label: string,
): ClearSignPlan {
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [TEST_ROUTER, amount],
  });
  return {
    id: "testmarket.approve",
    title: "Approve SAND for PulseX",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label,
        to: token,
        data,
        value: 0n,
      },
    ],
  };
}

export function prepareAddLiquidity(
  token: Address,
  receiver: Address,
): ClearSignPlan {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "addLiquidityETH",
    args: [token, LIQ_TOKEN, min99(LIQ_TOKEN), min99(LIQ_PLS), receiver, deadline()],
  });
  return {
    id: "testmarket.liquidity",
    title: "Open SAND / PLS pool",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Add 1 PLS and 100,000 SAND to a new pool",
        to: TEST_ROUTER,
        data,
        value: LIQ_PLS,
        payTo: receiver,
      },
    ],
  };
}

export function prepareBuy(
  token: Address,
  receiver: Address,
  amountOutMin: bigint,
): ClearSignPlan {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "swapExactETHForTokens",
    args: [amountOutMin, [TEST_WPLS, token], receiver, deadline()],
  });
  return {
    id: "testmarket.buy",
    title: "Buy SAND with PLS",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Swap 0.2 PLS for SAND",
        to: TEST_ROUTER,
        data,
        value: BUY_PLS,
        payTo: receiver,
      },
    ],
  };
}

export function prepareSell(
  token: Address,
  receiver: Address,
  amountOutMin: bigint,
): ClearSignPlan {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "swapExactTokensForETH",
    args: [SELL_TOKEN, amountOutMin, [token, TEST_WPLS], receiver, deadline()],
  });
  return {
    id: "testmarket.sell",
    title: "Sell SAND for PLS",
    broadcastChainId: PULSE_TEST_CHAIN_ID,
    steps: [
      {
        label: "Swap 1,000 SAND for PLS",
        to: TEST_ROUTER,
        data,
        value: 0n,
        payTo: receiver,
      },
    ],
  };
}

async function readUint(
  rpcUrl: string,
  to: Address,
  data: Hex,
): Promise<{ ok: true; value: bigint } | { ok: false; error: string }> {
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [{ to, data }, "latest"], {
    user: true,
    bypassCache: true,
  });
  if (!call.ok) return call;
  if (!call.result || call.result === "0x") return { ok: true, value: 0n };
  try {
    return { ok: true, value: BigInt(call.result) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "bad number" };
  }
}

export type TestMarketBag = {
  pls: bigint;
  tokenCode: boolean;
  tokenBal: bigint;
  allowance: bigint;
  pairTokens: bigint;
};

export async function readTestMarket(
  rpcUrl: string,
  owner: Address,
  token: Address | null,
): Promise<{ ok: true; bag: TestMarketBag } | { ok: false; error: string }> {
  const plsCall = await rpcCall<Hex>(rpcUrl, "eth_getBalance", [owner, "latest"], {
    user: true,
    bypassCache: true,
  });
  if (!plsCall.ok) return plsCall;
  let pls: bigint;
  try {
    pls = BigInt(plsCall.result);
  } catch {
    return { ok: false, error: "bad PLS balance" };
  }
  if (!token) {
    return {
      ok: true,
      bag: { pls, tokenCode: false, tokenBal: 0n, allowance: 0n, pairTokens: 0n },
    };
  }
  const code = await rpcCall<Hex>(rpcUrl, "eth_getCode", [token, "latest"], {
    user: true,
    bypassCache: true,
  });
  if (!code.ok) return code;
  const tokenCode = Boolean(code.result && code.result !== "0x");
  if (!tokenCode) {
    return {
      ok: true,
      bag: { pls, tokenCode: false, tokenBal: 0n, allowance: 0n, pairTokens: 0n },
    };
  }
  const balData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [owner],
  });
  const allowData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "allowance",
    args: [owner, TEST_ROUTER],
  });
  const [bal, allowance, pairCall] = await Promise.all([
    readUint(rpcUrl, token, balData),
    readUint(rpcUrl, token, allowData),
    readTestPair(rpcUrl, token, TEST_WPLS),
  ]);
  if (!bal.ok) return bal;
  if (!allowance.ok) return allowance;
  if (!pairCall.ok) return pairCall;
  let pairTokens = 0n;
  if (pairCall.pair) {
    const pairBal = encodeFunctionData({
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [pairCall.pair],
    });
    const held = await readUint(rpcUrl, token, pairBal);
    if (!held.ok) return held;
    pairTokens = held.value;
  }
  return {
    ok: true,
    bag: {
      pls,
      tokenCode: true,
      tokenBal: bal.value,
      allowance: allowance.value,
      pairTokens,
    },
  };
}

export async function quoteMinOut(
  rpcUrl: string,
  amountIn: bigint,
  path: Address[],
): Promise<{ ok: true; minOut: bigint } | { ok: false; error: string }> {
  const data = encodeFunctionData({
    abi: routerAbi,
    functionName: "getAmountsOut",
    args: [amountIn, path],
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
      functionName: "getAmountsOut",
      data: call.result,
    });
    const out = amounts[amounts.length - 1] ?? 0n;
    if (out <= 0n) return { ok: false, error: "Pool quote was zero" };
    return { ok: true, minOut: (out * 95n) / 100n };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "quote failed" };
  }
}

const GAS_UNITS: Record<TestMarketMove, bigint> = {
  deploy: 1_600_000n,
  "approve-liq": 60_000n,
  liquidity: 280_000n,
  buy: 200_000n,
  "approve-sell": 60_000n,
  sell: 200_000n,
};

const LATER: Record<TestMarketMove, TestMarketMove[]> = {
  deploy: ["deploy", "approve-liq", "liquidity", "buy", "approve-sell", "sell"],
  "approve-liq": ["approve-liq", "liquidity", "buy", "approve-sell", "sell"],
  liquidity: ["liquidity", "buy", "approve-sell", "sell"],
  buy: ["buy", "approve-sell", "sell"],
  "approve-sell": ["approve-sell", "sell"],
  sell: ["sell"],
};

/** PLS that must stay in the wallet so this step and the ones after it can finish. */
export async function testMarketReserve(
  rpcUrl: string,
  step: TestMarketMove,
): Promise<bigint> {
  const price = await readFairGasPrice(rpcUrl);
  let units = 0n;
  for (const name of LATER[step]) units += GAS_UNITS[name];
  let value = (units * price * 12n) / 10n;
  if (step === "deploy" || step === "approve-liq" || step === "liquidity") {
    value += LIQ_PLS;
  }
  if (step !== "approve-sell" && step !== "sell") value += BUY_PLS;
  return value;
}

type Receipt = { status?: string; contractAddress?: string | null };

export async function waitTestReceipt(
  rpcUrl: string,
  hash: string,
): Promise<
  | { ok: true; status: "success" | "reverted"; contractAddress: Address | null }
  | { ok: false; error: string }
> {
  for (let i = 0; i < 20; i += 1) {
    const r = await rpcCall<Receipt | null>(
      rpcUrl,
      "eth_getTransactionReceipt",
      [hash],
      { user: true, bypassCache: true },
    );
    if (r.ok && r.result) {
      const addr = r.result.contractAddress;
      const contractAddress =
        addr && addr !== "0x" && !/^0x0{40}$/i.test(addr)
          ? getAddress(addr)
          : null;
      return {
        ok: true,
        status: r.result.status === "0x0" ? "reverted" : "success",
        contractAddress,
      };
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return { ok: false, error: "That transaction has not landed" };
}
