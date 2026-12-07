import type { ModuleDef } from "./registryTypes";
import { keccak256, stringToBytes } from "viem";

export function moduleManifest(module: ModuleDef) {
  const { id, label, kind, group, canSign, reality, requires = [] } = module;
  return {
    version: 1, id, label, kind, group, canSign, reality, requires,
    protocol: module.protocol,
    contracts: module.contracts?.map(({ chainId, address, abi }) => ({
      chainId,
      address,
      abiHash: keccak256(stringToBytes(JSON.stringify(abi))),
    })),
    moduleVersion: module.moduleVersion,
    kill_if: module.killIf,
  };
}
