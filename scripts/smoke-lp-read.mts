import { createPublicClient, http, formatUnits } from "viem";
import { pulsechain } from "viem/chains";
import { encodeFunctionData, decodeFunctionResult } from "viem";

const FACTORY = "0x29eA7545DEf87022BAdc76323F373EA1e707C523";
const WPLS = "0xA1077a294dDE1B09bB078844df40758a5D0f9a27";
const HEX = "0x2b591e99afE9f32eAA6214f7B7629768c40Eeb39";

const factoryAbi = [
  {
    type: "function",
    name: "getPair",
    stateMutability: "view",
    inputs: [
      { name: "a", type: "address" },
      { name: "b", type: "address" },
    ],
    outputs: [{ type: "address" }],
  },
] as const;

const pairAbi = [
  {
    type: "function",
    name: "getReserves",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { type: "uint112" },
      { type: "uint112" },
      { type: "uint32" },
    ],
  },
] as const;

const client = createPublicClient({
  chain: pulsechain,
  transport: http("https://rpc.pulsechain.com"),
});

const pair = await client.call({
  to: FACTORY,
  data: encodeFunctionData({
    abi: factoryAbi,
    functionName: "getPair",
    args: [HEX, WPLS],
  }),
});
const pairAddr = decodeFunctionResult({
  abi: factoryAbi,
  functionName: "getPair",
  data: pair.data!,
}) as string;

const reserves = await client.call({
  to: pairAddr as `0x${string}`,
  data: encodeFunctionData({ abi: pairAbi, functionName: "getReserves" }),
});
const [r0, r1] = decodeFunctionResult({
  abi: pairAbi,
  functionName: "getReserves",
  data: reserves.data!,
}) as [bigint, bigint, number];

async function politeDexFetch(url: string, max429 = 2): Promise<Response> {
  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(url);
    if (res.status !== 429 || attempt >= max429) return res;
    await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt));
  }
}
const dex = await politeDexFetch(
  `https://api.dexscreener.com/latest/dex/tokens/${HEX.toLowerCase()}`,
);
const body = (await dex.json()) as { pairs?: { chainId?: string; liquidity?: { usd?: number }; priceUsd?: string }[] };
const best = (body.pairs ?? [])
  .filter((p) => String(p.chainId).toLowerCase() === "pulsechain")
  .sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];

console.log(
  JSON.stringify(
    {
      pair: pairAddr,
      reserve0: formatUnits(r0, 18),
      reserve1: formatUnits(r1, 8),
      dexLiqUsd: best?.liquidity?.usd ?? null,
      hexUsd: best?.priceUsd ?? null,
    },
    null,
    2,
  ),
);