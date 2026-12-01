/**
 * OmnibridgeFeeManager on PulseChain — read-only getFee via desk rpcCall.
 * Fee type = keccak256(utf8 label) — POA lineage uses camelCase keys, not SCREAMING_SNAKE.
 */
import {
  encodeFunctionData,
  decodeFunctionResult,
  keccak256,
  toBytes,
  type Address,
  type Hex,
} from "viem";
import { gateQuote, mapLimit, POLITE } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";
import { HEX_TOKEN } from "./hexGlobal";
import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";

export const OMNIBRIDGE_FEE_MANAGER =
  "0xba86ca0aeca30247f9e2fd8736879997bcd01dc4" as const satisfies Address;

/** ERC-20 not set → default fee slot (token address zero). */
export const OMNIBRIDGE_DEFAULT_TOKEN =
  "0x0000000000000000000000000000000000000000" as const satisfies Address;

/** PulseChain USDC — per-token getFee slot (same scale as default). */
export const OMNIBRIDGE_PULSE_USDC =
  "0x15D38573d2feeb82e7ad5187aB8c1D52810B1f07" as const satisfies Address;

/** PulseChain HEX — same address as desk coins / Fee Map core token. */
export const OMNIBRIDGE_PULSE_HEX = HEX_TOKEN;

/** keccak256("foreignToHomeFee") — ETH → Pulse inbound. */
export const FEE_TYPE_FOREIGN_TO_HOME = keccak256(toBytes("foreignToHomeFee"));

/** keccak256("homeToForeignFee") — Pulse → ETH outbound. */
export const FEE_TYPE_HOME_TO_FOREIGN = keccak256(toBytes("homeToForeignFee"));

const FEE_SCALE = 10n ** 18n;

const feeManagerAbi = [
  {
    type: "function",
    name: "getFee",
    stateMutability: "view",
    inputs: [
      { name: "_feeType", type: "bytes32" },
      { name: "_token", type: "address" },
    ],
    outputs: [{ name: "fee", type: "uint256" }],
  },
] as const;

export function feeWeiToBps(feeWei: bigint): number {
  if (feeWei <= 0n) return 0;
  return Number((feeWei * 10000n) / FEE_SCALE);
}

export function formatFeePct(feeWei: bigint): string {
  const bps = feeWeiToBps(feeWei);
  if (bps === 0) return "0%";
  return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 2)}%`;
}

export type OmnibridgeFeeReadOk = {
  ok: true;
  foreignToHomeWei: bigint;
  homeToForeignWei: bigint;
  foreignToHomeBps: number;
  homeToForeignBps: number;
  usdcForeignToHomeWei: bigint;
  usdcHomeToForeignWei: bigint;
  usdcForeignToHomeBps: number;
  usdcHomeToForeignBps: number;
  hexForeignToHomeWei: bigint;
  hexHomeToForeignWei: bigint;
  hexForeignToHomeBps: number;
  hexHomeToForeignBps: number;
  rpcUrl: string;
};

export type OmnibridgeFeeReadErr = { ok: false; error: string };

async function readGetFee(
  rpcUrl: string,
  feeType: Hex,
  token: Address = OMNIBRIDGE_DEFAULT_TOKEN,
): Promise<{ ok: true; fee: bigint } | { ok: false; error: string }> {
  const data = encodeFunctionData({
    abi: feeManagerAbi,
    functionName: "getFee",
    args: [feeType, token],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: OMNIBRIDGE_FEE_MANAGER, data },
    "latest",
  ]);
  if (!call.ok) return { ok: false, error: call.error };
  if (!call.result || call.result === "0x") {
    return { ok: false, error: "empty getFee result" };
  }
  try {
    const fee = decodeFunctionResult({
      abi: feeManagerAbi,
      functionName: "getFee",
      data: call.result,
    }) as bigint;
    return { ok: true, fee };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "getFee decode failed",
    };
  }
}

export async function readOmnibridgeFees(
  rpcUrl: string = DEFAULT_RPC_URL,
): Promise<OmnibridgeFeeReadOk | OmnibridgeFeeReadErr> {
  const gated = gateQuote("omnibridge");
  if (gated) return { ok: false, error: gated };
  const jobs = [
    { feeType: FEE_TYPE_FOREIGN_TO_HOME, token: OMNIBRIDGE_DEFAULT_TOKEN },
    { feeType: FEE_TYPE_HOME_TO_FOREIGN, token: OMNIBRIDGE_DEFAULT_TOKEN },
    { feeType: FEE_TYPE_FOREIGN_TO_HOME, token: OMNIBRIDGE_PULSE_USDC },
    { feeType: FEE_TYPE_HOME_TO_FOREIGN, token: OMNIBRIDGE_PULSE_USDC },
    { feeType: FEE_TYPE_FOREIGN_TO_HOME, token: OMNIBRIDGE_PULSE_HEX },
    { feeType: FEE_TYPE_HOME_TO_FOREIGN, token: OMNIBRIDGE_PULSE_HEX },
  ] as const;
  const [inbound, outbound, usdcIn, usdcOut, hexIn, hexOut] = await mapLimit(
    jobs,
    POLITE.balanceConcurrency,
    (job) => readGetFee(rpcUrl, job.feeType, job.token),
  );
  if (!inbound.ok) return { ok: false, error: `inbound: ${inbound.error}` };
  if (!outbound.ok) return { ok: false, error: `outbound: ${outbound.error}` };
  if (!usdcIn.ok) return { ok: false, error: `usdc inbound: ${usdcIn.error}` };
  if (!usdcOut.ok) return { ok: false, error: `usdc outbound: ${usdcOut.error}` };
  if (!hexIn.ok) return { ok: false, error: `hex inbound: ${hexIn.error}` };
  if (!hexOut.ok) return { ok: false, error: `hex outbound: ${hexOut.error}` };
  return {
    ok: true,
    foreignToHomeWei: inbound.fee,
    homeToForeignWei: outbound.fee,
    foreignToHomeBps: feeWeiToBps(inbound.fee),
    homeToForeignBps: feeWeiToBps(outbound.fee),
    usdcForeignToHomeWei: usdcIn.fee,
    usdcHomeToForeignWei: usdcOut.fee,
    usdcForeignToHomeBps: feeWeiToBps(usdcIn.fee),
    usdcHomeToForeignBps: feeWeiToBps(usdcOut.fee),
    hexForeignToHomeWei: hexIn.fee,
    hexHomeToForeignWei: hexOut.fee,
    hexForeignToHomeBps: feeWeiToBps(hexIn.fee),
    hexHomeToForeignBps: feeWeiToBps(hexOut.fee),
    rpcUrl,
  };
}