import type { ModuleDef } from "./registryTypes";

export function moduleManifest(module: ModuleDef) {
  const { id, label, kind, group, canSign, reality, requires = [] } = module;
  return {
    version: 1, id, label, kind, group, canSign, reality, requires,
    moduleVersion: module.moduleVersion,
    kill_if: module.killIf,
  };
}
