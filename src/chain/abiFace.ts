/**
 * On-chain contract face — verified ABI → write/view inventory.
 * Law: don't invent features; pull Blockscout ABI, then build ClearSignPlans for writes.
 */
import {
  decodeFunctionResult,
  encodeFunctionData,
  getAddress,
  type Abi,
  type Address,
  type Hex,
} from "viem";
import { PULSE_BLOCKSCOUT_API } from "../lib/blockscout";
import { coalesce, maybeLogPoliteStats, POLITE, politeFetch } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";

export type AbiItem = {
  type?: string;
  name?: string;
  stateMutability?: string;
  constant?: boolean;
  payable?: boolean;
  inputs?: { name?: string; type: string }[];
  outputs?: { name?: string; type: string }[];
};

export type AbiWriteFace = {
  name: string;
  stateMutability: string;
  inputs: string;
};

export type ContractFace = {
  ok: true;
  address: string;
  contractName: string | null;
  verified: boolean;
  writes: AbiWriteFace[];
  views: string[];
  abi: AbiItem[];
};

export type ContractFaceErr = { ok: false; error: string };

type EtherscanAbiPayload = {
  status?: string;
  message?: string;
  result?: string | AbiItem[];
};

type EtherscanSourcePayload = {
  status?: string;
  result?: { ContractName?: string }[] | string;
};

const RECENT_ABI_KEY = "pulse-abi-face-recent-v1";
const RECENT_ABI_MAX = 12;

export function readRecentAbiAddresses(): string[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(RECENT_ABI_KEY);
    if (!raw) return [];
    const j = JSON.parse(raw) as unknown;
    if (!Array.isArray(j)) return [];
    const out: string[] = [];
    for (const row of j) {
      if (typeof row !== "string") continue;
      try {
        out.push(getAddress(row));
      } catch {
        /* skip */
      }
    }
    return out.slice(0, RECENT_ABI_MAX);
  } catch {
    return [];
  }
}

export function rememberAbiDigAddress(raw: string): void {
  try {
    const a = getAddress(raw.trim());
    if (typeof localStorage === "undefined") return;
    const prev = readRecentAbiAddresses().filter(
      (x) => x.toLowerCase() !== a.toLowerCase(),
    );
    localStorage.setItem(
      RECENT_ABI_KEY,
      JSON.stringify([a, ...prev].slice(0, RECENT_ABI_MAX)),
    );
  } catch {
    /* bad addr */
  }
}

function normalizeDigAddress(raw: string): string | null {
  const s = raw.trim();
  if (!/^0x[a-fA-F0-9]{40}$/.test(s)) return null;
  try {
    return getAddress(s);
  } catch {
    return null;
  }
}

export function contractSourceUrl(addr: string): string {
  return `${PULSE_BLOCKSCOUT_API}?module=contract&action=getsourcecode&address=${encodeURIComponent(addr)}`;
}

async function fetchContractName(addr: string): Promise<string | null> {
  const url = contractSourceUrl(addr);
  try {
    const res = await politeFetch(url);
    if (!res.ok) return null;
    const payload = (await res.json()) as EtherscanSourcePayload;
    if (payload.status === "0" || typeof payload.result === "string") return null;
    const row = payload.result?.[0];
    const name = row?.ContractName?.trim();
    return name && name !== "" ? name : null;
  } catch {
    return null;
  }
}

async function fetchContractFaceInner(
  addr: string,
): Promise<ContractFace | ContractFaceErr> {
  const url = `${PULSE_BLOCKSCOUT_API}?module=contract&action=getabi&address=${encodeURIComponent(addr)}`;
  let res: Response;
  try {
    res = await politeFetch(url);
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "abi fetch failed",
    };
  }
  if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
  let payload: EtherscanAbiPayload;
  try {
    payload = (await res.json()) as EtherscanAbiPayload;
  } catch {
    return { ok: false, error: "abi json parse" };
  }
  if (payload.status === "0") {
    const msg =
      typeof payload.result === "string"
        ? payload.result
        : payload.message || "unverified / no abi";
    return {
      ok: false,
      error:
        msg.toLowerCase().includes("verify") ||
        msg.toLowerCase().includes("abi")
          ? `${msg} · door — try ProveX npm ABIs or implementation addr`
          : msg,
    };
  }
  let abi: unknown = payload.result;
  if (typeof abi === "string") {
    try {
      abi = JSON.parse(abi);
    } catch {
      return { ok: false, error: "Explorer returned an unreadable ABI" };
    }
  }
  if (!Array.isArray(abi) || !abi.every(item => item && typeof item.type === "string")) {
    return { ok: false, error: "Explorer returned an invalid ABI" };
  }
  const contractName = await fetchContractName(addr);
  return faceFromAbi(addr, abi, contractName, true);
}

/** Fetch verified ABI via Blockscout Etherscan-compatible API. */
export async function fetchContractFace(
  address: string,
): Promise<ContractFace | ContractFaceErr> {
  const addr = normalizeDigAddress(address);
  if (!addr) {
    return { ok: false, error: "bad address" };
  }
  const out = await coalesce(
    `blockscout:getabi:${addr.toLowerCase()}`,
    POLITE.blockscoutTtlMs,
    () => fetchContractFaceInner(addr),
  );
  maybeLogPoliteStats("abi");
  return out;
}

export function isAbiRead(item: AbiItem): boolean {
  if (item.type !== "function") return false;
  if (item.stateMutability !== undefined) {
    return item.stateMutability === "view" || item.stateMutability === "pure";
  }
  return item.constant === true && item.payable !== true;
}

export function faceFromAbi(
  address: string,
  abi: AbiItem[],
  contractName: string | null,
  verified: boolean,
): ContractFace {
  const writes: AbiWriteFace[] = [];
  const views: string[] = [];
  for (const item of abi) {
    if (item.type !== "function" || !item.name) continue;
    if (isAbiRead(item)) {
      views.push(item.name);
      continue;
    }
    writes.push({
      name: item.name,
      stateMutability: item.stateMutability ?? (item.payable ? "payable" : "nonpayable"),
      inputs: (item.inputs || [])
        .map((i) => `${i.type}${i.name ? " " + i.name : ""}`)
        .join(", "),
    });
  }
  writes.sort((a, b) => a.name.localeCompare(b.name));
  views.sort();
  return {
    ok: true,
    address,
    contractName,
    verified,
    writes,
    views,
    abi,
  };
}

/** eth_call a view/pure fn via desk rpc-proxy (zero-arg only). */
export async function ethReadView(
  rpcUrl: string,
  contract: string,
  abi: AbiItem[],
  fn: string,
  args: readonly unknown[] = [],
): Promise<{ ok: true; label: string } | { ok: false; error: string }> {
  const item = abi.find((a) => isAbiRead(a) && a.name === fn &&
    (a.inputs?.length ?? 0) === args.length);
  if (!item) return { ok: false, error: "missing fn in abi" };
  let addr: Address;
  try {
    addr = getAddress(contract);
  } catch {
    return { ok: false, error: "bad contract" };
  }
  let data: Hex;
  try {
    data = encodeFunctionData({
      abi: [item] as Abi,
      functionName: fn as never,
      args: args as never,
    });
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "encode failed",
    };
  }
  const call = await rpcCall<string>(rpcUrl, "eth_call", [
    { to: addr, data },
    "latest",
  ]);
  if (!call.ok) return { ok: false, error: call.error };
  try {
    const decoded = decodeFunctionResult({
      abi: [item] as Abi,
      functionName: fn as never,
      data: call.result as Hex,
    });
    const label =
      typeof decoded === "bigint"
        ? decoded.toString()
        : Array.isArray(decoded)
          ? decoded.map((x) => String(x)).join(", ")
          : String(decoded);
    return { ok: true, label };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "decode failed",
    };
  }
}

/** One-line inventory for digests / backlog notes. */
export function formatWriteFace(face: ContractFace, limit = 24): string {
  const names = face.writes.map((w) => w.name);
  const head = names.slice(0, limit).join(", ");
  return names.length > limit
    ? `${head} …(+${names.length - limit})`
    : head;
}
