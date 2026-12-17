/**
 * 9mm.pro on-chain quotes — V2 router + QuoterV2 (no dead HTTP swap API).
 * Addresses from data.9mm.pro / published venue contracts.
 */
import {
  encodeFunctionData,
  decodeFunctionResult,
  encodePacked,
  erc20Abi,
  type Hex,
  type Address,
} from "viem";
import { gateQuote, mapLimit, POLITE } from "../lib/polite";
import { rpcCall } from "../lib/rpcCall";
import type { CoinDef } from "../modules/coins";
import {
  WPLS,
  buildPath,
  formatUnits,
  isNative,
  parseAmount,
  pathToken,
  prepareExactInSwap,
  tradeableCoins,
  type PreparedSwap,
} from "./pulsex";

export {
  WPLS,
  buildPath,
  formatUnits,
  isNative,
  parseAmount,
  pathToken,
  tradeableCoins,
};
export type { PreparedSwap };

/** Clear-sign uses UniswapV2-style 9mm router (same ABI as PulseX Router02). */
export function prepareNineMmV2ExactInSwap(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountIn: bigint;
  amountOut: bigint;
  recipient: Address;
  slippageBps: number;
  deadlineSec?: number;
}): PreparedSwap {
  const prepared = prepareExactInSwap({ ...args, router: NINE_MM_V2_ROUTER });
  return {
    ...prepared,
    approvalSpender: NINE_MM_V2_ROUTER,
    route: "v2",
  };
}

/** 9mm V2 Router — getAmountsOut. */
export const NINE_MM_V2_ROUTER =
  "0xcC73b59F8D7b7c532703bDfea2808a28a488cF47" as const satisfies Address;

/** 9mm V3 SwapRouter — exactInput / multicall+unwrap (Blockscout · HexBonds). */
export const NINE_MM_V3_SWAP_ROUTER =
  "0x7bE8fbe502191bBBCb38b02f2d4fA0D628301bEA" as const satisfies Address;

/** QuoterV2 — quoteExactInput (V3). */
export const NINE_MM_QUOTER_V2 =
  "0x500260dd7c27ece20b89ea0808d05a13cf867279" as const satisfies Address;

/** Mixed-route quoter (reserved · not wired until path bytes spec confirmed). */
export const NINE_MM_MIXED_QUOTER =
  "0xBa53762F281A293B6bE73C9D2d3b740C433635cA" as const satisfies Address;

const V3_FEE_TIERS = [100, 500, 2500, 3000, 10000] as const;

const v2RouterAbi = [
  {
    type: "function",
    name: "getAmountsOut",
    stateMutability: "view",
    inputs: [
      { name: "amountIn", type: "uint256" },
      { name: "path", type: "address[]" },
    ],
    outputs: [{ name: "amounts", type: "uint256[]" }],
  },
] as const;

const swapRouterV3Abi = [
  {
    type: "function",
    name: "exactInput",
    stateMutability: "payable",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "path", type: "bytes" },
          { name: "recipient", type: "address" },
          { name: "deadline", type: "uint256" },
          { name: "amountIn", type: "uint256" },
          { name: "amountOutMinimum", type: "uint256" },
        ],
      },
    ],
    outputs: [{ name: "amountOut", type: "uint256" }],
  },
  {
    type: "function",
    name: "multicall",
    stateMutability: "payable",
    inputs: [{ name: "data", type: "bytes[]" }],
    outputs: [{ name: "results", type: "bytes[]" }],
  },
  {
    type: "function",
    name: "unwrapWETH9",
    stateMutability: "payable",
    inputs: [
      { name: "amountMinimum", type: "uint256" },
      { name: "recipient", type: "address" },
    ],
    outputs: [],
  },
] as const;

/** Clear-sign V3 — QuoterV2 path bytes → SwapRouter exactInput (+ unwrap for native out). */
export function prepareNineMmV3ExactInSwap(args: {
  tokenIn: CoinDef;
  tokenOut: CoinDef;
  amountIn: bigint;
  amountOut: bigint;
  recipient: Address;
  slippageBps: number;
  v3PathHex: Hex;
  deadlineSec?: number;
}): PreparedSwap {
  const {
    tokenIn,
    tokenOut,
    amountIn,
    amountOut,
    recipient,
    slippageBps,
    v3PathHex,
  } = args;
  const safeSlip = Number.isFinite(slippageBps) ? Math.floor(slippageBps) : 0;
  const slip = BigInt(Math.max(0, Math.min(10_000, safeSlip)));
  const amountOutMin = amountOut - (amountOut * slip) / 10_000n;
  const deadlineVal =
    typeof args.deadlineSec === "number" && Number.isFinite(args.deadlineSec)
      ? Math.floor(args.deadlineSec)
      : Math.floor(Date.now() / 1000) + 20 * 60;
  const deadline = BigInt(Math.max(0, deadlineVal));
  const nativeIn = isNative(tokenIn);
  const nativeOut = isNative(tokenOut);

  const exactParams = {
    path: v3PathHex,
    recipient: nativeOut ? NINE_MM_V3_SWAP_ROUTER : recipient,
    deadline,
    amountIn,
    amountOutMinimum: amountOutMin,
  } as const;

  let data: Hex;
  if (nativeOut) {
    const exactData = encodeFunctionData({
      abi: swapRouterV3Abi,
      functionName: "exactInput",
      args: [exactParams],
    });
    const unwrapData = encodeFunctionData({
      abi: swapRouterV3Abi,
      functionName: "unwrapWETH9",
      args: [amountOutMin, recipient],
    });
    data = encodeFunctionData({
      abi: swapRouterV3Abi,
      functionName: "multicall",
      args: [[exactData, unwrapData]],
    });
  } else {
    data = encodeFunctionData({
      abi: swapRouterV3Abi,
      functionName: "exactInput",
      args: [
        {
          path: v3PathHex,
          recipient,
          deadline,
          amountIn,
          amountOutMinimum: amountOutMin,
        },
      ],
    });
  }

  const approveData = nativeIn
    ? undefined
    : encodeFunctionData({
        abi: erc20Abi,
        functionName: "approve",
        args: [NINE_MM_V3_SWAP_ROUTER, amountIn],
      });

  return {
    to: NINE_MM_V3_SWAP_ROUTER,
    data,
    value: nativeIn ? amountIn : 0n,
    path: [],
    amountOutMin,
    needsApprove: !nativeIn,
    approveTo: nativeIn ? undefined : (tokenIn.address as Address),
    approveData,
    tokenInAddress: nativeIn ? undefined : (tokenIn.address as Address),
    approvalSpender: NINE_MM_V3_SWAP_ROUTER,
    route: "v3",
  };
}

const quoterV2Abi = [
  {
    type: "function",
    name: "quoteExactInput",
    stateMutability: "nonpayable",
    inputs: [
      { name: "path", type: "bytes" },
      { name: "amountIn", type: "uint256" },
    ],
    outputs: [
      { name: "amountOut", type: "uint256" },
      { name: "sqrtPriceX96AfterList", type: "uint160[]" },
      { name: "initializedTicksCrossedList", type: "uint32[]" },
      { name: "gasEstimate", type: "uint256" },
    ],
  },
] as const;

export function encodeV3Path(tokens: Address[], fees: number[]): Hex {
  if (tokens.length !== fees.length + 1) {
    throw new Error("v3 path: len(tokens) must be fees.length + 1");
  }
  const parts: (`address` | `uint24`)[] = [];
  for (let i = 0; i < fees.length; i++) {
    parts.push("address", "uint24");
  }
  parts.push("address");
  const values: (Address | number)[] = [];
  for (let i = 0; i < fees.length; i++) {
    values.push(tokens[i]!, fees[i]!);
  }
  values.push(tokens[tokens.length - 1]!);
  return encodePacked(parts, values);
}

export type NineMmQuoteOk = {
  ok: true;
  amountOut: bigint;
  route: "v2" | "v3";
  hint: string;
  versionOutputs?: Record<"v2" | "v3", bigint | null>;
  pathV2?: Address[];
  v3PathHex?: Hex;
};

export type NineMmQuoteErr = { ok: false; error: string };

async function quoteV2Router(
  rpcUrl: string,
  path: Address[],
  amountIn: bigint,
): Promise<{ amountOut: bigint; amounts: bigint[] } | null> {
  const data = encodeFunctionData({
    abi: v2RouterAbi,
    functionName: "getAmountsOut",
    args: [amountIn, path],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: NINE_MM_V2_ROUTER, data },
    "latest",
  ]);
  if (!call.ok || !call.result || call.result === "0x") return null;
  try {
    const amounts = decodeFunctionResult({
      abi: v2RouterAbi,
      functionName: "getAmountsOut",
      data: call.result,
    }) as readonly bigint[];
    const amountOut = amounts[amounts.length - 1];
    if (amountOut === undefined || amountOut === 0n) return null;
    return { amountOut, amounts: [...amounts] };
  } catch {
    return null;
  }
}

async function quoteV3Exact(
  rpcUrl: string,
  pathBytes: Hex,
  amountIn: bigint,
): Promise<{ amountOut: bigint; gasEstimate: bigint } | null> {
  const data = encodeFunctionData({
    abi: quoterV2Abi,
    functionName: "quoteExactInput",
    args: [pathBytes, amountIn],
  });
  const call = await rpcCall<Hex>(rpcUrl, "eth_call", [
    { to: NINE_MM_QUOTER_V2, data },
    "latest",
  ]);
  if (!call.ok || !call.result || call.result === "0x") return null;
  try {
    const decoded = decodeFunctionResult({
      abi: quoterV2Abi,
      functionName: "quoteExactInput",
      data: call.result,
    }) as readonly [bigint, bigint[], number[], bigint];
    const amountOut = decoded[0];
    if (amountOut === 0n) return null;
    return { amountOut, gasEstimate: decoded[3] };
  } catch {
    return null;
  }
}

function v3CandidatePaths(tokenA: Address, tokenB: Address): { tokens: Address[]; fees: number[] }[] {
  const wpls = WPLS.toLowerCase();
  const a = tokenA.toLowerCase();
  const b = tokenB.toLowerCase();
  const singles: { tokens: Address[]; fees: number[] }[] = [];
  for (const fee of V3_FEE_TIERS) {
    singles.push({ tokens: [tokenA, tokenB], fees: [fee] });
  }
  if (a !== wpls && b !== wpls) {
    const twoHopFees: [number, number][] = [
      [500, 500],
      [500, 2500],
      [2500, 500],
      [10000, 500],
    ];
    for (const [fee1, fee2] of twoHopFees) {
      singles.push({ tokens: [tokenA, WPLS, tokenB], fees: [fee1, fee2] });
    }
  }
  return singles;
}

function pathHint(path: Address[]): string {
  return path
    .map((p) => (p.toLowerCase() === WPLS.toLowerCase() ? "WPLS" : `${p.slice(0, 6)}…`))
    .join("→");
}

/**
 * Best on-chain quote across 9mm V2 router and QuoterV2 fee tiers.
 */
export async function quoteNineMm(
  rpcUrl: string,
  tokenIn: CoinDef,
  tokenOut: CoinDef,
  amountIn: bigint,
): Promise<NineMmQuoteOk | NineMmQuoteErr> {
  const gated = gateQuote("9mm");
  if (gated) return { ok: false, error: gated };
  if (amountIn <= 0n) return { ok: false, error: "amount must be > 0" };

  let pathV2: Address[];
  try {
    pathV2 = buildPath(tokenIn, tokenOut);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }

  const a = pathToken(tokenIn);
  const b = pathToken(tokenOut);

  type Cand = NineMmQuoteOk;
  const cands: Cand[] = [];

  const v2 = await quoteV2Router(rpcUrl, pathV2, amountIn);
  if (v2) {
    cands.push({
      ok: true,
      amountOut: v2.amountOut,
      route: "v2",
      hint: `v2 · ${pathHint(pathV2)}`,
      pathV2,
    });
  }

  const v3Specs = v3CandidatePaths(a, b);
  const v3Hits = await mapLimit(
    v3Specs,
    POLITE.balanceConcurrency,
    async (spec) => {
      let pathBytes: Hex;
      try {
        pathBytes = encodeV3Path(spec.tokens, spec.fees);
      } catch {
        return null;
      }
      const v3 = await quoteV3Exact(rpcUrl, pathBytes, amountIn);
      if (!v3) return null;
      const feeLabel =
        spec.fees.length === 1
          ? `fee ${spec.fees[0]}`
          : `fees ${spec.fees.join("/")}`;
      return {
        ok: true as const,
        amountOut: v3.amountOut,
        route: "v3" as const,
        hint: `v3 · ${pathHint(spec.tokens)} · ${feeLabel}`,
        v3PathHex: pathBytes,
      };
    },
  );
  for (const hit of v3Hits) {
    if (hit) cands.push(hit);
  }

  if (!cands.length) {
    return { ok: false, error: "no 9mm route (v2/v3 quoters)" };
  }

  cands.sort((x, y) => (x.amountOut > y.amountOut ? -1 : x.amountOut < y.amountOut ? 1 : 0));
  return {
    ...cands[0]!,
    versionOutputs: {
      v2: v2?.amountOut ?? null,
      v3: cands.find((candidate) => candidate.route === "v3")?.amountOut ?? null,
    },
  };
}

/**
 * V2-only quote — for display when V3 wins but you need a V2 fallback path.
 * Does not consume gateQuote — call after a ranked quote or alone carefully.
 */
export async function quoteNineMmV2Only(
  rpcUrl: string,
  tokenIn: CoinDef,
  tokenOut: CoinDef,
  amountIn: bigint,
): Promise<NineMmQuoteOk | NineMmQuoteErr> {
  if (amountIn <= 0n) return { ok: false, error: "amount must be > 0" };
  let pathV2: Address[];
  try {
    pathV2 = buildPath(tokenIn, tokenOut);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  const v2 = await quoteV2Router(rpcUrl, pathV2, amountIn);
  if (!v2) return { ok: false, error: "no 9mm V2 route" };
  return {
    ok: true,
    amountOut: v2.amountOut,
    route: "v2",
    hint: `v2 · ${pathHint(pathV2)}`,
    pathV2,
  };
}

export {
  quoteNineMmV2ExactOut,
  prepareNineMmV2ExactOutSwap,
  type NineMmV2ExactOutOk,
  type NineMmV2ExactOutErr,
} from "./nineMmExactOut";
