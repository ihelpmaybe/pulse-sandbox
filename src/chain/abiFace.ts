/**
 * On-chain contract face — verified ABI → write/view inventory.
 * Law: don't invent features; pull Blockscout ABI, then build ClearSignPlans for writes.
 */
import { PULSE_BLOCKSCOUT_API } from "../lib/blockscout";
import { politeFetch } from "../lib/polite";

export type AbiItem = {
  type?: string;
  name?: string;
  stateMutability?: string;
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

/** Fetch verified ABI via Blockscout Etherscan-compatible API. */
export async function fetchContractFace(
  address: string,
): Promise<ContractFace | ContractFaceErr> {
  const addr = address.trim();
  if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
    return { ok: false, error: "bad address" };
  }
  const url = `${PULSE_BLOCKSCOUT_API}?module=contract&action=getabi&address=${addr}`;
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
  if (payload.status === "0" || typeof payload.result === "string") {
    const msg =
      typeof payload.result === "string"
        ? payload.result
        : payload.message || "unverified / no abi";
    return { ok: false, error: msg };
  }
  const abi = (payload.result || []) as AbiItem[];
  return faceFromAbi(addr, abi, null, true);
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
    const mut = item.stateMutability || "nonpayable";
    if (mut === "view" || mut === "pure") {
      views.push(item.name);
      continue;
    }
    writes.push({
      name: item.name,
      stateMutability: mut,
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

/** One-line inventory for digests / backlog notes. */
export function formatWriteFace(face: ContractFace, limit = 24): string {
  const names = face.writes.map((w) => w.name);
  const head = names.slice(0, limit).join(", ");
  return names.length > limit
    ? `${head} …(+${names.length - limit})`
    : head;
}
