/**
 * Lab-only fake money blast — Anvil #0 Test HD on 127.0.0.1:8545.
 * Never mainnet. Never Trezor.
 */
import { createPublicClient, createWalletClient, http, parseEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { ANVIL_ACCOUNT_0, ANVIL_ACCOUNT_0_PK } from "../src/lab/anvilKeys.ts";
import { anvilSimBroadcast } from "../src/lab/anvilSimBroadcast.ts";
import { prepareWrapPls } from "../src/chain/actions/wpls.ts";
import { ANVIL_RPC_URL } from "../src/modules/rpc-endpoints.ts";

const PULSELAB = "0x73d0385F4d8E00C5e6504C6030F47BF6212736A8" as const;

async function main(): Promise<void> {
  const pub = createPublicClient({ transport: http(ANVIL_RPC_URL) });
  const chainId = await pub.getChainId();
  if (chainId !== 369) {
    throw new Error(`refuse: chainId ${chainId} ≠ 369 lab`);
  }

  await fetch(ANVIL_RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "anvil_setBalance",
      params: [ANVIL_ACCOUNT_0, "0x56BC75E2D63100000"],
    }),
  });

  const account = privateKeyToAccount(ANVIL_ACCOUNT_0_PK);
  const wallet = createWalletClient({
    account,
    transport: http(ANVIL_RPC_URL),
  });

  const nativeHash = await wallet.sendTransaction({
    account,
    chain: null,
    to: PULSELAB,
    value: parseEther("0.05"),
    type: "legacy",
  });
  console.log(`ok · native 0.05 PLS → PulseLab · ${nativeHash}`);

  const wrap = prepareWrapPls("0.02");
  if ("error" in wrap || !wrap.steps[0]) throw new Error(wrap.error ?? "no wrap");
  const step = wrap.steps[0];
  const sent = await anvilSimBroadcast({
    rpcUrl: ANVIL_RPC_URL,
    from: ANVIL_ACCOUNT_0,
    tx: { to: step.to, data: step.data, value: step.value },
  });
  if (!sent.ok) throw new Error(sent.error);
  console.log(`ok · wrap 0.02 PLS → WPLS · ${sent.hash}`);

  const balLab = await pub.getBalance({ address: PULSELAB });
  const bal0 = await pub.getBalance({ address: ANVIL_ACCOUNT_0 });
  console.log(`bal · PulseLab ${balLab.toString()} wei`);
  console.log(`bal · Anvil#0 ${bal0.toString()} wei`);
  console.log("lab-blast: done · fake only");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
