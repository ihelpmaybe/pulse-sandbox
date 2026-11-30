/**
 * Hoodi (560048) conversion that is actually deployed.
 *
 * Canonical Uniswap routers have no code here. The one Uniswap V2 pair is
 * AToken/BToken with no WETH side, so it cannot take ETH.
 * Verified on rpc.hoodi.ethpandaops.io: WETH.deposit() and the Lido
 * wstETH/WETH vault previewDeposit().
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

export const HOODI_CHAIN_ID = 560048;

/** Wrapped Ether on Hoodi. deposit() payable, 18 decimals. */
export const HOODI_WETH = getAddress(
  "0xE69a5c6dd88cA798b93c3C92fc50c51Fd5305eB4",
);

/** Lido wstETH/WETH vault (hoodi). Asset is HOODI_WETH. */
export const HOODI_VAULT = getAddress(
  "0x6164c61DA999505906ebeD2e99B70BE739578EBA",
);

const wethAbi = [
  {
    type: "function",
    name: "deposit",
    stateMutability: "payable",
    inputs: [],
    outputs: [],
  },
] as const;

const vaultAbi = parseAbi([
  "function previewDeposit(uint256 assets) view returns (uint256)",
  "function deposit(uint256 assets, address receiver) returns (uint256)",
]);

function parseAmount(amountEth: string): bigint | { error: string } {
  let value: bigint;
  try {
    value = parseEther(amountEth.trim());
  } catch {
    return { error: "Enter an ETH amount" };
  }
  if (value <= 0n) return { error: "Amount has to be more than 0" };
  return value;
}

export function prepareHoodiWrap(
  amountEth: string,
): ClearSignPlan | { error: string } {
  const value = parseAmount(amountEth);
  if (typeof value !== "bigint") return value;
  const data = encodeFunctionData({ abi: wethAbi, functionName: "deposit" });
  return {
    id: "hoodi.wrap",
    title: "Wrap ETH → WETH",
    broadcastChainId: HOODI_CHAIN_ID,
    steps: [
      {
        label: `Wrap ${amountEth.trim()} ETH into WETH`,
        to: HOODI_WETH,
        data,
        value,
      },
    ],
  };
}

export function prepareHoodiVaultApprove(
  amountEth: string,
): ClearSignPlan | { error: string } {
  const value = parseAmount(amountEth);
  if (typeof value !== "bigint") return value;
  const data = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [HOODI_VAULT, value],
  });
  return {
    id: "hoodi.approve",
    title: "Approve WETH for the vault",
    broadcastChainId: HOODI_CHAIN_ID,
    steps: [
      {
        label: `Approve ${amountEth.trim()} WETH for the Hoodi vault`,
        to: HOODI_WETH,
        data,
        value: 0n,
      },
    ],
  };
}

export function prepareHoodiVaultDeposit(
  amountEth: string,
  receiver: Address,
): ClearSignPlan | { error: string } {
  const value = parseAmount(amountEth);
  if (typeof value !== "bigint") return value;
  let who: Address;
  try {
    who = getAddress(receiver);
  } catch {
    return { error: "Connect a wallet first" };
  }
  const data = encodeFunctionData({
    abi: vaultAbi,
    functionName: "deposit",
    args: [value, who],
  });
  return {
    id: "hoodi.deposit",
    title: "Deposit WETH for vault shares",
    broadcastChainId: HOODI_CHAIN_ID,
    steps: [
      {
        label: `Deposit ${amountEth.trim()} WETH for vault shares`,
        to: HOODI_VAULT,
        data,
        value: 0n,
        payTo: who,
      },
    ],
  };
}

async function readUintCall(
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
    return {
      ok: false,
      error: e instanceof Error ? e.message : "bad chain number",
    };
  }
}

/** Fresh ETH, WETH, and vault allowance. Skips the short read cache. */
export async function readHoodiPosition(
  rpcUrl: string,
  owner: Address,
): Promise<
  | { ok: true; eth: bigint; weth: bigint; allowance: bigint }
  | { ok: false; error: string }
> {
  const balanceData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [owner],
  });
  const allowanceData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "allowance",
    args: [owner, HOODI_VAULT],
  });
  const [ethCall, weth, allowance] = await Promise.all([
    rpcCall<Hex>(rpcUrl, "eth_getBalance", [owner, "latest"], {
      user: true,
      bypassCache: true,
    }),
    readUintCall(rpcUrl, HOODI_WETH, balanceData),
    readUintCall(rpcUrl, HOODI_WETH, allowanceData),
  ]);
  if (!ethCall.ok) return ethCall;
  if (!weth.ok) return weth;
  if (!allowance.ok) return allowance;
  try {
    return {
      ok: true,
      eth: BigInt(ethCall.result),
      weth: weth.value,
      allowance: allowance.value,
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "bad ETH balance",
    };
  }
}

export type HoodiBag = {
  eth: bigint;
  weth: bigint;
  allowance: bigint;
};

/** Which signature just landed. The next read waits until that field moves. */
export type HoodiMove = "wrap" | "approve" | "deposit";

/**
 * Gas actually used on Hoodi for this path, with headroom.
 * Wrap 44932, approve 46151, deposit 212493 (246693 on the first deposit).
 */
const WRAP_GAS = 55_000n;
const APPROVE_GAS = 55_000n;
const DEPOSIT_GAS = 280_000n;

/** Used only when eth_gasPrice fails. 2 gwei. */
export const HOODI_GAS_FALLBACK_WEI = 2_000_000_000n;

/** Wei to leave in ETH so this step and the ones after it can still pay gas. */
export function hoodiStepFee(
  gasPriceWei: bigint,
  step: HoodiMove,
): bigint {
  const units =
    step === "wrap"
      ? WRAP_GAS + APPROVE_GAS + DEPOSIT_GAS
      : step === "approve"
        ? APPROVE_GAS + DEPOSIT_GAS
        : DEPOSIT_GAS;
  return (units * gasPriceWei * 12n) / 10n;
}

export async function readHoodiGasPrice(rpcUrl: string): Promise<bigint> {
  const price = await readFairGasPrice(rpcUrl);
  return price > 0n ? price : HOODI_GAS_FALLBACK_WEI;
}

function bagCaughtUp(
  move: HoodiMove,
  before: HoodiBag | null,
  bag: HoodiBag,
  amount: bigint,
): boolean {
  if (move === "wrap") return bag.weth >= (before?.weth ?? 0n) + amount;
  if (move === "approve") return bag.allowance >= amount;
  return before ? bag.weth < before.weth : bag.weth < amount;
}

async function pollHoodiReceipt(
  rpcUrl: string,
  hash: string,
): Promise<"success" | "reverted" | null> {
  for (let i = 0; i < 20; i += 1) {
    const r = await rpcCall<{ status?: string } | null>(
      rpcUrl,
      "eth_getTransactionReceipt",
      [hash],
      { user: true, bypassCache: true },
    );
    if (r.ok && r.result) {
      return r.result.status === "0x0" ? "reverted" : "success";
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return null;
}

/**
 * Wait until the receipt is in, then until the balance matches that step.
 * A receipt alone is not enough: the next read can still be the previous block.
 */
export async function readHoodiAfterTx(
  rpcUrl: string,
  owner: Address,
  hash: string,
  before: HoodiBag | null,
  move: HoodiMove,
  amount: bigint,
): Promise<
  | { ok: true; bag: HoodiBag; reverted: boolean; caughtUp: boolean }
  | { ok: false; error: string }
> {
  const status = await pollHoodiReceipt(rpcUrl, hash);
  if (!status) return { ok: false, error: "That transaction has not landed" };
  let last: HoodiBag | null = null;
  for (let i = 0; i < 10; i += 1) {
    const bag = await readHoodiPosition(rpcUrl, owner);
    if (!bag.ok) return bag;
    last = { eth: bag.eth, weth: bag.weth, allowance: bag.allowance };
    if (status === "reverted" || bagCaughtUp(move, before, last, amount)) {
      return { ok: true, bag: last, reverted: status === "reverted", caughtUp: true };
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  if (!last) return { ok: false, error: "Could not read the wallet" };
  return { ok: true, bag: last, reverted: false, caughtUp: false };
}

/** Shares the vault would mint for `assets` of WETH. */
export async function quoteHoodiVaultShares(
  rpcUrl: string,
  assets: bigint,
): Promise<{ ok: true; shares: bigint } | { ok: false; error: string }> {
  const data = encodeFunctionData({
    abi: vaultAbi,
    functionName: "previewDeposit",
    args: [assets],
  });
  const call = await rpcCall<Hex>(
    rpcUrl,
    "eth_call",
    [{ to: HOODI_VAULT, data }, "latest"],
    { user: true },
  );
  if (!call.ok) return call;
  try {
    const shares = decodeFunctionResult({
      abi: vaultAbi,
      functionName: "previewDeposit",
      data: call.result,
    });
    return { ok: true, shares };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "share quote failed",
    };
  }
}
