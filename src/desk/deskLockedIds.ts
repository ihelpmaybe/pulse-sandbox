import { LOCKED_MODULES } from "../modules/registry";

/** Desk nodes that cannot be removed or bulk-deleted. */
export const LOCKED_DESK_IDS = new Set(LOCKED_MODULES.map((module) => module.id));
