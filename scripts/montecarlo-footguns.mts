/**
 * Monte Carlo footgun + god-file stress — lab only, no mainnet, no Trezor.
 * Samples clear-sign / path helpers for fail-closed behavior + LOC hygiene.
 *
 * Usage: npx tsx scripts/montecarlo-footguns.mts [--iters=2000]
 * Writes lab/montecarlo-last.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepareWrapPls } from "../src/chain/actions/wpls.ts";
import { preparePulsexExactInPlan } from "../src/chain/actions/pulsexSwap.ts";
import {
  buildPath,
  hasDirectPair,
  parseAmount,
  EUSDC,
  WPLS,
} from "../src/chain/pulsexPath.ts";
import { PULSE_COINS } from "../src/modules/coins.ts";
import { ANVIL_ACCOUNT_0 } from "../src/lab/anvilKeys.ts";
import {
  canAnvilSimBroadcast,
  canAnvilSimBroadcastWithPeer,
  isAnvilForkClientVersion,
} from "../src/lab/anvilSimBroadcast.ts";
import {
  HEX_STAKE_DAYS_MAX,
  HEX_STAKE_DAYS_MIN,
  hexStakeGoodAccountingOpen,
  parseHexAmount,
  parseStakeDays,
  prepareStakeStart,
} from "../src/chain/hexStakeTx.ts";
import { prepareHexGoodAccountingOwnPlan } from "../src/chain/actions/hexGoodAccounting.ts";
import {
  clearSignFooter,
  confirmBroadcastLabel,
} from "../src/wallet/confirmCopy.ts";
import { deskCanBroadcast } from "../src/lab/signDeskTx.ts";
import { prepareLlRepayUsdl } from "../src/chain/liquidLoans.ts";
import {
  preparePcOpenTrove,
  type PowercityCdpProduct,
} from "../src/chain/powercityCdp.ts";
import { preparePhuxVaultExitRaw } from "../src/chain/phux.ts";
import { PHUX_PINNED_JOIN } from "../src/chain/phuxDecoders.ts";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT = path.join(root, "lab", "montecarlo-last.json");

const GOD_FILES = [
  "src/App.tsx",
  "src/WalletSendNode.tsx",
  "src/TrezorSuiteNode.tsx",
  "src/ui/PulseXTradePanel.tsx",
  "src/ui/FeeMapPanel.tsx",
  "src/ui/WalletWatchPanel.tsx",
  "src/modules/registryShelf.ts",
  "src/desk/tidyDeskLayout.ts",
] as const;

const GOD_WARN_LINES = 500;

type Bucket = {
  name: string;
  iters: number;
  pass: number;
  fail: number;
  samples: string[];
};

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

function record(b: Bucket, ok: boolean, sample: string): void {
  b.iters += 1;
  if (ok) b.pass += 1;
  else {
    b.fail += 1;
    if (b.samples.length < 8) b.samples.push(sample);
  }
}

function godFileScan(): {
  files: { path: string; lines: number; over: boolean }[];
  overCount: number;
} {
  const files = GOD_FILES.map((rel) => {
    const abs = path.join(root, rel);
    const lines = fs.existsSync(abs)
      ? fs.readFileSync(abs, "utf8").split(/\r?\n/).length
      : -1;
    return {
      path: rel,
      lines,
      over: lines > GOD_WARN_LINES,
    };
  });
  return { files, overCount: files.filter((f) => f.over).length };
}

function runFootguns(iters: number, seed: number): Bucket[] {
  const rng = mulberry32(seed);
  const wrap: Bucket = {
    name: "wrap.failClosed",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const amount: Bucket = {
    name: "parseAmount.failClosed",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const pathB: Bucket = {
    name: "pulsex.directHub",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const swap: Bucket = {
    name: "pulsex.exactIn.encodeOrReject",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const hex: Bucket = {
    name: "hex.stakeStart.encodeOrReject",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const gate: Bucket = {
    name: "anvilSim.gateRejectsForeign",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const litePeer: Bucket = {
    name: "anvilSim.liteOn8545NoLabBroadcast",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const llRepay: Bucket = {
    name: "lend.liquidloans.repay.encodeOrReject",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const pcOpen: Bucket = {
    name: "lend.powercity.open.encodeOrReject",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const phuxExit: Bucket = {
    name: "dex.phux.exit.encodeOrReject",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };

  /* Junk that must not encode as a spendable amount. "0" parses as 0n — wrap rejects separately. */
  const badAmounts = ["", " ", "-1", "abc", "1.2.3", "1e18", "NaN", "0x1", "."];
  const zeroish = ["0", "0.0", "00"];
  const goodAmounts = ["0.01", "1", "10", "0.000001", "100"];

  const usdc = PULSE_COINS.find((c) => c.id === "usdc-bridged")!;
  const hexCoin = PULSE_COINS.find((c) => c.id === "hex")!;
  const prvx = PULSE_COINS.find((c) => c.id === "prvx")!;
  const wpls = PULSE_COINS.find((c) => c.id === "wpls")!;
  const dai = PULSE_COINS.find((c) => c.id === "dai")!;

  const pcProducts = ["earn", "flex"] as const satisfies readonly PowercityCdpProduct[];
  const phuxExitAssets = PHUX_PINNED_JOIN.assets.join(",");

  for (let i = 0; i < iters; i++) {
    if (rng() < 0.55) {
      const a = pick(rng, [...badAmounts, ...zeroish]);
      const r = prepareWrapPls(a);
      record(wrap, "error" in r, `bad wrap "${a}"`);
    } else {
      const a = pick(rng, goodAmounts);
      const r = prepareWrapPls(a);
      const ok =
        !("error" in r) &&
        r.steps.length === 1 &&
        r.steps[0]!.data.length >= 10;
      record(wrap, ok, `good wrap "${a}"`);
    }

    {
      const dec = pick(rng, [6, 8, 18] as const);
      if (rng() < 0.5) {
        const a = pick(rng, badAmounts);
        record(amount, parseAmount(a, dec) === null, `parse bad "${a}"`);
      } else {
        const a = pick(rng, goodAmounts);
        record(amount, parseAmount(a, dec) !== null, `parse good "${a}"`);
      }
    }

    {
      const pair = pick(rng, [
        [usdc, hexCoin],
        [usdc, prvx],
        [usdc, dai],
        [dai, prvx],
        [wpls, hexCoin],
      ] as const);
      try {
        const p = buildPath(pair[0], pair[1]);
        const a = pair[0].address as `0x${string}`;
        const b = pair[1].address as `0x${string}`;
        const expectDirect =
          hasDirectPair(a, b) ||
          a.toLowerCase() === WPLS.toLowerCase() ||
          b.toLowerCase() === WPLS.toLowerCase();
        let ok = expectDirect ? p.length === 2 : p.length === 3;
        if (pair[0].id === "usdc-bridged" && pair[1].id === "hex") {
          ok =
            ok &&
            p.length === 2 &&
            p[0]!.toLowerCase() === EUSDC.toLowerCase();
        }
        record(
          pathB,
          ok,
          `${pair[0].symbol}/${pair[1].symbol} hops=${p.length}`,
        );
      } catch (e) {
        record(
          pathB,
          false,
          `path throw ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    }

    {
      const tokenIn = pick(rng, [wpls, usdc, hexCoin, prvx]);
      const tokenOut = pick(rng, [wpls, usdc, hexCoin, prvx, dai]);
      const amt =
        rng() < 0.4
          ? pick(rng, [...badAmounts, ...zeroish])
          : pick(rng, goodAmounts);
      try {
        const r = preparePulsexExactInPlan({
          tokenIn,
          tokenOut,
          amountInHuman: amt,
          amountOut: 1n,
          recipient: ANVIL_ACCOUNT_0,
          slippageBps: 50,
        });
        const parsed = parseAmount(amt, tokenIn.decimals);
        const shouldReject =
          tokenIn.id === tokenOut.id ||
          parsed === null ||
          parsed <= 0n;
        if (shouldReject) {
          record(
            swap,
            "error" in r,
            `swap reject ${tokenIn.symbol}→${tokenOut.symbol} "${amt}"`,
          );
        } else {
          const ok =
            !("error" in r) &&
            r.steps.every(
              (s) => s.data.startsWith("0x") && s.data.length >= 10,
            );
          record(swap, ok, `swap encode ${tokenIn.symbol}→${tokenOut.symbol}`);
        }
      } catch (e) {
        const shouldReject = tokenIn.id === tokenOut.id;
        record(
          swap,
          shouldReject,
          `swap throw ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    }

    {
      const raw =
        rng() < 0.45
          ? pick(rng, badAmounts)
          : pick(rng, ["1", "100", "10000", "0.5"]);
      const hearts = parseHexAmount(raw);
      if (hearts === null || hearts <= 0n) {
        record(hex, true, `hex reject "${raw}"`);
      } else {
        try {
          const days = 1 + Math.floor(rng() * 5555);
          const tx = prepareStakeStart(hearts, days);
          record(hex, tx.data.length >= 10, `hex stake days=${days}`);
        } catch (e) {
          record(
            hex,
            false,
            `hex throw ${e instanceof Error ? e.message : String(e)}`,
          );
        }
      }
    }

    {
      const dayRaw = pick(rng, [
        "0",
        "-1",
        "1",
        String(HEX_STAKE_DAYS_MIN),
        String(HEX_STAKE_DAYS_MAX),
        String(HEX_STAKE_DAYS_MAX + 1),
        "5555.5",
        "abc",
        "",
      ]);
      const parsed = parseStakeDays(dayRaw);
      const n = Number(dayRaw.trim());
      const expectOk =
        Number.isInteger(n) &&
        n >= HEX_STAKE_DAYS_MIN &&
        n <= HEX_STAKE_DAYS_MAX;
      record(
        hex,
        (parsed !== null) === expectOk,
        `hex days boundary "${dayRaw}" → ${parsed}`,
      );
    }

    {
      const stakeId = pick(rng, [-1, 0, 1, 2 ** 40, 2 ** 40 - 1]);
      const stakeIndex = pick(rng, [-1, 0, 1, 99]);
      const plan = prepareHexGoodAccountingOwnPlan({
        staker: ANVIL_ACCOUNT_0,
        stakeIndex,
        stakeId,
      });
      const expectErr =
        !Number.isInteger(stakeIndex) ||
        stakeIndex < 0 ||
        !Number.isInteger(stakeId) ||
        stakeId < 0 ||
        stakeId > 0xffff_ffff_ff;
      if (expectErr) {
        record(hex, "error" in plan, `ga reject idx=${stakeIndex} id=${stakeId}`);
      } else {
        record(
          hex,
          !("error" in plan) && plan.steps[0]!.data.length >= 10,
          `ga encode idx=${stakeIndex} id=${stakeId}`,
        );
      }
    }

    {
      const currentDay = pick(rng, [null, 100, 200, 5555] as const);
      const lockedDay = 100;
      const stakedDays = 50;
      const unlockedDay = pick(rng, [0, 1]);
      const open = hexStakeGoodAccountingOpen(
        {
          index: 0,
          stakeId: 1,
          hearts: 1n,
          stakeShares: 1n,
          lockedDay,
          stakedDays,
          unlockedDay,
          isAutoStake: false,
          formattedHex: "1",
        },
        currentDay,
      );
      const expect =
        currentDay != null &&
        unlockedDay === 0 &&
        currentDay >= lockedDay + stakedDays;
      record(hex, open === expect, `ga open day=${currentDay} unlocked=${unlockedDay}`);
    }

    {
      const rpc = pick(rng, [
        "http://127.0.0.1:8545",
        "https://pulsechain-rpc.publicnode.com",
        "http://127.0.0.1:8546",
        "http://evil.example/rpc",
      ]);
      const from = pick(rng, [
        ANVIL_ACCOUNT_0,
        "0x73d0385F4d8E00C5e6504C6030F47BF6212736A8",
        "0x000000000000000000000000000000000000dEaD",
      ]);
      const allowed = canAnvilSimBroadcast(rpc, from);
      const expect =
        rpc.replace(/\/$/, "") === "http://127.0.0.1:8545" &&
        from.toLowerCase() === ANVIL_ACCOUNT_0.toLowerCase();
      record(gate, allowed === expect, `gate ${rpc} ${from.slice(0, 10)}`);
    }

    {
      const versions = [
        "anvil/0.2.0/f9214b0",
        "Anvil/v1.0.0",
        "Geth/v1.13.14-linux-amd64",
        "reth/v1.0.3",
        "pulsechain-lite-rpc",
        "bor/v1.0.0",
      ] as const;
      const ver = pick(rng, versions);
      const isAnvil = isAnvilForkClientVersion(ver);
      const syncOk = canAnvilSimBroadcast("http://127.0.0.1:8545", ANVIL_ACCOUNT_0);
      const withPeer = canAnvilSimBroadcastWithPeer(
        "http://127.0.0.1:8545",
        ANVIL_ACCOUNT_0,
        ver,
      );
      const expectPeer = syncOk && isAnvil;
      let ok = withPeer === expectPeer && isAnvil === /^anvil/i.test(ver);
      let why = `ver=${ver.slice(0, 16)} peer=${withPeer}`;
      if (!isAnvil && withPeer) {
        ok = false;
        why = `Lite peer unlocked lab sim · ${ver}`;
      }
      record(litePeer, ok, why);
    }

    {
      const full = rng() < 0.4;
      if (rng() < 0.5) {
        const a = pick(rng, [...badAmounts, ...zeroish]);
        const r = prepareLlRepayUsdl({ amountUsdl: a, full });
        record(llRepay, "error" in r, `repay reject full=${full} "${a}"`);
      } else {
        const a = pick(rng, goodAmounts);
        const r = prepareLlRepayUsdl({ amountUsdl: a, full });
        const ok =
          !("error" in r) &&
          r.steps[0]!.data.length >= 10 &&
          (!full || r.steps[0]!.label.includes("full repay"));
        record(llRepay, ok, `repay encode full=${full} "${a}"`);
      }
    }

    {
      const product = pick(rng, pcProducts);
      if (rng() < 0.55) {
        const badColl = pick(rng, [...badAmounts, ...zeroish]);
        const r = preparePcOpenTrove({
          product,
          collHuman: badColl,
          borrowStable: "100",
        });
        record(pcOpen, "error" in r, `open bad coll ${product} "${badColl}"`);
      } else if (rng() < 0.5) {
        const badDebt = pick(rng, [...badAmounts, ...zeroish]);
        const r = preparePcOpenTrove({
          product,
          collHuman: "1000",
          borrowStable: badDebt,
        });
        record(pcOpen, "error" in r, `open bad debt ${product} "${badDebt}"`);
      } else {
        const r = preparePcOpenTrove({
          product,
          collHuman: "1000",
          borrowStable: "500",
        });
        const ok =
          !("error" in r) &&
          r.steps.length === 2 &&
          r.steps[1]!.data.length >= 10;
        record(pcOpen, ok, `open encode ${product}`);
      }
    }

    {
      if (rng() < 0.45) {
        const r = preparePhuxVaultExitRaw({
          poolId: PHUX_PINNED_JOIN.poolId,
          sender: ANVIL_ACCOUNT_0,
          recipient: ANVIL_ACCOUNT_0,
          assets: "",
          minAmountsOut: "",
          userData: "0x",
        });
        record(phuxExit, "error" in r, "exit empty assets");
      } else if (rng() < 0.4) {
        const r = preparePhuxVaultExitRaw({
          poolId: "not-pool",
          sender: ANVIL_ACCOUNT_0,
          recipient: ANVIL_ACCOUNT_0,
          assets: phuxExitAssets,
          minAmountsOut: "0,0",
          userData: "0x",
        });
        record(phuxExit, "error" in r, "exit bad poolId");
      } else {
        const r = preparePhuxVaultExitRaw({
          poolId: PHUX_PINNED_JOIN.poolId,
          sender: ANVIL_ACCOUNT_0,
          recipient: ANVIL_ACCOUNT_0,
          assets: phuxExitAssets,
          minAmountsOut: "0,0",
          userData: "0x",
        });
        const ok = !("error" in r) && r.steps[0]!.data.length >= 10;
        record(phuxExit, ok, "exit encode");
      }
    }
  }

  const signerCopy: Bucket = {
    name: "signer.confirmCopy",
    iters: 0,
    pass: 0,
    fail: 0,
    samples: [],
  };
  const sources = ["lab", "injected", "trezor", null] as const;
  for (let i = 0; i < iters; i += 1) {
    const src = pick(rng, sources);
    const label = confirmBroadcastLabel(src, false);
    const foot = clearSignFooter(src);
    let ok = true;
    let why = "";
    if (src === "injected" && !label.includes("wallet")) {
      ok = false;
      why = "inject label lied device";
    }
    if (src === "lab" && /no broadcast/i.test(foot)) {
      ok = false;
      why = "lab footer never-broadcast lie";
    }
    if (src === "injected" && !deskCanBroadcast({
      addressSource: "injected",
      rpcUrl: "https://rpc.pulsechain.com",
      from: ANVIL_ACCOUNT_0,
    })) {
      ok = false;
      why = "inject canBroadcast false";
    }
    if (src === "lab" && !label.toLowerCase().includes("practice")) {
      ok = false;
      why = `lab label ${label}`;
    }
    if (src === "trezor" && label !== "Sign on device") {
      ok = false;
      why = `trezor label ${label}`;
    }
    record(signerCopy, ok, why || `${src}`);
  }

  return [
    wrap,
    amount,
    pathB,
    swap,
    hex,
    gate,
    litePeer,
    llRepay,
    pcOpen,
    phuxExit,
    signerCopy,
  ];
}

async function main(): Promise<void> {
  const arg = process.argv.find((a) => a.startsWith("--iters="));
  const iters = arg ? Number(arg.split("=")[1]) : 2000;
  const seed = 0x504c53;
  const n = Number.isFinite(iters) && iters > 0 ? Math.min(iters, 50_000) : 2000;

  console.log(`montecarlo footguns · iters=${n} · seed=${seed}`);
  const buckets = runFootguns(n, seed);
  const gods = godFileScan();

  let totalFail = 0;
  for (const b of buckets) {
    totalFail += b.fail;
    const pct = b.iters ? ((100 * b.pass) / b.iters).toFixed(1) : "0";
    console.log(
      `${b.fail === 0 ? "ok" : "FAIL"} · ${b.name} · ${b.pass}/${b.iters} (${pct}%)`,
    );
    for (const s of b.samples) console.log(`  sample: ${s}`);
  }

  console.log("\ngod files (warn >500 lines):");
  for (const f of gods.files) {
    const tag = f.lines < 0 ? "missing" : f.over ? "OVER" : "ok";
    console.log(`  ${tag} · ${f.path} · ${f.lines} lines`);
  }

  const body = {
    when: new Date().toISOString(),
    seed,
    iters: n,
    labOnly: true,
    mainnet: false,
    buckets,
    godFiles: gods,
    pass: totalFail === 0 && gods.overCount === 0,
    softPass: totalFail === 0,
    note:
      gods.overCount > 0
        ? "Footguns clean; god-file LOC over threshold (hygiene warn)"
        : "Footguns + god-file LOC within warn band",
  };

  fs.writeFileSync(OUT, `${JSON.stringify(body, null, 2)}\n`, "utf8");
  console.log(`\nwrote ${path.relative(root, OUT)}`);
  if (totalFail > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
