/**
 * Clear-sign balance delta — Multicall3 before/after when Temper simulation is off.
 */
import {
  encodeFunctionData,
  erc20Abi,
  formatUnits,
  getAddress,
  multicall3Abi,
  type Address,
  type Hex,
} from "viem";
import { decodeUint256 } from "./decodeUint256";
import {
  aggregate3,
  PULSE_MULTICALL3,
  type RpcBlockTag,
} from "../lib/multicall3";
import { PULSE_COINS } from "../modules/coins";
import type { ClearSignTxLine } from "../ui/ClearSignTxSummary";

export function isTemperSimulationAvailable(): boolean {
  return false;
}

export type ClearSignBalanceDeltaRow = {
  label: string;
  decimals: number;
  before: bigint | null;
  after: bigint | null;
};

type BalanceTarget = {
  key: string;
  label: string;
  decimals: number;
  call: { target: Address; callData: Hex };
};

const APPROVE_SEL = "0x095ea7b3";
const TRANSFER_SEL = "0xa9059cbb";

function balanceTargets(
  owner: Address,
  lines: readonly ClearSignTxLine[],
): BalanceTarget[] {
  const out: BalanceTarget[] = [];
  const seen = new Set<string>();

  const pushNative = () => {
    const key = "native";
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      key,
      label: "PLS",
      decimals: 18,
      call: {
        target: PULSE_MULTICALL3,
        callData: encodeFunctionData({
          abi: multicall3Abi,
          functionName: "getEthBalance",
          args: [owner],
        }),
      },
    });
  };

  pushNative();

  for (const line of lines) {
    if (!line.to?.startsWith("0x") || line.data.length < 10) continue;
    const selector = line.data.slice(0, 10).toLowerCase();
    if (selector !== APPROVE_SEL && selector !== TRANSFER_SEL) continue;
    let token: Address;
    try {
      token = getAddress(line.to);
    } catch {
      continue;
    }
    const key = token.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const known = PULSE_COINS.find((c) => c.address.toLowerCase() === key);
    out.push({
      key,
      label: known?.symbol ?? `Token ${token.slice(0, 6)}…`,
      decimals: known?.decimals ?? 18,
      call: {
        target: token,
        callData: encodeFunctionData({
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [owner],
        }),
      },
    });
  }

  return out;
}

async function readBalancesAt(
  rpcUrl: string,
  targets: readonly BalanceTarget[],
  blockTag: RpcBlockTag,
): Promise<(bigint | null)[]> {
  const batch = await aggregate3(
    rpcUrl,
    targets.map((t) => ({
      target: t.call.target,
      allowFailure: true,
      callData: t.call.callData,
    })),
    blockTag,
  );
  if (!batch.ok || batch.rows.length !== targets.length) {
    return targets.map(() => null);
  }
  return batch.rows.map((row) =>
    row.success && row.returnData !== "0x"
      ? decodeUint256(row.returnData)
      : null,
  );
}

export async function fetchClearSignBalanceDeltas(
  rpcUrl: string,
  owner: string,
  lines: readonly ClearSignTxLine[],
): Promise<
  | { ok: true; rows: ClearSignBalanceDeltaRow[]; mode: "temper-off-pending" }
  | { ok: false; error: string }
> {
  let addr: Address;
  try {
    addr = getAddress(owner);
  } catch {
    return { ok: false, error: "Wallet address required for balance delta." };
  }
  if (!lines.length) return { ok: false, error: "No clear-sign lines." };
  if (isTemperSimulationAvailable()) {
    return { ok: false, error: "Temper handles balance simulation when enabled." };
  }

  const targets = balanceTargets(addr, lines);
  const [beforeVals, afterVals] = await Promise.all([
    readBalancesAt(rpcUrl, targets, "latest"),
    readBalancesAt(rpcUrl, targets, "pending"),
  ]);

  const rows: ClearSignBalanceDeltaRow[] = targets.map((t, i) => ({
    label: t.label,
    decimals: t.decimals,
    before: beforeVals[i] ?? null,
    after: afterVals[i] ?? null,
  }));

  return { ok: true, rows, mode: "temper-off-pending" };
}

export function formatBalanceDeltaRow(
  row: ClearSignBalanceDeltaRow,
): { before: string; after: string; delta: string } {
  const before =
    row.before === null ? "—" : formatUnits(row.before, row.decimals);
  const after =
    row.after === null ? "—" : formatUnits(row.after, row.decimals);
  let delta = "—";
  if (row.before !== null && row.after !== null) {
    const d = row.after - row.before;
    delta =
      d === 0n
        ? "0"
        : `${d > 0n ? "+" : ""}${formatUnits(d, row.decimals)}`;
  }
  return { before, after, delta };
}