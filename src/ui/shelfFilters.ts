import type { RealityGrade } from "../modules/reality";

export type ShelfRealityFilter = "all" | RealityGrade;

export const SHELF_FILTERS: { id: ShelfRealityFilter; label: string }[] = [
  { id: "all", label: "all" },
  { id: "live", label: "live" },
  { id: "door", label: "door" },
  { id: "local", label: "loc" },
];

export const REALITY_KEY_SS = "pulse-sandbox:shelf-reality-key";

export function readRealityKeyOpen(): boolean {
  try {
    return sessionStorage.getItem(REALITY_KEY_SS) === "1";
  } catch {
    return false;
  }
}
