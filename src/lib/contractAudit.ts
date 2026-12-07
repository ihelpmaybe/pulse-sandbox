import { PULSE_BLOCKSCOUT_API } from "./blockscout";
import { politeFetch } from "./polite";
import { rpcCall } from "./rpcCall";

export async function checkDeclaredContract(rpcUrl: string, chainId: number, address: string) {
  if (!/^0x[0-9a-f]{40}$/i.test(address)) return "Invalid declared address.";
  const chain = await rpcCall(rpcUrl, "eth_chainId");
  if (!chain.ok || typeof chain.result !== "string" || !/^0x[0-9a-f]+$/i.test(chain.result))
    return "RPC chain unavailable.";
  if (Number(chain.result) !== chainId) return "RPC chain differs from the declaration.";

  const code = await rpcCall(rpcUrl, "eth_getCode", [address, "latest"]);
  if (!code.ok || typeof code.result !== "string" || !/^0x(?:[0-9a-f]{2})*$/i.test(code.result))
    return "Bytecode unavailable.";
  if (code.result === "0x") return "No deployed bytecode at this address.";
  const deployed = `Deployed bytecode: ${(code.result.length - 2) / 2} bytes.`;
  if (chainId !== 369) return deployed + " Source check unavailable for this chain.";
  try {
    const response = await politeFetch(`${PULSE_BLOCKSCOUT_API}/v2/addresses/${address}`, {
      signal: AbortSignal.timeout(12_000),
    });
    if (response.ok) {
      const record = await response.json();
      if (record?.hash?.toLowerCase() === address.toLowerCase()) {
        if (record.is_verified === true) return deployed + " Explorer reports verified source.";
        if (record.is_verified === false) return deployed + " Explorer reports unverified source.";
      }
    }
  } catch {
    // The RPC observation remains available when the explorer is offline.
  }
  return deployed + " Explorer source status unavailable.";
}
