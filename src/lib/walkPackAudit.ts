import { formatUnits } from "viem";
import { PULSE_COINS, type CoinDef } from "../modules/coins";
import { PULSECHAIN } from "../modules/pulsechain";
import { DEFAULT_RPC_URL, isAttachedMiniRpc } from "../modules/rpc-endpoints";
import { rpcProxyAllowed } from "./rpcUrlPolicy";
import { rpcCall } from "./rpcCall";
import { fetchCoinBalances } from "./tokenBalances";
import { readHexAuditDay, HEX_TOKEN } from "../chain/hexGlobal";
import type { WalkPackV1 } from "../modules/walkPack";

export type WalkPackAuditResult = {
  status: "pass" | "warn" | "fail";
  notes: string;
};

/** Packs never authorize signatures — clear-sign stays on the desk. */
export const WALK_PACK_MAY_SIGN = false as const;

/** Pack audit jobs: desk mini RPC when export flag + URL present, else public default. */
export function resolvePackAuditRpcUrl(pack: WalkPackV1, deskRpcUrl?: string): string {
  const prefer = pack.provenance.preferAttachedMiniRpc === true;
  if (!prefer) return DEFAULT_RPC_URL;
  const candidates = [deskRpcUrl?.trim(), pack.provenance.packAuditRpc?.trim()].filter(Boolean) as string[];
  for (const url of candidates) {
    if (isAttachedMiniRpc(url) && rpcProxyAllowed(url, []).ok) return url;
  }
  return DEFAULT_RPC_URL;
}

export function auditWalkPackViewOnly(pack: WalkPackV1): WalkPackAuditResult {
  if (pack.audit?.status === "fail") {
    return { status: "fail", notes: "The supplied pack reports a failed audit." };
  }
  if (pack.data?.bag) {
    return {
      status: "warn",
      notes:
        "Bag numbers in the pack are untrusted until you re-check balances. Packs never authorize signatures.",
    };
  }
  return {
    status: "warn",
    notes:
      "View-only pack. Publisher identity has not been verified. Packs never authorize signatures.",
  };
}

export function walkPreviewAuditReport(pack: WalkPackV1) {
  const generatedAt = new Date().toISOString();
  return {
    version: 1,
    report: "walk-preview-audit",
    exportedAt: generatedAt,
    walkId: pack.walk.id,
    title: pack.walk.title ?? pack.walk.id,
    stepCount: pack.walk.steps.length,
    packProvenance: pack.provenance,
    provenance: {
      generator: "pulse-sandbox@0.1.0",
      generatedAt,
      chainId: pack.provenance.chainId,
      sources: ["walk-preview-audit", ...(pack.provenance.sources ?? [])],
      packHash: pack.provenance.sha256,
    },
    publisherAudit: pack.audit ?? null,
    deskPreviewAudit: auditWalkPackViewOnly(pack),
  };
}

function isPulseChainIdResult(value: unknown): boolean {
  return typeof value === "string" && /^0x[0-9a-f]+$/i.test(value) && Number(value) === PULSECHAIN.chainId;
}

export async function checkWalkBag(
  pack: WalkPackV1,
  rpcUrl?: string,
  fullRefresh = false,
  deskRpcUrl?: string,
): Promise<WalkPackAuditResult> {
  const url = rpcUrl?.trim() || resolvePackAuditRpcUrl(pack, deskRpcUrl);
  const bag = pack.data?.bag;
  if (pack.provenance.chainId !== PULSECHAIN.chainId || !bag ||
      typeof bag.address !== "string" || !/^0x[0-9a-f]{40}$/i.test(bag.address) ||
      !Array.isArray(bag.holdings)) {
    return { status: "warn", notes: "A PulseChain snapshot with a wallet address is required." };
  }
  const sample = new Map<CoinDef, number>();
  for (const row of bag.holdings) {
    if (!row || typeof row !== "object" || !Number.isFinite(row.amount) || row.amount < 0) continue;
    const coin = row.kind === "native" && row.symbol === "PLS" && !row.tokenAddress
      ? PULSE_COINS.find(c => c.id === "pls")
      : PULSE_COINS.find(c => c.id !== "pls" && typeof row.tokenAddress === "string" &&
          c.address.toLowerCase() === row.tokenAddress.toLowerCase());
    if (coin && !sample.has(coin)) sample.set(coin, row.amount);
    if (!fullRefresh && sample.size === 3) break;
  }
  if (!sample.size) return { status: "warn", notes: "No holdings eligible for a registered-coin balance check." };
  let chain: Awaited<ReturnType<typeof rpcCall<string>>>;
  try {
    chain = await rpcCall<string>(url, "eth_chainId");
  } catch {
    return { status: "warn", notes: "Could not confirm PulseChain on this RPC. No balances checked." };
  }
  if (!chain.ok || !isPulseChainIdResult(chain.result)) {
    return { status: "warn", notes: "Could not confirm PulseChain on this RPC. No balances checked." };
  }
  let balances: Awaited<ReturnType<typeof fetchCoinBalances<CoinDef>>>;
  try {
    balances = await fetchCoinBalances(url, [...sample.keys()], bag.address);
  } catch {
    return { status: "warn", notes: "Balance check failed on this RPC." };
  }
  if (!balances.length) {
    return { status: "warn", notes: "Balance check returned no results." };
  }
  let differs = false;
  let unavailable = false;
  const notes = balances.map(({ coin, r }) => {
    if (!r.ok) {
      unavailable = true;
      return `${coin.symbol} unavailable`;
    }
    const current = formatUnits(r.raw, coin.decimals);
    const recorded = sample.get(coin);
    if (Number(current) !== recorded) differs = true;
    if (fullRefresh) return `${coin.symbol} ${current}`;
    return Number(current) === recorded
      ? `${coin.symbol} matches at snapshot precision`
      : `${coin.symbol} differs (saved ${recorded}, current ${current})`;
  }).join(" · ");
  return { status: differs ? "fail" : unavailable ? "warn" : "pass", notes };
}

export async function spotCheckWalkBag(
  pack: WalkPackV1,
  rpcUrl?: string,
  deskRpcUrl?: string,
): Promise<string> {
  return (await checkWalkBag(pack, rpcUrl, false, deskRpcUrl)).notes;
}

/** Sample one declared on-chain read from pack provenance via polite rpcCall. */
export async function spotCheckPackContractRead(
  pack: WalkPackV1,
  rpcUrl?: string,
  deskRpcUrl?: string,
): Promise<WalkPackAuditResult> {
  const url = rpcUrl?.trim() || resolvePackAuditRpcUrl(pack, deskRpcUrl);
  if (pack.provenance.chainId !== PULSECHAIN.chainId) {
    return {
      status: "warn",
      notes: "Pack chain is not PulseChain — no declared read sampled.",
    };
  }
  const sources = pack.provenance.sources ?? [];
  const stakeStep = pack.walk.steps.some((s) => s.kind === "stake");
  const hexDeclared =
    sources.some((s) => /hex-globals|protocol:hex|hex-global/i.test(s)) ||
    stakeStep;
  if (!hexDeclared) {
    return {
      status: "warn",
      notes: "No declared contract read in pack provenance to sample.",
    };
  }
  let chain: Awaited<ReturnType<typeof rpcCall<string>>>;
  try {
    chain = await rpcCall<string>(url, "eth_chainId");
  } catch {
    return {
      status: "warn",
      notes: "Could not confirm PulseChain on this RPC. Declared read skipped.",
    };
  }
  if (!chain.ok || !isPulseChainIdResult(chain.result)) {
    return {
      status: "warn",
      notes: "Could not confirm PulseChain on this RPC. Declared read skipped.",
    };
  }
  try {
    const day = await readHexAuditDay(url);
    return {
      status: "pass",
      notes: `Sampled HEX currentDay() on ${HEX_TOKEN} via rpcCall eth_call: ${day.toString()}`,
    };
  } catch (e) {
    return {
      status: "warn",
      notes:
        e instanceof Error ? e.message : "Declared HEX read failed on this RPC.",
    };
  }
}
