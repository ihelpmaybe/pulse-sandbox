/** Wallet “treasure” bags on the desk — visualize wallet→wallet hops. */

export type TreasureRole = "from" | "to";

export const TREASURE_FROM_ID = "treasure-from" as const;
export const TREASURE_TO_ID = "treasure-to" as const;

export const TREASURE_FROM_MODULE = {
  id: TREASURE_FROM_ID,
  type: "treasure" as const,
  label: "Treasure",
  role: "from" as TreasureRole,
  law: "sending wallet · bag on Pulse · paste address",
} as const;

export const TREASURE_TO_MODULE = {
  id: TREASURE_TO_ID,
  type: "treasure" as const,
  label: "Treasure",
  role: "to" as TreasureRole,
  law: "receiving wallet · paste address · Send module wires here",
} as const;

export type TreasureNodeData = {
  label: string;
  law: string;
  role: TreasureRole;
  address: string;
  note: string;
};

export function defaultTreasureNodeData(
  role: TreasureRole,
): TreasureNodeData {
  const mod = role === "from" ? TREASURE_FROM_MODULE : TREASURE_TO_MODULE;
  return {
    label: mod.label,
    law: mod.law,
    role,
    address: "",
    note: "",
  };
}
