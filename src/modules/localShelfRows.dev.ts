import type { ShelfModuleRow } from "./registryTypes";

const modules = import.meta.glob<ShelfModuleRow>("./dev-local/*.desk.ts", {
  eager: true,
  import: "default",
});

export const localShelfRows = Object.values(modules);
