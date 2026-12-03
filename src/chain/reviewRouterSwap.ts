import { decodeFunctionData, type Hex } from "viem";
import { NINE_MM_V2_ROUTER } from "./nineMm";
import { PULSEX_V2_ROUTER } from "./pulsexPath";
import { routerAbi } from "./pulsexRouterAbi";

const routers = new Map([
  [PULSEX_V2_ROUTER.toLowerCase(), "PulseX V2 Router02"],
  [NINE_MM_V2_ROUTER.toLowerCase(), "9mm V2 router"],
]);

export function reviewRouterSwap(chainId: number, to: string, data: Hex, value: bigint) {
  const router = routers.get(to.toLowerCase());
  if (chainId !== 369 || !router) return null;
  try {
    const { functionName, args } = decodeFunctionData({ abi: routerAbi, data });
    const exactIn = functionName.startsWith("swapExact");
    if (args.length === 4) {
      const [output, path, recipient, deadline] = args;
      return { router, functionName, path, recipient, deadline, input: value, output, exactIn };
    }
    if (args.length === 5) {
      const [first, second, path, recipient, deadline] = args;
      const input = exactIn ? first : second;
      const output = exactIn ? second : first;
      return { router, functionName, path, recipient, deadline, input, output, exactIn };
    }
    return null;
  } catch {
    return null;
  }
}
