import { DEFAULT_RPC_URL } from "../modules/rpc-endpoints";
import { rpcCall } from "./rpcCall";

const PLSX = "0x95B303987A60C71504D99Aa1b13B4DA07b0790ab";
const DEAD = "0x000000000000000000000000000000000000dEaD";

function hexToBig(v: string | undefined): bigint | null {
  if (!v) return null;
  try {
    return BigInt(v);
  } catch {
    return null;
  }
}

export type PulseHomeChain = {
  block: string;
  gasPls: string;
  deadPlsx: number | null;
};

/**
 * Tape / home strip reads — go through allowlisted rpcCall (not a naked publicnode fetch).
 * Optional rpcUrl = desk corner when the markets page is opened from a live desk later.
 */
export async function loadPulseHomeChain(
  rpcUrl: string = DEFAULT_RPC_URL,
): Promise<PulseHomeChain> {
  const url = (rpcUrl && rpcUrl.trim()) || DEFAULT_RPC_URL;
  const [height, gas, balanceResult] = await Promise.all([
    rpcCall<string>(url, "eth_blockNumber"),
    rpcCall<string>(url, "eth_gasPrice"),
    rpcCall<string>(url, "eth_call", [
      {
        to: PLSX,
        data: `0x70a08231000000000000000000000000${DEAD.slice(2)}`,
      },
      "latest",
    ]),
  ]);
  const blockN = height.ok ? hexToBig(height.result) : null;
  const gasWei = gas.ok ? hexToBig(gas.result) : null;
  const dead = balanceResult.ok ? hexToBig(balanceResult.result) : null;
  const txCost =
    gasWei != null ? Number((gasWei * 21_000n) / 10n ** 12n) / 1e6 : null;
  return {
    block: blockN != null ? blockN.toLocaleString() : "",
    gasPls:
      txCost != null && Number.isFinite(txCost) ? txCost.toPrecision(2) : "",
    deadPlsx: dead != null ? Number(dead) / 1e18 : null,
  };
}

export async function addPulseChain(): Promise<void> {
  const eth = (
    window as Window & {
      ethereum?: {
        request: (args: {
          method: string;
          params: unknown[];
        }) => Promise<unknown>;
      };
    }
  ).ethereum;
  const params = [
    {
      chainId: "0x171",
      chainName: "PulseChain",
      nativeCurrency: { name: "Pulse", symbol: "PLS", decimals: 18 },
      rpcUrls: ["https://rpc.pulsechain.com"],
      blockExplorerUrls: ["https://scan.pulsechain.com"],
    },
  ];
  if (!eth?.request) {
    window.open(
      "https://chainlist.org/chain/369",
      "_blank",
      "noopener,noreferrer",
    );
    return;
  }
  try {
    await eth.request({ method: "wallet_addEthereumChain", params });
  } catch (e) {
    if ((e as { code?: unknown } | null)?.code === 4001) return;
    window.open(
      "https://chainlist.org/chain/369",
      "_blank",
      "noopener,noreferrer",
    );
  }
}
