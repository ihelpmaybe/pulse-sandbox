/**
 * Revoke scan on Pulse testnet — the router this desk actually used,
 * plus the coins it already deployed. Mainnet PulseX and 9mm stay on 369.
 */
import {
  encodeFunctionData,
  getAddress,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { rpcCall } from "../lib/rpcCall";
import { TEST_LOOP_STORE, type LoopSaved } from "./testLoop";
import {
  TEST_FACTORY,
  TEST_MARKET_STORE,
  TEST_ROUTER,
  TEST_WPLS,
} from "./testMarket";
import type { DeskSpender, WatchToken } from "./walletApprovals";

const factoryAbi = parseAbi([
  "function getPair(address tokenA, address tokenB) view returns (address pair)",
]);

const ZERO = "0x0000000000000000000000000000000000000000";

function storedAddress(key: string): Address | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    const value = parsed.token;
    if (typeof value !== "string" || !value.startsWith("0x")) return null;
    return getAddress(value);
  } catch {
    return null;
  }
}

function loopTax(owner: Address): Address | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${TEST_LOOP_STORE}:${owner.toLowerCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LoopSaved>;
    if (typeof parsed.tax !== "string" || !parsed.tax.startsWith("0x")) return null;
    return getAddress(parsed.tax);
  } catch {
    return null;
  }
}

async function pairFor(rpcUrl: string, token: Address): Promise<Address | null> {
  const data = encodeFunctionData({
    abi: factoryAbi,
    functionName: "getPair",
    args: [token, TEST_WPLS],
  });
  const call = await rpcCall<Hex>(
    rpcUrl,
    "eth_call",
    [{ to: TEST_FACTORY, data }, "latest"],
    { user: true, bypassCache: true },
  );
  if (!call.ok || !call.result || call.result === "0x") return null;
  const pair = getAddress(`0x${call.result.slice(-40)}` as Hex);
  return pair === ZERO ? null : pair;
}

export async function testnetRevokeWatch(
  rpcUrl: string,
  owner: Address,
): Promise<{ tokens: WatchToken[]; spenders: DeskSpender[] }> {
  const named: { address: Address; symbol: string }[] = [
    { address: TEST_WPLS, symbol: "WPLS" },
  ];
  const sand = storedAddress(`${TEST_MARKET_STORE}:${owner.toLowerCase()}`);
  if (sand) named.push({ address: sand, symbol: "SAND" });
  const tax = loopTax(owner);
  if (tax) named.push({ address: tax, symbol: "TAXX" });

  const tokens: WatchToken[] = named.map((t) => ({
    address: t.address,
    symbol: t.symbol,
    decimals: 18,
  }));
  for (const t of named) {
    if (t.address === TEST_WPLS) continue;
    const pair = await pairFor(rpcUrl, t.address);
    if (!pair) continue;
    tokens.push({ address: pair, symbol: `${t.symbol} LP`, decimals: 18 });
  }
  return {
    tokens,
    spenders: [{ address: TEST_ROUTER, label: "PulseX test router" }],
  };
}
