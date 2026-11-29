/**
 * 9mm V3 NPM — enumerate LP NFTs + liquidity read (ERC721Enumerable).
 */
import { decodeFunctionResult, encodeFunctionData, type Address } from "viem";
import { rpcCall } from "../lib/rpcCall";
import { mapLimit, POLITE } from "../lib/polite";
import { NINE_MM_V3_NPM, npmAbi } from "./nineMmLp";

const npmOwnerAbi = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "tokenOfOwnerByIndex",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "index", type: "uint256" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

const MAX_NPM_POSITIONS = 48;

export type NineMmV3PositionRow = {
  tokenId: bigint;
  liquidity: bigint;
  fee: number;
  token0: Address;
  token1: Address;
  tickLower: number;
  tickUpper: number;
};

function shortAddr(a: Address): string {
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function formatNineMmPositionLine(row: NineMmV3PositionRow): string {
  const liq =
    row.liquidity >= 1_000_000n
      ? `${(row.liquidity / 1_000_000n).toString()}M`
      : row.liquidity.toString();
  return `#${row.tokenId.toString()} · liq ${liq} · fee ${row.fee} · ${shortAddr(row.token0)}/${shortAddr(row.token1)}`;
}

async function ethCallDecode<T>(
  rpcUrl: string,
  to: Address,
  data: `0x${string}`,
): Promise<T | null> {
  const call = await rpcCall<string>(rpcUrl, "eth_call", [{ to, data }, "latest"]);
  if (!call.ok || !call.result || call.result === "0x") return null;
  return call.result as T;
}

export async function fetchNineMmV3Positions(
  rpcUrl: string,
  owner: Address,
): Promise<
  | { ok: true; rows: NineMmV3PositionRow[]; truncated: boolean }
  | { ok: false; error: string }
> {
  const balData = encodeFunctionData({
    abi: npmOwnerAbi,
    functionName: "balanceOf",
    args: [owner],
  });
  const balHex = await ethCallDecode<string>(rpcUrl, NINE_MM_V3_NPM, balData);
  if (!balHex) return { ok: false, error: "NPM balanceOf failed" };
  let balance: bigint;
  try {
    balance = decodeFunctionResult({
      abi: npmOwnerAbi,
      functionName: "balanceOf",
      data: balHex as `0x${string}`,
    }) as bigint;
  } catch {
    return { ok: false, error: "decode balanceOf" };
  }
  if (balance === 0n) return { ok: true, rows: [], truncated: false };

  const count = Number(balance > BigInt(MAX_NPM_POSITIONS) ? MAX_NPM_POSITIONS : balance);
  const truncated = balance > BigInt(MAX_NPM_POSITIONS);
  const indices = Array.from({ length: count }, (_, i) => i);

  const tokenIds = await mapLimit(indices, POLITE.balanceConcurrency, async (index) => {
    const data = encodeFunctionData({
      abi: npmOwnerAbi,
      functionName: "tokenOfOwnerByIndex",
      args: [owner, BigInt(index)],
    });
    const hex = await ethCallDecode<string>(rpcUrl, NINE_MM_V3_NPM, data);
    if (!hex) return null;
    try {
      return decodeFunctionResult({
        abi: npmOwnerAbi,
        functionName: "tokenOfOwnerByIndex",
        data: hex as `0x${string}`,
      }) as bigint;
    } catch {
      return null;
    }
  });

  const rows = await mapLimit(
    tokenIds.filter((id): id is bigint => id !== null),
    POLITE.balanceConcurrency,
    async (tokenId) => {
      const data = encodeFunctionData({
        abi: npmAbi,
        functionName: "positions",
        args: [tokenId],
      });
      const hex = await ethCallDecode<string>(rpcUrl, NINE_MM_V3_NPM, data);
      if (!hex) return null;
      try {
        const pos = decodeFunctionResult({
          abi: npmAbi,
          functionName: "positions",
          data: hex as `0x${string}`,
        }) as readonly [
          bigint,
          Address,
          Address,
          Address,
          number,
          number,
          number,
          bigint,
          bigint,
          bigint,
          bigint,
          bigint,
        ];
        return {
          tokenId,
          liquidity: pos[7],
          fee: pos[4],
          token0: pos[2],
          token1: pos[3],
          tickLower: pos[5],
          tickUpper: pos[6],
        } satisfies NineMmV3PositionRow;
      } catch {
        return null;
      }
    },
  );

  const out = rows.filter((r): r is NineMmV3PositionRow => r !== null);
  out.sort((a, b) => (a.liquidity > b.liquidity ? -1 : a.liquidity < b.liquidity ? 1 : 0));
  return { ok: true, rows: out, truncated };
}