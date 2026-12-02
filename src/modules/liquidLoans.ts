/** Liquid Loans — in-desk vault clear-sign (BorrowerOperations). */

export const LIQUID_LOANS_MODULE = {
  id: "lend-liquidloans",
  type: "liquid-loans" as const,
  label: "Liquid Loans",
  law: "live · BorrowerOperations clear-sign · open/add/draw/repay/close · trove reads on RPC",
  notes:
    "open/add/draw/repay/close · BorrowerOperations clear-sign · MCP contracts pinned",
} as const;
