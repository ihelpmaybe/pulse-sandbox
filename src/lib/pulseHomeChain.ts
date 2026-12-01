const RPC = "https://pulsechain-rpc.publicnode.com";
const PLSX = "0x95B303987A60C71504D99Aa1b13B4DA07b0790ab";
const DEAD = "0x000000000000000000000000000000000000dEaD";

type Rpc = { result?: string };

async function call(method: string, params: unknown[] = []): Promise<string | undefined> {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) return undefined;
  const body = (await res.json()) as Rpc;
  return body.result;
}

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
  burnedPlsx: number | null;
};

export async function loadPulseHomeChain(): Promise<PulseHomeChain> {
  const [height, gas, burned] = await Promise.all([
    call("eth_blockNumber"),
    call("eth_gasPrice"),
    call("eth_call", [
      {
        to: PLSX,
        data: `0x70a08231000000000000000000000000${DEAD.slice(2)}`,
      },
      "latest",
    ]),
  ]);
  const blockN = hexToBig(height);
  const gasWei = hexToBig(gas);
  const dead = hexToBig(burned);
  const txCost = gasWei != null ? Number((gasWei * 21_000n) / 10n ** 12n) / 1e6 : null;
  return {
    block: blockN != null ? blockN.toLocaleString() : "",
    gasPls: txCost != null && Number.isFinite(txCost) ? txCost.toPrecision(2) : "",
    burnedPlsx: dead != null ? Number(dead) / 1e18 : null,
  };
}

export async function addPulseChain(): Promise<void> {
  const eth = (window as Window & { ethereum?: { request: (args: { method: string; params: unknown[] }) => Promise<unknown> } }).ethereum;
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
    window.open("https://chainlist.org/chain/369", "_blank", "noopener,noreferrer");
    return;
  }
  try {
    await eth.request({ method: "wallet_addEthereumChain", params });
  } catch {
    window.open("https://chainlist.org/chain/369", "_blank", "noopener,noreferrer");
  }
}
