/** Desk grid. Plan only — the shelf bot we own. No key, no send. */

export const GRID_BOT_ID = "trade-grid" as const;

export const GRID_BOT_MODULE = {
  id: GRID_BOT_ID,
  type: "grid-bot" as const,
  label: "Grid",
  law: "Buy rungs under the price, sell one step up. Plan only. Does not sign.",
} as const;

export type GridBotNodeData = {
  label: string;
  law: string;
};

export function defaultGridBotNodeData(): GridBotNodeData {
  return {
    label: GRID_BOT_MODULE.label,
    law: GRID_BOT_MODULE.law,
  };
}
