/**
 * On-chain reads and quote helpers for the extended testnet loop.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  erc20Abi,
  getAddress,
  isAddress,
  type Address,
  type Hex,
} from "viem";
import { rpcCall } from "../lib/rpcCall";
import {
  quoteMinOut,
  readTestPair,
  TEST_ROUTER,
  TEST_WPLS,
} from "./testMarket";
import {
  EXACT_SAND,
  EXACT_VALUE_CAP,
  badgeAbi,
  reservesAbi,
  routerAbi,
  type LoopBag,
  type LoopSaved,
} from "./testLoopTypes";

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
  if (
    !call.ok ||
    typeof call.result !== "string" ||
    !call.result.startsWith("0x") ||
    call.result === "0x"
  ) {
    return null;
  }
  try {
    return BigInt(call.result);
  } catch {
    return null;
  }
}

function readFail(detail: string): { ok: false; error: string } {
  return { ok: false, error: `Chain read failed. ${detail}` };
}

function safeSavedAddress(raw: string | null): Address | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return isAddress(trimmed) ? getAddress(trimmed) : null;
}

async function hasContractCode(
  rpcUrl: string,
  target: Address,
  detail: string,
): Promise<{ ok: true; hasCode: boolean } | { ok: false; error: string }> {
  const code = await rpcCall<Hex>(rpcUrl, "eth_getCode", [target, "latest"], {
    user: true,
    bypassCache: true,
  });
  if (!code.ok) return readFail(detail);
  const hex = typeof code.result === "string" ? code.result : "";
  return { ok: true, hasCode: Boolean(hex && hex !== "0x" && hex !== "0x0") };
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
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "Exact quote returned empty data" };
  }
  try {
    const amounts = decodeFunctionResult({
      abi: routerAbi,
      functionName: "getAmountsIn",
      data: call.result,
    });
    const amountIn = amounts[0] ?? 0n;
    if (amountIn <= 0n) return { ok: false, error: "Exact quote was zero" };
    const value = (amountIn * 12n + 9n) / 10n;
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
  const sandPair = await readTestPair(rpcUrl, sand, TEST_WPLS);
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
  const ownerBalData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [owner],
  });
  const routerAllowData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "allowance",
    args: [owner, TEST_ROUTER],
  });
  const [sandBal, sandAllowance, wpls, wplsAllowance] = await Promise.all([
    readUint(rpcUrl, sand, ownerBalData),
    readUint(rpcUrl, sand, routerAllowData),
    readUint(rpcUrl, TEST_WPLS, ownerBalData),
    readUint(rpcUrl, TEST_WPLS, routerAllowData),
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
    const pairBalData = encodeFunctionData({
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [pair],
    });
    const [lpBal, supply, allowance, reserveCall, sandOnPair, wplsOnPair] = await Promise.all([
      readUint(rpcUrl, pair, ownerBalData),
      readUint(rpcUrl, pair, supplyData),
      readUint(rpcUrl, pair, routerAllowData),
      rpcCall<Hex>(rpcUrl, "eth_call", [{ to: pair, data: reservesData }, "latest"], {
        user: true,
        bypassCache: true,
      }),
      readUint(rpcUrl, sand, pairBalData),
      readUint(rpcUrl, TEST_WPLS, pairBalData),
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
  const tax = safeSavedAddress(saved.tax);
  let taxCode = false;
  let taxBal = 0n;
  let taxAllowance = 0n;
  let taxInPair = 0n;
  if (tax) {
    const codeCheck = await hasContractCode(
      rpcUrl,
      tax,
      "Tax coin check did not come back. Nothing was sent.",
    );
    if (!codeCheck.ok) return codeCheck;
    taxCode = codeCheck.hasCode;
    if (taxCode) {
      const [bal, allowance] = await Promise.all([
        readUint(rpcUrl, tax, ownerBalData),
        readUint(rpcUrl, tax, routerAllowData),
      ]);
      if (bal == null || allowance == null) {
        return readFail("Tax coin balances did not come back. Nothing was sent.");
      }
      taxBal = bal;
      taxAllowance = allowance;
      const taxPair = await readTestPair(rpcUrl, tax, TEST_WPLS);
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
  const badge = safeSavedAddress(saved.badge);
  let badgeCode = false;
  let minted = 0n;
  let badgeBal = 0n;
  if (badge) {
    const codeCheck = await hasContractCode(
      rpcUrl,
      badge,
      "Badge check did not come back. Nothing was sent.",
    );
    if (!codeCheck.ok) return codeCheck;
    badgeCode = codeCheck.hasCode;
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
