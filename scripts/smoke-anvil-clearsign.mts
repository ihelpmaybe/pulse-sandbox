/**
 * Anvil / ClearSign encode smoke — no mainnet, no Trezor.
 * Asserts non-empty calldata for representative sovereign prepares.
 * If Anvil :8545 is up (chainId 369), eth_call-simulates each step.
 * `--broadcast` sends WPLS.wrap via Test HD Anvil #0 (fork only).
 */
import { createPublicClient, decodeFunctionData, erc20Abi, http, type Address, type Hex } from "viem";
import { prepareApproveErc20 } from "../src/chain/actions/walletBasics.ts";
import { preparePulsexExactInPlan } from "../src/chain/actions/pulsexSwap.ts";
import { prepareWrapPls } from "../src/chain/actions/wpls.ts";
import {
  parseHexAmount,
  prepareStakeGoodAccounting,
  prepareStakeStart,
} from "../src/chain/hexStakeTx.ts";
import { fetchHexStakeSummary } from "../src/chain/hexStakes.ts";
import { DEFAULT_RPC_URL } from "../src/modules/rpc-endpoints.ts";
import {
  prepareLlAddColl,
  prepareLlCloseVault,
  prepareLlOpenVault,
  prepareLlRedeemUsdl,
  prepareLlRepayUsdl,
  prepareLlSpClaimPlsGain,
  prepareLlSpDeposit,
  prepareLlSpWithdraw,
  prepareLlWithdrawUsdl,
} from "../src/chain/liquidLoans.ts";
import { prepareOmniRelayErc20 } from "../src/chain/omnibridgeTx.ts";
import {
  encodeMasterChefPoolLength,
  prepareFarmDeposit,
} from "../src/chain/pulsexFarm.ts";
import { prepareMaximusTeamClaim } from "../src/chain/maximus.ts";
import { prepareIcosaStakeEnd } from "../src/chain/icosa.ts";
import {
  PHUX_EXAMPLE_POOL_ID,
  phuxPinnedJoinSample,
  phuxPinnedSwapSample,
  preparePhuxVaultJoinGuided,
  preparePhuxVaultSwapGuided,
} from "../src/chain/phux.ts";
import {
  prepareHexGoodAccountingOwnPlan,
  prepareHexGoodAccountingPlan,
} from "../src/chain/actions/hexGoodAccounting.ts";
import {
  preparePhiatBorrowPls,
  preparePhiatDepositPls,
  preparePhiatWithdrawPls,
} from "../src/chain/phiat.ts";
import { preparePhameIncreasePosition } from "../src/chain/phame.ts";
import { preparePcOpenTrove } from "../src/chain/powercityCdp.ts";
import { preparePcLiquidate } from "../src/chain/powercityLiquidate.ts";
import { preparePcSpDeposit } from "../src/chain/powercitySp.ts";
import type { ClearSignPlan } from "../src/lab/clearSignFlow.ts";
import { ANVIL_ACCOUNT_0 } from "../src/lab/anvilKeys.ts";
import { anvilSimBroadcast } from "../src/lab/anvilSimBroadcast.ts";
import { ANVIL_RPC_URL } from "../src/modules/rpc-endpoints.ts";
import { PULSE_COINS } from "../src/modules/coins.ts";

const WPLS_HEX_LP =
  "0x19bb45a7270177e303dee6eaa6f5ad700812ba98" as const satisfies Address;

const SELECTOR_MIN_LEN = 10; // 0x + 4-byte selector

function assertNonEmptyCalldata(data: Hex, label: string): void {
  const d = data.trim();
  if (!d.startsWith("0x") || d.length < SELECTOR_MIN_LEN) {
    throw new Error(`${label}: missing or empty calldata (${d})`);
  }
}

function assertPlan(name: string, result: ClearSignPlan | { error: string }): ClearSignPlan {
  if ("error" in result) throw new Error(`${name}: ${result.error}`);
  if (!result.steps.length) throw new Error(`${name}: no steps`);
  for (const s of result.steps) {
    assertNonEmptyCalldata(s.data, `${name} · ${s.label}`);
    if (!/^0x[a-fA-F0-9]{40}$/.test(s.to)) {
      throw new Error(`${name}: bad to ${s.to}`);
    }
  }
  return result;
}

function assertReject(name: string, result: ClearSignPlan | { error: string }): void {
  if (!("error" in result)) {
    throw new Error(`${name}: expected reject, got ${result.steps.length} step(s)`);
  }
}

function assertPreparedTx(
  name: string,
  tx: { data: Hex; to: Address },
): void {
  assertNonEmptyCalldata(tx.data, name);
  if (!/^0x[a-fA-F0-9]{40}$/.test(tx.to)) {
    throw new Error(`${name}: bad to ${tx.to}`);
  }
}

type Case = { name: string; plan: ClearSignPlan };
type ReadCase = { name: string; to: Address; data: Hex };

function buildCases(): Case[] {
  const wpls = PULSE_COINS.find((c) => c.id === "wpls");
  const hex = PULSE_COINS.find((c) => c.id === "hex");
  if (!wpls || !hex) throw new Error("missing core coins");

  const hearts = parseHexAmount("10000");
  if (!hearts) throw new Error("hex: bad fixture hearts");
  const stake = prepareStakeStart(hearts, 365);
  assertPreparedTx("hex.stakeStart", stake);
  const gaRaw = prepareStakeGoodAccounting(ANVIL_ACCOUNT_0, 0, 1);
  assertPreparedTx("hex.stakeGoodAccounting", gaRaw);

  const cases: Case[] = [
    {
      name: "dex.pulsex.swapExactIn",
      plan: assertPlan(
        "pulsex-exact-in",
        preparePulsexExactInPlan({
          tokenIn: wpls,
          tokenOut: hex,
          amountInHuman: "100",
          amountOut: 50_000_000_000n,
          recipient: ANVIL_ACCOUNT_0,
          slippageBps: 100,
        }),
      ),
    },
    {
      name: "wallet.wrapPls",
      plan: assertPlan("wrap-wpls", prepareWrapPls("1")),
    },
    {
      name: "hex.stakeStart",
      plan: {
        id: "hex.stakeStart",
        title: "HEX stakeStart (smoke)",
        steps: [
          {
            label: stake.label,
            to: stake.to,
            data: stake.data,
            value: stake.value,
          },
        ],
      },
    },
    {
      name: "lend.liquidloans.open",
      plan: assertPlan(
        "ll-open",
        prepareLlOpenVault({
          collPls: "10000",
          borrowUsdl: "1000",
        }),
      ),
    },
    {
      name: "lend.liquidloans.addColl",
      plan: assertPlan("ll-add-coll", prepareLlAddColl({ collPls: "1000" })),
    },
    {
      name: "lend.liquidloans.draw",
      plan: assertPlan(
        "ll-draw",
        prepareLlWithdrawUsdl({ amountUsdl: "100" }),
      ),
    },
    {
      name: "lend.liquidloans.repay",
      plan: assertPlan(
        "ll-repay",
        prepareLlRepayUsdl({ amountUsdl: "50" }),
      ),
    },
    {
      name: "lend.liquidloans.close",
      plan: assertPlan("ll-close", prepareLlCloseVault()),
    },
    {
      name: "bridge.omni.burn",
      plan: assertPlan(
        "omni-pulse-to-eth",
        prepareOmniRelayErc20({
          direction: "pulse-to-eth",
          token: hex.address as Address,
          tokenSymbol: "HEX",
          decimals: hex.decimals,
          amount: "100",
          receiver: ANVIL_ACCOUNT_0,
        }),
      ),
    },
    {
      name: "dex.pulsex.farm.deposit",
      plan: assertPlan(
        "farm-deposit",
        prepareFarmDeposit({
          pid: "1",
          lpToken: WPLS_HEX_LP,
          amountLp: "0.01",
        }),
      ),
    },
    {
      name: "lend.liquidloans.sp.deposit",
      plan: assertPlan(
        "ll-sp-deposit",
        prepareLlSpDeposit({ amountUsdl: "100" }),
      ),
    },
    {
      name: "lend.liquidloans.sp.withdraw",
      plan: assertPlan(
        "ll-sp-withdraw",
        prepareLlSpWithdraw({ amountUsdl: "50" }),
      ),
    },
    {
      name: "lend.liquidloans.sp.claimPls",
      plan: assertPlan("ll-sp-claim", prepareLlSpClaimPlsGain({})),
    },
    {
      name: "lend.liquidloans.redeem",
      plan: assertPlan(
        "ll-redeem",
        prepareLlRedeemUsdl({ amountUsdl: "100" }),
      ),
    },
    {
      name: "stake.maximus.teamClaim",
      plan: assertPlan(
        "maximus-claim",
        prepareMaximusTeamClaim({ ticker: "MAXI" }),
      ),
    },
    {
      name: "stake.icosa.icsaEnd",
      plan: assertPlan("icosa-end", prepareIcosaStakeEnd()),
    },
    (() => {
      const sample = phuxPinnedSwapSample();
      if ("error" in sample) throw new Error(`phux swap sample: ${sample.error}`);
      return {
        name: "dex.phux.swap",
        plan: assertPlan(
          "phux-guided-swap",
          preparePhuxVaultSwapGuided({
            poolId: PHUX_EXAMPLE_POOL_ID,
            sender: ANVIL_ACCOUNT_0,
            recipient: ANVIL_ACCOUNT_0,
            assetIn: sample.assetIn,
            assetOut: sample.assetOut,
            amount: 1_000_000n,
            userData: sample.userData,
            limit: 0n,
            deadline: BigInt(Math.floor(Date.now() / 1000) + 3600),
          }),
        ),
      };
    })(),
    (() => {
      const sample = phuxPinnedJoinSample();
      if ("error" in sample) throw new Error(`phux join sample: ${sample.error}`);
      return {
        name: "dex.phux.join",
        plan: assertPlan(
          "phux-guided-join",
          preparePhuxVaultJoinGuided({
            poolId: sample.poolId,
            sender: ANVIL_ACCOUNT_0,
            recipient: ANVIL_ACCOUNT_0,
            assets: sample.assets,
            maxAmountsIn: sample.maxAmountsIn,
            userData: sample.userData,
            fromInternalBalance: sample.fromInternalBalance,
          }),
        ),
      };
    })(),
    {
      name: "lend.powercity.earn.open",
      plan: assertPlan(
        "pc-earn-open",
        preparePcOpenTrove({
          product: "earn",
          collHuman: "100000",
          borrowStable: "2000",
        }),
      ),
    },
    {
      name: "lend.powercity.earn.sp.deposit",
      plan: assertPlan(
        "pc-earn-sp-deposit",
        preparePcSpDeposit({ product: "earn", amountStable: "100" }),
      ),
    },
    {
      name: "lend.powercity.flex.sp.deposit",
      plan: assertPlan(
        "pc-flex-sp-deposit",
        preparePcSpDeposit({ product: "flex", amountStable: "50" }),
      ),
    },
    {
      name: "lend.powercity.earn.liquidate",
      plan: assertPlan(
        "pc-earn-liquidate",
        preparePcLiquidate({
          product: "earn",
          borrower: "0x000000000000000000000000000000000000dEaD",
        }),
      ),
    },
    {
      name: "hex.goodAccounting.own",
      plan: assertPlan(
        "hex-ga-own",
        prepareHexGoodAccountingOwnPlan({
          staker: ANVIL_ACCOUNT_0,
          stakeIndex: 0,
          stakeId: 1,
        }),
      ),
    },
    {
      name: "hex.goodAccounting.other",
      plan: assertPlan(
        "hex-ga-other",
        prepareHexGoodAccountingPlan({
          staker: "0x000000000000000000000000000000000000dEaD",
          stakeIndex: 2,
          stakeId: 99,
        }),
      ),
    },
    {
      name: "lend.phiat.depositPls",
      plan: assertPlan(
        "phiat-deposit-pls",
        preparePhiatDepositPls({
          amountPls: "1",
          onBehalfOf: ANVIL_ACCOUNT_0,
        }),
      ),
    },
    {
      name: "lend.phiat.borrowPls",
      plan: assertPlan("phiat-borrow-pls", preparePhiatBorrowPls({ amountPls: "1" })),
    },
    {
      name: "lend.phiat.withdrawPls",
      plan: assertPlan(
        "phiat-withdraw-pls",
        preparePhiatWithdrawPls({
          amountPls: "1",
          to: ANVIL_ACCOUNT_0,
        }),
      ),
    },
    {
      name: "perp.phame.increase",
      plan: assertPlan(
        "phame-increase",
        preparePhameIncreasePosition({
          path: wpls.address,
          indexToken: hex.address,
          amountIn: "1000000000000000000",
          minOut: "0",
          sizeDelta: "1000000000000000000000",
          isLong: "true",
          acceptablePrice: "1000000000000000000000",
          executionFee: "100000000000000000",
        }),
      ),
    },
  ];

  const revoke = assertPlan("wallet.revoke", prepareApproveErc20({
    token: wpls.address as Address,
    decimals: wpls.decimals,
    tokenSymbol: wpls.symbol,
    spender: ANVIL_ACCOUNT_0,
    amount: "1",
    revoke: true,
  }));
  const approval = decodeFunctionData({ abi: erc20Abi, data: revoke.steps[0].data });
  if (approval.functionName !== "approve" || approval.args[1] !== 0n ||
      approval.args[0].toLowerCase() !== ANVIL_ACCOUNT_0.toLowerCase()) {
    throw new Error("Revoke must set the reviewed spender's allowance to zero");
  }
  cases.push({ name: "wallet.revoke", plan: revoke });
  return cases;
}

/** One bad fixture per prepare* family — must return `{ error }`, not calldata. */
function runEncodeOrRejectChecks(): string[] {
  const labels: string[] = [];

  assertReject("ll-add-coll", prepareLlAddColl({ collPls: "-1" }));
  labels.push("lend.liquidloans.addColl.encodeOrReject");

  assertReject("ll-draw", prepareLlWithdrawUsdl({ amountUsdl: "" }));
  labels.push("lend.liquidloans.draw.encodeOrReject");

  assertReject("ll-repay", prepareLlRepayUsdl({ amountUsdl: "abc" }));
  labels.push("lend.liquidloans.repay.encodeOrReject");

  assertReject("phiat-deposit", preparePhiatDepositPls({ amountPls: "0", onBehalfOf: ANVIL_ACCOUNT_0 }));
  labels.push("lend.phiat.depositPls.encodeOrReject");

  assertReject("phiat-borrow", preparePhiatBorrowPls({ amountPls: "" }));
  labels.push("lend.phiat.borrowPls.encodeOrReject");

  assertReject(
    "pc-open",
    preparePcOpenTrove({ product: "earn", collHuman: "", borrowStable: "1" }),
  );
  labels.push("lend.powercity.earn.open.encodeOrReject");

  assertReject(
    "phux-join",
    preparePhuxVaultJoinGuided({
      poolId: "0x" + "00".repeat(31) + "01" as `0x${string}`,
      sender: ANVIL_ACCOUNT_0,
      recipient: ANVIL_ACCOUNT_0,
      assets: [],
      maxAmountsIn: [],
      userData: "0x",
    }),
  );
  labels.push("dex.phux.join.encodeOrReject");

  const hexCoin = PULSE_COINS.find((c) => c.id === "hex");
  if (!hexCoin) throw new Error("missing hex coin for reject fixture");
  assertReject(
    "phame-increase",
    preparePhameIncreasePosition({
      path: "",
      indexToken: hexCoin.address,
      amountIn: "1",
      minOut: "0",
      sizeDelta: "1",
      isLong: "true",
      acceptablePrice: "1",
      executionFee: "1",
    }),
  );
  labels.push("perp.phame.increase.encodeOrReject");

  return labels;
}

function buildReadCases(): ReadCase[] {
  const poolLen = encodeMasterChefPoolLength();
  assertNonEmptyCalldata(poolLen.data, "farm.poolLength");
  return [{ name: "dex.pulsex.farm.poolLength", to: poolLen.to, data: poolLen.data }];
}

async function probeAnvil(): Promise<{ up: boolean; chainId?: number }> {
  try {
    const res = await fetch(ANVIL_RPC_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify([
        { jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] },
        { jsonrpc: "2.0", id: 2, method: "eth_blockNumber", params: [] },
      ]),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return { up: false };
    const batch = (await res.json()) as { id: number; result?: string }[];
    const chainHex = batch.find((r) => r.id === 1)?.result;
    const blockHex = batch.find((r) => r.id === 2)?.result;
    if (!chainHex || !blockHex) return { up: false };
    const chainId = Number.parseInt(chainHex, 16);
    const block = Number.parseInt(blockHex, 16);
    /* Fresh Anvil can sit at block 0 — still a live lab RPC. */
    if (!Number.isFinite(chainId) || !Number.isFinite(block) || block < 0) {
      return { up: false };
    }
    return { up: true, chainId };
  } catch {
    return { up: false };
  }
}

async function simStepsOnAnvil(plan: ClearSignPlan): Promise<void> {
  const client = createPublicClient({
    transport: http(ANVIL_RPC_URL),
  });
  for (const s of plan.steps) {
    await client.call({
      account: ANVIL_ACCOUNT_0,
      to: s.to,
      data: s.data,
      value: s.value,
    });
  }
}

async function simReadOnAnvil(read: ReadCase): Promise<void> {
  const client = createPublicClient({
    transport: http(ANVIL_RPC_URL),
  });
  await client.call({
    to: read.to,
    data: read.data,
  });
}

async function main(): Promise<void> {
  const wantBroadcast = process.argv.includes("--broadcast");
  for (const label of runEncodeOrRejectChecks()) {
    console.log(`ok reject · ${label}`);
  }
  const cases = buildCases();
  const readCases = buildReadCases();

  for (const c of cases) {
    console.log(`ok encode · ${c.name} · ${c.plan.steps.length} step(s)`);
  }
  for (const r of readCases) {
    console.log(`ok encode · ${r.name} · read`);
  }

  if (process.argv.includes("--encode-only")) return;
  const hexFace = await fetchHexStakeSummary(DEFAULT_RPC_URL, ANVIL_ACCOUNT_0);
  if (!hexFace.ok) {
    console.warn(`hex stake face · ${hexFace.error}`);
  } else {
    console.log(
      `ok face · hex stakes · count ${hexFace.stakeCount} · shown ${hexFace.shown}`,
    );
  }

  const anvil = await probeAnvil();
  if (!anvil.up) {
    console.log("anvil: down (encode-only — start scripts/lab-fork-swap.ps1 -KeepAnvil for sim)");
    return;
  }

  if (anvil.chainId !== 369) {
    console.warn(`anvil: up but chainId ${anvil.chainId} ≠ 369 — skip sim/broadcast`);
    return;
  }

  /* Fat bag so payable sims (LL open 10k PLS, wrap, …) don't fail gas+value. */
  try {
    await fetch(ANVIL_RPC_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 99,
        method: "anvil_setBalance",
        params: [ANVIL_ACCOUNT_0, "0x204FCE5E3E25026110000000"],
      }),
      signal: AbortSignal.timeout(2500),
    });
  } catch {
    /* encode still ran; sim may warn */
  }

  console.log(
    `anvil: up chainId 369 · eth_call sim ${cases.length} plans + ${readCases.length} reads…`,
  );
  let simOk = 0;
  let simFail = 0;
  for (const c of cases) {
    try {
      await simStepsOnAnvil(c.plan);
      simOk += 1;
      console.log(`ok sim · ${c.name}`);
    } catch (e) {
      simFail += 1;
      const msg = e instanceof Error ? e.message : String(e);
      console.warn(`warn sim · ${c.name} · ${msg.slice(0, 120)}`);
    }
  }
  for (const r of readCases) {
    try {
      await simReadOnAnvil(r);
      simOk += 1;
      console.log(`ok sim · ${r.name}`);
    } catch (e) {
      simFail += 1;
      const msg = e instanceof Error ? e.message : String(e);
      console.warn(`warn sim · ${r.name} · ${msg.slice(0, 120)}`);
    }
  }
  console.log(`anvil sim: ${simOk} ok · ${simFail} warn (state/balance on fork)`);

  if (!wantBroadcast) {
    console.log("anvil: skip broadcast (pass --broadcast for WPLS.wrap tx)");
    return;
  }

  const wrap = cases.find((c) => c.name === "wallet.wrapPls");
  if (!wrap?.plan.steps[0]) {
    throw new Error("wrap plan missing");
  }
  const step = wrap.plan.steps[0];
  const sent = await anvilSimBroadcast({
    rpcUrl: ANVIL_RPC_URL,
    from: ANVIL_ACCOUNT_0,
    tx: {
      to: step.to,
      data: step.data,
      value: step.value,
    },
  });
  if (!sent.ok) {
    console.warn(`broadcast wrap: ${sent.error}`);
    process.exitCode = 1;
    return;
  }
  console.log(`ok broadcast · wallet.wrapPls · ${sent.hash}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
