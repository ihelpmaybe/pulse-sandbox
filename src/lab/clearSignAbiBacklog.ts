/**
 * Optional ABI write backlog — inventory for future ClearSignPlans (desk dig only).
 */
import { getAddress, isAddress } from "viem";

const STORAGE_KEY = "pulse-clear-sign-abi-backlog-v1";
const MAX_ENTRIES = 48;

export type AbiWriteBacklogEntry = {
  id: string;
  chainId: number;
  address: string;
  contractName: string | null;
  writeName: string;
  inputs: string;
  stateMutability: string;
  addedAt: number;
};

export function backlogIdForAbiWrite(address: string, writeName: string): string {
  return `abi.${getAddress(address).toLowerCase()}.${writeName}`;
}

export function readAbiWriteBacklog(): AbiWriteBacklogEntry[] {
  try {
    if (typeof localStorage === "undefined") return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const rows = JSON.parse(raw) as unknown;
    if (!Array.isArray(rows)) return [];
    const out: AbiWriteBacklogEntry[] = [];
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const r = row as AbiWriteBacklogEntry;
      if (
        typeof r.id !== "string" ||
        typeof r.chainId !== "number" ||
        !Number.isFinite(r.chainId) ||
        r.chainId <= 0 ||
        typeof r.address !== "string" ||
        !isAddress(r.address) ||
        typeof r.writeName !== "string" ||
        typeof r.inputs !== "string" ||
        typeof r.stateMutability !== "string"
      ) {
        continue;
      }
      out.push({
        ...r,
        address: getAddress(r.address),
        contractName:
          typeof r.contractName === "string" ? r.contractName : null,
        addedAt: typeof r.addedAt === "number" ? r.addedAt : 0,
      });
    }
    return out.sort((a, b) => b.addedAt - a.addedAt).slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

function persist(entries: AbiWriteBacklogEntry[]): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(entries.slice(0, MAX_ENTRIES)),
  );
}

export function enqueueAbiWriteBacklog(args: {
  chainId: number;
  address: string;
  contractName: string | null;
  writeName: string;
  inputs: string;
  stateMutability: string;
}): { ok: true; entry: AbiWriteBacklogEntry } | { ok: false; error: string } {
  try {
    if (!isAddress(args.address)) {
      return { ok: false, error: "Invalid contract address." };
    }
    if (!args.writeName.trim()) {
      return { ok: false, error: "Pick a write function first." };
    }
    const address = getAddress(args.address);
    const id = backlogIdForAbiWrite(address, args.writeName);
    const entry: AbiWriteBacklogEntry = {
      id,
      chainId: args.chainId,
      address,
      contractName: args.contractName,
      writeName: args.writeName,
      inputs: args.inputs,
      stateMutability: args.stateMutability,
      addedAt: Date.now(),
    };
    const without = readAbiWriteBacklog().filter((e) => e.id !== id);
    persist([entry, ...without]);
    return { ok: true, entry };
  } catch {
    return { ok: false, error: "Could not save to Clear-Sign backlog in storage." };
  }
}

export function removeAbiWriteBacklog(id: string): void {
  try {
    persist(readAbiWriteBacklog().filter((e) => e.id !== id));
  } catch {
    /* ignore */
  }
}